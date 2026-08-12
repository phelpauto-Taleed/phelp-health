// Data Vault, Triage Tokenization & Compliance Content API mixin.
//
// Exposes the public endpoints for the three additive capabilities owned
// by this domain. State (the Data Vault config record, the compliance
// docs map + id counter, the platform access-control state, the AES
// config, and the HTTP outcall transform) is injected from main.mo.
//
// Authorization model:
//   - getDataVaultConfig / setDataVaultConfig / generateClientApiKey /
//     testApiGatewayConnection: admin-only (AccessControl.isAdmin).
//     These are the Super Admin "Data Vault & API Hosting Settings"
//     endpoints inside the existing Developer Suite.
//   - listComplianceDocs / getComplianceDocBySlug: public (no auth) so
//     the Resource Center page can render the compliance cards ABOVE
//     the existing category grid and the detail view is crawlable.
//
// This mixin is purely additive. It does NOT touch the existing triage
// OpenAI key handling (mixins/triage-api.mo, mixins/ai-config-api.mo,
// tryAiDiagnosis empty-key check) or the existing red-flag screening
// short-circuit. Tokenization is enforced as the only behavior — no
// admin toggle, no opt-out, no setting to disable it.

import Map "mo:core/Map";
import Runtime "mo:core/Runtime";

import OutCall "mo:caffeineai-http-outcalls/outcall";
import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import ComplianceTypes "../types/compliance";
import DvtTypes "../types/data-vault-triage-compliance";
import DvtLib "../lib/data-vault-triage-compliance";

mixin (
  dataVaultConfig : { var value : ?DvtTypes.DataVaultConfig },
  complianceDocs : Map.Map<Nat, DvtTypes.ComplianceDoc>,
  nextComplianceDocId : { var next : Nat },
  aesConfig : Common.AesConfig,
  accessControlState : AccessControl.AccessControlState,
  auditLog : Map.Map<Nat, ComplianceTypes.AuditLogEntry>,
  auditNext : { var next : Nat },
) {
  // --- Data Vault & API Hosting configuration (admin-only) ---

  /// Admin-only: return the masked read-back view of the Data Vault
  /// config. The `clientApiKeyMasked` field shows only the last 4
  /// characters of the stored key (prefixed with `••••`), or the empty
  /// string when no key is set; the full key lives only in the encrypted
  /// EncryptedSecret and is never returned in full. Members cannot call
  /// this endpoint.
  ///
  /// IMPORTANT: this is an UPDATE (shared) function, NOT a query. The
  /// lib layer's getConfigView performs a durable self-heal: when the
  /// persisted apiEndpointUrl holds a malformed Markdown-wrapped value
  /// (e.g. `https://https://[https://api.phelp-health.com/v1/health](...)`)
  /// left by a prior build, getConfigView normalizes it AND writes the
  /// cleaned value BACK to the stable `dataVaultConfig.value` field so
  /// storage is permanently cleaned on the first read after this deploy.
  /// Query-context mutations to stable state are NOT persisted by the
  /// IC — the write is discarded the moment the query returns — so the
  /// self-heal MUST run in an update context to be durable. The Candid
  /// signature is identical to the previous query form
  /// (`() -> (DataVaultConfigView)`), so frontend bindings are
  /// unaffected; the call is still `await`ed.
  public shared ({ caller }) func getDataVaultConfig() : async DvtTypes.DataVaultConfigView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getDataVaultConfig: admin only");
    };
    DvtLib.getConfigView(dataVaultConfig);
  };

  /// Admin-only: save the Data Vault config (environment, primary API
  /// endpoint URL, AWS region, optional X-App-Client-Key). An empty
  /// `clientApiKey` clears the stored key. The `encryptionStandard` is
  /// the non-editable badge text ("AES-256 Enabled") managed by the lib
  /// layer. The client API key is encrypted at rest via
  /// lib/aes-encryption.mo before being persisted. Returns the updated
  /// masked read-back view. Members cannot call this endpoint.
  public shared ({ caller }) func setDataVaultConfig(
    request : DvtTypes.SetDataVaultConfigRequest,
  ) : async DvtTypes.Result<DvtTypes.DataVaultConfigView> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("setDataVaultConfig: admin only");
    };
    DvtLib.setConfig(dataVaultConfig, aesConfig, request);
  };

  /// Admin-only: generate a new X-App-Client-Key value, encrypt it at
  /// rest via lib/aes-encryption.mo, store it on the Data Vault config,
  /// and return the masked read-back view PLUS the plaintext key (which
  /// is returned exactly once so it can be copied into the downstream
  /// API gateway; it is never retrievable again after this call).
  /// Members cannot call this endpoint.
  public shared ({ caller }) func generateClientApiKey() : async DvtTypes.Result<{
    view : DvtTypes.DataVaultConfigView;
    plaintextKey : Text;
  }> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("generateClientApiKey: admin only");
    };
    DvtLib.generateClientApiKey(dataVaultConfig, aesConfig);
  };

  /// Admin-only: test the API gateway connection by pinging the
  /// configured backend URL. Returns a ConnectionTestResult with
  /// `success` true when the ping returned a 2xx status, `statusCode`
  /// carrying the HTTP status code (0 when the outcall threw), and
  /// `message` a human-readable status string for the Success / Failed
  /// badge. Members cannot call this endpoint.
  public shared ({ caller }) func testApiGatewayConnection() : async DvtTypes.ConnectionTestResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("testApiGatewayConnection: admin only");
    };
    await DvtLib.testApiGatewayConnection(
      dataVaultConfig, aesConfig, dataVaultHttpTransform,
      auditLog, auditNext, caller.toText(),
    );
  };

  /// Transform callback required by the IC for the API gateway
  /// connection-test HTTP outcall. Delegates to the
  /// caffeineai-http-outcalls helper to sanitize the response (strip
  /// headers, etc.) so the ping outcall can be safely replicated. Public
  /// query with no auth — only sanitizes the response and carries no
  /// PHI.
  public query func dataVaultHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  /// Admin-only: validate the sslmode of an incoming query connection
  /// string from the frontend token gateway. Silently upgrades missing
  /// or weak modes (`prefer`, `allow`) to `sslmode=require` and returns
  /// a non-blocking inline warning notice when an upgrade occurred.
  /// Queries already specifying `require`, `verify-ca`, or `verify-full`
  /// pass through unchanged with no warning. The validation NEVER
  /// blocks or rejects a query — auto-correction is the only
  /// enforcement action. Members cannot call this endpoint.
  public query ({ caller }) func validateQuerySslMode(
    connectionString : Text,
  ) : async DvtTypes.SslValidationResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("validateQuerySslMode: admin only");
    };
    DvtLib.validateSslMode(connectionString);
  };

  /// Admin-only: route a tokenized (UUID-based, PII-stripped) triage
  /// payload to the configured AWS endpoint, attaching the
  /// X-App-Client-Key header on the outgoing request. Returns a
  /// ConnectionTestResult with the HTTP status and a human-readable
  /// message. If no client API key is configured, surfaces an
  /// auth-invalid error message rather than sending an empty header.
  /// Members cannot call this endpoint.
  public shared ({ caller }) func routeTokenizedPayload(
    payload : DvtTypes.TokenizedTriagePayload,
  ) : async DvtTypes.ConnectionTestResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("routeTokenizedPayload: admin only");
    };
    await DvtLib.routeTokenizedPayload(
      dataVaultConfig, aesConfig, dataVaultHttpTransform,
      auditLog, auditNext, caller.toText(),
      payload,
    );
  };

  // --- Compliance & Regulation content (public) ---

  /// Public: list all compliance documents, ordered by category (A, B,
  /// C, D) then by slug. Renders the compliance cards ABOVE the
  /// existing category grid on the public Resource Center page
  /// (/resources). No auth — the content is crawlable and public.
  public query func listComplianceDocs() : async [DvtTypes.ComplianceDoc] {
    DvtLib.seedComplianceDocs(complianceDocs, nextComplianceDocId);
    DvtLib.listComplianceDocs(complianceDocs);
  };

  /// Public: fetch a single compliance document by its URL slug.
  /// Returns null when no document matches (the frontend renders a 404).
  /// No auth — the detail view is crawlable and public.
  public query func getComplianceDocBySlug(
    slug : Text,
  ) : async ?DvtTypes.ComplianceDoc {
    DvtLib.seedComplianceDocs(complianceDocs, nextComplianceDocId);
    DvtLib.getComplianceDocBySlug(complianceDocs, slug);
  };
};
