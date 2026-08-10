// System Health Check & Self-Healing Agent domain types.
//
// This domain is purely additive: it defines the structured result types
// returned by the Super Admin "Run System Health Check" diagnostic engine
// and the repair audit log query view. It introduces NO new stable types,
// NO new migration files, and NO mops.toml changes — repair entries reuse
// the existing V148 auditLog stable map
// (Map.Map<Nat, ComplianceTypes.AuditLogEntry>) and auditNext counter via
// ComplianceLib.recordAuditEntry with the #credentialAccess action and a
// `system-health:` detail prefix, mirroring the Data Vault V168
// `data-vault:` prefix pattern.
//
// The diagnostic engine runs REAL checks against the actual codebase and
// runtime (probing public actor methods for existence + non-trapping
// response, validating existing config records for presence and shape,
// verifying integration keys and auth state persistence) — not mock
// results. The repair audit log persists real repair entries; the
// self-healing auto-fix itself is dispatched through the build pipeline
// (composer) by the frontend, not by this canister.

import Common "common";
import ComplianceTypes "compliance";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  // Re-export the existing audit log entry shape so the repair history
  // query returns the same record the compliance domain already persists.
  // No new stable type is introduced — repair entries are stored as
  // ComplianceTypes.AuditLogEntry rows in the shared V148 auditLog map.
  public type AuditLogEntry = ComplianceTypes.AuditLogEntry;

  /// Severity classification for a diagnosed issue. Drives the badge
  /// rendering in the Super Admin categorized issue log
  /// ([CRITICAL] / [WARNING] / [OPTIONAL OPTIMIZATION]).
  public type HealthSeverity = {
    #critical; // blocks a core flow / failed probe or missing config
    #warning; // degraded but functional / shape mismatch
    #optional; // optimization opportunity, no functional impact
  };

  /// Category bucket for a diagnosed issue. Maps to the four diagnostic
  /// pillars of the System Health Check engine.
  public type HealthCategory = {
    #route; // frontend route audit (broken nav, missing views, 404s)
    #api; // API & database integrity (endpoints, schemas, FK constraints)
    #state; // state & UI validation (orphaned state, null guards, layout)
    #integration; // integration health (M-Pesa, SMS, Maps, auth persistence)
  };

  /// Outcome of a single probe against a public actor method. The
  /// diagnostic engine awaits each probe and records whether the method
  /// exists, returned without trapping, and (for config views) returned a
  /// non-empty / well-shaped payload.
  public type ProbeOutcome = {
    #pass; // method exists and returned without trapping
    #fail; // method trapped or returned an error shape
    #missing; // method is not present on the actor (existence check failed)
  };

  /// Result of probing one public actor method for existence and
  /// non-trapping response. The engine probes a curated list of public
  /// methods (read-only queries preferred) so the health check itself is
  /// side-effect free.
  public type MethodProbeResult = {
    methodName : Text; // public actor method name, e.g. "isStripeConfigured"
    outcome : ProbeOutcome;
    responseNote : ?Text; // human-readable note (e.g. trap message / shape)
  };

  /// Result of validating one existing configuration record for presence
  /// and shape. Validates REAL config (Stripe via isStripeConfigured, Data
  /// Vault CANONICAL_API_ENDPOINT_URL, M-Pesa keys, SMS gateway, Maps) —
  /// not mock values. `present` is false when the config slot is empty;
  /// `shapeOk` is false when the record is present but malformed.
  public type ConfigCheckResult = {
    configName : Text; // e.g. "stripe", "dataVault", "mpesa", "sms", "maps"
    present : Bool; // config slot is non-empty
    shapeOk : Bool; // present record passes shape validation
    detail : ?Text; // human-readable validation note (no secrets)
  };

  /// Result of verifying one integration's keys and auth-state
  /// persistence. Integration health verifies presence of integration keys
  /// (M-Pesa, SMS gateways, Maps) and authentication state persistence by
  /// querying backend config views.
  public type IntegrationCheckResult = {
    integrationName : Text; // e.g. "mpesa", "sms", "maps", "authPersistence"
    keysPresent : Bool; // required integration keys are configured
    authStatePersistent : Bool; // auth/session state survives reload
    detail : ?Text; // human-readable note (no secrets)
  };

  /// A single diagnosed issue in the categorized issue log. Carries the
  /// file name, line/component reference, error message, and impact
  /// assessment required by the Detailed Error Breakdown view.
  public type HealthIssue = {
    severity : HealthSeverity;
    category : HealthCategory;
    fileReference : ?Text; // source file name, e.g. "src/backend/main.mo"
    lineOrComponent : ?Text; // line number or component reference, e.g. "535" / "TriagePage"
    errorMessage : Text; // the diagnosed error message
    impactAssessment : Text; // human-readable impact of leaving it unfixed
  };

  /// The structured result returned by the System Health Check method.
  /// Carries the overall health score (Nat 0-100), the categorized issues
  /// list, the per-method probe results, the config validity results, the
  /// integration health results, and a timestamp. This is the single
  /// payload the Super Admin dashboard renders.
  public type SystemHealthReport = {
    overallHealthScore : Nat; // 0-100 inclusive
    issues : [HealthIssue];
    methodProbes : [MethodProbeResult];
    configChecks : [ConfigCheckResult];
    integrationChecks : [IntegrationCheckResult];
    timestamp : Timestamp;
  };

  /// A single repair audit log entry view returned by the repair history
  /// query. This is a projection of the existing
  /// ComplianceTypes.AuditLogEntry rows whose `action` is
  /// #credentialAccess and whose `detail` carries the `system-health:`
  /// prefix — no new stable type is introduced. The projection exposes
  /// only the fields the repair history ledger view needs.
  public type RepairHistoryEntry = {
    id : Nat; // audit log entry id
    actorPrincipal : Text; // who triggered the repair (Super Admin PUID)
    outcome : ComplianceTypes.AuditOutcome; // #success / #failure / #denied
    timestamp : Timestamp;
    detail : ?Text; // the `system-health:` prefixed repair description
  };
};
