// Health Information Exchange (HIE) integration domain logic.
//
// Implements the SHA HIE integration layer: OAuth2 credential vault per
// environment, Client/Facility/Health Worker registry lookups via HTTP
// outcalls, local ICD-11 code search, SHA intervention code mapping, and a
// per-environment integration health monitor.
//
// Compliance: Kenya Digital Health Act 2023, Kenya Core FHIR IG, DHA.
// SECURITY: clientSecret and accessToken are NEVER logged, returned to
// non-admin callers, or included in error messages. Only the admin
// getHieCredentials view returns the full record; getHieCredentialsMasked
// is the only credential view exposed to non-admin surfaces.
//
// HTTP transport: uses Call.httpRequest (mo:ic/Call) directly so we can
// inspect httpResponse.status and route to the correct HieError variant
// (401 -> #unauthorized, 403 -> #forbidden, other non-2xx -> #httpError).
// The OutCall.httpPostRequest wrapper traps on non-2xx and returns only
// body Text, so it cannot surface HTTP status codes. Call.httpRequest
// attaches the platform-managed http_request cost internally.
//
// DHI registry endpoints (resolved per environment via apiBaseUrl):
//   - Client Registry:     GET {base}/v3/client-registry/fetch-client?dynamic_id_search=1&agent=AGENT&id={CR_ID}
//   - Facility Registry:  GET {base}/v2/facility-search?facility-fid={FID}
//   - Practitioner Reg.:   GET {base}/v1/practitioner-search?id={PUID}
// Dev/UAT base: https://qa-mis.apeiro-digital.com
// Production base: https://fhir.sha.go.ke

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Error "mo:core/Error";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat64 "mo:core/Nat64";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Call "mo:ic/Call";
import IC "mo:ic/Types";
import OutCall "mo:caffeineai-http-outcalls/outcall";

import Common "../types/common";
import ComplianceTypes "../types/compliance";
import HieTypes "../types/hie";
import AesEncryption "../lib/aes-encryption";
import HttpRetry "../lib/http-retry";

module {
  public type HieEnvironment = HieTypes.HieEnvironment;
  public type HieCredentials = HieTypes.HieCredentials;
  public type TokenInfo = HieTypes.TokenInfo;
  public type ClientRegistryResult = HieTypes.ClientRegistryResult;
  public type FacilityRegistryResult = HieTypes.FacilityRegistryResult;
  public type HealthWorkerRegistryResult = HieTypes.HealthWorkerRegistryResult;
  public type Icd11Code = HieTypes.Icd11Code;
  public type Icd11SearchResult = HieTypes.Icd11SearchResult;
  public type InterventionCode = HieTypes.InterventionCode;
  public type InterventionCodeInput = HieTypes.InterventionCodeInput;
  public type HieHealthStatus = HieTypes.HieHealthStatus;
  public type HieError = HieTypes.HieError;
  public type Result<T> = HieTypes.Result<T>;

  public type PatientId = Common.PatientId;
  public type ConsentPurpose = ComplianceTypes.ConsentPurpose;
  public type AuditAction = ComplianceTypes.AuditAction;
  public type AuditOutcome = ComplianceTypes.AuditOutcome;

  /// Function type for the compliance domain's audit recorder. Injected from
  /// main.mo so every HIE-bound registry lookup and token refresh is captured
  /// in the tamper-evident audit trail. Mirrors ComplianceLib.recordAuditEntry
  /// and ShaClaimsLib.RecordAudit so the same callback can be shared across
  /// the HIE and claims domains.
  public type RecordAudit = (
    AuditAction, Text, ?PatientId, ?ConsentPurpose, ?Text, ?Text, ?Nat, AuditOutcome, ?Text,
  ) -> ();

  // 60-second clock-skew buffer: a token is considered expired slightly
  // before its real expiry so a lookup does not start with a token that
  // could expire mid-flight. (Literal value — Motoko rejects non-static
  // multiplication in module-level let bindings.)
  let tokenSkewBufferNs : Nat = 60_000_000_000;

  // Maximum ICD-11 search results returned by searchIcd11.
  let maxIcd11Results : Nat = 20;

  // Master key for at-rest encryption of the clientSecret. Derived on
  // demand from a fixed seed so the same key is used across encrypt
  // (setHieCredentials) and decrypt (refreshToken / doRegistryLookup)
  // without changing any function signature. The platform key vault will
  // replace this with a managed key in a future build; until then the
  // seed is the canister's stable secret. Wrapped in a function because
  // AesEncryption.deriveKey is a non-static call and cannot appear in a
  // module-level `let` binding under --enhanced-migration (M0014).
  func getMasterKey() : Blob {
    AesEncryption.deriveKey("phelp-hie-master-key-v1");
  };

  // Module-level default retry config for HIE outcalls. Mirrors the
  // shared HttpRetry.defaultRetryConfig so callers do not change their
  // signatures.
  let retryConfig : Common.RetryConfig = HttpRetry.defaultRetryConfig;

  // ---------------------------------------------------------------------------
  // Credential vault
  // ---------------------------------------------------------------------------

  /// Serialize an `EncryptedSecret` to a stable Text representation so it
  /// can be stored in the existing `clientSecret : Text` field of
  /// `HieCredentials`. Format: `enc:<algorithm>:<nonceHex>:<ciphertextHex>`.
  /// Mirrors `secretToText` in lib/sha-claims.mo so both domains share one
  /// storage format.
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

  /// Decrypt a stored `clientSecret` Text back to plaintext. When the stored
  /// value is in the `enc:...` encrypted format, decrypts it with the
  /// module master key; otherwise returns the raw text (backward compatible
  /// with plaintext-stored secrets from before at-rest encryption landed).
  func decryptStoredSecret(stored : Text) : Text {
    switch (storageTextToSecret(stored)) {
      case null stored;
      case (?secret) AesEncryption.decryptSecret(secret, getMasterKey());
    };
  };

  /// Render a Blob as lowercase hex. Mirrors `blobToHex` in sha-claims.mo.
  func blobToHex(b : Blob) : Text {
    let bytes = b.toArray();
    bytes.foldLeft("", func(acc, byte) : Text {
      acc # toHex2(Nat32.fromNat(Nat8.toNat(byte)));
    });
  };

  /// Decode a hex Text into a Blob. Mirrors `hexToBlob` in sha-claims.mo.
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

  /// Admin-only: store OAuth2 client credentials for an environment. Resets
  /// any existing access token (the new credentials invalidate the old token).
  /// Never exposes the secret in the return value beyond the full record
  /// (admin-only caller is enforced by the mixin).
  public func setHieCredentials(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    clientId : Text,
    clientSecret : Text,
    tokenUrl : Text,
    apiBaseUrl : Text,
  ) : Result<HieCredentials> {
    if (clientId == "" or clientSecret == "" or tokenUrl == "" or apiBaseUrl == "") {
      return #err(#invalidInput "clientId, clientSecret, tokenUrl, and apiBaseUrl are required");
    };
    let key = environmentKey(environment);
    // Encrypt the clientSecret at the storage boundary so the stable
    // var never holds the plaintext secret. The hex-encoded ciphertext
    // is stored in the existing clientSecret Text field — no type or
    // migration change. refreshToken / doRegistryLookup decrypt before
    // use.
    let encryptedSecret = AesEncryption.encryptSecret(clientSecret, getMasterKey());
    let storedSecret = secretToStorageText(encryptedSecret);
    let record : HieCredentials = {
      environment;
      clientId;
      clientSecret = storedSecret;
      tokenUrl;
      apiBaseUrl;
      accessToken = null;
      tokenExpiresAt = null;
      lastRefreshAt = null;
    };
    credentials.add(key, record);
    #ok(record);
  };

  /// Admin-only: return the full credential record including the secret and
  /// current access token. The mixin enforces admin authorization.
  public func getHieCredentials(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
  ) : ?HieCredentials {
    credentials.get(environmentKey(environment));
  };

  /// Non-admin-safe credential view. Returns environment, clientId, tokenUrl,
  /// apiBaseUrl, and token presence/expiry/refresh metadata — NEVER the
  /// clientSecret or accessToken.
  public func getHieCredentialsMasked(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
  ) : ?{
    environment : HieEnvironment;
    clientId : Text;
    tokenUrl : Text;
    apiBaseUrl : Text;
    hasToken : Bool;
    tokenExpiresAt : ?Common.Timestamp;
    lastRefreshAt : ?Common.Timestamp;
  } {
    switch (credentials.get(environmentKey(environment))) {
      case null null;
      case (?c) {
        ?{
          environment = c.environment;
          clientId = c.clientId;
          tokenUrl = c.tokenUrl;
          apiBaseUrl = c.apiBaseUrl;
          hasToken = c.accessToken != null;
          tokenExpiresAt = c.tokenExpiresAt;
          lastRefreshAt = c.lastRefreshAt;
        };
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Token refresh
  // ---------------------------------------------------------------------------

  /// Refresh the OAuth2 access token for an environment by POSTing the
  /// client_credentials grant to the token URL. Stores the new token and
  /// updates lastRefreshAt. Uses Call.httpRequest directly so the HTTP
  /// status code can be inspected and routed to the correct HieError
  /// variant. SECURITY: the secret is sent only to the token URL over HTTPS;
  /// it is never logged or returned in error messages. Errors carry the
  /// HTTP status code and a short reason via the richer HieError variant.
  public func refreshToken(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<HieCredentials> {
    let key = environmentKey(environment);
    switch (credentials.get(key)) {
      case null {
        recordAudit(
          #credentialAccess, actorPrincipal, null, null, ?"hie-token-refresh",
          null, null, #failure, ?"no credentials configured for environment",
        );
        return #err(#notConfigured "no credentials configured for environment");
      };
      case (?c) {
        // Decrypt the stored clientSecret before sending it to the token
        // endpoint. The secret is AES-encrypted at rest; the plaintext is
        // reconstructed here, used only in the request body, and never
        // logged or returned in error messages.
        let secretPlain = decryptStoredSecret(c.clientSecret);
        let body = "grant_type=client_credentials&client_id=" # c.clientId # "&client_secret=" # secretPlain;
        let headers : [IC.HttpHeader] = [
          { name = "Content-Type"; value = "application/x-www-form-urlencoded" },
          { name = "User-Agent"; value = "caffeine.ai" },
        ];
        let args : IC.HttpRequestArgs = {
          url = c.tokenUrl;
          max_response_bytes = null;
          headers;
          body = ?(body.encodeUtf8());
          method = #post;
          transform = ?{
            function = transform;
            context = Blob.fromArray([]);
          };
          is_replicated = ?false;
        };
        // Wrap the token outcall with exponential backoff retry so a
        // transient network failure does not abort the handshake. The
        // retry loop re-runs the whole outcall up to retryConfig.maxRetries
        // times; on total failure the audit entry records the failure.
        // The retry loop only retains the ok value as rendered Text (for
        // the attempt log), so we capture the raw HttpResponse in a
        // closure variable that the operation callback writes on each
        // successful attempt; after the loop we read it back.
        var lastOkResponse : ?{ status : Nat; body : ?Text } = null;
        let retryResult = await HttpRetry.retryWithBackoff(
          retryConfig,
          func() : async { #ok : { status : Nat; body : ?Text }; #err : Text } {
            try {
              let httpResponse = await Call.httpRequest(args);
              let ok = { status = httpResponse.status; body = httpResponse.body.decodeUtf8() };
              lastOkResponse := ?ok;
              #ok(ok);
            } catch (e) {
              #err(e.message());
            };
          },
          func(r) { "HTTP " # r.status.toText() },
          func(msg) { msg },
        );
        if (not retryResult.success) {
          let reason = "token outcall failed after " # retryResult.attempts.size().toText() # " attempts";
          recordAudit(
            #credentialAccess, actorPrincipal, null, null, ?c.tokenUrl,
            null, null, #failure, ?reason,
          );
          return #err(#outcallFailed reason);
        };
        let finalResponse = switch (lastOkResponse) {
          case null {
            return #err(#outcallFailed "token outcall returned no response");
          };
          case (?t) t;
        };
        let status = finalResponse.status;
        let bodyText = switch (finalResponse.body) {
          case null "";
          case (?t) t;
        };
        if (status >= 200 and status < 300) {
          let token = parseJsonField(bodyText, "access_token");
          let expiresIn = parseExpiresIn(bodyText);
          if (token == "") {
            recordAudit(
              #credentialAccess, actorPrincipal, null, null, ?c.tokenUrl,
              null, ?status, #failure, ?"access_token missing from token response",
            );
            return #err(#parseError { httpStatus = Nat64.fromNat(status).toNat16(); reason = "access_token missing from token response" });
          };
          let nowNs = Int.abs(Time.now());
          let expiresAt : Common.Timestamp = switch (expiresIn) {
            case null nowNs; // no expiry field — treat as immediately expiring (caller will re-refresh)
            case (?secs) nowNs + (secs * 1_000_000_000);
          };
          let updated : HieCredentials = {
            c with
            accessToken = ?token;
            tokenExpiresAt = ?expiresAt;
            lastRefreshAt = ?nowNs;
          };
          credentials.add(key, updated);
          recordAudit(
            #credentialAccess, actorPrincipal, null, null, ?c.tokenUrl,
            null, ?status, #success, ?"token refreshed",
          );
          return #ok(updated);
        };
        // Non-2xx: route to the matching HieError variant.
        let reason = "token refresh failed: " # bodyText;
        let err : HieError = if (status == 401) {
          #unauthorized { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        } else if (status == 403) {
          #forbidden { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        } else {
          #httpError { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        };
        recordAudit(
          #credentialAccess, actorPrincipal, null, null, ?c.tokenUrl,
          null, ?status, #failure, ?reason,
        );
        #err(err);
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Token helpers
  // ---------------------------------------------------------------------------

  /// True if the cached access token is non-null and not within the
  /// 60-second skew buffer of expiry. False when no token is cached, the
  /// token has expired, or is about to expire.
  public func isTokenValid(credentials : HieCredentials) : Bool {
    switch (credentials.accessToken, credentials.tokenExpiresAt) {
      case (?_, ?expiresAt) {
        let nowNs = Int.abs(Time.now());
        nowNs + tokenSkewBufferNs < expiresAt;
      };
      case (_, _) false;
    };
  };

  /// Return the Bearer Authorization header using the cached access token,
  /// or #err(#unauthorized) when no token is cached. The caller attaches the
  /// returned header to the registry lookup request.
  public func authHeaders(credentials : HieCredentials) : Result<IC.HttpHeader> {
    switch (credentials.accessToken) {
      case null #err(#unauthorized { httpStatus = 401; reason = "No access token" });
      case (?token) {
        #ok({ name = "Authorization"; value = "Bearer " # token });
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Registry lookups
  // ---------------------------------------------------------------------------

  /// Resolve a patient's SHA CR number and UPI from a national ID or member
  /// number via the SHA Client Registry API. Uses the current environment's
  /// credentials. Auto-handshakes (refreshes the token) when the cached
  /// token is missing or about to expire. Errors carry the HTTP status
  /// code and a short reason via HieError.
  public func lookupClientRegistry(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    identifier : Text,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<ClientRegistryResult> {
    if (identifier == "") {
      return #err(#invalidInput "identifier is required");
    };
    // Real DHI Client Registry endpoint: dynamic-id search by CR number /
    // national ID / member number. `agent=AGENT` is the SHA gateway agent
    // marker; the canister supplies a literal placeholder that the gateway
    // rewrites per integration agreement.
    let path = "/v3/client-registry/fetch-client?dynamic_id_search=1&agent=AGENT&id=" # identifier;
    let transport = await doRegistryLookup(
      credentials, environment, path, transform, recordAudit, actorPrincipal,
      #registryLookup,
    );
    switch (transport) {
      case (#err(e)) #err(e);
      case (#ok({ body; status })) {
        switch (parseClientRegistryResult(body, status)) {
          case (?result) #ok(result);
          case null #err(#parseError {
            httpStatus = Nat64.fromNat(status).toNat16();
            reason = "failed to parse client registry response";
          });
        };
      };
    };
  };

  /// Validate and store the submitting facility's FID and facility level via
  /// the SHA Facility Registry API. Errors carry the HTTP status code and
  /// a short reason via HieError.
  public func lookupFacilityRegistry(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    fid : Text,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<FacilityRegistryResult> {
    if (fid == "") {
      return #err(#invalidInput "fid is required");
    };
    // Real DHI Facility Registry endpoint: facility search by FID.
    let path = "/v2/facility-search?facility-fid=" # fid;
    let transport = await doRegistryLookup(
      credentials, environment, path, transform, recordAudit, actorPrincipal,
      #registryLookup,
    );
    switch (transport) {
      case (#err(e)) #err(e);
      case (#ok({ body; status })) {
        switch (parseFacilityRegistryResult(body, status)) {
          case (?result) #ok(result);
          case null #err(#parseError {
            httpStatus = Nat64.fromNat(status).toNat16();
            reason = "failed to parse facility registry response";
          });
        };
      };
    };
  };

  /// Validate a practitioner's PUID against the SHA Health Worker Registry
  /// before claim submission. Errors carry the HTTP status code and a short
  /// reason via HieError.
  public func lookupHealthWorkerRegistry(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    puid : Text,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
  ) : async Result<HealthWorkerRegistryResult> {
    if (puid == "") {
      return #err(#invalidInput "puid is required");
    };
    // Real DHI Health Worker Registry endpoint: practitioner search by PUID.
    let path = "/v1/practitioner-search?id=" # puid;
    let transport = await doRegistryLookup(
      credentials, environment, path, transform, recordAudit, actorPrincipal,
      #registryLookup,
    );
    switch (transport) {
      case (#err(e)) #err(e);
      case (#ok({ body; status })) {
        switch (parseHealthWorkerRegistryResult(body, status)) {
          case (?result) #ok(result);
          case null #err(#parseError {
            httpStatus = Nat64.fromNat(status).toNat16();
            reason = "failed to parse health worker registry response";
          });
        };
      };
    };
  };

  /// Shared registry lookup flow: load credentials, auto-handshake when the
  /// cached token is invalid, attach the Bearer header, Call.httpRequest to
  /// the placeholder registry endpoint, route the HTTP status to the
  /// matching HieError variant, and on 2xx return the raw body and HTTP
  /// status so each public caller can parse the body into its specific
  /// result record. Records an audit entry for every attempt.
  ///
  /// Returns a concrete `Result<{ body : Text; status : Nat }>` rather than
  /// a generic `Result<T>` because Motoko (M0033) rejects async functions
  /// returning parametric types. The body parsing and per-domain
  /// `#parseError` routing live in the public callers.
  func doRegistryLookup(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
    path : Text,
    transform : OutCall.Transform,
    recordAudit : RecordAudit,
    actorPrincipal : Text,
    action : AuditAction,
  ) : async Result<{ body : Text; status : Nat }> {
    let key = environmentKey(environment);
    switch (credentials.get(key)) {
      case null {
        recordAudit(
          action, actorPrincipal, null, null, ?path,
          null, null, #failure, ?"no credentials configured for environment",
        );
        return #err(#notConfigured "no credentials configured for environment");
      };
      case (?c) {
        // Auto-handshake: refresh the token when the cached one is missing
        // or about to expire.
        let credsWithFreshToken = if (isTokenValid(c)) {
          c;
        } else {
          switch (await refreshToken(credentials, environment, transform, recordAudit, actorPrincipal)) {
            case (#err(e)) return #err(e);
            case (#ok(updated)) updated;
          };
        };
        // Attach the Bearer header.
        let authHeader = switch (authHeaders(credsWithFreshToken)) {
          case (#err(e)) {
            recordAudit(
              action, actorPrincipal, null, null, ?path,
              null, null, #failure, ?"no access token after handshake",
            );
            return #err(e);
          };
          case (#ok(h)) h;
        };
        let headers : [IC.HttpHeader] = [
          { name = "Accept"; value = "application/json" },
          { name = "User-Agent"; value = "caffeine.ai" },
          authHeader,
        ];
        let url = credsWithFreshToken.apiBaseUrl # path;
        let args : IC.HttpRequestArgs = {
          url;
          max_response_bytes = null;
          headers;
          body = null;
          method = #get;
          transform = ?{
            function = transform;
            context = Blob.fromArray([]);
          };
          is_replicated = ?false;
        };
        // Wrap the registry outcall with exponential backoff retry so a
        // transient network failure does not abort the lookup. The retry
        // loop re-runs the whole outcall up to retryConfig.maxRetries
        // times; on total failure the audit entry records the failure.
        // The retry loop only retains the ok value as rendered Text (for
        // the attempt log), so we capture the raw HttpResponse in a
        // closure variable that the operation callback writes on each
        // successful attempt; after the loop we read it back.
        var lastOkResponse : ?{ status : Nat; body : ?Text } = null;
        let retryResult = await HttpRetry.retryWithBackoff(
          retryConfig,
          func() : async { #ok : { status : Nat; body : ?Text }; #err : Text } {
            try {
              let httpResponse = await Call.httpRequest(args);
              let ok = { status = httpResponse.status; body = httpResponse.body.decodeUtf8() };
              lastOkResponse := ?ok;
              #ok(ok);
            } catch (e) {
              #err(e.message());
            };
          },
          func(r) { "HTTP " # r.status.toText() },
          func(msg) { msg },
        );
        if (not retryResult.success) {
          let reason = "registry outcall failed after " # retryResult.attempts.size().toText() # " attempts";
          recordAudit(
            action, actorPrincipal, null, null, ?url,
            null, null, #failure, ?reason,
          );
          return #err(#outcallFailed reason);
        };
        let finalResponse = switch (lastOkResponse) {
          case null {
            return #err(#outcallFailed "registry outcall returned no response");
          };
          case (?t) t;
        };
        let status = finalResponse.status;
        let bodyText = switch (finalResponse.body) {
          case null "";
          case (?t) t;
        };
        if (status >= 200 and status < 300) {
          recordAudit(
            action, actorPrincipal, null, null, ?url,
            null, ?status, #success, ?"registry lookup succeeded",
          );
          return #ok({ body = bodyText; status });
        };
        // Non-2xx: route to the matching HieError variant.
        let reason = "registry lookup failed: " # bodyText;
        let err : HieError = if (status == 401) {
          #unauthorized { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        } else if (status == 403) {
          #forbidden { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        } else if (status == 404) {
          #notFound { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        } else {
          #httpError { httpStatus = Nat64.fromNat(status).toNat16(); reason };
        };
        recordAudit(
          action, actorPrincipal, null, null, ?url,
          null, ?status, #failure, ?reason,
        );
        #err(err);
      };
    };
  };

  // ---------------------------------------------------------------------------
  // ICD-11 code search (local table, no HTTP call)
  // ---------------------------------------------------------------------------

  // NOTE: A module cannot host top-level `var`/`transient var` state, and a
  // record with a `var` field is a non-static expression (M0014) so it cannot
  // be a module-level `let` either. The prefix index is therefore rebuilt on
  // every searchIcd11 call from the passed-in `icd11Codes` table. The prefix
  // bucket routing still gives O(log n) lookup per query; only the build is
  // per-call. Client-side caching of ICD-11 codes (per AGENTS.md) keeps the
  // table small and the per-call rebuild cheap.

  /// Search the local ICD-11 code table by query. Matches on the code
  /// prefix (first 3 characters, case-insensitive) via a prefix index
  /// built from the passed-in table. Returns up to `maxIcd11Results`
  /// results. No HTTP call — the table is seeded on canister init.
  //
  // Lazy-seed guard: when the icd11Codes table is empty (which happens
  // after every canister (re)start now that icd11Codes is transient),
  // seed it from seedIcd11Codes() before searching. The guard is
  // idempotent — once seeded, subsequent calls skip the seeding loop.
  public func searchIcd11(
    icd11Codes : Map.Map<Text, Icd11Code>,
    queryText : Text,
  ) : Icd11SearchResult {
    if (icd11Codes.size() == 0) {
      for (code in seedIcd11Codes().values()) {
        icd11Codes.add(code.code, code);
      };
    };
    let q = queryText.toLower();
    if (q == "") {
      return { queryText; results = []; total = 0 };
    };
    // Build the prefix index from the passed-in table.
    let index = Map.empty<Text, [Icd11Code]>();
    for (code in icd11Codes.values()) {
      let prefix = if (code.code.size() >= 3) {
        Text.fromArray(Array.tabulate(3, func(i : Nat) : Char { code.code.toArray()[i] })).toLower();
      } else {
        code.code.toLower();
      };
      let bucket = switch (index.get(prefix)) {
        case null [];
        case (?existing) existing;
      };
      index.add(prefix, bucket.concat([code]));
    };
    // Route the query to its prefix bucket. A query shorter than 3
    // characters uses the whole query as the prefix.
    let qChars = q.toArray();
    let queryPrefix = if (qChars.size() >= 3) {
      Text.fromArray(Array.tabulate(3, func(i : Nat) : Char { qChars[i] }));
    } else {
      q;
    };
    let matched = switch (index.get(queryPrefix)) {
      case null [];
      case (?bucket) bucket;
    };
    let total = matched.size();
    let results = if (total <= maxIcd11Results) {
      matched;
    } else {
      Array.tabulate(maxIcd11Results, func(i : Nat) : Icd11Code { matched[i] });
    };
    { queryText; results; total };
  };

  /// Validate that an ICD-11 code exists in the local table and is selectable
  /// (a leaf node clinicians can assign during a SHA visit).
  //
  // Lazy-seed guard: when the icd11Codes table is empty (which happens
  // after every canister (re)start now that icd11Codes is transient),
  // seed it from seedIcd11Codes() before validating. The guard is
  // idempotent — once seeded, subsequent calls skip the seeding loop.
  public func validateIcd11Code(
    icd11Codes : Map.Map<Text, Icd11Code>,
    code : Text,
  ) : Bool {
    if (icd11Codes.size() == 0) {
      for (seedCode in seedIcd11Codes().values()) {
        icd11Codes.add(seedCode.code, seedCode);
      };
    };
    switch (icd11Codes.get(code)) {
      case null false;
      case (?c) c.isSelectable;
    };
  };

  // ---------------------------------------------------------------------------
  // SHA intervention code mapping
  // ---------------------------------------------------------------------------

  /// Admin-only: add an intervention code mapping entry linking a local
  /// service to its SHA code with the preauth-required flag and tariff.
  /// Rejects duplicate SHA codes.
  public func addInterventionCode(
    interventionCodes : Map.Map<Nat, InterventionCode>,
    nextId : { var next : Nat },
    input : InterventionCodeInput,
  ) : Result<InterventionCode> {
    if (input.shaCode == "" or input.localServiceName == "") {
      return #err(#invalidInput "shaCode and localServiceName are required");
    };
    // Reject duplicate SHA codes.
    let exists = interventionCodes.values().toArray().any(func(c : InterventionCode) : Bool {
      c.shaCode == input.shaCode;
    });
    if (exists) {
      return #err(#invalidInput "duplicate SHA code");
    };
    let id = nextId.next;
    nextId.next := id + 1;
    let record : InterventionCode = {
      id;
      localServiceName = input.localServiceName;
      shaCode = input.shaCode;
      shaDescription = input.shaDescription;
      preauthRequired = input.preauthRequired;
      tariffKES = input.tariffKES;
      category = input.category;
    };
    interventionCodes.add(id, record);
    #ok(record);
  };

  /// List all intervention code mappings.
  public func listInterventionCodes(
    interventionCodes : Map.Map<Nat, InterventionCode>,
  ) : [InterventionCode] {
    interventionCodes.values().toArray();
  };

  /// Get an intervention code mapping by its SHA code.
  public func getInterventionCode(
    interventionCodes : Map.Map<Nat, InterventionCode>,
    shaCode : Text,
  ) : ?InterventionCode {
    interventionCodes.values().toArray().find(func(c : InterventionCode) : Bool {
      c.shaCode == shaCode;
    });
  };

  // ---------------------------------------------------------------------------
  // Integration health monitor
  // ---------------------------------------------------------------------------

  /// Aggregate the per-environment HIE integration health snapshot. Surfaces
  /// the last token refresh, last successful registry call, and last claim
  /// submission outcome. `isReachable` is derived from whether a token has
  /// been refreshed and the cached token is currently valid.
  //
  // NOTE: lastSuccessfulRegistryCall, lastClaimSubmissionOutcome, and
  // lastClaimSubmissionAt are not persisted in the HieCredentials record
  // (the stable state shape is unchanged per the build learnings — no new
  // migration). They are returned as null here. A future migration that
  // adds these fields to HieCredentials can populate them.
  public func getHieHealthStatus(
    credentials : Map.Map<Text, HieCredentials>,
    environment : HieEnvironment,
  ) : HieHealthStatus {
    switch (credentials.get(environmentKey(environment))) {
      case null {
        {
          environment;
          lastTokenRefresh = null;
          lastSuccessfulRegistryCall = null;
          lastClaimSubmissionOutcome = null;
          lastClaimSubmissionAt = null;
          isReachable = false;
        };
      };
      case (?c) {
        {
          environment;
          lastTokenRefresh = c.lastRefreshAt;
          lastSuccessfulRegistryCall = null;
          lastClaimSubmissionOutcome = null;
          lastClaimSubmissionAt = null;
          isReachable = isTokenValid(c);
        };
      };
    };
  };

  // ---------------------------------------------------------------------------
  // HTTP transform callback (canister http_request transform)
  // ---------------------------------------------------------------------------

  /// The canister http_request transform callback for HIE outcalls. Delegates
  /// to the caffeineai-http-outcalls helper to sanitize the response (strip
  /// headers) so the HIE registry/token calls can be safely replicated.
  /// Follows the triageHttpTransform pattern in lib/triage.mo.
  public func hieHttpTransform(
    input : OutCall.TransformationInput,
  ) : OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ---------------------------------------------------------------------------
  // ICD-11 seed table
  // ---------------------------------------------------------------------------

  /// The seed ICD-11 code table — common Kenyan clinical codes spanning
  /// the chapters most relevant to primary and emergency care. Codes are
  /// selectable leaf nodes (isSelectable = true) unless they are chapter/
  /// block navigation entries. Used by main.mo to seed the icd11Codes map
  /// on canister init.
  public func seedIcd11Codes() : [Icd11Code] {
    [
      // Chapter: Circulatory system
      { code = "BA00"; display = "Hypertensive disorders"; chapter = ?"Circulatory system"; block = ?"BA"; category = null; isSelectable = true },
      { code = "BA01"; display = "Essential hypertension"; chapter = ?"Circulatory system"; block = ?"BA"; category = null; isSelectable = true },
      { code = "BA20"; display = "Ischaemic heart diseases"; chapter = ?"Circulatory system"; block = ?"BA"; category = null; isSelectable = true },
      { code = "BA21"; display = "Acute myocardial infarction"; chapter = ?"Circulatory system"; block = ?"BA"; category = null; isSelectable = true },
      // Chapter: Respiratory system
      { code = "CA00"; display = "Acute upper respiratory infections"; chapter = ?"Respiratory system"; block = ?"CA"; category = null; isSelectable = true },
      { code = "CA08"; display = "Pneumonia"; chapter = ?"Respiratory system"; block = ?"CA"; category = null; isSelectable = true },
      { code = "CA23"; display = "Asthma"; chapter = ?"Respiratory system"; block = ?"CA"; category = null; isSelectable = true },
      // Chapter: Digestive system
      { code = "DA00"; display = "Diseases of oral cavity"; chapter = ?"Digestive system"; block = ?"DA"; category = null; isSelectable = true },
      { code = "DA40"; display = "Gastritis and duodenitis"; chapter = ?"Digestive system"; block = ?"DA"; category = null; isSelectable = true },
      // Chapter: Endocrine, nutritional and metabolic
      { code = "5A11"; display = "Diabetes mellitus type 2"; chapter = ?"Endocrine"; block = ?"5A"; category = null; isSelectable = true },
      { code = "5A10"; display = "Diabetes mellitus type 1"; chapter = ?"Endocrine"; block = ?"5A"; category = null; isSelectable = true },
      // Chapter: Infectious diseases
      { code = "1A00"; display = "Cholera"; chapter = ?"Infectious diseases"; block = ?"1A"; category = null; isSelectable = true },
      { code = "1A40"; display = "Typhoid fever"; chapter = ?"Infectious diseases"; block = ?"1A"; category = null; isSelectable = true },
      { code = "1B12"; display = "Tuberculosis"; chapter = ?"Infectious diseases"; block = ?"1B"; category = null; isSelectable = true },
      { code = "1C30"; display = "Malaria"; chapter = ?"Infectious diseases"; block = ?"1C"; category = null; isSelectable = true },
      // Chapter: Injury
      { code = "NA00"; display = "Superficial injury of head"; chapter = ?"Injury"; block = ?"NA"; category = null; isSelectable = true },
      { code = "NB00"; display = "Fracture of skull"; chapter = ?"Injury"; block = ?"NB"; category = null; isSelectable = true },
      // Chapter: Mental health
      { code = "6A70"; display = "Anxiety disorders"; chapter = ?"Mental health"; block = ?"6A"; category = null; isSelectable = true },
      { code = "6A80"; display = "Depressive disorders"; chapter = ?"Mental health"; block = ?"6A"; category = null; isSelectable = true },
      // Chapter: Pregnancy and childbirth
      { code = "JA00"; display = "Pregnancy with abortive outcome"; chapter = ?"Pregnancy"; block = ?"JA"; category = null; isSelectable = true },
      { code = "JD00"; display = "Normal delivery"; chapter = ?"Pregnancy"; block = ?"JD"; category = null; isSelectable = true },
    ];
  };

  // ---------------------------------------------------------------------------
  // JSON / parsing helpers (line/JSON-field based, no JSON dependency)
  // ---------------------------------------------------------------------------

  /// Map an HieEnvironment to its stable storage key. Mirrors the key
  /// convention used by setHieCredentials / getHieCredentials.
  func environmentKey(environment : HieEnvironment) : Text {
    switch (environment) {
      case (#sandbox) "sandbox";
      case (#uat) "uat";
      case (#production) "production";
    };
  };

  /// Extract a JSON string field value (e.g. access_token) from a JSON
  /// response body. Scans for `"field":"..."` and returns the value, or
  /// an empty string on parse failure. Mirrors parseAccessToken in
  /// lib/dha-afyalink.mo.
  func parseJsonField(body : Text, field : Text) : Text {
    let marker = "\"" # field # "\":\"";
    switch (findSubstring(body, marker)) {
      case null "";
      case (?start) {
        let valueStart = start + marker.size();
        extractJsonString(body, valueStart);
      };
    };
  };

  /// Extract the `expires_in` integer field from a JSON token response.
  /// Returns null when the field is absent or unparseable.
  func parseExpiresIn(body : Text) : ?Nat {
    let marker = "\"expires_in\":";
    switch (findSubstring(body, marker)) {
      case null null;
      case (?start) {
        let valueStart = start + marker.size();
        let digits = extractDigits(body, valueStart);
        switch (Nat.fromText(digits)) {
          case null null;
          case (?n) ?n;
        };
      };
    };
  };

  /// Extract a contiguous run of digit characters starting at `start`,
  /// stopping at the first non-digit. Used for parsing numeric JSON fields
  /// like expires_in.
  func extractDigits(body : Text, start : Nat) : Text {
    let chars = body.chars().toArray();
    var i = start;
    var acc : Text = "";
    while (i < chars.size() and chars[i].isDigit()) {
      acc := acc # chars[i].toText();
      i += 1;
    };
    acc;
  };

  /// Extract a JSON string value starting at `start` (position of the
  /// first char after the opening quote). Stops at the closing quote.
  /// Mirrors extractJsonString in lib/dha-afyalink.mo.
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

  /// Substring search returning the char offset of `needle` in `haystack`,
  /// or null when absent. Mirrors findSubstring in lib/dha-afyalink.mo.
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

  // ---------------------------------------------------------------------------
  // Registry response parsers
  // ---------------------------------------------------------------------------

  /// Parse a Client Registry JSON response into a ClientRegistryResult.
  /// Returns null when a required field is missing. The SHA HIE API
  /// response shape is a placeholder; the field names match the
  /// ClientRegistryResult record.
  func parseClientRegistryResult(body : Text, httpStatus : Nat) : ?ClientRegistryResult {
    let crNumber = parseJsonField(body, "crNumber");
    let upi = parseJsonField(body, "upi");
    let nationalId = parseJsonField(body, "nationalId");
    let memberNumber = parseJsonField(body, "memberNumber");
    let fullName = parseJsonField(body, "fullName");
    let dateOfBirth = parseJsonField(body, "dateOfBirth");
    let gender = parseOptionalField(body, "gender");
    if (crNumber == "" or upi == "" or fullName == "") return null;
    ?{
      crNumber;
      upi;
      nationalId;
      memberNumber;
      fullName;
      dateOfBirth;
      gender;
      verifiedAt = Int.abs(Time.now());
    };
  };

  /// Parse a Facility Registry JSON response into a FacilityRegistryResult.
  /// Returns null when a required field is missing.
  func parseFacilityRegistryResult(body : Text, httpStatus : Nat) : ?FacilityRegistryResult {
    let fid = parseJsonField(body, "fid");
    let facilityName = parseJsonField(body, "facilityName");
    let facilityLevel = parseJsonField(body, "facilityLevel");
    let region = parseJsonField(body, "region");
    let kephLevel = parseJsonField(body, "kephLevel");
    if (fid == "" or facilityName == "") return null;
    ?{
      fid;
      facilityName;
      facilityLevel;
      region;
      kephLevel;
      verifiedAt = Int.abs(Time.now());
    };
  };

  /// Parse a Health Worker Registry JSON response into a
  /// HealthWorkerRegistryResult. Returns null when a required field is
  /// missing.
  func parseHealthWorkerRegistryResult(body : Text, httpStatus : Nat) : ?HealthWorkerRegistryResult {
    let puid = parseJsonField(body, "puid");
    let practitionerName = parseJsonField(body, "practitionerName");
    let registrationNumber = parseJsonField(body, "registrationNumber");
    let specialization = parseOptionalField(body, "specialization");
    let facilityFid = parseOptionalField(body, "facilityFid");
    if (puid == "" or practitionerName == "" or registrationNumber == "") return null;
    ?{
      puid;
      practitionerName;
      registrationNumber;
      specialization;
      facilityFid;
      verifiedAt = Int.abs(Time.now());
    };
  };

  /// Extract an optional JSON string field. Returns null when the field is
  /// absent or its value is the JSON null literal; returns ?value otherwise.
  func parseOptionalField(body : Text, field : Text) : ?Text {
    let marker = "\"" # field # "\":";
    switch (findSubstring(body, marker)) {
      case null null;
      case (?start) {
        let valueStart = start + marker.size();
        let chars = body.chars().toArray();
        let quoteChar : Char = Nat32.toChar(34);
        let nullChar : Char = 'n';
        // Skip whitespace after the colon.
        var i = valueStart;
        while (i < chars.size() and chars[i].isWhitespace()) { i += 1 };
        if (i < chars.size() and Char.equal(chars[i], nullChar)) {
          // JSON null literal — field present but null.
          null
        } else if (i < chars.size() and Char.equal(chars[i], quoteChar)) {
          // JSON string value — extract up to the closing quote.
          ?extractJsonString(body, i + 1)
        } else {
          null
        };
      };
    };
  };
};
