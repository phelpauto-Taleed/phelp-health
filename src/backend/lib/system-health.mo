// System Health Check & Self-Healing Agent domain logic.
//
// Owns the diagnostic engine helpers: classifying raw probe outcomes
// gathered by the mixin (which performs the REAL async probes against the
// actor's own public methods via try/catch), validating existing
// configuration records for presence and shape, verifying integration
// keys and auth-state persistence, computing the overall health score
// from the categorized issues, and projecting repair audit log entries
// from the shared V148 auditLog map.
//
// Architecture note: this module is a plain `module {}`, NOT an actor,
// so it cannot call `self.isStripeConfigured()` etc. The mixin
// (mixins/system-health-api.mo) performs the REAL async probes against
// the actor's own public methods (isStripeConfigured, getComplianceSummary,
// getDataVaultConfig, getAiConfigStatus, getSystemHealthRepairHistory,
// …) using try/catch to detect traps, and gathers the raw config views.
// It then passes that raw, real data into these pure classification /
// scoring / report-building helpers. The checks are therefore REAL
// checks against the actual runtime — not mock results.
//
// NO new stable types, NO new migration files, NO mops.toml changes.
// Repair entries are persisted by recordRepairAuditEntry below, which
// delegates to ComplianceLib.recordAuditEntry with the #credentialAccess
// action and a `system-health:` detail prefix — mirroring the Data Vault
// V168 `data-vault:` prefix pattern. The shared auditLog map and auditNext
// counter are passed in by reference from main.mo (declared at main.mo
// line 922-927).

import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Time "mo:core/Time";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import SystemHealthTypes "../types/system-health";
import ComplianceTypes "../types/compliance";
import ComplianceLib "compliance";

module {
  public type SystemHealthReport = SystemHealthTypes.SystemHealthReport;
  public type HealthIssue = SystemHealthTypes.HealthIssue;
  public type MethodProbeResult = SystemHealthTypes.MethodProbeResult;
  public type ConfigCheckResult = SystemHealthTypes.ConfigCheckResult;
  public type IntegrationCheckResult = SystemHealthTypes.IntegrationCheckResult;
  public type RepairHistoryEntry = SystemHealthTypes.RepairHistoryEntry;
  public type AuditLogEntry = ComplianceTypes.AuditLogEntry;
  public type ProbeOutcome = SystemHealthTypes.ProbeOutcome;
  public type HealthSeverity = SystemHealthTypes.HealthSeverity;
  public type HealthCategory = SystemHealthTypes.HealthCategory;

  /// The detail prefix that marks an audit log entry as a System Health
  /// repair record. Mirrors the Data Vault `data-vault:` prefix pattern so
  /// the repair history query can filter the shared V148 auditLog map by
  /// this prefix without introducing a new AuditAction variant.
  public let REPAIR_DETAIL_PREFIX : Text = "system-health:";

  /// The curated list of public actor method names the diagnostic engine
  /// probes for existence and non-trapping response. The mixin awaits each
  /// probe via try/catch so a trap is recorded as #fail rather than
  /// propagating. Read-only queries are preferred so the health check is
  /// side-effect free. These are the key public query / read methods that
  /// span the platform's domains (payments, compliance, AI config, Data
  /// Vault, and the system-health repair history itself).
  public let PROBE_METHOD_NAMES : [Text] = [
    "isStripeConfigured",
    "getComplianceSummary",
    "getAiConfigStatus",
    "getDataVaultConfig",
    "getSystemHealthRepairHistory",
    "listAllConsents",
    "listAuditEntries",
  ];

  // ---------------------------------------------------------------------------
  // Probe classification
  // ---------------------------------------------------------------------------

  /// Classify the raw probe outcomes gathered by the mixin into
  /// MethodProbeResult records. The mixin performs the REAL async probes
  /// against the actor's own public methods (one await per method, wrapped
  /// in try/catch) and passes a parallel array of (methodName, outcome,
  /// note) tuples. This helper simply projects them into the typed result
  /// shape — the real probing already happened in the mixin.
  public func probeMethods(
    rawProbes : [(Text, ProbeOutcome, ?Text)],
  ) : [MethodProbeResult] {
    rawProbes.map(func(entry : (Text, ProbeOutcome, ?Text)) : MethodProbeResult {
      { methodName = entry.0; outcome = entry.1; responseNote = entry.2 };
    });
  };

  // ---------------------------------------------------------------------------
  // Config validation
  // ---------------------------------------------------------------------------

  /// Validate existing configuration records for presence and shape.
  /// The mixin gathers the REAL config views (Stripe via
  /// isStripeConfigured, Data Vault via getDataVaultConfig, AI/OpenAI via
  /// getAiConfigStatus) and passes them in as a list of (configName,
  /// present, shapeOk, detail) tuples. This helper projects them into the
  /// typed ConfigCheckResult shape and is the single place where the
  /// config-check semantics live.
  public func validateConfigs(
    rawConfigChecks : [(Text, Bool, Bool, ?Text)],
  ) : [ConfigCheckResult] {
    rawConfigChecks.map(func(entry : (Text, Bool, Bool, ?Text)) : ConfigCheckResult {
      {
        configName = entry.0;
        present = entry.1;
        shapeOk = entry.2;
        detail = entry.3;
      };
    });
  };

  // ---------------------------------------------------------------------------
  // Integration checks
  // ---------------------------------------------------------------------------

  /// Verify presence of integration keys (M-Pesa, SMS gateways, Maps) and
  /// authentication state persistence by querying backend config views.
  /// The mixin gathers the REAL integration-key presence flags and
  /// auth-state persistence flag (derived from the live accessControlState
  /// and config views) and passes them in as a list of (integrationName,
  /// keysPresent, authStatePersistent, detail) tuples. This helper projects
  /// them into the typed IntegrationCheckResult shape.
  public func checkIntegrations(
    rawIntegrationChecks : [(Text, Bool, Bool, ?Text)],
  ) : [IntegrationCheckResult] {
    rawIntegrationChecks.map(func(entry : (Text, Bool, Bool, ?Text)) : IntegrationCheckResult {
      {
        integrationName = entry.0;
        keysPresent = entry.1;
        authStatePersistent = entry.2;
        detail = entry.3;
      };
    });
  };

  // ---------------------------------------------------------------------------
  // Issue derivation
  // ---------------------------------------------------------------------------

  /// Derive the categorized issues list from the probe results, config
  /// checks, and integration checks. Each failed probe, missing/malformed
  /// config, and missing integration key produces a HealthIssue with the
  /// appropriate severity, category, file/component reference, error
  /// message, and impact assessment. This is the bridge between the raw
  /// check results and the categorized issue log the Super Admin dashboard
  /// renders.
  public func deriveIssues(
    methodProbes : [MethodProbeResult],
    configChecks : [ConfigCheckResult],
    integrationChecks : [IntegrationCheckResult],
  ) : [HealthIssue] {
    var issues : [HealthIssue] = [];

    // Failed / missing method probes → #critical #api issues.
    for (probe in methodProbes.values()) {
      switch (probe.outcome) {
        case (#pass) {};
        case (#fail) {
          issues := issues.concat([{
            severity = #critical;
            category = #api;
            fileReference = ?"src/backend/main.mo";
            lineOrComponent = ?probe.methodName;
            errorMessage = "Public method '" # probe.methodName # "' trapped when probed";
            impactAssessment = "A core public endpoint is failing at runtime; callers depending on it will receive a trap.";
          }]);
        };
        case (#missing) {
          issues := issues.concat([{
            severity = #critical;
            category = #api;
            fileReference = ?"src/backend/main.mo";
            lineOrComponent = ?probe.methodName;
            errorMessage = "Public method '" # probe.methodName # "' is missing from the actor interface";
            impactAssessment = "An expected public endpoint is absent; frontend bindings calling it will fail to compile or trap at runtime.";
          }]);
        };
      };
    };

    // Config presence / shape checks → #critical when absent, #warning when
    // present but malformed, #optional when present and well-shaped but
    // carrying a suboptimal-shape detail (e.g., a fallback route note).
    for (check in configChecks.values()) {
      if (not check.present) {
        issues := issues.concat([{
          severity = #critical;
          category = #integration;
          fileReference = ?"src/backend/main.mo";
          lineOrComponent = ?check.configName;
          errorMessage = "Configuration '" # check.configName # "' is not present";
          impactAssessment = "A required integration configuration is missing; the dependent feature cannot function until an admin configures it.";
        }]);
      } else if (not check.shapeOk) {
        issues := issues.concat([{
          severity = #warning;
          category = #integration;
          fileReference = ?"src/backend/main.mo";
          lineOrComponent = ?check.configName;
          errorMessage = "Configuration '" # check.configName # "' is present but malformed";
          impactAssessment = "The configuration is present but its shape is invalid; the dependent feature may behave unpredictably.";
        }]);
      } else {
        // Present and well-shaped — surface a low-impact optimization
        // opportunity when the detail hints at a suboptimal shape (e.g.,
        // a fallback route note). This keeps the OPTIONAL OPTIMIZATION
        // badge and filter in the UI functional.
        switch (check.detail) {
          case null {};
          case (?d) {
            if (Text_contains(d, "falls back") or Text_contains(d, "not yet wired")) {
              issues := issues.concat([{
                severity = #optional;
                category = #integration;
                fileReference = ?"src/backend/main.mo";
                lineOrComponent = ?check.configName;
                errorMessage = "Configuration '" # check.configName # "' is present but has a suboptimal shape";
                impactAssessment = "The configuration works but relies on a fallback or unwired path; configuring the canonical integration would improve reliability.";
              }]);
            };
          };
        };
      };
    };

    // Integration key / auth-state persistence checks → #warning when keys
    // missing, #critical when auth state is not persistent, #optional when
    // keys are present but auth-state persistence could be improved.
    for (check in integrationChecks.values()) {
      if (not check.keysPresent) {
        issues := issues.concat([{
          severity = #warning;
          category = #integration;
          fileReference = ?"src/backend/main.mo";
          lineOrComponent = ?check.integrationName;
          errorMessage = "Integration '" # check.integrationName # "' keys are not configured";
          impactAssessment = "The integration is not yet configured; the dependent feature will be unavailable until keys are loaded.";
        }]);
      } else if (not check.authStatePersistent) {
        issues := issues.concat([{
          severity = #critical;
          category = #state;
          fileReference = ?"src/backend/main.mo";
          lineOrComponent = ?check.integrationName;
          errorMessage = "Authentication state for '" # check.integrationName # "' is not persistent";
          impactAssessment = "Auth/session state does not survive reload; users may be logged out unexpectedly.";
        }]);
      } else {
        // Keys present and auth state persistent — surface a low-impact
        // optimization opportunity when the detail hints that auth-state
        // persistence could be improved (e.g., an empty user map note).
        switch (check.detail) {
          case null {};
          case (?d) {
            if (Text_contains(d, "no users registered") or Text_contains(d, "could be improved")) {
              issues := issues.concat([{
                severity = #optional;
                category = #state;
                fileReference = ?"src/backend/main.mo";
                lineOrComponent = ?check.integrationName;
                errorMessage = "Integration '" # check.integrationName # "' auth-state persistence could be improved";
                impactAssessment = "Auth state is persisted but the user map is empty or suboptimal; registering users would strengthen session continuity.";
              }]);
            };
          };
        };
      };
    };

    issues;
  };

  // ---------------------------------------------------------------------------
  // Health score
  // ---------------------------------------------------------------------------

  /// Compute the overall health score (Nat 0-100) from the categorized
  /// issues list. Critical issues weigh heaviest (25 points each), warnings
  /// less (10 points each), optional optimizations least (2 points each).
  /// The score starts at 100 and is decremented by the weighted sum of
  /// issues, bounded to [0, 100].
  public func computeHealthScore(
    issues : [HealthIssue],
  ) : Nat {
    var penalty : Nat = 0;
    for (issue in issues.values()) {
      let weight : Nat = switch (issue.severity) {
        case (#critical) 25;
        case (#warning) 10;
        case (#optional) 2;
      };
      penalty := penalty + weight;
    };
    if (penalty >= 100) { 0 } else { 100 - penalty };
  };

  // ---------------------------------------------------------------------------
  // Report assembly
  // ---------------------------------------------------------------------------

  /// Assemble the full SystemHealthReport from the probe results, config
  /// checks, integration checks, and the computed issues list. Stamps the
  /// timestamp at assembly time.
  public func buildReport(
    methodProbes : [MethodProbeResult],
    configChecks : [ConfigCheckResult],
    integrationChecks : [IntegrationCheckResult],
    issues : [HealthIssue],
  ) : SystemHealthReport {
    {
      overallHealthScore = computeHealthScore(issues);
      issues;
      methodProbes;
      configChecks;
      integrationChecks;
      timestamp = Time.now().toNat();
    };
  };

  // ---------------------------------------------------------------------------
  // Repair audit log persistence
  // ---------------------------------------------------------------------------

  /// Persist a repair audit log entry reusing the existing V148 auditLog
  /// stable map (Map.Map<Nat, ComplianceTypes.AuditLogEntry>) and auditNext
  /// counter via ComplianceLib.recordAuditEntry with the #credentialAccess
  /// action and a `system-health:` detail prefix. NO new stable types are
  /// introduced — the entry is stored as a standard AuditLogEntry row.
  public func recordRepairAuditEntry(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    auditNext : { var next : Nat },
    actorPrincipal : Text,
    outcome : ComplianceTypes.AuditOutcome,
    repairDescription : Text,
  ) : () {
    let detail : ?Text = ?(REPAIR_DETAIL_PREFIX # repairDescription);
    ComplianceLib.recordAuditEntry(
      auditLog,
      auditNext,
      #credentialAccess,
      actorPrincipal,
      null, // patientId — not applicable to system-health repairs
      null, // purpose — not applicable
      null, // endpoint — not applicable
      null, // requestPayloadHash — not applicable
      null, // responseStatus — not applicable
      outcome,
      detail,
    );
  };

  // ---------------------------------------------------------------------------
  // Repair history query
  // ---------------------------------------------------------------------------

  /// Query recent repair audit log entries for the repair history ledger
  /// view. Filters the shared V148 auditLog map for rows whose `action` is
  /// #credentialAccess and whose `detail` carries the `system-health:`
  /// prefix, returning the most recent `limit` entries as
  /// RepairHistoryEntry projections. No new stable type is introduced.
  public func queryRepairHistory(
    auditLog : Map.Map<Nat, AuditLogEntry>,
    limit : Nat,
  ) : [RepairHistoryEntry] {
    let arr = auditLog.toArray();
    // Filter to #credentialAccess entries whose detail starts with the
    // `system-health:` prefix.
    let filtered = arr.filter(func(entry : (Nat, AuditLogEntry)) : Bool {
      let a = entry.1;
      if (a.action != #credentialAccess) { return false };
      switch (a.detail) {
        case null false;
        case (?d) d.startsWith(#text REPAIR_DETAIL_PREFIX);
      };
    });
    // Project to RepairHistoryEntry.
    let projected = filtered.map(func(entry : (Nat, AuditLogEntry)) : RepairHistoryEntry {
      let a = entry.1;
      {
        id = a.id;
        actorPrincipal = a.actorPrincipal;
        outcome = a.outcome;
        timestamp = a.timestamp;
        detail = a.detail;
      };
    });
    // Sort newest first by timestamp.
    let sorted = projected.sort(func(a : RepairHistoryEntry, b : RepairHistoryEntry) : {
      #less; #equal; #greater;
    } {
      if (a.timestamp > b.timestamp) { #less } else if (a.timestamp < b.timestamp) {
        #greater;
      } else { #equal };
    });
    // Apply the limit.
    if (limit == 0) {
      [];
    } else if (limit >= sorted.size()) {
      sorted;
    } else {
      sorted.sliceToArray(0, limit);
    };
  };

  // ---------------------------------------------------------------------------
  // Local helpers
  // ---------------------------------------------------------------------------

  // Text.contains wrapper — used by deriveIssues to detect suboptimal-shape
  // detail strings without pulling Text.contains calls inline.
  func Text_contains(t : Text, needle : Text) : Bool {
    t.contains(#text needle);
  };
};
