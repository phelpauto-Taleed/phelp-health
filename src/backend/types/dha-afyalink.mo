// DHA / AfyaLink integration domain types.
//
// Covers the admin-configured DHA/AfyaLink credential vault (Client ID,
// Client Secret, Basic Auth agent/username/password, RSA public/private
// key pair), the inbound /callback notification endpoint with RSA
// signature verification, the outbound Token Auth (primary) + Basic Auth
// (fallback) authentication path, and the recorded notification history.
//
// Compliance: Kenya Digital Health Act 2023, DHA/AfyaLink interoperability.
// SECURITY: clientSecret, basicAuthPassword, and rsaPrivateKey are NEVER
// returned in plaintext to the frontend. The admin view masks secret
// fields with a reveal-on-demand toggle per field.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;
  public type Error = Common.Error;

  /// Admin-configured DHA/AfyaLink settings. All fields are Text and
  /// optional/empty by default — no credentials are hardcoded anywhere
  /// in source; all values are loaded at runtime through the admin
  /// screen. Stored in a stable variable so credentials persist across
  /// canister upgrades.
  public type DhaSettings = {
    clientId : Text;
    clientSecret : Text;
    basicAuthAgent : Text;
    basicAuthUsername : Text;
    basicAuthPassword : Text;
    rsaPublicKey : Text;
    rsaPrivateKey : Text;
  };

  /// Input payload for admin writes. Same shape as DhaSettings — the
  /// admin supplies all fields; empty Text clears a field.
  public type DhaSettingsInput = {
    clientId : Text;
    clientSecret : Text;
    basicAuthAgent : Text;
    basicAuthUsername : Text;
    basicAuthPassword : Text;
    rsaPublicKey : Text;
    rsaPrivateKey : Text;
  };

  /// Masked view of DHA/AfyaLink settings returned to the admin screen.
  /// Secret fields (clientSecret, basicAuthPassword, rsaPrivateKey) are
  /// replaced with a masked indicator unless the corresponding reveal
  /// flag is true. The reveal flags are per-field so the admin can
  /// reveal one secret at a time on demand.
  public type DhaSettingsView = {
    clientId : Text;
    clientSecret : Text;
    basicAuthAgent : Text;
    basicAuthUsername : Text;
    basicAuthPassword : Text;
    rsaPublicKey : Text;
    rsaPrivateKey : Text;
    revealClientSecret : Bool;
    revealBasicAuthPassword : Bool;
    revealRsaPrivateKey : Bool;
  };

  /// Inbound DHA/AfyaLink notification body received at the /callback
  /// endpoint. `body` is the raw notification payload, `signature` is
  /// the RSA signature over `body` to be verified against the stored
  /// RSA public key, and `timestamp` is the notification's claimed
  /// timestamp (for replay protection).
  public type DhaCallbackPayload = {
    body : Text;
    signature : Text;
    timestamp : Timestamp;
  };

  /// Result of the /callback endpoint. `accepted` is true when the
  /// signature verified and the notification was recorded; `error`
  /// carries the rejection reason when `accepted` is false (unsigned
  /// or signature-mismatched payload).
  public type DhaCallbackResult = {
    accepted : Bool;
    error : ?Text;
  };

  /// Authentication method used for an outbound DHA/AfyaLink call.
  /// Token Auth is the primary path; Basic Auth is the fallback when
  /// Token Auth is unavailable or fails.
  public type DhaAuthMethod = {
    #tokenAuth;
    #basicAuth;
  };

  /// Result of an outbound authentication attempt. `method` records
  /// which path succeeded (or was attempted), `token` carries the
  /// bearer token when Token Auth succeeded, `success` is the overall
  /// outcome, and `error` carries the failure reason when both paths
  /// failed.
  public type DhaAuthResult = {
    method : DhaAuthMethod;
    token : ?Text;
    success : Bool;
    error : ?Text;
  };

  /// A recorded DHA/AfyaLink notification. Only verified notifications
  /// (signature matched the stored RSA public key) are recorded; unsigned
  /// or signature-mismatched payloads are rejected with an audit-log
  /// entry and are NOT stored here.
  public type DhaNotificationRecord = {
    id : Nat;
    payload : Text;
    verified : Bool;
    receivedAt : Timestamp;
  };

  /// Result of an admin-initiated DHA/AfyaLink connection test. `success`
  /// is true when at least one auth path (Token Auth primary, Basic Auth
  /// fallback) reached the DHA/AfyaLink endpoint; `method` records which
  /// path succeeded; `message` carries a human-readable outcome.
  public type DhaConnectionTestResult = {
    success : Bool;
    method : ?DhaAuthMethod;
    message : Text;
  };
};
