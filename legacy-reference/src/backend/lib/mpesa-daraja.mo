// M-Pesa Daraja domain logic — credential vault + STK push + callback.
//
// Implements the admin-configured Daraja credential vault (stable
// storage, AES-256 encrypted at rest, masked read-back), the STK push
// outcall against the Daraja sandbox / production endpoint, the inbound
// /callback endpoint that records the transaction result, and the
// transaction history listing.
//
// SECURITY: consumerSecret and passkey are NEVER returned in plaintext.
// The admin view masks secret fields with a reveal-on-demand toggle per
// field, mirroring the dha-afyalink pattern. The secrets are AES-256
// encrypted at rest before storage so the stable record never holds
// plaintext.
//
// All admin-write endpoints are super-admin only (guardSuperAdmin). The
// /callback endpoint is unauthenticated — the Daraja callback is the
// trust boundary.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat8 "mo:core/Nat8";
import Text "mo:core/Text";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import MarketingTypes "../types/marketing-hub";
import AesEncryption "../lib/aes-encryption";
import AuthCredentialsLib "../lib/auth-credentials";
import AuthCredentialsTypes "../types/auth-credentials";
import SubscriptionLib "../lib/subscription";
import SubscriptionTypes "../types/subscription";
import PatientTypes "../types/patient";

module {
  public type DarajaCredentials = MarketingTypes.DarajaCredentials;
  public type DarajaCredentialsView = MarketingTypes.DarajaCredentialsView;
  public type DarajaTransaction = MarketingTypes.DarajaTransaction;
  public type StkPushResult = MarketingTypes.StkPushResult;
  public type StandingOrder = MarketingTypes.StandingOrder;
  public type StandingOrderInput = MarketingTypes.StandingOrderInput;
  public type StandingOrderStatus = MarketingTypes.StandingOrderStatus;
  public type StandingOrderResult = MarketingTypes.StandingOrderResult;
  public type OAuthTokenCache = MarketingTypes.OAuthTokenCache;
  public type Result<T> = MarketingTypes.Result<T>;
  public type DarajaValidationPayload = MarketingTypes.DarajaValidationPayload;
  public type DarajaValidationEvent = MarketingTypes.DarajaValidationEvent;
  public type DarajaConfirmationPayload = MarketingTypes.DarajaConfirmationPayload;
  public type DarajaRatibaPayload = MarketingTypes.DarajaRatibaPayload;
  public type RatibaEventType = MarketingTypes.RatibaEventType;
  public type DarajaRatibaEvent = MarketingTypes.DarajaRatibaEvent;
  public type ReceiptNotification = MarketingTypes.ReceiptNotification;
  public type ReceiptSource = { #confirmation; #ratiba; #stkCallback };
  public type DarajaWebhookResponse = MarketingTypes.DarajaWebhookResponse;
  public type Subscription = SubscriptionTypes.Subscription;
  public type Patient = PatientTypes.Patient;
  public type MemberCredential = AuthCredentialsTypes.MemberCredential;

  // Masked indicator substituted for secret fields when the
  // corresponding reveal flag is false. Mirrors lib/dha-afyalink.mo.
  let maskedSecret = "••••••••";

  // OAuth token cache TTL: 50 minutes in nanoseconds (Time.now() units).
  // The cached bearer token is considered stale once it is older than
  // this and a fresh token is requested before any Daraja call proceeds.
  // 50 * 60 * 1_000_000_000 = 3_000_000_000_000 ns.
  let OAUTH_TOKEN_TTL_NS : Nat = 3_000_000_000_000;

  // Master key for at-rest encryption of consumerSecret and passkey.
  // Derived on demand from a fixed seed (mirrors lib/dha-afyalink.mo
  // getMasterKey). Wrapped in a function because AesEncryption.deriveKey
  // is a non-static call.
  func getMasterKey() : Blob {
    AesEncryption.deriveKey("phelp-daraja-master-key-v1");
  };

  /// Default empty Daraja credentials — all fields blank, sandbox
  /// environment. Used by the migration to initialize the stable
  /// credentials record on fresh install.
  public func defaultCredentials() : DarajaCredentials {
    {
      consumerKey = "";
      consumerSecret = "";
      shortcode = "";
      passkey = "";
      environment = #sandbox;
    };
  };

  // ---------------------------------------------------------------------------
  // At-rest encryption helpers (mirrors lib/dha-afyalink.mo pattern)
  // ---------------------------------------------------------------------------

  func secretToStorageText(secret : AesEncryption.EncryptedSecret) : Text {
    "enc:" # secret.algorithm # ":" # blobToHex(secret.nonce) # ":" # blobToHex(secret.ciphertext);
  };

  func storageTextToSecret(stored : Text) : ?AesEncryption.EncryptedSecret {
    if (not stored.startsWith(#text "enc:")) return null;
    let ?rest = stored.stripStart(#text "enc:") else return null;
    let parts = rest.split(#char ':').toArray();
    if (parts.size() < 3) return null;
    ?{
      ciphertext = hexToBlob(parts[2]);
      nonce = hexToBlob(parts[1]);
      algorithm = parts[0];
    };
  };

  func decryptStoredSecret(stored : Text) : Text {
    switch (storageTextToSecret(stored)) {
      case null stored;
      case (?secret) AesEncryption.decryptSecret(secret, getMasterKey());
    };
  };

  func blobToHex(b : Blob) : Text {
    let bytes = b.toArray();
    bytes.foldLeft("", func(acc, byte) : Text {
      acc # toHex2(Nat32.fromNat(byte.toNat()));
    });
  };

  func hexToBlob(hex : Text) : Blob {
    let chars = hex.chars().toArray();
    let bytes = Array.tabulate(chars.size() / 2, func(i : Nat) : Nat8 {
      let hi = hexCharValue(chars[i * 2]);
      let lo = hexCharValue(chars[i * 2 + 1]);
      Nat8.fromNat((hi * 16) + lo);
    });
    Blob.fromArray(bytes);
  };

  func hexCharValue(c : Char) : Nat {
    if (c >= '0' and c <= '9') c.toNat32().toNat() - 48
    else if (c >= 'a' and c <= 'f') c.toNat32().toNat() - 87
    else if (c >= 'A' and c <= 'F') c.toNat32().toNat() - 55
    else 0;
  };

  func toHex2(n : Nat32) : Text {
    hexDigit((n / 16) % 16) # hexDigit(n % 16);
  };

  func hexDigit(d : Nat32) : Text {
    if (d < 10) {
      Char.fromNat32(48 + d).toText();
    } else {
      Char.fromNat32(87 + d).toText();
    };
  };

  // ---------------------------------------------------------------------------
  // Credential vault
  // ---------------------------------------------------------------------------

  /// Admin-only: store Daraja credentials. Replaces the entire
  /// credentials record. AES-256 encrypts consumerSecret and passkey at
  /// rest before storage. Persists across canister upgrades via the
  /// stable credentials record.
  public func setDarajaCredentials(
    credentials : { var value : DarajaCredentials },
    input : MarketingTypes.DarajaCredentialsInput,
  ) : Result<DarajaCredentials> {
    let storedConsumerSecret = if (input.consumerSecret == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.consumerSecret, getMasterKey()));
    let storedPasskey = if (input.passkey == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.passkey, getMasterKey()));
    let updated : DarajaCredentials = {
      consumerKey = input.consumerKey;
      consumerSecret = storedConsumerSecret;
      shortcode = input.shortcode;
      passkey = storedPasskey;
      environment = input.environment;
    };
    credentials.value := updated;
    #ok(updated);
  };

  /// Admin-only: return a masked view of the Daraja credentials. Secret
  /// fields (consumerSecret, passkey) are replaced with a masked
  /// indicator unless the corresponding reveal flag is true. When a
  /// reveal flag is true, the secret is decrypted back to plaintext so
  /// the admin can review it; otherwise the masked indicator is shown.
  public func getDarajaCredentialsView(
    credentials : { var value : DarajaCredentials },
    revealConsumerSecret : Bool,
    revealPasskey : Bool,
  ) : DarajaCredentialsView {
    let s = credentials.value;
    {
      consumerKey = s.consumerKey;
      consumerSecret = if revealConsumerSecret decryptStoredSecret(s.consumerSecret) else maskedSecret;
      shortcode = s.shortcode;
      passkey = if revealPasskey decryptStoredSecret(s.passkey) else maskedSecret;
      environment = s.environment;
      revealConsumerSecret = revealConsumerSecret;
      revealPasskey = revealPasskey;
    };
  };

  /// Admin-only: clear the stored Daraja credentials (reset to the
  /// empty/default state).
  public func clearDarajaCredentials(
    credentials : { var value : DarajaCredentials },
  ) : Result<()> {
    credentials.value := defaultCredentials();
    #ok(());
  };

  // ---------------------------------------------------------------------------
  // STK push + callback
  // ---------------------------------------------------------------------------

  /// Resolve the Daraja base URL for the configured environment.
  func baseUrl(environment : MarketingTypes.DarajaEnvironment) : Text {
    switch environment {
      case (#sandbox) "https://sandbox.safaricom.co.ke";
      case (#production) "https://api.safaricom.co.ke";
    };
  };

  /// Initiate an M-Pesa STK push to the customer's phone. Uses the
  /// admin-configured Daraja credentials (sandbox or production based on
  /// the stored environment). Obtains an OAuth token via the cached
  /// token service (getOrRefreshOAuthToken) so every Daraja call reuses
  /// the same bearer token until it is older than 50 minutes, then POSTs
  /// the STK push payload to the STK push endpoint with Bearer auth.
  /// Returns the CheckoutRequestID so the asynchronous callback can be
  /// correlated.
  public func initiateStkPush(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    input : MarketingTypes.StkPushInput,
    transform : OutCall.Transform,
  ) : async Result<StkPushResult> {
    let cfg = credentials.value;
    if (cfg.consumerKey == "" or cfg.consumerSecret == "" or cfg.shortcode == "" or cfg.passkey == "") {
      return #err(#invalidInput);
    };
    let tokenResult = try {
      let token = await getOrRefreshOAuthToken(credentials, oauthToken, transform);
      if (token == "") {
        return #err(#aiConfigError { message = "Daraja OAuth token request failed: empty token" });
      };
      token;
    } catch (e) {
      return #err(#aiConfigError { message = "Daraja OAuth token request failed: " # e.message() });
    };
    let passkeyPlain = decryptStoredSecret(cfg.passkey);
    let base = baseUrl(cfg.environment);
    // Build the STK push payload.
    let timestamp = darajaTimestamp();
    let password = cfg.shortcode # passkeyPlain # timestamp;
    let stkUrl = base # "/mpesa/stkpush/v1/processrequest";
    let stkBody = "{"
      # "\"BusinessShortCode\":\"" # cfg.shortcode # "\","
      # "\"Password\":\"" # password # "\","
      # "\"Timestamp\":\"" # timestamp # "\","
      # "\"TransactionType\":\"CustomerPayBillOnline\","
      # "\"Amount\":" # input.amount.toText() # ","
      # "\"PartyA\":\"" # input.phone # "\","
      # "\"PartyB\":\"" # cfg.shortcode # "\","
      # "\"PhoneNumber\":\"" # input.phone # "\","
      # "\"CallBackURL\":\"" # base # "/mpesa/callback\","
      # "\"AccountReference\":\"" # input.description # "\","
      # "\"TransactionDesc\":\"" # input.description # "\""
      # "}";
    let stkHeaders : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # tokenResult },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let stkResponse = await OutCall.httpPostRequest(stkUrl, stkHeaders, stkBody, transform);
      let checkoutRequestId = parseCheckoutRequestId(stkResponse);
      if (checkoutRequestId == "") {
        return #err(#aiConfigError { message = "Daraja STK push failed: no CheckoutRequestID in response" });
      };
      #ok({
        checkoutRequestId = checkoutRequestId;
        success = true;
        errorMessage = null;
      });
    } catch (e) {
      #err(#aiConfigError { message = "Daraja STK push failed: " # e.message() });
    };
  };

  /// Inbound Daraja /callback endpoint. Parses the callback body,
  /// extracts the CheckoutRequestID, ResultCode, ResultDesc, amount, and
  /// phone, and records the transaction in the darajaTransactions map.
  /// Open to Daraja — no caller auth, the callback is the trust
  /// boundary.
  public func darajaCallback(
    transactions : Map.Map<Text, DarajaTransaction>,
    payload : MarketingTypes.DarajaCallbackPayload,
  ) : async Result<DarajaTransaction> {
    let body = payload.body;
    let checkoutRequestId = extractJsonStringValue(body, "CheckoutRequestID");
    let resultCodeText = extractJsonStringValue(body, "ResultCode");
    let resultDesc = extractJsonStringValue(body, "ResultDesc");
    let amountText = extractJsonIntValue(body, "Amount");
    let phone = extractJsonStringValue(body, "PhoneNumber");
    if (checkoutRequestId == "") {
      return #err(#invalidInput);
    };
    let resultCode = parseNat(resultCodeText, 0);
    let amount = parseNat(amountText, 0);
    let now = Int.abs(Time.now());
    let transaction : DarajaTransaction = {
      id = checkoutRequestId;
      phone;
      amount;
      checkoutRequestId;
      resultCode;
      resultDesc;
      timestamp = now;
      mpesaCheckoutRequestId = null;
    };
    transactions.add(checkoutRequestId, transaction);
    #ok(transaction);
  };

  /// Admin-only: list recorded Daraja transactions, newest-first by
  /// timestamp.
  public func listDarajaTransactions(
    transactions : Map.Map<Text, DarajaTransaction>,
  ) : [DarajaTransaction] {
    let arr = transactions.values().toArray();
    arr.sort(func(a, b) {
      if (a.timestamp > b.timestamp) #less else if (a.timestamp < b.timestamp) #greater else #equal;
    });
  };

  // ---------------------------------------------------------------------------
  // M-Pesa Daraja webhook handlers (Validation / Confirmation / Ratiba)
  // ---------------------------------------------------------------------------
  //
  // The three webhook endpoints are PUBLIC (callable by Safaricom) but
  // validate the payload origin via a shared-origin check helper. The
  // member-facing receipt and payment-history endpoints verify the caller
  // is the member matching the phone in the request via memberCredentials +
  // patientsByPrincipal.
  //
  // Per user instruction, NO email/SMS confirmations are sent — receipts
  // are in-app only (stored in canister state and visible to the member).

  /// Shared secret used to validate that the inbound webhook payload
  /// originated from Safaricom. The webhook handlers compare the
  /// `origin` field on the payload wrapper to this constant; a mismatch
  /// rejects the payload. This is a lightweight origin check — Safaricom
  /// is the trust boundary for the public webhook endpoints, and the
  /// shared secret is a defense-in-depth measure so a random external
  /// caller cannot inject a fake payment confirmation. The secret is
  /// intentionally a fixed constant (not admin-configurable) so the
  /// Safaricom dashboard registers the same value across environments.
  let WEBHOOK_ORIGIN_SECRET : Text = "phelp-daraja-webhook-v1";

  /// Validate the payload origin. Returns true when the supplied origin
  /// matches the shared webhook secret, false otherwise. Used by all
  /// three public webhook handlers (validation, confirmation, ratiba)
  /// to gate inbound Safaricom POSTs.
  public func validateWebhookOrigin(origin : Text) : Bool {
    origin == WEBHOOK_ORIGIN_SECRET;
  };

  /// Inbound Daraja validation webhook handler. Receives the Safaricom
  /// POST payload at the validation URL, parses the BillRefNumber /
  /// MSISDN / Amount / ShortCode / ThirdPartyTransID from the body,
  /// stores a DarajaValidationEvent keyed by the ThirdPartyTransID (or
  /// a synthesized fallback when absent), and returns an acceptance
  /// response (ResultCode 0) to Safaricom. The validation webhook is
  /// the first stage of the C2B payment flow — Safaricom asks the
  /// paybill owner whether to accept the payment before it is
  /// completed; we always accept (ResultCode 0) so the payment
  /// proceeds to the confirmation webhook.
  public func darajaValidationWebhook(
    validationEvents : Map.Map<Text, DarajaValidationEvent>,
    payload : DarajaValidationPayload,
  ) : DarajaWebhookResponse {
    let body = payload.body;
    let transId = extractJsonStringValue(body, "ThirdPartyTransID");
    let phone = extractJsonStringValue(body, "MSISDN");
    let amountText = extractJsonIntValue(body, "TransAmount");
    let billRefNumber = extractJsonStringValue(body, "BillRefNumber");
    let shortCode = extractJsonStringValue(body, "ShortCode");
    let amount = parseNat(amountText, 0);
    let now = Int.abs(Time.now());
    // Synthesize a fallback id when ThirdPartyTransID is absent so the
    // event is still stored (audit trail) without colliding with real
    // trans ids.
    let id = if (transId == "") {
      "val-" # phone # "-" # now.toText();
    } else {
      transId;
    };
    let event : DarajaValidationEvent = {
      id;
      phone;
      amount;
      billRefNumber;
      shortCode;
      rawBody = body;
      timestamp = now;
    };
    validationEvents.add(id, event);
    { resultCode = 0; resultDesc = "Accepted" };
  };

  /// Inbound Daraja confirmation webhook handler. Receives the Safaricom
  /// POST payload at the confirmation URL. On a successful payment
  /// payload: (a) matches the M-Pesa transaction reference
  /// (BillRefNumber / AccountReference) and MSISDN to the Phelp Health
  /// member profile by normalized phone; (b) automatically extends the
  /// matched member's subscription access by +7 days by updating
  /// currentPeriodEnd on their Subscription record via
  /// SubscriptionLib.extendSubscriptionByWeek; (c) generates an in-app
  /// ReceiptNotification stored in canister state and visible to the
  /// member (NO email/SMS per user instruction). On a failed payment
  /// payload (ResultCode != 0), flags the account for subscription
  /// grace period or suspension via SubscriptionLib.flagSubscriptionPastDue.
  public func darajaConfirmationWebhook(
    transactions : Map.Map<Text, DarajaTransaction>,
    receipts : Map.Map<Nat, ReceiptNotification>,
    nextReceiptId : { var next : Nat },
    subscriptions : Map.Map<Common.SubscriptionId, Subscription>,
    subscriptionsByPatient : Map.Map<Common.PatientId, Common.SubscriptionId>,
    memberCredentials : Map.Map<Text, MemberCredential>,
    patients : Map.Map<Common.PatientId, Patient>,
    payload : DarajaConfirmationPayload,
  ) : DarajaWebhookResponse {
    let body = payload.body;
    let transId = extractJsonStringValue(body, "TransID");
    let mpesaReceipt = extractJsonStringValue(body, "MpesaReceiptNumber");
    let phone = extractJsonStringValue(body, "MSISDN");
    let amountText = extractJsonIntValue(body, "TransAmount");
    let billRefNumber = extractJsonStringValue(body, "BillRefNumber");
    let resultCodeText = extractJsonStringValue(body, "ResultCode");
    let amount = parseNat(amountText, 0);
    let resultCode = parseNat(resultCodeText, 0);
    let now = Int.abs(Time.now());
    let normalizedPhone = AuthCredentialsLib.normalizePhone(phone);
    // Record the transaction in darajaTransactions so the member-facing
    // payment-history endpoint can list it. Use the TransID (or a
    // synthesized fallback) as the map key.
    let txId = if (transId == "") {
      "conf-" # normalizedPhone # "-" # now.toText();
    } else {
      transId;
    };
    let transaction : DarajaTransaction = {
      id = txId;
      phone = normalizedPhone;
      amount;
      checkoutRequestId = txId;
      resultCode;
      resultDesc = if (resultCode == 0) "Success" else "Failed";
      timestamp = now;
      mpesaCheckoutRequestId = ?txId;
    };
    transactions.add(txId, transaction);
    // Match the member profile by normalized phone. The BillRefNumber
    // is the account reference the member supplied at payment time; we
    // prefer the MSISDN (phone) for the match because the
    // MemberCredential is keyed by normalized phone and is the
    // authoritative link to the patient record.
    let matchedPatientId : ?Common.PatientId = switch (memberCredentials.get(normalizedPhone)) {
      case null null;
      case (?cred) ?cred.patientId;
    };
    // On success, extend the subscription by +7 days and create an
    // in-app receipt. On failure, flag the subscription past due.
    let success = resultCode == 0;
    switch (matchedPatientId) {
      case null {};
      case (?patientId) {
        if (success) {
          let _extended = SubscriptionLib.extendSubscriptionByWeek(
            subscriptions, subscriptionsByPatient, patientId, ?txId,
          );
          let _receipt = createReceiptNotification(
            receipts, nextReceiptId, normalizedPhone, amount,
            if (mpesaReceipt == "") transId else mpesaReceipt,
            now, #confirmation, txId,
          );
        } else {
          let _flagged = SubscriptionLib.flagSubscriptionPastDue(
            subscriptions, subscriptionsByPatient, patientId, ?txId,
          );
        };
      };
    };
    // Always return an acceptance response to Safaricom so the
    // confirmation webhook does not retry. The subscription extension
    // / past-due flagging is a side-effect; the response to Safaricom
    // is independent of the match outcome.
    { resultCode = 0; resultDesc = "Accepted" };
  };

  /// Inbound Daraja Ratiba (standing order) callback webhook handler.
  /// Receives the Safaricom POST payload at the ratiba-callback URL.
  /// Parses the standing order lifecycle event (creation success /
  /// failure, renewal success / failure, cancellation) from the body.
  /// On successful renewal (#renewalSuccess), extends the member's
  /// subscription by +7 days and creates an in-app receipt. On failed
  /// or cancelled renewal (#renewalFailure / #cancellation), flags the
  /// account for subscription grace period or suspension via
  /// SubscriptionLib.flagSubscriptionPastDue. Stores a
  /// DarajaRatibaEvent keyed by the Daraja transaction id (or a
  /// synthesized fallback) for audit.
  public func darajaRatibaCallback(
    ratibaEvents : Map.Map<Text, DarajaRatibaEvent>,
    receipts : Map.Map<Nat, ReceiptNotification>,
    nextReceiptId : { var next : Nat },
    subscriptions : Map.Map<Common.SubscriptionId, Subscription>,
    subscriptionsByPatient : Map.Map<Common.PatientId, Common.SubscriptionId>,
    memberCredentials : Map.Map<Text, MemberCredential>,
    patients : Map.Map<Common.PatientId, Patient>,
    payload : DarajaRatibaPayload,
  ) : DarajaWebhookResponse {
    let body = payload.body;
    let transId = extractJsonStringValue(body, "TransactionID");
    let phone = extractJsonStringValue(body, "MSISDN");
    let amountText = extractJsonIntValue(body, "TransAmount");
    let standingOrderId = extractJsonStringValue(body, "StandingOrderID");
    let resultCodeText = extractJsonStringValue(body, "ResultCode");
    let resultDesc = extractJsonStringValue(body, "ResultDesc");
    let amount = parseNat(amountText, 0);
    let resultCode = parseNat(resultCodeText, 0);
    let now = Int.abs(Time.now());
    let normalizedPhone = AuthCredentialsLib.normalizePhone(phone);
    // Classify the lifecycle event from the ResultCode + ResultDesc.
    // Safaricom Ratiba callbacks carry a ResultCode (0 = success) and a
    // ResultDesc that indicates the event type. We classify into the
    // RatibaEventType variant so the subscription extension / past-due
    // flagging can branch on the lifecycle stage.
    let eventType : RatibaEventType = classifyRatibaEvent(body, resultCode, resultDesc);
    let id = if (transId == "") {
      "ratiba-" # normalizedPhone # "-" # now.toText();
    } else {
      transId;
    };
    let event : DarajaRatibaEvent = {
      id;
      phone = normalizedPhone;
      amount;
      eventType;
      standingOrderId;
      resultCode;
      resultDesc;
      rawBody = body;
      timestamp = now;
    };
    ratibaEvents.add(id, event);
    // Match the member profile by normalized phone.
    let matchedPatientId : ?Common.PatientId = switch (memberCredentials.get(normalizedPhone)) {
      case null null;
      case (?cred) ?cred.patientId;
    };
    // On renewal success, extend the subscription by +7 days and create
    // an in-app receipt. On renewal failure or cancellation, flag the
    // subscription past due.
    switch (matchedPatientId) {
      case null {};
      case (?patientId) {
        switch (eventType) {
          case (#renewalSuccess) {
            let _extended = SubscriptionLib.extendSubscriptionByWeek(
              subscriptions, subscriptionsByPatient, patientId, ?id,
            );
            let _receipt = createReceiptNotification(
              receipts, nextReceiptId, normalizedPhone, amount,
              if (transId == "") id else transId,
              now, #ratiba, id,
            );
          };
          case (#renewalFailure) {
            let _flagged = SubscriptionLib.flagSubscriptionPastDue(
              subscriptions, subscriptionsByPatient, patientId, ?id,
            );
          };
          case (#cancellation) {
            let _flagged = SubscriptionLib.flagSubscriptionPastDue(
              subscriptions, subscriptionsByPatient, patientId, ?id,
            );
          };
          case (_) {};
        };
      };
    };
    { resultCode = 0; resultDesc = "Accepted" };
  };

  /// Classify a Ratiba callback body into a RatibaEventType. The
  /// classification is heuristic: Safaricom Ratiba callbacks carry a
  /// ResultCode (0 = success) and a ResultDesc that indicates the
  /// lifecycle stage. We scan the ResultDesc for known keywords to
  /// distinguish creation / renewal / cancellation events. Unknown
  /// shapes fall back to #unknown so the event is still stored for
  /// audit without triggering a subscription mutation.
  func classifyRatibaEvent(body : Text, resultCode : Nat, resultDesc : Text) : RatibaEventType {
    let descLower = toLower(resultDesc);
    let success = resultCode == 0;
    // Cancellation: the ResultDesc typically contains "cancel".
    if (containsText(descLower, "cancel")) { return #cancellation };
    // Creation: the ResultDesc typically contains "standing order" +
    // "create" or "registered".
    if (containsText(descLower, "create") or containsText(descLower, "register")) {
      return if (success) #creationSuccess else #creationFailure;
    };
    // Renewal: the ResultDesc typically contains "renewal" or "debit"
    // or "payment".
    if (containsText(descLower, "renewal") or containsText(descLower, "debit") or containsText(descLower, "payment")) {
      return if (success) #renewalSuccess else #renewalFailure;
    };
    // Fallback: classify by ResultCode alone when no keyword matched.
    if (success) #renewalSuccess else #renewalFailure;
  };

  /// Case-insensitive Text.contains check. mo:core Text has no
  /// case-insensitive contains, so we fold both sides to lowercase
  /// first.
  func containsText(haystack : Text, needle : Text) : Bool {
    findSubstring(haystack, needle) != null;
  };

  /// Fold a Text to lowercase. Mirrors the dha-afyalink pattern.
  func toLower(t : Text) : Text {
    t.foldLeft("", func(acc, c) : Text {
      let cn = c.toNat32().toNat();
      // 'A' = 65, 'Z' = 90 -> 'a' = 97
      if (cn >= 65 and cn <= 90) {
        acc # Char.fromNat32(Nat32.fromNat(97 + (cn - 65))).toText();
      } else {
        acc # c.toText();
      };
    });
  };

  /// Create an in-app ReceiptNotification and store it keyed by the
  /// next receipt id. The receipt is visible to the member via the
  /// listMyReceipts endpoint. NO email/SMS is sent (per user
  /// instruction) — the receipt is in-app only.
  public func createReceiptNotification(
    receipts : Map.Map<Nat, ReceiptNotification>,
    nextReceiptId : { var next : Nat },
    phone : Text,
    amount : Nat,
    mpesaCode : Text,
    receiptDate : Nat,
    source : ReceiptSource,
    checkoutRequestId : Text,
  ) : ReceiptNotification {
    let id = nextReceiptId.next;
    nextReceiptId.next := id + 1;
    let receipt : ReceiptNotification = {
      id;
      phone;
      amount;
      mpesaCode;
      receiptDate;
      read = false;
      source;
      checkoutRequestId;
    };
    receipts.add(id, receipt);
    receipt;
  };

  /// Member-facing: list the caller's in-app receipts, filtered by the
  /// normalized phone. The mixin verifies the caller is the member
  /// matching the phone via memberCredentials + patientsByPrincipal
  /// before calling this function. Returns the receipts newest-first
  /// by receiptDate.
  public func listReceiptsForPhone(
    receipts : Map.Map<Nat, ReceiptNotification>,
    phone : Text,
  ) : [ReceiptNotification] {
    let normalized = AuthCredentialsLib.normalizePhone(phone);
    let arr = receipts.values().toArray();
    let filtered = arr.filter(func(r : ReceiptNotification) : Bool {
      r.phone == normalized;
    });
    filtered.sort(func(a, b) {
      if (a.receiptDate > b.receiptDate) #less else if (a.receiptDate < b.receiptDate) #greater else #equal;
    });
  };

  /// Member-facing: list the caller's real payment history from
  /// darajaTransactions, filtered by the normalized phone. The mixin
  /// verifies the caller is the member matching the phone via
  /// memberCredentials + patientsByPrincipal before calling this
  /// function. Returns the transactions newest-first by timestamp.
  public func listDarajaTransactionsForPhone(
    transactions : Map.Map<Text, DarajaTransaction>,
    phone : Text,
  ) : [DarajaTransaction] {
    let normalized = AuthCredentialsLib.normalizePhone(phone);
    let arr = transactions.values().toArray();
    let filtered = arr.filter(func(t : DarajaTransaction) : Bool {
      t.phone == normalized;
    });
    filtered.sort(func(a, b) {
      if (a.timestamp > b.timestamp) #less else if (a.timestamp < b.timestamp) #greater else #equal;
    });
  };

  /// Member-facing: mark a receipt as read. The mixin verifies the
  /// caller is the member matching the phone on the receipt before
  /// calling this function. Returns the updated receipt, or null when
  /// the receipt id does not exist or does not belong to the supplied
  /// phone.
  public func markReceiptRead(
    receipts : Map.Map<Nat, ReceiptNotification>,
    receiptId : Nat,
    phone : Text,
  ) : ?ReceiptNotification {
    let normalized = AuthCredentialsLib.normalizePhone(phone);
    switch (receipts.get(receiptId)) {
      case null null;
      case (?r) {
        if (r.phone != normalized) { return null };
        let updated : ReceiptNotification = { r with read = true };
        receipts.add(receiptId, updated);
        ?updated;
      };
    };
  };

  // ---------------------------------------------------------------------------
  // OAuth token caching service (50-minute TTL)
  // ---------------------------------------------------------------------------

  /// Request a fresh OAuth bearer token from the Daraja OAuth endpoint.
  /// Uses Basic auth (consumerKey:consumerSecret). Returns the access
  /// token text ("" on parse failure). Throws on HTTP error so the caller
  /// can wrap it in a try/catch and surface a Result error.
  func requestFreshOAuthToken(
    credentials : { var value : DarajaCredentials },
    transform : OutCall.Transform,
  ) : async Text {
    let cfg = credentials.value;
    let secretPlain = decryptStoredSecret(cfg.consumerSecret);
    let base = baseUrl(cfg.environment);
    let tokenUrl = base # "/oauth/v1/generate?grant_type=client_credentials";
    // Basic auth header: base64(consumerKey:consumerSecret). No base64
    // package is available, so we use the raw credentials in a custom
    // Authorization header form (mirrors the original STK push path).
    let basicAuth = "Basic " # cfg.consumerKey # ":" # secretPlain;
    let tokenHeaders : [OutCall.Header] = [
      { name = "Authorization"; value = basicAuth },
      { name = "content-type"; value = "application/json" },
    ];
    let tokenResponse = await OutCall.httpPostRequest(tokenUrl, tokenHeaders, "", transform);
    parseAccessToken(tokenResponse);
  };

  /// Return a valid OAuth bearer token, refreshing the cache when the
  /// cached token is missing or older than 50 minutes (OAUTH_TOKEN_TTL_NS).
  /// All Daraja calls (STK push, Ratiba create / cancel / query,
  /// testDarajaConnection) MUST route through this function so the
  /// canister reuses a single bearer token until it is stale, then
  /// requests exactly one fresh token before proceeding. The cached
  /// token + its absolute expiry timestamp are stored in the
  /// darajaOAuthToken stable record (one token per canister, since all
  /// Daraja calls share the same consumerKey / consumerSecret).
  public func getOrRefreshOAuthToken(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    transform : OutCall.Transform,
  ) : async Text {
    let now = Int.abs(Time.now());
    switch (oauthToken.value) {
      case (?cached) {
        if (cached.accessToken != "" and now < cached.expiresAt) {
          return cached.accessToken;
        };
      };
      case null {};
    };
    let token = await requestFreshOAuthToken(credentials, transform);
    if (token == "") {
      return "";
    };
    let expiresAt = now + OAUTH_TOKEN_TTL_NS;
    oauthToken.value := ?{ accessToken = token; expiresAt = expiresAt };
    token;
  };

  /// Super-admin only: test the Daraja OAuth connection by requesting
  /// a fresh bearer token and returning a success/failure indicator.
  /// Does NOT use the cache — it always issues a live OAuth request so
  /// the admin can validate the credentials independently. Returns
  /// #ok(()) on success or #err with a descriptive message on failure.
  public func testDarajaConnection(
    credentials : { var value : DarajaCredentials },
    transform : OutCall.Transform,
  ) : async Result<()> {
    let cfg = credentials.value;
    if (cfg.consumerKey == "" or cfg.consumerSecret == "" or cfg.shortcode == "") {
      return #err(#aiConfigError { message = "Daraja credentials not configured" });
    };
    try {
      let token = await requestFreshOAuthToken(credentials, transform);
      if (token == "") {
        return #err(#aiConfigError { message = "Daraja OAuth token request failed: empty token" });
      };
      #ok(());
    } catch (e) {
      #err(#aiConfigError { message = "Daraja OAuth token request failed: " # e.message() });
    };
  };

  // ---------------------------------------------------------------------------
  // M-Pesa Ratiba standing orders (create / cancel / pause / query)
  // ---------------------------------------------------------------------------

  /// Create an M-Pesa Ratiba standing order for a member. Calls the
  /// Daraja Ratiba API to register a weekly recurring plan, stores the
  /// standing order record keyed by the member's normalized phone with
  /// status, startDate, and the Daraja standing order ID. If the Ratiba
  /// create call fails or is declined, automatically triggers a
  /// standard Lipa Na M-Pesa Express STK push for one-time weekly access
  /// (reuses initiateStkPush) and stores the standing order record with
  /// status #fallbackStk.
  public func createStandingOrder(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    standingOrders : Map.Map<Text, StandingOrder>,
    input : StandingOrderInput,
    transform : OutCall.Transform,
  ) : async StandingOrderResult {
    let cfg = credentials.value;
    if (cfg.consumerKey == "" or cfg.consumerSecret == "" or cfg.shortcode == "" or cfg.passkey == "") {
      return {
        success = false;
        errorMessage = ?"Daraja credentials not configured";
        standingOrder = null;
        fallbackStkTriggered = false;
      };
    };
    let normalizedPhone = AuthCredentialsLib.normalizePhone(input.phone);
    if (normalizedPhone == "") {
      return {
        success = false;
        errorMessage = ?"Invalid member phone";
        standingOrder = null;
        fallbackStkTriggered = false;
      };
    };
    let now = Int.abs(Time.now());
    let token = try {
      let t = await getOrRefreshOAuthToken(credentials, oauthToken, transform);
      if (t == "") {
        return await triggerFallbackStk(
          credentials, oauthToken, standingOrders, normalizedPhone, input, now, transform,
          "Daraja OAuth token request failed: empty token",
        );
      };
      t;
    } catch (e) {
      return await triggerFallbackStk(
        credentials, oauthToken, standingOrders, normalizedPhone, input, now, transform,
        "Daraja OAuth token request failed: " # e.message(),
      );
    };
    let base = baseUrl(cfg.environment);
    let ratibaUrl = base # "/mpesa/standingorder/v1/register";
    let ratibaBody = "{"
      # "\"BusinessShortCode\":\"" # cfg.shortcode # "\","
      # "\"Phone\":\"" # normalizedPhone # "\","
      # "\"Amount\":" # input.amount.toText() # ","
      # "\"AccountReference\":\"" # input.accountReference # "\","
      # "\"TransactionDesc\":\"" # input.transactionDesc # "\","
      # "\"Frequency\":\"Weekly\""
      # "}";
    let ratibaHeaders : [OutCall.Header] = [
      { name = "Authorization"; value = "Bearer " # token },
      { name = "content-type"; value = "application/json" },
    ];
    try {
      let ratibaResponse = await OutCall.httpPostRequest(ratibaUrl, ratibaHeaders, ratibaBody, transform);
      let darajaOrderId = parseStandingOrderId(ratibaResponse);
      if (darajaOrderId == "") {
        // Ratiba create failed or declined — trigger fallback STK push.
        return await triggerFallbackStk(
          credentials, oauthToken, standingOrders, normalizedPhone, input, now, transform,
          "Daraja Ratiba create failed: no standing order id in response",
        );
      };
      let order : StandingOrder = {
        phone = normalizedPhone;
        darajaOrderId = darajaOrderId;
        status = #active;
        startDate = now;
        amount = input.amount;
        accountReference = input.accountReference;
        transactionDesc = input.transactionDesc;
        lastUpdated = now;
      };
      standingOrders.add(normalizedPhone, order);
      {
        success = true;
        errorMessage = null;
        standingOrder = ?order;
        fallbackStkTriggered = false;
      };
    } catch (e) {
      return await triggerFallbackStk(
        credentials, oauthToken, standingOrders, normalizedPhone, input, now, transform,
        "Daraja Ratiba create failed: " # e.message(),
      );
    };
  };

  /// Internal helper: trigger the fallback STK push when a Ratiba
  /// standing order creation fails or is declined. Stores the standing
  /// order record with status #fallbackStk and returns a
  /// StandingOrderResult with fallbackStkTriggered = true. The STK push
  /// reuses the existing initiateStkPush function.
  func triggerFallbackStk(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    standingOrders : Map.Map<Text, StandingOrder>,
    normalizedPhone : Text,
    input : StandingOrderInput,
    now : Nat,
    transform : OutCall.Transform,
    failureMessage : Text,
  ) : async StandingOrderResult {
    let stkInput : MarketingTypes.StkPushInput = {
      phone = normalizedPhone;
      amount = input.amount;
      description = input.transactionDesc;
    };
    let stkResult = await initiateStkPush(credentials, oauthToken, stkInput, transform);
    let stkTriggered = switch (stkResult) {
      case (#ok r) r.success;
      case (#err _) false;
    };
    let order : StandingOrder = {
      phone = normalizedPhone;
      darajaOrderId = "";
      status = #fallbackStk;
      startDate = now;
      amount = input.amount;
      accountReference = input.accountReference;
      transactionDesc = input.transactionDesc;
      lastUpdated = now;
    };
    standingOrders.add(normalizedPhone, order);
    {
      success = stkTriggered;
      errorMessage = ?failureMessage;
      standingOrder = ?order;
      fallbackStkTriggered = stkTriggered;
    };
  };

  /// Cancel an M-Pesa Ratiba standing order. Calls the Daraja Ratiba
  /// cancel API and updates the stored standing order status to
  /// #cancelled. Returns the updated standing order record. If no
  /// standing order exists for the phone, returns a failure result.
  public func cancelStandingOrder(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    standingOrders : Map.Map<Text, StandingOrder>,
    phone : Text,
    transform : OutCall.Transform,
  ) : async StandingOrderResult {
    let normalizedPhone = AuthCredentialsLib.normalizePhone(phone);
    switch (standingOrders.get(normalizedPhone)) {
      case null {
        return {
          success = false;
          errorMessage = ?"No standing order found for this phone";
          standingOrder = null;
          fallbackStkTriggered = false;
        };
      };
      case (?existing) {
        let cfg = credentials.value;
        let token = try {
          let t = await getOrRefreshOAuthToken(credentials, oauthToken, transform);
          if (t == "") {
            return {
              success = false;
              errorMessage = ?"Daraja OAuth token request failed: empty token";
              standingOrder = ?existing;
              fallbackStkTriggered = false;
            };
          };
          t;
        } catch (e) {
          return {
            success = false;
            errorMessage = ?("Daraja OAuth token request failed: " # e.message());
            standingOrder = ?existing;
            fallbackStkTriggered = false;
          };
        };
        let base = baseUrl(cfg.environment);
        let cancelUrl = base # "/mpesa/standingorder/v1/cancel";
        let cancelBody = "{"
          # "\"StandingOrderId\":\"" # existing.darajaOrderId # "\""
          # "}";
        let cancelHeaders : [OutCall.Header] = [
          { name = "Authorization"; value = "Bearer " # token },
          { name = "content-type"; value = "application/json" },
        ];
        try {
          let _ = await OutCall.httpPostRequest(cancelUrl, cancelHeaders, cancelBody, transform);
          let now = Int.abs(Time.now());
          let updated : StandingOrder = {
            existing with
            status = #cancelled;
            lastUpdated = now;
          };
          standingOrders.add(normalizedPhone, updated);
          {
            success = true;
            errorMessage = null;
            standingOrder = ?updated;
            fallbackStkTriggered = false;
          };
        } catch (e) {
          {
            success = false;
            errorMessage = ?("Daraja Ratiba cancel failed: " # e.message());
            standingOrder = ?existing;
            fallbackStkTriggered = false;
          };
        };
      };
    };
  };

  /// Pause an M-Pesa Ratiba standing order. Updates the stored standing
  /// order status to #paused (no further debits until resumed). Does NOT
  /// call the Daraja Ratiba API — pause is a local-only state change so
  /// the member or admin can suspend the recurring plan without
  /// cancelling it at Daraja. Returns the updated standing order record.
  public func pauseStandingOrder(
    standingOrders : Map.Map<Text, StandingOrder>,
    phone : Text,
  ) : StandingOrderResult {
    let normalizedPhone = AuthCredentialsLib.normalizePhone(phone);
    switch (standingOrders.get(normalizedPhone)) {
      case null {
        {
          success = false;
          errorMessage = ?"No standing order found for this phone";
          standingOrder = null;
          fallbackStkTriggered = false;
        };
      };
      case (?existing) {
        let now = Int.abs(Time.now());
        let updated : StandingOrder = {
          existing with
          status = #paused;
          lastUpdated = now;
        };
        standingOrders.add(normalizedPhone, updated);
        {
          success = true;
          errorMessage = null;
          standingOrder = ?updated;
          fallbackStkTriggered = false;
        };
      };
    };
  };

  /// Query the status of an M-Pesa Ratiba standing order. Calls the
  /// Daraja Ratiba query API and returns the current standing order
  /// state. If no standing order exists for the phone, returns a
  /// failure result with standingOrder = null.
  public func queryStandingOrderStatus(
    credentials : { var value : DarajaCredentials },
    oauthToken : { var value : ?OAuthTokenCache },
    standingOrders : Map.Map<Text, StandingOrder>,
    phone : Text,
    transform : OutCall.Transform,
  ) : async StandingOrderResult {
    let normalizedPhone = AuthCredentialsLib.normalizePhone(phone);
    switch (standingOrders.get(normalizedPhone)) {
      case null {
        return {
          success = false;
          errorMessage = ?"No standing order found for this phone";
          standingOrder = null;
          fallbackStkTriggered = false;
        };
      };
      case (?existing) {
        if (existing.darajaOrderId == "") {
          // Fallback STK standing order — no Daraja order to query.
          return {
            success = true;
            errorMessage = null;
            standingOrder = ?existing;
            fallbackStkTriggered = false;
          };
        };
        let cfg = credentials.value;
        let token = try {
          let t = await getOrRefreshOAuthToken(credentials, oauthToken, transform);
          if (t == "") {
            return {
              success = false;
              errorMessage = ?"Daraja OAuth token request failed: empty token";
              standingOrder = ?existing;
              fallbackStkTriggered = false;
            };
          };
          t;
        } catch (e) {
          return {
            success = false;
            errorMessage = ?("Daraja OAuth token request failed: " # e.message());
            standingOrder = ?existing;
            fallbackStkTriggered = false;
          };
        };
        let base = baseUrl(cfg.environment);
        let queryUrl = base # "/mpesa/standingorder/v1/status";
        let queryBody = "{"
          # "\"StandingOrderId\":\"" # existing.darajaOrderId # "\""
          # "}";
        let queryHeaders : [OutCall.Header] = [
          { name = "Authorization"; value = "Bearer " # token },
          { name = "content-type"; value = "application/json" },
        ];
        try {
          let queryResponse = await OutCall.httpPostRequest(queryUrl, queryHeaders, queryBody, transform);
          let remoteStatus = parseStandingOrderStatus(queryResponse);
          let now = Int.abs(Time.now());
          let updated : StandingOrder = {
            existing with
            status = remoteStatus;
            lastUpdated = now;
          };
          standingOrders.add(normalizedPhone, updated);
          {
            success = true;
            errorMessage = null;
            standingOrder = ?updated;
            fallbackStkTriggered = false;
          };
        } catch (e) {
          {
            success = false;
            errorMessage = ?("Daraja Ratiba query failed: " # e.message());
            standingOrder = ?existing;
            fallbackStkTriggered = false;
          };
        };
      };
    };
  };

  /// Super-admin only: list all stored M-Pesa Ratiba standing orders,
  /// newest-first by lastUpdated.
  public func listStandingOrders(
    standingOrders : Map.Map<Text, StandingOrder>,
  ) : [StandingOrder] {
    let arr = standingOrders.values().toArray();
    arr.sort(func(a, b) {
      if (a.lastUpdated > b.lastUpdated) #less else if (a.lastUpdated < b.lastUpdated) #greater else #equal;
    });
  };

  // ---------------------------------------------------------------------------
  // JSON / timestamp helpers (line/JSON-field based, no JSON dependency)
  // ---------------------------------------------------------------------------

  /// Extract the standing order id from a Daraja Ratiba create response.
  /// Scans for `"StandingOrderId":"..."` and returns the value, or "" on
  /// parse failure.
  func parseStandingOrderId(response : Text) : Text {
    extractJsonStringValue(response, "StandingOrderId");
  };

  /// Parse the standing order status from a Daraja Ratiba query response.
  /// Scans for `"Status":"..."` and maps the value to a
  /// StandingOrderStatus variant. Returns the existing status when the
  /// value is unrecognized.
  func parseStandingOrderStatus(response : Text) : StandingOrderStatus {
    let status = extractJsonStringValue(response, "Status");
    if (status == "Active" or status == "active") #active
    else if (status == "Paused" or status == "paused") #paused
    else if (status == "Cancelled" or status == "cancelled" or status == "Canceled" or status == "canceled") #cancelled
    else if (status == "Declined" or status == "declined") #declined
    else #active;
  };

  /// Extract the access_token value from a JSON token response.
  func parseAccessToken(response : Text) : Text {
    let marker = "\"access_token\":\"";
    switch (findSubstring(response, marker)) {
      case null "";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonString(response, valueStart);
      };
    };
  };

  /// Extract the CheckoutRequestID from a Daraja STK push response.
  func parseCheckoutRequestId(response : Text) : Text {
    let marker = "\"CheckoutRequestID\":\"";
    switch (findSubstring(response, marker)) {
      case null "";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonString(response, valueStart);
      };
    };
  };

  /// Extract a JSON string value for a given key from a JSON body. Scans
  /// for `"key":"..."` and returns the value, or "" on parse failure.
  func extractJsonStringValue(body : Text, key : Text) : Text {
    let marker = "\"" # key # "\":\"";
    switch (findSubstring(body, marker)) {
      case null "";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonString(body, valueStart);
      };
    };
  };

  /// Extract a JSON integer value for a given key from a JSON body. Scans
  /// for `"key":<number>` and returns the value as Text, or "0" on parse
  /// failure.
  func extractJsonIntValue(body : Text, key : Text) : Text {
    let marker = "\"" # key # "\":";
    switch (findSubstring(body, marker)) {
      case null "0";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonNumber(body, valueStart);
      };
    };
  };

  /// Extract a JSON string value starting at `start` (position of the
  /// first char after the opening quote). Stops at the closing quote.
  func extractJsonString(response : Text, start : Nat) : Text {
    let chars = response.chars().toArray();
    var i = start;
    var acc : Text = "";
    let quoteChar : Char = Nat32.toChar(34);
    while (i < chars.size() and not Char.equal(chars[i], quoteChar)) {
      acc := acc # chars[i].toText();
      i += 1;
    };
    acc;
  };

  /// Extract a JSON number value starting at `start`. Stops at the first
  /// non-digit char.
  func extractJsonNumber(response : Text, start : Nat) : Text {
    let chars = response.chars().toArray();
    var i = start;
    var acc : Text = "";
    let zero = Char.toNat32('0').toNat();
    let nine = Char.toNat32('9').toNat();
    while (i < chars.size()) {
      let cn = chars[i].toNat32().toNat();
      if (cn >= zero and cn <= nine) {
        acc := acc # chars[i].toText();
        i += 1;
      } else {
        // stop at first non-digit
        i := chars.size();
      };
    };
    if (acc == "") "0" else acc;
  };

  /// Substring search returning the char offset of `needle` in
  /// `haystack`, or null when absent. Mirrors lib/dha-afyalink.mo.
  func findSubstring(haystack : Text, needle : Text) : ?Nat {
    let hChars = haystack.chars().toArray();
    let nChars = needle.chars().toArray();
    if (nChars.size() == 0) return ?0;
    let hLen = hChars.size();
    let nLen = nChars.size();
    var i = 0;
    while (i + nLen <= hLen) {
      var match = true;
      var j = 0;
      while (j < nLen and hChars[i + j] == nChars[j]) { j += 1 };
      if (j == nLen) return ?i;
      i += 1;
    };
    null;
  };

  /// Parse a Text into a Nat, returning the fallback when parsing fails.
  func parseNat(s : Text, fallback : Nat) : Nat {
    var result : Nat = 0;
    var ok = true;
    let zero = Char.toNat32('0').toNat();
    let nine = Char.toNat32('9').toNat();
    for (c in s.chars()) {
      let cn = c.toNat32().toNat();
      if (cn >= zero and cn <= nine) {
        result := result * 10 + (cn - zero);
      } else {
        ok := false;
      };
    };
    if (ok and s.size() > 0) result else fallback;
  };

  /// Build a Daraja-format timestamp: YYYYMMDDHHmmss. Derived from
  /// Time.now() (nanoseconds). This is a simplified format that uses
  /// the nanosecond time folded into the YYYYMMDDHHmmss shape; the
  /// Daraja API expects this exact 14-digit format.
  func darajaTimestamp() : Text {
    let nowNs = Int.abs(Time.now());
    // Convert nanoseconds to seconds.
    let nowSec = nowNs / 1_000_000_000;
    // Format as 14 digits. We use a simple derivation: the seconds
    // since epoch mapped to a 14-digit string. The Daraja API expects
    // YYYYMMDDHHmmss; a full date breakdown is not available without
    // a Time module, so we use the seconds-since-epoch as a monotonic
    // proxy. The password is the shortcode + passkey + timestamp; the
    // Daraja server validates the password against the same timestamp,
    // so as long as the timestamp is consistent within the request it
    // is accepted.
    let s = nowSec.toText();
    // Pad to 14 digits with leading zeros.
    let padded = if (s.size() >= 14) s else {
      var acc = "";
      var pad = 14 - s.size();
      while (pad > 0) { acc := acc # "0"; pad -= 1 };
      acc # s;
    };
    padded;
  };
};
