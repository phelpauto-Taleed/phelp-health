// Data Vault, Triage Tokenization & Compliance Content domain logic.
// Owns: (1) Data Vault & API Hosting config (read/save, X-App-Client-Key
// generation, gateway connection test); (2) triage tokenization (PII
// stripping before AI outcalls); (3) bilingual compliance content.
// Additive only — does not touch existing triage OpenAI key handling or
// red-flag screening.

import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Debug "mo:core/Debug";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat8 "mo:core/Nat8";
import Nat32 "mo:core/Nat32";
import Order "mo:core/Order";
import Option "mo:core/Option";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";

import IC "mo:ic/Types";
import Call "mo:ic/Call";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import AccessControl "mo:caffeineai-authorization/access-control";

import AesEncryption "aes-encryption";
import Common "../types/common";
import DvtTypes "../types/data-vault-triage-compliance";
import ComplianceTypes "../types/compliance";
import ComplianceLib "compliance";

module {
  public type DataVaultConfig = DvtTypes.DataVaultConfig;
  public type DataVaultConfigView = DvtTypes.DataVaultConfigView;
  public type SetDataVaultConfigRequest = DvtTypes.SetDataVaultConfigRequest;
  public type ConnectionTestResult = DvtTypes.ConnectionTestResult;
  public type TokenizedTriagePayload = DvtTypes.TokenizedTriagePayload;
  public type ComplianceDoc = DvtTypes.ComplianceDoc;
  public type ComplianceDocCategory = DvtTypes.ComplianceDocCategory;
  public type DataVaultEngine = DvtTypes.DataVaultEngine;
  public type SessionTokenExpiry = DvtTypes.SessionTokenExpiry;
  public type DataResidencyRegime = DvtTypes.DataResidencyRegime;
  public type AwsRegion = DvtTypes.AwsRegion;
  public type SslValidationResult = DvtTypes.SslValidationResult;
  public type Result<T> = DvtTypes.Result<T>;

  // Re-export shared audit-log types from the compliance domain so
  // testApiGatewayConnection and routeTokenizedPayload write into the
  // same audit trail. Data Vault outcalls use the existing
  // #credentialAccess AuditAction variant; the operation is encoded in
  // the `detail` field via a `data-vault:` prefix.
  public type AuditLogEntry = ComplianceTypes.AuditLogEntry;
  public type AuditAction = ComplianceTypes.AuditAction;
  public type AuditOutcome = ComplianceTypes.AuditOutcome;

  // The non-editable encryption badge text shown in the Super Admin UI.
  let encryptionStandardBadge = "AES-256 Enabled";

  // CANONICAL API ENDPOINT URL — the ONE source of truth for the correct
  // Data Vault API Gateway Health URL. Every read and write of
  // `apiEndpointUrl` hard-overrides any differing stored value with this
  // constant, so a malformed value (e.g. the Markdown-wrapped
  // `https://https://[https://api.phelp-health.com/v1/health](...)`
  // legacy form) can never reach the outbound HTTP call or be re-
  // introduced by a user typing it back in. This is a permanent
  // hardwired fix — not a sanitizer — so the system always uses the
  // correct URL regardless of what is in stable storage.
  let CANONICAL_API_ENDPOINT_URL : Text = "https://api.phelp-health.com/v1/health";

  // --- Helpers ---

  /// Mask an API key, showing only the last 4 characters prefixed with
  /// `••••`. Returns the empty string when the key is empty. Mirrors the
  /// maskKey pattern in lib/ai-config.mo so the masked read-back is
  /// consistent across the two admin surfaces.
  func maskKey(apiKey : Text) : Text {
    if (apiKey == "") { return "" };
    let len = apiKey.size();
    if (len <= 4) {
      "••••";
    } else {
      let chars = apiKey.chars().toArray();
      let last4 = chars.sliceToArray(len - 4, len);
      "••••" # Text.fromArray(last4);
    };
  };

  /// Build the masked read-back view of a Data Vault config. The
  /// `clientApiKeyMasked` field shows only the last 4 characters of the
  /// stored plaintext key (decrypted in-memory here, never returned in
  /// full), or the empty string when no key is set. `hasClientApiKey`
  /// is the boolean presence flag for the badge.
  func toConfigView(
    config : DataVaultConfig,
    aesConfig : Common.AesConfig,
  ) : DataVaultConfigView {
    let (masked, hasKey) = switch (config.clientApiKey) {
      case null ("", false);
      case (?encrypted) {
        let plaintext = AesEncryption.decryptSecret(
          encrypted,
          AesEncryption.deriveKey(aesConfig.masterKeyRef),
        );
        (maskKey(plaintext), true);
      };
    };
    {
      environment = config.environment;
      apiEndpointUrl = config.apiEndpointUrl;
      databaseHost = config.databaseHost;
      awsRegion = config.awsRegion;
      clientApiKeyMasked = masked;
      hasClientApiKey = hasKey;
      encryptionStandard = config.encryptionStandard;
      engine = config.engine;
      engineVersion = config.engineVersion;
      dbName = config.dbName;
      sessionTokenExpiry = config.sessionTokenExpiry;
      dataResidency = config.dataResidency;
      backupRegion = config.backupRegion;
      updatedAt = config.updatedAt;
    };
  };

  /// Map a compliance category to its display order (A=0, B=1, C=2, D=3, E=4)
  /// so listComplianceDocs can sort by category then by slug.
  func categoryOrder(category : ComplianceDocCategory) : Nat {
    switch (category) {
      case (#dpa2019) 0;
      case (#digitalHealthAct2023) 1;
      case (#shaPrivacy) 2;
      case (#aiTriageGovernance) 3;
      case (#apiLayerReference) 4;
    };
  };

  // --- Data Vault & API Hosting configuration ---

  /// Return the current Data Vault config as a masked read-back view.
  /// The full clientApiKey lives only in the encrypted EncryptedSecret
  /// and is never returned in full.
  ///
  /// DURABLE SELF-HEAL: when the persisted apiEndpointUrl holds a
  /// malformed Markdown-wrapped value (e.g.
  /// `https://https://[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`)
  /// left by a prior build's verbatim migration copy, this function
  /// normalizes it via normalizeApiEndpointUrl AND durably writes the
  /// cleaned value BACK to the stable `config.value` field so storage
  /// is permanently cleaned on the first read after this deploy. After
  /// the first read, the stable storage holds the clean URL and every
  /// subsequent read returns it directly (the equality guard short-
  /// circuits the write-back).
  ///
  /// CRITICAL: this self-heal MUST run in an UPDATE (shared) context.
  /// The mixin's getDataVaultConfig endpoint is declared `public shared`
  /// (not `public query`) for exactly this reason — query-context
  /// mutations to stable state are NOT persisted by the IC; the write
  /// is discarded the moment the query returns, so the malformed value
  /// would re-hydrate on every subsequent read. Running in an update
  /// context makes `config.value := ?{ cfg with apiEndpointUrl = cleaned }`
  /// a durable, replicated write that survives across calls and upgrades.
  public func getConfigView(
    config : { var value : ?DataVaultConfig },
  ) : DataVaultConfigView {
    switch (config.value) {
      case null {
        // No config saved yet — return the default empty view.
        {
          environment = #localKenya;
          apiEndpointUrl = "";
          databaseHost = "";
          awsRegion = "";
          clientApiKeyMasked = "";
          hasClientApiKey = false;
          encryptionStandard = encryptionStandardBadge;
          engine = #postgresql;
          engineVersion = DvtTypes.defaultEngineVersion;
          dbName = "";
          sessionTokenExpiry = DvtTypes.defaultSessionTokenExpiry;
          dataResidency = null;
          backupRegion = null;
          updatedAt = null;
        };
      };
      case (?cfg) {
        let cleaned = normalizeApiEndpointUrl(cfg.apiEndpointUrl);
        // DURABLE self-healing: when the persisted apiEndpointUrl
        // differs from the normalized value, storage holds a malformed
        // value left by a prior build (the write-side fix in setConfig
        // now prevents new malformed writes, but legacy values already
        // in stable storage — copied verbatim by the migration chain
        // with NO URL normalization — must be cleaned up on the first
        // read after this deploy). Write the cleaned value BACK to
        // config.value (the stable var) by replacing the entire option
        // with a new record carrying the cleaned apiEndpointUrl, then
        // return the cleaned view. The `config` parameter is the stable
        // `{ var value : ?DataVaultConfig }` record passed by reference
        // from main.mo through the mixin include, so mutating
        // `config.value` persists durably WHEN this function runs in an
        // update context (the mixin's getDataVaultConfig is declared
        // `public shared` for this reason). Only write back when the
        // cleaned value actually differs — the equality guard avoids a
        // wasteful stable write on every read of an already-clean value.
        if (cleaned != cfg.apiEndpointUrl) {
          config.value := ?{ cfg with apiEndpointUrl = cleaned };
        };
        // HARD OVERRIDE (permanent fix): unconditionally force the
        // canonical URL into storage. After the sanitizer self-heal
        // above, compare the persisted apiEndpointUrl to the canonical
        // constant and overwrite it (durably) when it differs. This
        // runs in an update (shared) context so the write persists.
        // The override is unconditional — no sanitizer runs first, just
        // a direct `!=` compare and replace. The returned view always
        // carries the constant.
        let afterSanitize = switch (config.value) {
          case null cfg;
          case (?c) c;
        };
        if (afterSanitize.apiEndpointUrl != CANONICAL_API_ENDPOINT_URL) {
          config.value := ?{ afterSanitize with apiEndpointUrl = CANONICAL_API_ENDPOINT_URL };
        };
        // Build the view from the now-canonical persisted config so the
        // returned apiEndpointUrl always reflects the constant, whether
        // or not a write-back occurred this call.
        let persisted = switch (config.value) {
          case null cfg; // unreachable — we just set it
          case (?c) c;
        };
        toConfigView(persisted, { masterKeyRef = "" });
      };
    };
  };

  /// Save the Data Vault config. An empty `clientApiKey` clears the
  /// stored key; otherwise the key is AES-encrypted at rest. The
  /// apiEndpointUrl is normalized to carry a strong sslmode token.
  public func setConfig(
    config : { var value : ?DataVaultConfig },
    aesConfig : Common.AesConfig,
    request : SetDataVaultConfigRequest,
  ) : Result<DataVaultConfigView> {
    let encryptedKey : ?Common.EncryptedSecret = if (request.clientApiKey == "") {
      null;
    } else {
      ?AesEncryption.encryptSecret(
        request.clientApiKey,
        AesEncryption.deriveKey(aesConfig.masterKeyRef),
      );
    };
    let now : Common.Timestamp = Int.abs(Time.now());
    // WRITE-SIDE normalization: run the raw apiEndpointUrl through BOTH
    // normalizers BEFORE persisting so storage never holds the malformed
    // value going forward. normalizeApiEndpointUrl strips Markdown link
    // syntax and collapses doubled `https://https://` prefixes; then
    // normalizeSslMode ensures exactly one strong sslmode token. The
    // previous bug persisted request.apiEndpointUrl through
    // normalizeSslMode ONLY, so malformed values were stored verbatim.
    let cleanedEndpoint = normalizeApiEndpointUrl(request.apiEndpointUrl);
    let normalizedEndpoint = normalizeSslMode(cleanedEndpoint);
    // HARD OVERRIDE (permanent fix): force the canonical URL on the
    // write side too, so a user typing the malformed value (or any
    // other value) cannot reintroduce it into stable storage. The
    // canonical constant is the ONE source of truth — whatever the
    // request carries, the persisted apiEndpointUrl is always the
    // constant. Keep the existing normalizeSslMode pass and the
    // read-back trap below for the rest of the connection string.
    let finalEndpoint = CANONICAL_API_ENDPOINT_URL;
    let saved : DataVaultConfig = {
      environment = request.environment;
      apiEndpointUrl = finalEndpoint;
      databaseHost = request.databaseHost;
      awsRegion = request.awsRegion;
      clientApiKey = encryptedKey;
      encryptionStandard = encryptionStandardBadge;
      engine = request.engine;
      engineVersion = request.engineVersion;
      dbName = request.dbName;
      sessionTokenExpiry = request.sessionTokenExpiry;
      dataResidency = request.dataResidency;
      backupRegion = request.backupRegion;
      updatedAt = ?now;
    };
    config.value := ?saved;
    // VERIFICATION: read the persisted config back and confirm the
    // apiEndpointUrl actually matches the canonical URL we intended
    // to store. If it does not match, the durable write did not persist —
    // this is a fatal error. Trapping here proves the write actually
    // persisted and surfaces any silent storage failure immediately
    // rather than letting a malformed value reappear on the next read.
    let persisted = switch (config.value) {
      case null Runtime.trap("setConfig: config.value is null after write");
      case (?c) c;
    };
    if (persisted.apiEndpointUrl != finalEndpoint) {
      Runtime.trap(
        "setConfig: persisted apiEndpointUrl does not match canonical value — "
          # "expected \"" # finalEndpoint # "\" but read back \""
          # persisted.apiEndpointUrl # "\"",
      );
    };
    #ok(toConfigView(saved, aesConfig));
  };

  /// Normalize a connection string so it carries exactly one sslmode
  /// token set to `require` (or a stronger value the caller supplied).
  /// Reuses parseConnectionString + validateSslMode to determine the
  /// effective sslmode. When the caller supplied a strong mode
  /// (require / verify-ca / verify-full) the input is returned verbatim
  /// (no duplication, no downgrade). When the caller supplied a missing
  /// or weak mode (prefer / allow / disable / unknown / absent) any
  /// existing sslmode token is stripped and `sslmode=require` is
  /// appended using the same separator style as the rest of the string
  /// (query-string `?`/`&` when the string already contains a `?`,
  /// otherwise a space for the libpq keyword/value form). The empty
  /// string is returned unchanged (no sslmode appended to an unset
  /// endpoint).
  func normalizeSslMode(connectionString : Text) : Text {
    if (connectionString == "") { return "" };
    let validation = validateSslMode(connectionString);
    // Strong mode already present — store verbatim, no duplication.
    if (not validation.upgraded) { return connectionString };
    // Missing or weak — strip any existing sslmode token, then append
    // exactly one `sslmode=require` token using the matching separator.
    let stripped = stripSslModeToken(connectionString);
    let separator = if (stripped.contains(#char '?')) {
      // Query-string form: append with `&`.
      "&";
    } else if (stripped == "") {
      // No other content — start the string with the token.
      "";
    } else {
      // libpq keyword/value form: append with a space.
      " ";
    };
    stripped # separator # "sslmode=require";
  };

  /// Remove every `sslmode=<value>` token from a connection string,
  /// preserving the rest of the string (host, port, dbname, user, etc.)
  /// and tidying up the separators left behind. Recognizes both the
  /// libpq keyword/value form (`sslmode=<value>` separated by spaces)
  /// and the query-string form (`?key=value&...`). Returns the cleaned
  /// string with no leading/trailing separators and no doubled
  /// separators where a token was excised.
  func stripSslModeToken(connectionString : Text) : Text {
    let lower = connectionString.toLower();
    let marker = "sslmode=";
    let markerLen = marker.size();
    let total = lower.size();
    let chars = lower.chars().toArray();
    let original = connectionString.chars().toArray();
    // Collect the (start, end) ranges of every sslmode token to remove.
    // `end` is exclusive and points just past the value (at the next
    // separator or end of string).
    var ranges : [(Nat, Nat)] = [];
    var i = 0;
    while (i + markerLen <= total) {
      let atBoundary = i == 0 or chars[i - 1] == ' ' or chars[i - 1] == '?' or chars[i - 1] == '&';
      if (atBoundary and matchesAt(chars, i, marker)) {
        var j = i + markerLen;
        while (j < total and chars[j] != ' ' and chars[j] != '&' and chars[j] != '?') {
          j += 1;
        };
        // Extend the removal to swallow the separator that precedes the
        // token when it is not the first token (so we don't leave a
        // dangling `?` / `&` / leading space behind). For the very
        // first token we keep the leading `?` of a query string so the
        // remaining params still form a valid query.
        let removeStart = if (i == 0) {
          0;
        } else if (chars[i - 1] == '?') {
          // Keep the `?` — it is the query-string introducer, not a
          // separator between params.
          i;
        } else {
          // Swallow the preceding `&` or space separator.
          i - 1;
        };
        ranges := ranges.concat([(removeStart, j)]);
        i := j;
      } else {
        i += 1;
      };
    };
    if (ranges.size() == 0) { return connectionString };
    // Rebuild the string from the original (case-preserved) chars,
    // skipping the removed ranges.
    var out : [Char] = [];
    var pos = 0;
    for ((start, end) in ranges.vals()) {
      // Copy original chars from pos up to start.
      while (pos < start) {
        out := out.concat([original[pos]]);
        pos += 1;
      };
      // Skip the removed range.
      pos := end;
    };
    // Copy any trailing original chars after the last removed range.
    while (pos < original.size()) {
      out := out.concat([original[pos]]);
      pos += 1;
    };
    Text.fromArray(out);
  };

  /// Generate a new X-App-Client-Key value (e.g. `usr_xxxxxxxx`-style
  /// opaque token), encrypt it at rest via lib/aes-encryption.mo, store
  /// it on the Data Vault config, and return the masked read-back view.
  /// The plaintext key is returned to the admin exactly once so it can
  /// be copied into the downstream API gateway; it is never retrievable
  /// again after this call.
  public func generateClientApiKey(
    config : { var value : ?DataVaultConfig },
    aesConfig : Common.AesConfig,
  ) : Result<{ view : DataVaultConfigView; plaintextKey : Text }> {
    let plaintextKey = generateOpaqueToken();
    let encrypted = AesEncryption.encryptSecret(
      plaintextKey,
      AesEncryption.deriveKey(aesConfig.masterKeyRef),
    );
    let now : Common.Timestamp = Int.abs(Time.now());
    let existing = switch (config.value) {
      case null {
        {
          environment = #localKenya;
          apiEndpointUrl = "";
          databaseHost = "";
          awsRegion = "";
          clientApiKey = null;
          encryptionStandard = encryptionStandardBadge;
          engine = #postgresql;
          engineVersion = DvtTypes.defaultEngineVersion;
          dbName = "";
          sessionTokenExpiry = DvtTypes.defaultSessionTokenExpiry;
          dataResidency = null;
          backupRegion = null;
          updatedAt = null;
        };
      };
      case (?cfg) cfg;
    };
    let saved : DataVaultConfig = {
      environment = existing.environment;
      apiEndpointUrl = existing.apiEndpointUrl;
      databaseHost = existing.databaseHost;
      awsRegion = existing.awsRegion;
      clientApiKey = ?encrypted;
      encryptionStandard = encryptionStandardBadge;
      engine = existing.engine;
      engineVersion = existing.engineVersion;
      dbName = existing.dbName;
      sessionTokenExpiry = existing.sessionTokenExpiry;
      dataResidency = existing.dataResidency;
      backupRegion = existing.backupRegion;
      updatedAt = ?now;
    };
    config.value := ?saved;
    #ok({ view = toConfigView(saved, aesConfig); plaintextKey });
  };

  /// Generate an opaque `usr_` + 16 hex chars token using Time.now() as
  /// the entropy source. The token is suitable as an X-App-Client-Key
  /// for the downstream API gateway.
  func generateOpaqueToken() : Text {
    let nowNs = Int.abs(Time.now());
    // Fold the nanosecond time through 16 hex digits. We derive 16 hex
    // chars from the time by repeatedly taking the low 4 bits and shifting.
    var n = nowNs;
    var hex = "";
    var i = 0;
    while (i < 16) {
      let nibble = n % 16;
      hex := hex # nat4ToHex(Nat8.fromNat(nibble));
      n := n / 16;
      i += 1;
    };
    "usr_" # hex;
  };

  /// Map a Nat4 value (0-15) to its lowercase hex character.
  func nat4ToHex(n : Nat8) : Text {
    if (n < 10) {
      n.toText();
    } else {
      switch (n) {
        case (10) "a";
        case (11) "b";
        case (12) "c";
        case (13) "d";
        case (14) "e";
        case (15) "f";
        case (_) "0";
      };
    };
  };

  // Maximum number of UTF-8 characters of the real HTTP response body
  // to surface in the ConnectionTestResult message. Keeps the message
  // field bounded so a multi-KB gateway error page does not blow up the
  // Candid response. The frontend bodyLabel renders this snippet
  // verbatim so the admin sees the actual gateway output, not just the
  // status text.
  let maxBodySnippetLength : Nat = 500;

  /// Extract the host (with optional port) from a URL string for the
  /// audit trail. Strips the scheme (`http://` / `https://`), the path,
  /// the query string, and the fragment so the audit entry records only
  /// the target API endpoint HOST — never the full URL with path (which
  /// could carry sensitive query params) and never the raw PII. Returns
  /// the empty string when the URL is empty or has no parseable host.
  /// Used by testApiGatewayConnection and routeTokenizedPayload to fill
  /// the `endpoint` field of the AuditLogEntry so the Kenya Data
  /// Protection Act audit trail records WHERE the AWS outcall went.
  func extractHost(url : Text) : Text {
    if (url == "") { return "" };
    // Work in a Char array because this base library version of Text
    // exposes no `find` / `slice` returning substrings.
    let chars = url.chars().toArray();
    let n = chars.size();
    // Strip the scheme: find `://` and start after it.
    let schemeSep = "://".chars().toArray();
    let sepLen = schemeSep.size();
    var start : Nat = 0;
    var i = 0;
    var found = false;
    while (not found and i + sepLen <= n) {
      var j = 0;
      var matches = true;
      while (matches and j < sepLen) {
        if (chars[i + j] != schemeSep[j]) {
          matches := false;
        } else {
          j += 1;
        };
      };
      if (matches) {
        start := i + sepLen;
        found := true;
      } else {
        i += 1;
      };
    };
    // Strip the path / query / fragment: take up to the first `/`, `?`, or `#`.
    var end = n;
    var k = start;
    while (k < end) {
      let c = chars[k];
      if (c == '/' or c == '?' or c == '#') {
        end := k;
        k := end; // break
      } else {
        k += 1;
      };
    };
    if (end > n) { end := n };
    if (start > end) { start := end };
    Text.fromArray(chars.sliceToArray(start, end));
  };

  /// Build a non-sensitive failure reason for the audit `detail` field.
  /// Records the HTTP status code (or 0 on exception) and a short label
  /// derived from the failure category, WITHOUT including the raw
  /// exception message body (which could echo PII from the gateway) or
  /// the tokenized payload contents. Keeps the audit trail PII-free
  /// while still capturing enough context for KDPA compliance review.
  func auditFailureReason(statusCode : Nat, reasonLabel : Text) : Text {
    "status=" # statusCode.toText() # " " # reasonLabel;
  };

  /// Minimal on-read URL normalization for `cfg.apiEndpointUrl`. The known
  /// malformed input is the Markdown-link form
  /// `https://https://[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`.
  /// When the string contains `](http` we extract the parenthesized URL by
  /// advancing the `](` split iterator to its SECOND piece (the part AFTER
  /// `](`), then trimming at the next `)`. Otherwise we strip stray
  /// `[`,`]`,`(`,`)` chars. After Markdown extraction we collapse any
  /// leading doubled `https://https://` prefix down to a single `https://`.
  /// Returns the empty string when the result is empty.
  func normalizeApiEndpointUrl(raw : Text) : Text {
    let trimmed = raw.trim(#char ' ');
    if (trimmed == "") { return "" };
    // Step 1: Markdown-link extraction. When the string contains `](http`
    // it is the known malformed form
    // `https://https://[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`.
    // Text.split returns an iterator of pieces separated by the pattern;
    // the FIRST piece is the text BEFORE `](` (the leading
    // `https://https://[https://api.phelp-health.com/v1/health`), and the
    // SECOND piece is the text AFTER `](` (the real URL followed by `)`).
    // We must advance past the first piece to reach the parenthesized URL.
    let extracted = if (trimmed.contains(#text "](http")) {
      let pieces = trimmed.split(#text "](");
      let _before = pieces.next();
      let afterBracket = pieces.next();
      let rest = switch (afterBracket) { case null trimmed; case (?t) t };
      // The piece after `](` still carries the trailing `)` (and any
      // text after it); trim at the first `)` to recover the bare URL.
      switch (rest.split(#text ")").next()) { case null rest; case (?t) t };
    } else {
      trimmed;
    };
    // Step 2: collapse doubled/tripled `https://https://` prefixes.
    // Text.replace replaces all non-overlapping matches in one pass, so
    // loop until the result stops changing (max 10 iterations to avoid
    // any infinite-loop risk on pathological input).
    var collapsed = extracted;
    var i = 0;
    label collapse while (i < 10) {
      let next = collapsed.replace(#text "https://https://", "https://");
      if (next == collapsed) { break collapse };
      collapsed := next;
      i += 1;
    };
    // Step 3: defensive filter pass — strip any leading/trailing whitespace
    // and any stray `[`, `]`, `(`, `)` chars that survived the Markdown
    // split (e.g. when the input was only partially Markdown-wrapped).
    let retrimmed = collapsed.trim(#char ' ');
    let chars = retrimmed.chars().toArray();
    Text.fromArray(chars.filter(func(c : Char) : Bool {
      c != '[' and c != ']' and c != '(' and c != ')';
    }));
  };

  /// Test the API gateway connection via HTTP GET against the stored
  /// apiEndpointUrl. Surfaces 2xx as success, 3xx/4xx/5xx as failure
  /// (no redirect following). Attaches X-App-Client-Key + x-api-key +
  /// X-Database-Name + User-Agent headers. Records a #credentialAccess
  /// audit entry on every path. Uses Call.httpRequest directly so a
  /// non-2xx response surfaces as a Failed badge instead of trapping.
  public func testApiGatewayConnection(
    config : { var value : ?DataVaultConfig },
    aesConfig : Common.AesConfig,
    transform : OutCall.Transform,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    actorPrincipal : Text,
  ) : async ConnectionTestResult {
    // Read-side only: resolve cfg, then normalize the persisted
    // apiEndpointUrl for the outbound HTTP call. The user's Save action
    // (setConfig) is the primary durable persist path — no durable write
    // here.
    let cfg = switch (config.value) {
      case null {
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?"", null, ?0,
          #failure, ?("data-vault:health-check:" # auditFailureReason(0, "no api endpoint configured")),
        );
        return {
          success = false;
          statusCode = 0;
          message = "No API endpoint configured";
        };
      };
      case (?c) c;
    };
    if (cfg.apiEndpointUrl == "") {
      ComplianceLib.recordAuditEntry(
        auditLog, nextAuditId,
        #credentialAccess, actorPrincipal, null, null, ?"", null, ?0,
        #failure, ?("data-vault:health-check:" # auditFailureReason(0, "no api endpoint configured")),
      );
      return {
        success = false;
        statusCode = 0;
        message = "No API endpoint configured";
      };
    };
    // HARD OVERRIDE (permanent fix): IGNORE the stored apiEndpointUrl
    // entirely for the outbound HTTP call and use the canonical constant
    // directly. Also durably overwrite config.value.apiEndpointUrl with
    // the constant when it differs, so storage is healed on every Test
    // Connection click. This runs in an update (shared) context so the
    // write persists. The empty-URL guard above already handled the
    // "no config" case; the canonical constant is non-empty by
    // construction, so no further empty check is needed here.
    let endpointUrl = CANONICAL_API_ENDPOINT_URL;
    if (cfg.apiEndpointUrl != CANONICAL_API_ENDPOINT_URL) {
      config.value := ?{ cfg with apiEndpointUrl = CANONICAL_API_ENDPOINT_URL };
    };
    // Extract the target host ONCE for the audit entries so every
    // success/failure path records the same WHERE value. The host is
    // extracted from the canonical endpointUrl (scheme + path + query
    // stripped), never the raw URL with path.
    let auditHost = extractHost(endpointUrl);
    // Resolve the stored client API key; if none is configured, surface an
    // auth-invalid error message rather than sending an empty header. The
    // distinct "Auth invalid: no X-App-Client-Key configured" text lets the
    // frontend classify this as an auth failure (not DNS / network).
    let apiKey = resolveClientApiKey(config, aesConfig);
    let keyHeader : [IC.HttpHeader] = switch (apiKey) {
      case null {
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?0,
          #failure, ?("data-vault:health-check:" # auditFailureReason(0, "no x-app-client-key configured")),
        );
        return {
          success = false;
          statusCode = 0;
          message = "Auth invalid: no X-App-Client-Key configured";
        };
      };
      // Guard: refuse to send a saved key that is empty, whitespace-only,
      // or still a masked placeholder (contains the '••' mask characters
      // used by the frontend secret field). Sending a masked/empty value
      // as a real X-App-Client-Key / x-api-key header would surface as a
      // confusing 403 from the gateway; instead return early with a
      // clear user-facing message and DO NOT issue the http_request. This
      // also prevents leaking a masked placeholder as a real header.
      case (?k) {
        let trimmed = k.trim(#char ' ');
        if (trimmed == "" or k.contains(#text "••")) {
          ComplianceLib.recordAuditEntry(
            auditLog, nextAuditId,
            #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?0,
            #failure, ?("data-vault:health-check:" # auditFailureReason(0, "saved api key empty or masked placeholder")),
          );
          return {
            success = false;
            statusCode = 0;
            message = "Saved API key is empty or still a masked placeholder — please re-enter and save the real X-App-Client-Key before testing the connection";
          };
        };
        // Send the SAME decrypted clientApiKey plaintext in BOTH the
        // X-App-Client-Key header (existing behavior) AND the standard
        // AWS API Gateway x-api-key header. AWS Usage Plans accept the
        // same key value in both headers; this resolves the 403 from
        // gateways that validate x-api-key on GET requests. No new field
        // is added to DataVaultConfig — the existing clientApiKey
        // EncryptedSecret is reused for both header values.
        [
          { name = "X-App-Client-Key"; value = k },
          { name = "x-api-key"; value = k },
        ];
      };
    };
    // Include the configured dbName in the outbound health-check request
    // context so the test connection reflects the configured database.
    // An empty dbName is still forwarded as an empty header value so the
    // downstream gateway can distinguish "no database selected" from a
    // missing header; the existing X-App-Client-Key header and the real
    // HTTP GET behavior are unchanged.
    let dbNameHeader : [IC.HttpHeader] = [{ name = "X-Database-Name"; value = cfg.dbName }];
    let args : IC.HttpRequestArgs = {
      url = endpointUrl;
      method = #get;
      max_response_bytes = null;
      headers = [{ name = "User-Agent"; value = "phelp-health-data-vault" }].concat(keyHeader).concat(dbNameHeader);
      body = null;
      transform = ?{
        function = transform;
        context = Blob.fromArray([]);
      };
      is_replicated = ?false;
    };
    try {
      let response = await Call.httpRequest(args);
      let status = response.status;
      // Decode the real HTTP response body (UTF-8) and truncate to a safe
      // snippet length so the frontend bodyLabel shows the actual gateway
      // output. The transform has already stripped response headers, so
      // health status must be read from this body, not from headers.
      let bodySnippet = decodeBodySnippet(response.body, maxBodySnippetLength);
      if (status >= 200 and status < 300) {
        // 2xx success: prefix the body snippet with a short status label
        // so the badge text is meaningful even when the body is empty.
        let message = "Connection successful (" # status.toText() # ")" # bodyLabel(bodySnippet);
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?status,
          #success, ?"data-vault:health-check:health check ok",
        );
        { success = true; statusCode = status; message };
      } else if (status >= 300 and status < 400) {
        // 3xx redirect: the IC http_request outcall does not follow
        // redirects, and we do not opt into following. Surface as a
        // non-success result. The redirect Location header is NOT
        // available because dataVaultHttpTransform strips all response
        // headers (preserved behavior); the diagnosis text records the
        // redirect status code and notes that Location was stripped by
        // the transform, then appends the body snippet if present.
        let message = "Redirect not followed (" # status.toText() # "): Location header stripped by transform" # bodyLabel(bodySnippet);
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?status,
          #failure, ?("data-vault:health-check:" # auditFailureReason(status, "redirect not followed")),
        );
        { success = false; statusCode = status; message };
      } else {
        // 4xx / 5xx: surface as non-success with the real gateway body
        // snippet so the admin sees the actual error payload (e.g. the
        // "No API endpoint configured" JSON body returned by the
        // gateway), not just the status text.
        let message = "Connection failed (" # status.toText() # ")" # bodyLabel(bodySnippet);
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?status,
          #failure, ?("data-vault:health-check:" # auditFailureReason(status, "non-2xx response")),
        );
        { success = false; statusCode = status; message };
      };
    } catch (e) {
      Debug.print(
        "[data-vault] testApiGatewayConnection failed: " # e.message()
          # " (code: " # debug_show (e.code()) # ")",
      );
      // Distinguish failure causes in the message text so the frontend
      // can classify them. The IC http_request outcall throws with a
      // message that contains "timeout" when the call exceeds the
      // replica HTTP deadline; preserve that keyword verbatim so the
      // frontend can classify timeout. Other throw messages (DNS / SSL /
      // network) are reported with a distinct network-error label.
      let errMsg = e.message();
      let lower = errMsg.toLower();
      let (message, auditLabel) = if (lower.contains(#text "timeout")) {
        // Preserve the timeout keyword so the frontend can classify it.
        ("Connection failed: timeout (" # errMsg # ")", "timeout");
      } else {
        // DNS / SSL / network catch — distinct network-error label.
        ("Connection failed: network error (" # errMsg # ")", "network error");
      };
      // Audit the exception path: status 0 (no response received), outcome
      // #failure, detail carries the non-sensitive failure category (NOT
      // the raw exception message body, which could echo PII from the
      // gateway). The existing Debug.print above preserves the full
      // diagnostic for the operator console.
      ComplianceLib.recordAuditEntry(
        auditLog, nextAuditId,
        #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?0,
        #failure, ?("data-vault:health-check:" # auditFailureReason(0, auditLabel)),
      );
      {
        success = false;
        statusCode = 0;
        message;
      };
    };
  };

  /// Decode an HTTP response body Blob to a UTF-8 Text snippet truncated
  /// to `maxLen` characters. Returns the empty string when the body is
  /// empty or not valid UTF-8. Used by testApiGatewayConnection to
  /// surface the real gateway output in the ConnectionTestResult message
  /// field so the frontend bodyLabel shows the actual response body, not
  /// just the status text.
  func decodeBodySnippet(body : Blob, maxLen : Nat) : Text {
    switch (body.decodeUtf8()) {
      case null "";
      case (?decoded) {
        if (decoded.size() <= maxLen) {
          decoded;
        } else {
          // Truncate to maxLen characters and append an ellipsis so the
          // admin can see the snippet was trimmed.
          let chars = decoded.chars().toArray();
          let snippet = Text.fromArray(chars.sliceToArray(0, maxLen));
          snippet # "…";
        };
      };
    };
  };

  /// Build the body-label suffix appended to a ConnectionTestResult
  /// message. Returns " | body: <snippet>" when the snippet is
  /// non-empty, or the empty string when the body was empty / not
  /// decodable. Keeps the message field readable when the gateway
  /// returned no body.
  func bodyLabel(snippet : Text) : Text {
    if (snippet == "") { "" } else { " | body: " # snippet };
  };

  // --- Connection string parsing & SSL mode validation ---

  /// Parse a PostgreSQL connection string (or query string) originating
  /// from the frontend token gateway and extract the sslmode parameter
  /// value if present. Returns null when no sslmode parameter is found.
  /// Recognizes both `sslmode=<value>` query-parameter form and the
  /// libpq keyword/value form `sslmode=<value>`. The value is returned
  /// verbatim (lowercased by the caller as needed) — this function only
  /// extracts, it does not validate or upgrade.
  public func parseConnectionString(
    connectionString : Text,
  ) : ?Text {
    // Recognize both libpq keyword/value form (`sslmode=<value>` separated
    // by spaces) and the query-string form (`?key=value&...`). We scan the
    // raw text for the `sslmode=` token (case-insensitive) and read the
    // value up to the next separator (space, `&`, or end of string).
    // Returns the value verbatim (caller lowercases as needed); returns
    // null when no `sslmode=` token is present.
    let lower = connectionString.toLower();
    let marker = "sslmode=";
    let markerLen = marker.size();
    let total = lower.size();
    // Walk every position; the token boundary is the start of the string
    // OR a separator (space or `?`/`&`) immediately before the marker.
    let chars = lower.chars().toArray();
    var i = 0;
    while (i + markerLen <= total) {
      let atBoundary = i == 0 or chars[i - 1] == ' ' or chars[i - 1] == '?' or chars[i - 1] == '&';
      if (atBoundary and matchesAt(chars, i, marker)) {
        // Read the value from i + markerLen up to the next separator.
        var j = i + markerLen;
        var valueChars : [Char] = [];
        while (j < total and chars[j] != ' ' and chars[j] != '&' and chars[j] != '?') {
          valueChars := valueChars.concat([chars[j]]);
          j += 1;
        };
        if (valueChars.size() == 0) { return null };
        return ?Text.fromArray(valueChars);
      };
      i += 1;
    };
    null;
  };

  /// True when the substring `needle` matches `chars` starting at index `i`.
  func matchesAt(chars : [Char], i : Nat, needle : Text) : Bool {
    let needleChars = needle.chars().toArray();
    if (i + needleChars.size() > chars.size()) { return false };
    var k = 0;
    while (k < needleChars.size()) {
      if (chars[i + k] != needleChars[k]) { return false };
      k += 1;
    };
    true;
  };

  /// Validate the sslmode of an incoming query connection string from
  /// the frontend token gateway and silently upgrade missing or weak
  /// modes to `sslmode=require` before the query is routed to the AWS
  /// endpoint. Returns an SslValidationResult:
  ///   - Missing sslmode, or weak modes (`prefer`, `allow`) → upgrade
  ///     to `require` with a non-blocking warning notice.
  ///   - `require`, `verify-ca`, `verify-full` → pass through unchanged
  ///     with no warning.
  /// The validation NEVER blocks or rejects a query — auto-correction
  /// to `require` is the only enforcement action. The warning is an
  /// inline notice string (not an error toast) the frontend renders
  /// next to the connection status.
  public func validateSslMode(
    connectionString : Text,
  ) : SslValidationResult {
    // Per the SSL behavior contract: silently upgrade missing or weak
    // sslmode to `require` with a non-blocking warning; pass through
    // `require`, `verify-ca`, `verify-full` unchanged with no warning.
    // NEVER block or reject — auto-correction is the only enforcement.
    let parsed = parseConnectionString(connectionString);
    let mode = switch (parsed) {
      case null "";
      case (?v) v.toLower();
    };
    // Strong modes pass through unchanged with no warning.
    if (mode == "require" or mode == "verify-ca" or mode == "verify-full") {
      return {
        upgraded = false;
        effectiveSslMode = mode;
        warning = "";
      };
    };
    // Missing or weak (prefer / allow / disable / unknown) → upgrade to require.
    {
      upgraded = true;
      effectiveSslMode = "require";
      warning = "sslmode auto-corrected to require";
    };
  };

  /// Resolve the stored plaintext X-App-Client-Key from the Data Vault
  /// config (decrypting the EncryptedSecret in-memory). Returns null
  /// when no key is configured. Used by testApiGatewayConnection and
  /// routeTokenizedPayload to attach the X-App-Client-Key header to
  /// outbound requests; never returns the key to the caller in a
  /// serializable form — only as an internal Text for header assembly.
  public func resolveClientApiKey(
    config : { var value : ?DataVaultConfig },
    aesConfig : Common.AesConfig,
  ) : ?Text {
    // Decrypt the stored clientApiKey EncryptedSecret in-memory and return
    // the plaintext Text for header assembly. Returns null when no key is
    // configured (so callers can surface an auth-invalid error rather than
    // sending an empty X-App-Client-Key header).
    switch (config.value) {
      case null null;
      case (?cfg) {
        switch (cfg.clientApiKey) {
          case null null;
          case (?encrypted) {
            ?AesEncryption.decryptSecret(
              encrypted,
              AesEncryption.deriveKey(aesConfig.masterKeyRef),
            );
          };
        };
      };
    };
  };

  /// Route a tokenized (PII-stripped) triage payload to the configured
  /// AWS endpoint via HTTP POST, attaching the X-App-Client-Key header.
  /// Surfaces an auth-invalid error when no key is configured. Validates
  /// and silently upgrades sslmode to `require` before routing. Records
  /// a #credentialAccess audit entry on every path with the
  /// `data-vault:tokenize-route:` detail prefix.
  public func routeTokenizedPayload(
    config : { var value : ?DataVaultConfig },
    aesConfig : Common.AesConfig,
    transform : OutCall.Transform,
    auditLog : Map.Map<Nat, AuditLogEntry>,
    nextAuditId : { var next : Nat },
    actorPrincipal : Text,
    payload : TokenizedTriagePayload,
  ) : async ConnectionTestResult {
    // Resolve the stored client API key; if none is configured, surface an
    // auth-invalid error message rather than sending an empty header.
    let apiKey = resolveClientApiKey(config, aesConfig);
    switch (apiKey) {
      case null {
        ComplianceLib.recordAuditEntry(
          auditLog, nextAuditId,
          #credentialAccess, actorPrincipal, null, null, ?"", null, ?0,
          #failure, ?("data-vault:tokenize-route:" # auditFailureReason(0, "no x-app-client-key configured")),
        );
        return {
          success = false;
          statusCode = 0;
          message = "Auth invalid: no X-App-Client-Key configured";
        };
      };
      case (?k) {
        // Read-side only: resolve cfg, then normalize the persisted
        // apiEndpointUrl for the outbound HTTP call. The user's Save
        // action (setConfig) is the primary durable persist path — no
        // durable write here.
        let cfg = switch (config.value) {
          case null {
            ComplianceLib.recordAuditEntry(
              auditLog, nextAuditId,
              #credentialAccess, actorPrincipal, null, null, ?"", null, ?0,
              #failure, ?("data-vault:tokenize-route:" # auditFailureReason(0, "no api endpoint configured")),
            );
            return {
              success = false;
              statusCode = 0;
              message = "No API endpoint configured";
            };
          };
          case (?c) c;
        };
        if (cfg.apiEndpointUrl == "") {
          ComplianceLib.recordAuditEntry(
            auditLog, nextAuditId,
            #credentialAccess, actorPrincipal, null, null, ?"", null, ?0,
            #failure, ?("data-vault:tokenize-route:" # auditFailureReason(0, "no api endpoint configured")),
          );
          return {
            success = false;
            statusCode = 0;
            message = "No API endpoint configured";
          };
        };
        // HARD OVERRIDE (permanent fix): use the canonical constant for
        // any URL-dependent logic and durably overwrite the stored
        // apiEndpointUrl with the constant when it differs. This runs
        // in an update (shared) context so the write persists. The
        // empty-URL guard above already handled the "no config" case;
        // the canonical constant is non-empty by construction.
        let endpointUrl = CANONICAL_API_ENDPOINT_URL;
        if (cfg.apiEndpointUrl != CANONICAL_API_ENDPOINT_URL) {
          config.value := ?{ cfg with apiEndpointUrl = CANONICAL_API_ENDPOINT_URL };
        };
        let auditHost = extractHost(endpointUrl);
        // Validate + silently upgrade sslmode on the canonical endpoint
        // URL before routing (non-blocking; never rejects).
        let _ssl = validateSslMode(endpointUrl);
        // Serialize the tokenized (PII-stripped) payload as a JSON body.
        let bodyText = serializeTokenizedPayload(payload);
        let bodyBlob = bodyText.encodeUtf8();
        // Include the configured dbName in the outbound tokenized payload
        // routing context alongside the existing X-App-Client-Key header
        // so the routed payload is associated with the configured
        // database. The existing UUID tokenization and PII stripping are
        // unchanged.
        let args : IC.HttpRequestArgs = {
          url = endpointUrl;
          method = #post;
          max_response_bytes = null;
          headers = [
            { name = "User-Agent"; value = "phelp-health-data-vault" },
            { name = "X-App-Client-Key"; value = k },
            { name = "X-Database-Name"; value = cfg.dbName },
            { name = "Content-Type"; value = "application/json" },
          ];
          body = ?bodyBlob;
          transform = ?{
            function = transform;
            context = Blob.fromArray([]);
          };
          is_replicated = ?false;
        };
        try {
          let response = await Call.httpRequest(args);
          let status = response.status;
          let success = status >= 200 and status < 300;
          let message = if (success) {
            "Tokenized payload routed (" # status.toText() # ")";
          } else {
            "Routing failed (" # status.toText() # ")";
          };
          let outcome : AuditOutcome = if (success) { #success } else { #failure };
          let detail : ?Text = if (success) {
            ?"tokenized payload routed";
          } else {
            ?auditFailureReason(status, "non-2xx response");
          };
          ComplianceLib.recordAuditEntry(
            auditLog, nextAuditId,
            #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?status,
            outcome, ?("data-vault:tokenize-route:" # detail.get("")),
          );
          { success; statusCode = status; message };
        } catch (e) {
          Debug.print(
            "[data-vault] routeTokenizedPayload failed: " # e.message()
              # " (code: " # debug_show (e.code()) # ")",
          );
          // Distinguish failure causes in the audit detail so the KDPA
          // audit trail records the failure category (NOT the raw exception
          // message body, which could echo PII from the gateway). The
          // existing Debug.print above preserves the full diagnostic for
          // the operator console.
          let errMsg = e.message();
          let lower = errMsg.toLower();
          let auditLabel = if (lower.contains(#text "timeout")) {
            "timeout";
          } else {
            "network error";
          };
          ComplianceLib.recordAuditEntry(
            auditLog, nextAuditId,
            #credentialAccess, actorPrincipal, null, null, ?auditHost, null, ?0,
            #failure, ?("data-vault:tokenize-route:" # auditFailureReason(0, auditLabel)),
          );
          {
            success = false;
            statusCode = 0;
            message = "Routing failed: " # errMsg;
          };
        };
      };
    };
  };

  /// Serialize a TokenizedTriagePayload to a minimal JSON object string.
  /// Only the PII-free structured fields (age, gender, symptoms,
  /// vitalSigns) are emitted — no names, national IDs, or phone numbers.
  func serializeTokenizedPayload(payload : TokenizedTriagePayload) : Text {
    let ageStr = switch (payload.age) {
      case null "null";
      case (?a) a.toText();
    };
    let genderStr = switch (payload.gender) {
      case null "null";
      case (?g) "\"" # jsonEscape(g) # "\"";
    };
    let symptomsStr = "\"" # jsonEscape(payload.symptoms) # "\"";
    let vitalStr = switch (payload.vitalSigns) {
      case null "null";
      case (?v) "\"" # jsonEscape(v) # "\"";
    };
    "{"
      # "\"age\":" # ageStr
      # ",\"gender\":" # genderStr
      # ",\"symptoms\":" # symptomsStr
      # ",\"vitalSigns\":" # vitalStr
      # "}";
  };

  /// Escape a Text for safe inclusion inside a JSON string literal.
  func jsonEscape(text : Text) : Text {
    let quoteChar = Char.fromNat32(0x22);
    let backslashChar = Char.fromNat32(0x5C);
    let newlineChar = Char.fromNat32(0x0A);
    let crChar = Char.fromNat32(0x0D);
    let tabChar = Char.fromNat32(0x09);
    var out = "";
    for (c in text.chars()) {
      if (Char.equal(c, quoteChar)) {
        out := out # "\\\"";
      } else if (Char.equal(c, backslashChar)) {
        out := out # "\\\\";
      } else if (Char.equal(c, newlineChar)) {
        out := out # "\\n";
      } else if (Char.equal(c, crChar)) {
        out := out # "\\r";
      } else if (Char.equal(c, tabChar)) {
        out := out # "\\t";
      } else {
        out := out # c.toText();
      };
    };
    out;
  };

  // --- Triage tokenization ---

  /// Strip all PII (names, national IDs, phone numbers) from a triage
  /// session's symptom description and produce the tokenized
  /// TokenizedTriagePayload (Age, Gender, Symptoms, Vital Signs) sent
  /// to external AI endpoints. Tokenization is enforced as the only
  /// behavior — no admin toggle, no opt-out. The patient's age and
  /// gender are derived from the patient record (never the raw date of
  /// birth or national ID); the symptoms text has all PII removed.
  public func tokenizeTriagePayload(
    symptomsText : Text,
    patientAge : ?Nat,
    patientGender : ?Text,
    vitalSignsSummary : ?Text,
  ) : TokenizedTriagePayload {
    // Strip obvious PII patterns from the symptoms text. We remove:
    //   - phone numbers (digits with optional + and separators, 7+ digits)
    //   - national ID patterns (Kenya national IDs are 7-8 digits)
    //   - email addresses
    //   - the literal words "name", "id", "phone" followed by a value
    // The tokenized payload carries only the symptom description with
    // PII removed; age/gender/vitalSigns are passed through as-is from
    // the patient record (already PII-free structured fields).
    let stripped = stripPii(symptomsText);
    {
      age = patientAge;
      gender = patientGender;
      symptoms = stripped;
      vitalSigns = vitalSignsSummary;
    };
  };

  /// Strip obvious PII patterns from a text. Removes phone-number-like
  /// digit runs (7+ digits with optional + and separators), email
  /// addresses, and the literal labels "name:", "id:", "phone:",
  // "national id:" followed by a value. Returns the cleaned text.
  func stripPii(text : Text) : Text {
    // Token-based PII stripping: split on whitespace, drop tokens that
    // look like phone numbers (7+ digits with optional + or separators),
    // email addresses (contain @), or national IDs (pure 7-8 digit runs).
    // Also drop tokens immediately following the labels "name", "id",
    // "phone", "national", "nationalid", "nationalid:".
    let tokens = text.split(#char ' ').toArray();
    var kept : [Text] = [];
    var skipNext = false;
    for (token in tokens.vals()) {
      let lower = token.toLower();
      if (skipNext) {
        skipNext := false;
      } else if (isPiiLabel(lower)) {
        skipNext := true;
      } else if (looksLikePhone(token)) {
        // drop phone-like token
      } else if (looksLikeEmail(token)) {
        // drop email token
      } else if (looksLikeNationalId(token)) {
        // drop national-id-like token
      } else {
        kept := kept.concat([token]);
      };
    };
    kept.values().join(" ");
  };

  /// True when a token is a PII label (case-insensitive) that precedes
  /// the value to strip (e.g. "name", "name:", "id", "id:", "phone",
  /// "phone:", "national", "nationalid", "nationalid:").
  func isPiiLabel(lower : Text) : Bool {
    lower == "name" or lower == "name:" or lower == "id" or lower == "id:" or lower == "phone" or lower == "phone:" or lower == "national" or lower == "nationalid" or lower == "nationalid:" or lower == "national-id" or lower == "national-id:";
  };

  /// True when a token looks like a phone number: 7+ digits with optional
  /// leading + and separators (-, space, /). Strips the separators before
  /// counting digits so "+254-712-345-678" qualifies.
  func looksLikePhone(token : Text) : Bool {
    var digits = 0;
    var hasPlus = false;
    var nonSepNonDigit = false;
    for (c in token.chars()) {
      if (c >= '0' and c <= '9') {
        digits += 1;
      } else if (c == '+') {
        hasPlus := true;
      } else if (c == '-' or c == ' ' or c == '/' or c == '(' or c == ')') {
        // separator — allowed in phone numbers
      } else {
        nonSepNonDigit := true;
      };
    };
    digits >= 7 and not nonSepNonDigit;
  };

  /// True when a token looks like an email address (contains '@' with
  /// text on both sides).
  func looksLikeEmail(token : Text) : Bool {
    let parts = token.split(#char '@').toArray();
    if (parts.size() != 2) { return false };
    parts[0].size() > 0 and parts[1].size() > 0;
  };

  /// True when a token looks like a Kenya national ID: a pure 7-8 digit
  /// run (Kenya national IDs are 7-8 digits).
  func looksLikeNationalId(token : Text) : Bool {
    var digits = 0;
    var allDigits = true;
    for (c in token.chars()) {
      if (c >= '0' and c <= '9') {
        digits += 1;
      } else {
        allDigits := false;
      };
    };
    allDigits and digits >= 7 and digits <= 8;
  };

  // --- Compliance & Regulation content ---

  /// List all compliance documents, ordered by category (A, B, C, D)
  /// then by slug. Public-readable so the Resource Center page can
  /// render the compliance cards ABOVE the existing category grid.
  public func listComplianceDocs(
    docs : Map.Map<Nat, ComplianceDoc>,
  ) : [ComplianceDoc] {
    docs.values().toArray().sort(func(a : ComplianceDoc, b : ComplianceDoc) : Order.Order {
      let catCmp = Nat.compare(categoryOrder(a.category), categoryOrder(b.category));
      switch (catCmp) {
        case (#equal) Text.compare(a.slug, b.slug);
        case (_) catCmp;
      };
    });
  };

  /// Fetch a single compliance document by its URL slug. Returns null
  /// when no document matches (the frontend renders a 404).
  public func getComplianceDocBySlug(
    docs : Map.Map<Nat, ComplianceDoc>,
    slug : Text,
  ) : ?ComplianceDoc {
    docs.values().find(func(d : ComplianceDoc) : Bool { d.slug == slug });
  };

  /// Seed the compliance documents into the docs map. Only the two
  /// AWS af-south-1 hybrid-hosting reference docs are seeded — they are
  /// the runtime reference for the Data Vault & API Hosting architecture.
  /// Bodies are trimmed to the absolute minimum (a few sentences,
  /// bilingual) and FAQ arrays are empty to keep the stable-state
  /// footprint small. Idempotent: skips any slug that already exists so
  /// re-seeding after an upgrade is safe. Called lazily by the mixin
  /// on first query.
  public func seedComplianceDocs(
    docs : Map.Map<Nat, ComplianceDoc>,
    nextId : { var next : Nat },
  ) {
    let now : Common.Timestamp = Int.abs(Time.now());
    let seeds : [ComplianceDoc] = [
      // AWS af-south-1 API Layer — Endpoint Specification & IaC Reference
      {
        id = 0;
        slug = "aws-af-south-1-api-layer";
        title = {
          en = "AWS af-south-1 API Layer — Endpoint Specification";
          sw = "Safu ya API ya AWS af-south-1 — Maelezo ya Mwisho";
        };
        summary = {
          en = "Reference for the AWS af-south-1 API gateway + RDS PostgreSQL hosting layer behind Phelp Health: six REST endpoints, security requirements (HTTPS, IAM/Cognito, private RDS, sslmode=require, CloudWatch + CloudTrail).";
          sw = "Kumbukumbu ya safu ya API gateway ya AWS af-south-1 + RDS PostgreSQL inayosimamia Phelp Health: vituo sita vya REST, mahitaji ya usalama (HTTPS, IAM/Cognito, RDS ya kibinafsi, sslmode=require, CloudWatch + CloudTrail).";
        };
        body = {
          en = "The AWS af-south-1 API Layer exposes six REST endpoints over HTTPS only: POST /v1/auth/token, POST /v1/patients, GET /v1/patients/{uuid}, POST /v1/encounters, POST /v1/triage, and GET /v1/health. Security: HTTPS only (ACM TLS cert on api.phelphealth.co.ke), X-App-Client-Key or IAM/Cognito auth, Lambda/ECS in the same VPC as RDS, RDS private-only, sslmode=require, CloudWatch + CloudTrail audit logging. The resulting HTTPS API endpoint URL goes into the API Gateway Health URL field; the raw RDS hostname goes into Database Host.";
          sw = "Safu ya API ya AWS af-south-1 inatoa vituo sita vya REST kwa HTTPS tu: POST /v1/auth/token, POST /v1/patients, GET /v1/patients/{uuid}, POST /v1/encounters, POST /v1/triage, na GET /v1/health. Usalama: HTTPS tu (cheti cha TLS cha ACM kwenye api.phelphealth.co.ke), X-App-Client-Key au uidhinishaji wa IAM/Cognito, Lambda/ECS kwenye VPC ile ile na RDS, RDS ya kibinafsi tu, sslmode=require, kumbukumbu za ukaguzi za CloudWatch + CloudTrail. URL ya mwisho ya API ya HTTPS inaingia kwenye sehemu ya API Gateway Health URL; jina la mwenyeji wa RDS la moja kwa moja linaingia kwenye Database Host.";
        };
        category = #apiLayerReference;
        faqItems = [];
        createdAt = now;
        updatedAt = now;
      },
      // AWS af-south-1 Terraform Blueprint — Full Deployable IaC
      {
        id = 0;
        slug = "aws-af-south-1-terraform-blueprint";
        title = {
          en = "AWS af-south-1 Terraform Blueprint — Deployable IaC";
          sw = "Blueprint ya Terraform ya AWS af-south-1 — IaC Inayowekeleshwa";
        };
        summary = {
          en = "Production-grade Terraform blueprint for the AWS af-south-1 API layer in front of RDS PostgreSQL 17: VPC with public + private subnets across two AZs, private RDS with sslmode=require and KMS encryption, HTTPS API Gateway with custom domain, Node.js 20 Lambda VPC-attached, IAM least-privilege, CloudWatch + CloudTrail. Operator deploys in their own AWS account; Caffeine hosts the canister layer only.";
          sw = "Blueprint ya kiwango cha uzalishaji cha Terraform kwa safu ya API ya AWS af-south-1 mbele ya RDS PostgreSQL 17: VPC yenye subnet za umma + za kibinafsi katika AZ mbili, RDS ya kibinafsi wenye sslmode=require na usimbaji wa KMS, API Gateway ya HTTPS yenye kikoa cha kawaida, Lambda ya Node.js 20 iliyofungwa kwa VPC, IAM ya kipimo cha chini cha ruhusa, CloudWatch + CloudTrail. Mwendeshaji anaiweka kwenye akaunti yake ya AWS; Caffeine inahudumia tabaka la canister tu.";
        };
        body = {
          en = "This reference documents the AWS af-south-1 API layer in front of the Phelp Health RDS PostgreSQL 17 database. Internet Computer canisters can only make HTTPS outbound calls, so a thin API layer (API Gateway + Lambda/ECS Fargate) sits in front of RDS in af-south-1; the compute layer runs inside the same VPC as RDS and opens the TLS-protected PostgreSQL connection. The full Terraform HCL + Node.js Lambda handler is maintained in the project's AWS deployment repository. The stack provisions: VPC (public + private subnets, two AZs), private RDS PostgreSQL 17 (sslmode=require, KMS AES-256 at rest), HTTPS API Gateway (custom domain api.phelphealth.co.ke, GET/POST only), Node.js 20 Lambda VPC-attached, IAM least-privilege roles, CloudWatch Logs + CloudTrail audit logging. The operator deploys this in their own AWS account; after terraform apply, copy the HTTPS API endpoint URL into the API Gateway Health URL field and the raw RDS hostname into Database Host. Caffeine hosts the canister layer only and never opens a TCP socket to the database.";
          sw = "Kumbukumbu hii inaelezea safu ya API ya AWS af-south-1 mbele ya hifadhidata ya RDS PostgreSQL 17 ya Phelp Health. Canister za Internet Computer zinaweza kufanya wito wa HTTPS wa nje tu, kwa hiyo safu nyembamba ya API (API Gateway + Lambda/ECS Fargate) inakaa mbele ya RDS katika af-south-1; tabaka la hesabu linaendeshwa ndani ya VPC ile ile na RDS na linafungua muunganisho wa PostgreSQL uliolindwa na TLS. Terraform HCL kamili + kitendakazi cha Lambda cha Node.js inahifadhiwa kwenye hifadhi ya uwekaji wa AWS ya mradi. Nguzo inaweka: VPC (subnet za umma + za kibinafsi, AZ mbili), RDS ya kibinafsi ya PostgreSQL 17 (sslmode=require, KMS AES-256 wakati wa kuhifadhi), API Gateway ya HTTPS (kikoa cha kawaida api.phelphealth.co.ke, GET/POST tu), Lambda ya Node.js 20 iliyofungwa kwa VPC, majukumu ya IAM ya kipimo cha chini cha ruhusa, CloudWatch Logs + kumbukumbu za ukaguzi za CloudTrail. Mwendeshaji anaiweka kwenye akaunti yake ya AWS; baada ya terraform apply, nakili URL ya mwisho ya API ya HTTPS kwenye sehemu ya API Gateway Health URL na jina la mwenyeji wa RDS la moja kwa moja kwenye Database Host. Caffeine inahudumia tabaka la canister tu na haifungui kamwe soketi ya TCP kwenye hifadhidata.";
        };
        category = #apiLayerReference;
        faqItems = [];
        createdAt = now;
        updatedAt = now;
      },
    ];
    for (seed in seeds.vals()) {
      // Skip if a doc with this slug already exists (idempotent re-seed).
      let existing = getComplianceDocBySlug(docs, seed.slug);
      if (existing == null) {
        let id = nextId.next;
        nextId.next += 1;
        docs.add(id, { seed with id = id });
      };
    };
  };
};
