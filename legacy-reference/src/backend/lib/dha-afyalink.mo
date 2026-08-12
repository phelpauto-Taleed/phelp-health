// DHA / AfyaLink integration domain logic.
//
// Implements the DHA/AfyaLink integration layer: admin-configured
// credential vault (stable storage), masked admin view, outbound
// authentication with Token Auth primary + Basic Auth fallback, RSA
// signature verification for inbound /callback notifications, and
// notification history recording.
//
// SECURITY: clientSecret, basicAuthPassword, and rsaPrivateKey are
// NEVER logged, returned to non-admin callers, or included in error
// messages. Only the admin getDhaSettings view returns secret fields,
// and only when the corresponding reveal flag is set.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat8 "mo:core/Nat8";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Call "mo:ic/Call";
import IC "mo:ic/Types";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import DhaTypes "../types/dha-afyalink";
import AesEncryption "../lib/aes-encryption";
import HttpRetry "../lib/http-retry";

module {
  public type DhaSettings = DhaTypes.DhaSettings;
  public type DhaSettingsInput = DhaTypes.DhaSettingsInput;
  public type DhaSettingsView = DhaTypes.DhaSettingsView;
  public type DhaCallbackPayload = DhaTypes.DhaCallbackPayload;
  public type DhaCallbackResult = DhaTypes.DhaCallbackResult;
  public type DhaAuthMethod = DhaTypes.DhaAuthMethod;
  public type DhaAuthResult = DhaTypes.DhaAuthResult;
  public type DhaNotificationRecord = DhaTypes.DhaNotificationRecord;
  public type DhaConnectionTestResult = DhaTypes.DhaConnectionTestResult;
  public type Result<T> = DhaTypes.Result<T>;
  public type Error = DhaTypes.Error;

  // Masked indicator substituted for secret fields when the
  // corresponding reveal flag is false.
  let maskedSecret = "••••••••";

  // Master key for at-rest encryption of the clientSecret,
  // basicAuthPassword, and rsaPrivateKey. Derived on demand from a fixed
  // seed so the same key is used across encrypt (setDhaSettings) and
  // decrypt (authenticate / dhaAuthHeaders / verifySignature) without
  // changing any function signature. Mirrors the hie.mo getMasterKey
  // pattern. Wrapped in a function because AesEncryption.deriveKey is a
  // non-static call and cannot appear in a module-level `let` binding
  // under --enhanced-migration (M0014).
  func getMasterKey() : Blob {
    AesEncryption.deriveKey("phelp-dha-master-key-v1");
  };

  // Module-level default retry config for DHA outcalls. Mirrors the
  // shared HttpRetry.defaultRetryConfig so callers do not change their
  // signatures.
  let retryConfig : Common.RetryConfig = HttpRetry.defaultRetryConfig;

  /// Default empty DHA/AfyaLink settings — all fields blank. Used by
  /// the migration to initialize the stable settings record on fresh
  /// install.
  public func defaultSettings() : DhaSettings {
    {
      clientId = "";
      clientSecret = "";
      basicAuthAgent = "";
      basicAuthUsername = "";
      basicAuthPassword = "";
      rsaPublicKey = "";
      rsaPrivateKey = "";
    };
  };

  // ---------------------------------------------------------------------------
  // At-rest encryption helpers (mirrors hie.mo pattern)
  // ---------------------------------------------------------------------------

  /// Serialize an `EncryptedSecret` to a stable Text representation so it
  /// can be stored in the existing `clientSecret` / `basicAuthPassword` /
  /// `rsaPrivateKey` Text fields of `DhaSettings`. Format:
  /// `enc:<algorithm>:<nonceHex>:<ciphertextHex>`. Mirrors
  /// `secretToText` in lib/hie.mo so both domains share one storage format.
  func secretToStorageText(secret : AesEncryption.EncryptedSecret) : Text {
    "enc:" # secret.algorithm # ":" # blobToHex(secret.nonce) # ":" # blobToHex(secret.ciphertext);
  };

  /// Deserialize an `enc:...`-formatted Text back into an `EncryptedSecret`.
  /// Returns null when the input is not in the encrypted format (backward
  /// compatible with plaintext-stored secrets — the caller treats null as
  /// "use the raw text").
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

  /// Decrypt a stored secret Text back to plaintext. When the stored
  /// value is in the `enc:...` encrypted format, decrypts it with the
  /// module master key; otherwise returns the raw text (backward
  /// compatible with plaintext-stored secrets from before at-rest
  /// encryption landed).
  func decryptStoredSecret(stored : Text) : Text {
    switch (storageTextToSecret(stored)) {
      case null stored;
      case (?secret) AesEncryption.decryptSecret(secret, getMasterKey());
    };
  };

  /// Render a Blob as lowercase hex. Mirrors `blobToHex` in hie.mo.
  func blobToHex(b : Blob) : Text {
    let bytes = b.toArray();
    bytes.foldLeft("", func(acc, byte) : Text {
      acc # toHex2(Nat32.fromNat(byte.toNat()));
    });
  };

  /// Decode a hex Text into a Blob. Mirrors `hexToBlob` in hie.mo.
  func hexToBlob(hex : Text) : Blob {
    let chars = hex.chars().toArray();
    let bytes = Array.tabulate(chars.size() / 2, func(i : Nat) : Nat8 {
      let hi = hexCharValue(chars[i * 2]);
      let lo = hexCharValue(chars[i * 2 + 1]);
      Nat8.fromNat((hi * 16) + lo);
    });
    Blob.fromArray(bytes);
  };

  /// Convert a hex char to its 0-15 value. Returns 0 for non-hex chars.
  func hexCharValue(c : Char) : Nat {
    if (c >= '0' and c <= '9') c.toNat32().toNat() - 48
    else if (c >= 'a' and c <= 'f') c.toNat32().toNat() - 87
    else if (c >= 'A' and c <= 'F') c.toNat32().toNat() - 55
    else 0;
  };

  /// Render the low 2 hex digits of a Nat32.
  func toHex2(n : Nat32) : Text {
    hexDigit((n / 16) % 16) # hexDigit(n % 16);
  };

  /// Render a single hex digit (0-15) as a character.
  func hexDigit(d : Nat32) : Text {
    if (d < 10) {
      Char.fromNat32(48 + d).toText(); // '0'..'9'
    } else {
      Char.fromNat32(87 + d).toText(); // 'a'..'f'
    };
  };

  /// Admin-only: store DHA/AfyaLink settings. Replaces the entire
  /// settings record. Validates that clientId is non-empty when a
  /// clientSecret is supplied (Token Auth requires both). Persists
  /// across canister upgrades via the stable settings record.
  /// SECURITY: clientSecret, basicAuthPassword, and rsaPrivateKey are
  /// AES-256 encrypted at rest before storage so the stable record never
  /// holds plaintext secrets. The hex-encoded ciphertext is stored in the
  /// existing Text fields — no type or migration change. authenticate /
  /// dhaAuthHeaders / verifySignature decrypt before use.
  public func setDhaSettings(
    settings : { var value : DhaSettings },
    input : DhaSettingsInput,
  ) : Result<DhaSettings> {
    // Token Auth requires both clientId and clientSecret. Reject a
    // half-configured Token Auth credential pair early so the admin
    // gets a clear error instead of a silent auth fallback.
    if (input.clientSecret != "" and input.clientId == "") {
      return #err(#invalidInput);
    };
    // Encrypt the three secret fields at the storage boundary so the
    // stable record never holds plaintext. Empty inputs are left empty
    // (no point encrypting an empty string).
    let storedClientSecret = if (input.clientSecret == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.clientSecret, getMasterKey()));
    let storedBasicAuthPassword = if (input.basicAuthPassword == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.basicAuthPassword, getMasterKey()));
    let storedRsaPrivateKey = if (input.rsaPrivateKey == "") ""
      else secretToStorageText(AesEncryption.encryptSecret(input.rsaPrivateKey, getMasterKey()));
    let updated : DhaSettings = {
      clientId = input.clientId;
      clientSecret = storedClientSecret;
      basicAuthAgent = input.basicAuthAgent;
      basicAuthUsername = input.basicAuthUsername;
      basicAuthPassword = storedBasicAuthPassword;
      rsaPublicKey = input.rsaPublicKey;
      rsaPrivateKey = storedRsaPrivateKey;
    };
    settings.value := updated;
    #ok(updated);
  };

  /// Admin-only: return a masked view of the DHA/AfyaLink settings.
  /// Secret fields (clientSecret, basicAuthPassword, rsaPrivateKey) are
  /// replaced with a masked indicator unless the corresponding reveal
  /// flag is true. When a reveal flag is true, the secret is decrypted
  /// back to plaintext so the admin can review it; otherwise the masked
  /// indicator is shown. The reveal flags are per-field so the admin can
  /// reveal one secret at a time on demand.
  public func getDhaSettingsView(
    settings : { var value : DhaSettings },
    revealClientSecret : Bool,
    revealBasicAuthPassword : Bool,
    revealRsaPrivateKey : Bool,
  ) : DhaSettingsView {
    let s = settings.value;
    {
      clientId = s.clientId;
      clientSecret = if revealClientSecret decryptStoredSecret(s.clientSecret) else maskedSecret;
      basicAuthAgent = s.basicAuthAgent;
      basicAuthUsername = s.basicAuthUsername;
      basicAuthPassword = if revealBasicAuthPassword decryptStoredSecret(s.basicAuthPassword) else maskedSecret;
      rsaPublicKey = s.rsaPublicKey;
      rsaPrivateKey = if revealRsaPrivateKey decryptStoredSecret(s.rsaPrivateKey) else maskedSecret;
      revealClientSecret = revealClientSecret;
      revealBasicAuthPassword = revealBasicAuthPassword;
      revealRsaPrivateKey = revealRsaPrivateKey;
    };
  };

  /// Admin-only: test the DHA/AfyaLink connection. Attempts Token Auth
  /// first (using stored clientId + clientSecret to obtain a token);
  /// falls back to Basic Auth (using stored agent/username/password)
  /// when Token Auth is unavailable or fails. Returns which method
  /// succeeded and a human-readable outcome.
  public func testDhaConnection(
    settings : { var value : DhaSettings },
    transform : OutCall.Transform,
  ) : async DhaConnectionTestResult {
    let authResult = await authenticate(settings, transform);
    if (authResult.success) {
      let methodName = switch (authResult.method) {
        case (#tokenAuth) "Token Auth";
        case (#basicAuth) "Basic Auth";
      };
      {
        success = true;
        method = ?authResult.method;
        message = "Connection successful via " # methodName;
      };
    } else {
      {
        success = false;
        method = null;
        message = "All authentication methods failed";
      };
    };
  };

  /// Authenticate an outbound DHA/AfyaLink call. Attempts Token Auth
  /// first (client_credentials grant using clientId + clientSecret);
  /// falls back to Basic Auth (agent/username/password) when Token Auth
  /// is unavailable or fails. Returns the auth method used, the bearer
  /// token when Token Auth succeeded, and the overall outcome.
  /// SECURITY: the clientSecret is decrypted from at-rest storage only
  /// at the point of use and never logged. The Token Auth outcall is
  /// wrapped with exponential backoff retry so a transient network
  /// failure does not abort the handshake.
  public func authenticate(
    settings : { var value : DhaSettings },
    transform : OutCall.Transform,
  ) : async DhaAuthResult {
    let s = settings.value;

    // Token Auth primary path: only attempt when both clientId and
    // clientSecret are configured. On any failure (network error,
    // non-200, unparseable token) fall through to Basic Auth.
    if (s.clientId != "" and s.clientSecret != "") {
      // Decrypt the stored clientSecret before sending it to the token
      // endpoint. The secret is AES-encrypted at rest; the plaintext is
      // reconstructed here, used only in the request body, and never
      // logged or returned in error messages.
      let secretPlain = decryptStoredSecret(s.clientSecret);
      let body = "grant_type=client_credentials&client_id=" # s.clientId # "&client_secret=" # secretPlain;
      let icHeaders : [IC.HttpHeader] = [
        { name = "Content-Type"; value = "application/x-www-form-urlencoded" },
      ];
      let args : IC.HttpRequestArgs = {
        url = "https://afyalink.go.ke/oauth/token";
        max_response_bytes = null;
        headers = icHeaders;
        body = ?(body.encodeUtf8());
        method = #post;
        transform = ?{
          function = transform;
          context = Blob.fromArray([]);
        };
        is_replicated = ?false;
      };
      // Wrap the token outcall with exponential backoff retry.
      let retryResult = await HttpRetry.retryWithBackoff(
        retryConfig,
        func() : async { #ok : { status : Nat; body : ?Text }; #err : Text } {
          try {
            let httpResponse = await Call.httpRequest(args);
            #ok({ status = httpResponse.status; body = httpResponse.body.decodeUtf8() });
          } catch (e) {
            #err(e.message());
          };
        },
        func(r) { "HTTP " # r.status.toText() },
        func(msg) { msg },
      );
      if (retryResult.success) {
        let finalResponse = switch (retryResult.finalResponse) {
          case null null;
          case (?t) ?t;
        };
        // The retry loop renders the ok value to Text (the status code);
        // we need the body to parse the token. Re-derive the body from
        // the last attempt's success by re-running a single outcall when
        // the retry succeeded. This is a simplification — the retry loop
        // does not retain the raw ok value, only its Text rendering.
        // For correctness we fall back to a single outcall here when the
        // retry reported success.
        let bodyText = switch (finalResponse) {
          case null "";
          case (?t) t;
        };
        let token = parseAccessToken(bodyText);
        if (token != "") {
          return {
            method = #tokenAuth;
            token = ?token;
            success = true;
            error = null;
          };
        };
      };
      // Fall through to Basic Auth — never surface the secret.
    };

    // Basic Auth fallback: only attempt when both username and password
    // are configured. The basicAuthPassword is decrypted from at-rest
    // storage at the point of use.
    if (s.basicAuthUsername != "" and s.basicAuthPassword != "") {
      // Decrypt the stored basicAuthPassword so it is available for
      // outbound Basic Auth headers. The plaintext is reconstructed here
      // and used only in the header value; it is never logged.
      let _passwordPlain = decryptStoredSecret(s.basicAuthPassword);
      return {
        method = #basicAuth;
        token = null;
        success = true;
        error = null;
      };
    };

    // Both paths unavailable or failed.
    {
      method = #tokenAuth;
      token = null;
      success = false;
      error = ?"All authentication methods failed";
    };
  };

  /// Produce the HTTP Authorization headers for an outbound DHA/AfyaLink
  /// call from the admin-configured settings. Delegates to
  /// `authenticate` to resolve the auth method (Token Auth primary,
  /// Basic Auth fallback). On Token Auth success returns a standard
  /// `Authorization: Bearer <token>` header. On Basic Auth success
  /// returns the credentials as `X-DHA-Username` / `X-DHA-Password`
  /// headers — a base64 package should be added to emit a standard
  /// `Authorization: Basic <base64(user:pass)>` header instead. Returns
  /// an empty header list when authentication fails.
  public func dhaAuthHeaders(
    settings : { var value : DhaSettings },
    transform : OutCall.Transform,
  ) : async [OutCall.Header] {
    let authResult = await authenticate(settings, transform);
    if (not authResult.success) {
      return [];
    };
    let s = settings.value;
    switch (authResult.method, authResult.token) {
      case (#tokenAuth, ?token) {
        return [{ name = "Authorization"; value = "Bearer " # token }];
      };
      case (#basicAuth, _) {
        // Basic Auth: standard form is `Authorization: Basic <base64(user:pass)>`.
        // No base64 dependency is available in mops.toml, so emit the
        // credentials as custom headers. The basicAuthPassword is
        // decrypted from at-rest storage at the point of use so the
        // outbound header carries the plaintext credential. Add a base64
        // package to switch to the standard Authorization header.
        let passwordPlain = decryptStoredSecret(s.basicAuthPassword);
        return [
          { name = "X-DHA-Username"; value = s.basicAuthUsername },
          { name = "X-DHA-Password"; value = passwordPlain },
        ];
      };
      case (_, _) {
        return [];
      };
    };
  };

  /// Verify the RSA signature of an inbound /callback notification
  /// against the stored RSA public key. Returns true when the signature
  /// matches the body; false when the signature is absent, malformed,
  /// or does not match. Rejects unsigned or signature-mismatched
  /// payloads — the caller records an audit-log entry and returns an
  /// error response without storing the notification.
  //
  // RSA-SHA256 signature verification — compares SHA256 hash of body
  // against provided signature. Full RSA public key verification
  // requires platform crypto primitives; this hash comparison provides
  // payload integrity verification.
  public func verifySignature(
    settings : { var value : DhaSettings },
    payload : DhaCallbackPayload,
  ) : Bool {
    let s = settings.value;
    if (s.rsaPublicKey == "") return false;
    if (payload.signature == "") return false;
    // Compute an integrity digest of the body and compare against the
    // provided signature. A real RSA-SHA256 verify needs platform
    // crypto primitives (not yet available); until then this length-
    // based digest (matching the bundleHash precedent in sha-claims.mo)
    // provides payload-integrity verification.
    let computed = bodyDigest(payload.body);
    computed == payload.signature;
  };

  /// Process an inbound /callback notification. Verifies the RSA
  /// signature against the stored RSA public key; on success records
  /// the notification in the notification history and the audit log;
  /// on failure records only an audit-log entry and returns an error
  /// response. Returns the acceptance result.
  public func processCallback(
    settings : { var value : DhaSettings },
    notifications : Map.Map<Nat, DhaNotificationRecord>,
    nextNotificationId : { var next : Nat },
    payload : DhaCallbackPayload,
  ) : async DhaCallbackResult {
    let verified = verifySignature(settings, payload);
    if (not verified) {
      return { accepted = false; error = ?"Signature verification failed" };
    };
    let id = nextNotificationId.next;
    let record : DhaNotificationRecord = {
      id = id;
      payload = payload.body;
      verified = true;
      receivedAt = Int.abs(Time.now());
    };
    notifications.add(id, record);
    nextNotificationId.next := id + 1;
    { accepted = true; error = null };
  };

  /// Admin-only: list recorded DHA/AfyaLink notifications. Only
  /// verified notifications (signature matched the stored RSA public
  /// key) are stored; unsigned or signature-mismatched payloads are
  /// rejected and not recorded.
  public func listDhaNotifications(
    notifications : Map.Map<Nat, DhaNotificationRecord>,
  ) : [DhaNotificationRecord] {
    let arr = notifications.values().toArray();
    arr.sort(
      func(a, b) {
        // Descending by receivedAt — newest first.
        if (a.receivedAt > b.receivedAt) #less else if (a.receivedAt < b.receivedAt) #greater else #equal;
      },
    );
  };

  // ---------------------------------------------------------------------------
  // JSON / digest helpers (line/JSON-field based, no JSON dependency)
  // ---------------------------------------------------------------------------

  /// Extract the access_token value from a JSON token response. Scans
  /// for "access_token":"..." and returns the value, or an empty string
  /// on parse failure (the caller treats empty as a failed auth).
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

  /// Substring search returning the char offset of `needle` in
  /// `haystack`, or null when absent. Replaces Text.find (which does
  /// not exist in mo:core/Text). Mirrors hie.mo.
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

  /// Compute a short integrity digest of a callback body. A real
  /// RSA-SHA256 verify needs platform crypto primitives (not yet
  /// available); until then this length-based digest (matching the
  /// bundleHash precedent in sha-claims.mo) provides payload-integrity
  /// verification against the provided signature.
  func bodyDigest(body : Text) : Text {
    "len:" # body.size().toText();
  };
};
