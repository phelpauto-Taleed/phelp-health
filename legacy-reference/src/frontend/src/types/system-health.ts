export type HealthSeverity = "critical" | "warning" | "optional";

export type HealthCategory = "route" | "api" | "state" | "integration";

export type ProbeOutcome = "pass" | "fail" | "missing";

export type AuditOutcome = "success" | "failure" | "denied";

export interface MethodProbeResult {
  methodName: string;
  outcome: ProbeOutcome;
  responseNote: string | null;
}

export interface ConfigCheckResult {
  configName: string;
  present: boolean;
  shapeOk: boolean;
  detail: string | null;
}

export interface IntegrationCheckResult {
  integrationName: string;
  keysPresent: boolean;
  authStatePersistent: boolean;
  detail: string | null;
}

export interface HealthIssue {
  severity: HealthSeverity;
  category: HealthCategory;
  fileReference: string | null;
  lineOrComponent: string | null;
  errorMessage: string;
  impactAssessment: string;
}

export interface SystemHealthReport {
  overallHealthScore: number;
  issues: HealthIssue[];
  methodProbes: MethodProbeResult[];
  configChecks: ConfigCheckResult[];
  integrationChecks: IntegrationCheckResult[];
  timestamp: number;
}

export interface RepairHistoryEntry {
  id: number;
  actorPrincipal: string;
  outcome: AuditOutcome;
  timestamp: number;
  detail: string | null;
}

export interface SystemHealthActor {
  runSystemHealthCheck: () => Promise<
    { ok: true; value: SystemHealthReport } | { ok: false; err: string }
  >;
  recordSystemHealthRepair: (
    outcome: AuditOutcome,
    repairDescription: string,
  ) => Promise<{ ok: true; value: null } | { ok: false; err: string }>;
  getSystemHealthRepairHistory: (
    limit: number,
  ) => Promise<
    { ok: true; value: RepairHistoryEntry[] } | { ok: false; err: string }
  >;
}

export type SystemHealthResult<T> =
  | { ok: true; value: T }
  | { ok: false; err: string };
