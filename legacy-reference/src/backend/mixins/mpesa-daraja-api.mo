// M-Pesa Daraja API mixin — credential vault + STK push + callback +
// validation / confirmation / ratiba webhooks + Ratiba standing orders
// (create / cancel / pause / query) + OAuth token cache + member-facing
// receipts and payment history.
//
// Exposes the public Daraja endpoints:
//   - Admin-only credentials read/write (setDarajaCredentials,
//     clearDarajaCredentials, getDarajaCredentials).
//   - Admin-only STK push (initiateStkPush) + inbound /callback
//     (darajaCallback, open to Daraja — no caller auth, the callback is
//     the trust boundary).
//   - Admin-only transaction history (listDarajaTransactions).
//   - Admin-only Ratiba standing order listing (listStandingOrders) +
//     admin-only Daraja connection test (testDarajaConnection).
//   - Member-facing Ratiba standing orders (createStandingOrder,
//     cancelStandingOrder, pauseStandingOrder, queryStandingOrderStatus)
//     — the caller must be the member matching the phone in the request
//     via patientsByPrincipal + patients.
//   - The three public webhook endpoints (darajaValidationWebhook,
//     darajaConfirmationWebhook, darajaRatibaCallback — public but
//     origin-validated).
//   - Member-facing listMyReceipts / listMyPaymentHistory /
//     markMyReceiptRead (verify the caller is the member matching the
//     phone in the request via patientsByPrincipal + patients).
//
// All admin-write endpoints are super-admin only (guardSuperAdmin —
// Antony James nationalId 22932481 via the linked master principal in
// masterRoleSelections). The /callback, /validation, /confirmation, and
// /ratiba-callback endpoints are unauthenticated — the Daraja callback
// is the trust boundary, and the webhook handlers validate the payload
// origin via a shared-origin check helper.
//
// SECURITY: consumerSecret and passkey are NEVER returned in plaintext.
// getDarajaCredentials returns a masked view with per-field reveal flags
// so the admin can reveal one secret at a time on demand.
//
// State (darajaCredentials record, darajaTransactions map, darajaOAuthToken
// record, standingOrders map, master role selections, receiptNotifications,
// darajaValidationEvents, darajaRatibaEvents, nextReceiptId, subscriptions,
// subscriptionsByPatient, patients, memberCredentials, patientsByPrincipal)
// is injected from main.mo.

import Runtime "mo:core/Runtime";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import MarketingTypes "../types/marketing-hub";
import DarajaLib "../lib/mpesa-daraja";
import AuthRegistrationTypes "../types/auth-registration";
import AuthCredentialsTypes "../types/auth-credentials";
import AuthCredentialsLib "../lib/auth-credentials";
import PatientTypes "../types/patient";
import SubscriptionTypes "../types/subscription";

mixin (
  darajaCredentials : { var value : MarketingTypes.DarajaCredentials },
  darajaTransactions : Map.Map<Text, MarketingTypes.DarajaTransaction>,
  darajaOAuthToken : { var value : ?MarketingTypes.OAuthTokenCache },
  standingOrders : Map.Map<Text, MarketingTypes.StandingOrder>,
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
  receiptNotifications : Map.Map<Nat, MarketingTypes.ReceiptNotification>,
  darajaValidationEvents : Map.Map<Text, MarketingTypes.DarajaValidationEvent>,
  darajaRatibaEvents : Map.Map<Text, MarketingTypes.DarajaRatibaEvent>,
  nextReceiptId : { var next : Nat },
  subscriptions : Map.Map<Common.SubscriptionId, SubscriptionTypes.Subscription>,
  subscriptionsByPatient : Map.Map<Common.PatientId, Common.SubscriptionId>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  memberCredentials : Map.Map<Text, AuthCredentialsTypes.MemberCredential>,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
) {
  /// Super-admin only: store Daraja credentials. Replaces the entire
  /// credentials record (consumerKey, consumerSecret, shortcode, passkey,
  /// environment). Persists across canister upgrades via the stable
  /// credentials record. No credentials are hardcoded — all values are
  /// loaded at runtime through this endpoint.
  public shared ({ caller }) func setDarajaCredentials(
    input : MarketingTypes.DarajaCredentialsInput,
  ) : async MarketingTypes.Result<MarketingTypes.DarajaCredentials> {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    DarajaLib.setDarajaCredentials(darajaCredentials, input);
  };

  /// Super-admin only: return a masked view of the Daraja credentials.
  /// Secret fields (consumerSecret, passkey) are replaced with a masked
  /// indicator unless the corresponding reveal flag is true. The reveal
  /// flags are per-field so the admin can reveal one secret at a time on
  /// demand.
  public query ({ caller }) func getDarajaCredentials(
    revealConsumerSecret : Bool,
    revealPasskey : Bool,
  ) : async MarketingTypes.DarajaCredentialsView {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    DarajaLib.getDarajaCredentialsView(darajaCredentials, revealConsumerSecret, revealPasskey);
  };

  /// Super-admin only: clear the stored Daraja credentials (reset to
  /// the empty/default state).
  public shared ({ caller }) func clearDarajaCredentials() : async MarketingTypes.Result<()> {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    DarajaLib.clearDarajaCredentials(darajaCredentials);
  };

  /// Super-admin only: test the Daraja OAuth connection by requesting a
  /// fresh bearer token and returning a success/failure indicator. Does
  /// NOT use the cache — it always issues a live OAuth request so the
  /// admin can validate the credentials independently.
  public shared ({ caller }) func testDarajaConnection() : async MarketingTypes.Result<()> {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    await DarajaLib.testDarajaConnection(darajaCredentials, darajaHttpTransform);
  };

  /// Super-admin only: initiate an M-Pesa STK push to the customer's
  /// phone. Uses the admin-configured Daraja credentials (sandbox or
  /// production based on the stored environment). Returns the
  /// CheckoutRequestID so the asynchronous callback can be correlated.
  public shared ({ caller }) func initiateStkPush(
    input : MarketingTypes.StkPushInput,
  ) : async MarketingTypes.Result<MarketingTypes.StkPushResult> {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    await DarajaLib.initiateStkPush(darajaCredentials, darajaOAuthToken, input, darajaHttpTransform);
  };

  /// Inbound Daraja /callback endpoint. Open to Daraja — no caller auth,
  /// the callback is the trust boundary. Parses the callback body,
  /// extracts the CheckoutRequestID, ResultCode, ResultDesc, amount, and
  /// phone, and records the transaction in the darajaTransactions map.
  public shared func darajaCallback(
    payload : MarketingTypes.DarajaCallbackPayload,
  ) : async MarketingTypes.Result<MarketingTypes.DarajaTransaction> {
    await DarajaLib.darajaCallback(darajaTransactions, payload);
  };

  /// Inbound Daraja /validation webhook endpoint. Public (callable by
  /// Safaricom) but origin-validated via the shared-origin check helper.
  /// Validates the payload structure, stores a DarajaValidationEvent, and
  /// returns an acceptance response (ResultCode 0) to Safaricom so the
  /// C2B payment proceeds to the confirmation webhook.
  public shared func darajaValidationWebhook(
    origin : Text,
    payload : MarketingTypes.DarajaValidationPayload,
  ) : async MarketingTypes.DarajaWebhookResponse {
    if (not DarajaLib.validateWebhookOrigin(origin)) {
      return { resultCode = 1; resultDesc = "Invalid origin" };
    };
    DarajaLib.darajaValidationWebhook(darajaValidationEvents, payload);
  };

  /// Inbound Daraja /confirmation webhook endpoint. Public (callable by
  /// Safaricom) but origin-validated. On a successful payment payload:
  /// (a) matches the M-Pesa transaction reference (BillRefNumber /
  /// AccountReference) and MSISDN to the Phelp Health member profile by
  /// normalized phone; (b) automatically extends the matched member's
  /// subscription access by +7 days; (c) generates an in-app
  /// ReceiptNotification stored in canister state and visible to the
  /// member (NO email/SMS per user instruction). On a failed payment
  /// payload, flags the account for subscription grace period or
  /// suspension.
  public shared func darajaConfirmationWebhook(
    origin : Text,
    payload : MarketingTypes.DarajaConfirmationPayload,
  ) : async MarketingTypes.DarajaWebhookResponse {
    if (not DarajaLib.validateWebhookOrigin(origin)) {
      return { resultCode = 1; resultDesc = "Invalid origin" };
    };
    DarajaLib.darajaConfirmationWebhook(
      darajaTransactions, receiptNotifications, nextReceiptId,
      subscriptions, subscriptionsByPatient, memberCredentials, patients,
      payload,
    );
  };

  /// Inbound Daraja /ratiba-callback webhook endpoint. Public (callable
  /// by Safaricom) but origin-validated. Handles standing order
  /// lifecycle events (creation success/failure, renewal success/failure,
  /// cancellation). On successful renewal, extends the member's
  /// subscription by +7 days and creates an in-app receipt. On
  /// failed/cancelled renewal, flags the account for subscription grace
  /// period or suspension.
  public shared func darajaRatibaCallback(
    origin : Text,
    payload : MarketingTypes.DarajaRatibaPayload,
  ) : async MarketingTypes.DarajaWebhookResponse {
    if (not DarajaLib.validateWebhookOrigin(origin)) {
      return { resultCode = 1; resultDesc = "Invalid origin" };
    };
    DarajaLib.darajaRatibaCallback(
      darajaRatibaEvents, receiptNotifications, nextReceiptId,
      subscriptions, subscriptionsByPatient, memberCredentials, patients,
      payload,
    );
  };

  /// Super-admin only: list recorded Daraja transactions, newest-first
  /// by timestamp.
  public query ({ caller }) func listDarajaTransactions() : async [MarketingTypes.DarajaTransaction] {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    DarajaLib.listDarajaTransactions(darajaTransactions);
  };

  /// Super-admin only: list all stored M-Pesa Ratiba standing orders,
  /// newest-first by lastUpdated.
  public query ({ caller }) func listStandingOrders() : async [MarketingTypes.StandingOrder] {
    if (not isSuperAdmin(caller)) Runtime.trap("Super admin only");
    DarajaLib.listStandingOrders(standingOrders);
  };

  /// Member-facing: create an M-Pesa Ratiba standing order for a weekly
  /// recurring plan. Verifies the caller is the member matching the
  /// phone in the request via patientsByPrincipal + patients before
  /// calling the Daraja Ratiba API. If the Ratiba create call fails or is
  /// declined, automatically triggers a standard Lipa Na M-Pesa Express
  /// STK push for one-time weekly access (fallback).
  public shared ({ caller }) func createStandingOrder(
    input : MarketingTypes.StandingOrderInput,
  ) : async MarketingTypes.StandingOrderResult {
    verifyMemberPhone(caller, input.phone);
    await DarajaLib.createStandingOrder(
      darajaCredentials, darajaOAuthToken, standingOrders, input, darajaHttpTransform,
    );
  };

  /// Member-facing: cancel an M-Pesa Ratiba standing order. Verifies the
  /// caller is the member matching the phone in the request via
  /// patientsByPrincipal + patients before calling the Daraja Ratiba
  /// cancel API. Returns the updated standing order record.
  public shared ({ caller }) func cancelStandingOrder(
    phone : Text,
  ) : async MarketingTypes.StandingOrderResult {
    verifyMemberPhone(caller, phone);
    await DarajaLib.cancelStandingOrder(
      darajaCredentials, darajaOAuthToken, standingOrders, phone, darajaHttpTransform,
    );
  };

  /// Member-facing: pause an M-Pesa Ratiba standing order. Verifies the
  /// caller is the member matching the phone in the request via
  /// patientsByPrincipal + patients before updating the stored standing
  /// order status to #paused (local-only state change — no Daraja API
  /// call). Returns the updated standing order record.
  public shared ({ caller }) func pauseStandingOrder(
    phone : Text,
  ) : async MarketingTypes.StandingOrderResult {
    verifyMemberPhone(caller, phone);
    DarajaLib.pauseStandingOrder(standingOrders, phone);
  };

  /// Member-facing: query the status of an M-Pesa Ratiba standing order.
  /// Verifies the caller is the member matching the phone in the request
  /// via patientsByPrincipal + patients before calling the Daraja Ratiba
  /// query API. Returns the current standing order state.
  public shared ({ caller }) func queryStandingOrderStatus(
    phone : Text,
  ) : async MarketingTypes.StandingOrderResult {
    verifyMemberPhone(caller, phone);
    await DarajaLib.queryStandingOrderStatus(
      darajaCredentials, darajaOAuthToken, standingOrders, phone, darajaHttpTransform,
    );
  };

  /// Member-facing: list the caller's in-app receipts. Verifies the
  /// caller is the member matching the supplied phone via
  /// patientsByPrincipal + patients before returning the receipts.
  /// Returns the receipts newest-first by receiptDate.
  public query ({ caller }) func listMyReceipts(
    phone : Text,
  ) : async [MarketingTypes.ReceiptNotification] {
    verifyMemberPhone(caller, phone);
    DarajaLib.listReceiptsForPhone(receiptNotifications, phone);
  };

  /// Member-facing: list the caller's real payment history from
  /// darajaTransactions, filtered by the caller's phone. Verifies the
  /// caller is the member matching the supplied phone via
  /// patientsByPrincipal + patients before returning the transactions.
  /// Returns the transactions newest-first by timestamp.
  public query ({ caller }) func listMyPaymentHistory(
    phone : Text,
  ) : async [MarketingTypes.DarajaTransaction] {
    verifyMemberPhone(caller, phone);
    DarajaLib.listDarajaTransactionsForPhone(darajaTransactions, phone);
  };

  /// Member-facing: mark one of the caller's receipts as read. Verifies
  /// the caller is the member matching the phone on the receipt via
  /// patientsByPrincipal + patients before mutating the receipt. Returns
  /// the updated receipt, or null when the receipt id does not exist or
  /// does not belong to the caller.
  public shared ({ caller }) func markMyReceiptRead(
    receiptId : Nat,
    phone : Text,
  ) : async ?MarketingTypes.ReceiptNotification {
    verifyMemberPhone(caller, phone);
    DarajaLib.markReceiptRead(receiptNotifications, receiptId, phone);
  };

  /// Verify the caller is the member matching the supplied phone. The
  /// caller's principal is resolved to a patient id via
  /// patientsByPrincipal; the patient id is then resolved to a patient
  /// record via patients, and the patient's normalized phone is compared
  /// to the normalized supplied phone. A mismatch traps with a clear
  /// message so the frontend can surface the authorization failure.
  /// Anonymous callers are rejected. This does NOT use
  /// memberCredentials.principal (that field does not exist) — the
  /// authoritative link is patientsByPrincipal -> patients.phone.
  func verifyMemberPhone(caller : Principal, phone : Text) : () {
    if (caller.isAnonymous()) {
      Runtime.trap("Sign in required");
    };
    let normalized = AuthCredentialsLib.normalizePhone(phone);
    // The caller's principal must resolve to a patient id.
    let ?patientId = patientsByPrincipal.get(caller) else {
      Runtime.trap("Caller is not a registered member");
    };
    // The patient record must exist and its normalized phone must match
    // the normalized supplied phone.
    let ?patient = patients.get(patientId) else {
      Runtime.trap("Caller is not a registered member");
    };
    let patientPhone = AuthCredentialsLib.normalizePhone(patient.phone);
    if (patientPhone != normalized) {
      Runtime.trap("Phone does not belong to caller");
    };
  };

  /// Super-admin gate. Returns true when the caller is the principal
  /// linked to the single master role selection (Antony James nationalId
  /// 22932481 via recognizeMaster + isMaster). The master role selection
  /// map holds exactly one entry on a bootstrapped canister.
  func isSuperAdmin(caller : Principal) : Bool {
    switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
  };

  /// The canister http_request transform callback for Daraja outcalls.
  /// Delegates to the caffeineai-http-outcalls helper to sanitize the
  /// response (strip headers) so the STK push / Ratiba outcall can be
  /// safely replicated. Mirrors dhaHttpTransform.
  public query func darajaHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
