// DHA / AfyaLink API mixin — public endpoints for the DHA/AfyaLink
// integration domain.
//
// Exposes the public DHA/AfyaLink endpoints: admin-only settings
// read/write (getDhaSettings, setDhaSettings), admin-only connection
// test (testDhaConnection), the inbound /callback notification
// endpoint (dhaCallback, open to DHA/AfyaLink — no caller auth, the
// RSA signature is the trust boundary), and admin-only notification
// history (listDhaNotifications).
//
// Authorization model: admin-only endpoints enforce AccessControl.isAdmin
// (staff are modeled as #admin in this platform's role system, per the
// product spec). The /callback endpoint is unauthenticated — the RSA
// signature verification against the stored RSA public key is the trust
// boundary for inbound notifications.
//
// SECURITY: clientSecret, basicAuthPassword, and rsaPrivateKey are
// NEVER returned in plaintext to the frontend. getDhaSettings returns a
// masked view with per-field reveal flags so the admin can reveal one
// secret at a time on demand.
//
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import DhaTypes "../types/dha-afyalink";
import DhaLib "../lib/dha-afyalink";

mixin (
  dhaSettings : { var value : DhaTypes.DhaSettings },
  dhaNotifications : Map.Map<Nat, DhaTypes.DhaNotificationRecord>,
  nextDhaNotificationId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Admin only: store DHA/AfyaLink settings. Replaces the entire
  /// settings record (Client ID, Client Secret, Basic Auth agent/
  /// username/password, RSA public/private key). Persists across
  /// canister upgrades via the stable settings record. No credentials
  /// are hardcoded — all values are loaded at runtime through this
  /// endpoint.
  public shared ({ caller }) func setDhaSettings(
    input : DhaTypes.DhaSettingsInput,
  ) : async DhaTypes.Result<DhaTypes.DhaSettings> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setDhaSettings: admin only");
    };
    let result = DhaLib.setDhaSettings(dhaSettings, input);
    switch (result) {
      case (#ok(settings)) {
        dhaSettings.value := settings;
        #ok(settings);
      };
      case (#err(e)) #err(e);
    };
  };

  /// Admin only: return a masked view of the DHA/AfyaLink settings.
  /// Secret fields (clientSecret, basicAuthPassword, rsaPrivateKey)
  /// are replaced with a masked indicator unless the corresponding
  /// reveal flag is true. The reveal flags are per-field so the admin
  /// can reveal one secret at a time on demand.
  public query ({ caller }) func getDhaSettings(
    revealClientSecret : Bool,
    revealBasicAuthPassword : Bool,
    revealRsaPrivateKey : Bool,
  ) : async DhaTypes.DhaSettingsView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getDhaSettings: admin only");
    };
    DhaLib.getDhaSettingsView(
      dhaSettings,
      revealClientSecret,
      revealBasicAuthPassword,
      revealRsaPrivateKey,
    );
  };

  /// Admin only: test the DHA/AfyaLink connection. Attempts Token Auth
  /// first (using stored clientId + clientSecret to obtain a token);
  /// falls back to Basic Auth (using stored agent/username/password)
  /// when Token Auth is unavailable or fails. Returns which method
  /// succeeded and a human-readable outcome.
  public shared ({ caller }) func testDhaConnection() : async DhaTypes.DhaConnectionTestResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("testDhaConnection: admin only");
    };
    await DhaLib.testDhaConnection(dhaSettings, dhaHttpTransform);
  };

  /// Inbound DHA/AfyaLink /callback endpoint. Open to DHA/AfyaLink —
  /// no caller auth, the RSA signature verification against the stored
  /// RSA public key is the trust boundary. Verifies the payload
  /// signature; on success records the notification in the notification
  /// history and the audit log; on failure records only an audit-log
  /// entry and returns an error response. Rejects unsigned or
  /// signature-mismatched payloads.
  public shared func dhaCallback(
    payload : DhaTypes.DhaCallbackPayload,
  ) : async DhaTypes.DhaCallbackResult {
    await DhaLib.processCallback(
      dhaSettings,
      dhaNotifications,
      nextDhaNotificationId,
      payload,
    );
  };

  /// Admin only: list recorded DHA/AfyaLink notifications. Only
  /// verified notifications (signature matched the stored RSA public
  /// key) are stored; unsigned or signature-mismatched payloads are
  /// rejected and not recorded.
  public query ({ caller }) func listDhaNotifications() : async [DhaTypes.DhaNotificationRecord] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listDhaNotifications: admin only");
    };
    DhaLib.listDhaNotifications(dhaNotifications);
  };

  /// The canister http_request transform callback for DHA/AfyaLink
  /// outcalls. Delegates to the caffeineai-http-outcalls helper to
  /// sanitize the response (strip headers) so the DHA token and registry
  /// calls can be safely replicated. Mirrors hieHttpTransform in
  /// mixins/hie-api.mo.
  public query func dhaHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
