/**
 * ComplianceDashboardPage — the staff compliance dashboard at /compliance.
 *
 * Surfaces the four DHA compliance pillars: consent coverage rate, audit-log
 * volume (30-day window), HIE integration health, and pending SHA claim
 * statuses. Below the summary cards: a 2/3 DHA readiness checklist + 1/3
 * per-environment HIE health column, then a recent audit entries table and
 * a pending-claims list.
 *
 * Red-and-white Clinical Crimson theme. Uses the SHA HIE compliance tokens
 * (--compliance-ok / --compliance-warn / --compliance-fail, --hie-*,
 * --consent-*, --audit-tint) defined in index.css.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAuditEntries,
  useComplianceSummary,
  useHieHealthStatus,
  useShaClaims,
} from "@/hooks/use-sha-hie";
import type {
  AuditAction,
  AuditLogEntry,
  AuditOutcome,
  ClaimSummary,
  ComplianceSummary,
  DHAReadinessItem,
  HieHealthLevel,
  HieHealthStatus,
} from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartPulse,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/**
 * Display label for every `AuditAction` variant. MUST stay in lockstep with
 * the `AuditAction` union in `types/new-features.ts` — including the two
 * display-only `dataVault*` variants, which the backend no longer emits as
 * enum variants (it stores them under `#credentialAccess` with a
 * `data-vault:` detail prefix). See `decodeAuditActionLabel` below for how
 * those backend rows are mapped back to the display labels.
 */
const ACTION_LABELS: Record<AuditAction, string> = {
  consentGrant: "Consent grant",
  consentRevoke: "Consent revoke",
  registryLookup: "Registry lookup",
  claimCreate: "Claim create",
  claimSubmit: "Claim submit",
  claimPreauth: "Preauth submit",
  claimStatusPoll: "Claim status poll",
  eligibilityCheck: "Eligibility check",
  credentialSet: "Credential set",
  credentialRefresh: "Token refresh",
  credentialAccess: "Credential access",
  dsarCreate: "DSAR create",
  dsarFulfill: "DSAR fulfill",
  dataVaultHealthCheck: "Data Vault — Health Check",
  dataVaultTokenizeRoute: "Data Vault — Tokenize Route",
};

/**
 * Resolve the display label for an audit entry's action.
 *
 * The backend stores Data Vault events under `#credentialAccess` with the
 * `detail` prefixed by `data-vault:health-check:` or
 * `data-vault:tokenize-route:`. Decode that prefix here so the recent-audit
 * table renders the human-friendly "Data Vault — Health Check" /
 * "Data Vault — Tokenize Route" labels instead of the generic
 * "Credential access". For every other action, fall back to the static
 * `ACTION_LABELS` map (and finally to the raw action string).
 *
 * Kept local to ComplianceDashboardPage to avoid cross-page coupling with
 * AuditTrailPage, which owns its own decoding.
 */
function decodeAuditActionLabel(entry: AuditLogEntry): string {
  if (entry.action === "credentialAccess" && typeof entry.detail === "string") {
    if (entry.detail.startsWith("data-vault:health-check:")) {
      return ACTION_LABELS.dataVaultHealthCheck;
    }
    if (entry.detail.startsWith("data-vault:tokenize-route:")) {
      return ACTION_LABELS.dataVaultTokenizeRoute;
    }
  }
  return ACTION_LABELS[entry.action] ?? entry.action;
}

function formatDateTime(ts: bigint | null | undefined): string {
  if (ts === undefined || ts === null) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function hieLevelTone(level: HieHealthLevel): {
  dot: string;
  text: string;
  label: string;
} {
  if (level === "operational")
    return {
      dot: "bg-hie-operational",
      text: "text-compliance-ok",
      label: "Operational",
    };
  if (level === "degraded")
    return {
      dot: "bg-hie-degraded",
      text: "text-compliance-warn",
      label: "Degraded",
    };
  return {
    dot: "bg-hie-down",
    text: "text-compliance-fail",
    label: "Down",
  };
}

function coverageTone(pct: number): string {
  if (pct >= 80) return "text-compliance-ok";
  if (pct >= 50) return "text-compliance-warn";
  return "text-compliance-fail";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function ComplianceDashboardPage() {
  const navigate = useNavigate();
  const summaryQuery = useComplianceSummary();
  const healthQuery = useHieHealthStatus();
  const auditQuery = useAuditEntries();
  const draftClaimsQuery = useShaClaims({ status: "draft" });

  const summary = summaryQuery.data;
  const readiness = summary?.dhaReadiness ?? [];
  const health = healthQuery.data;
  const auditEntries = auditQuery.data ?? [];
  const draftClaims = draftClaimsQuery.data ?? [];

  const recentAudit = useMemo(
    () =>
      [...auditEntries]
        .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))
        .slice(0, 10),
    [auditEntries],
  );

  const isLoading = summaryQuery.isLoading || healthQuery.isLoading;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/staff" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <ShieldCheck className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Compliance Dashboard
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              DHA 2023 compliance posture — consent coverage, audit volume, HIE
              integration health, and pending SHA claims.
            </p>
          </div>
        </div>
      </motion.header>

      {isLoading ? (
        <div
          className="flex items-center justify-center py-20"
          data-ocid="compliance.dashboard.loading_state"
        >
          <Loader2 className="text-primary size-6 animate-spin" />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* ---------------- Summary cards ---------------- */}
          <section
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            data-ocid="compliance.dashboard.summary.section"
          >
            <SummaryCard
              icon={<HeartPulse className="size-5" />}
              label="Consent coverage"
              value={
                summary ? `${summary.consentCoveragePercent.toFixed(1)}%` : "—"
              }
              sub={
                summary
                  ? `${summary.patientsWithActiveConsent} / ${summary.totalPatients} patients`
                  : "Loading…"
              }
              toneClass={
                summary
                  ? coverageTone(summary.consentCoveragePercent)
                  : "text-muted-foreground"
              }
              marker="compliance.dashboard.summary.consent_coverage"
            />
            <SummaryCard
              icon={<ClipboardList className="size-5" />}
              label="Audit entries (30d)"
              value={summary ? summary.auditEntryCount.toString() : "—"}
              sub="Lookback window"
              toneClass="text-foreground"
              marker="compliance.dashboard.summary.audit_entries"
            />
            <SummaryCard
              icon={<Activity className="size-5" />}
              label="HIE integration"
              value={
                health
                  ? health.isReachable
                    ? "Reachable"
                    : "Not reachable"
                  : "—"
              }
              sub={
                health
                  ? `Last refresh ${formatDateTime(
                      health.lastTokenRefresh ??
                        health.lastSuccessfulRegistryCall,
                    )}`
                  : "Loading…"
              }
              toneClass={
                health
                  ? health.isReachable
                    ? "text-compliance-ok"
                    : "text-compliance-fail"
                  : "text-muted-foreground"
              }
              marker="compliance.dashboard.summary.hie_integration"
            />
            <SummaryCard
              icon={<FileText className="size-5" />}
              label="Pending claims"
              value={summary ? summary.pendingClaims.toString() : "—"}
              sub={
                summary
                  ? `${summary.rejectedClaims} rejected · ${summary.paidClaims} paid`
                  : "Loading…"
              }
              toneClass="text-foreground"
              marker="compliance.dashboard.summary.pending_claims"
            />
          </section>

          {/* ---------------- Middle: 2/3 readiness + 1/3 HIE health ---------------- */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div
              className="lg:col-span-2"
              data-ocid="compliance.dashboard.readiness.section"
            >
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ShieldCheck className="text-primary size-5" />
                    DHA Readiness Checklist
                  </CardTitle>
                  <CardDescription>
                    Production-readiness components for Kenya Digital Health Act
                    certification.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {readiness.length === 0 ? (
                    <div
                      className="text-muted-foreground py-8 text-center text-sm"
                      data-ocid="compliance.dashboard.readiness.empty_state"
                    >
                      No readiness items configured yet.
                    </div>
                  ) : (
                    readiness.map((item, i) => (
                      <ReadinessRow key={item.key} item={item} index={i} />
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div data-ocid="compliance.dashboard.hie_health.section">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Activity className="text-primary size-5" />
                    HIE Integration Health
                  </CardTitle>
                  <CardDescription>
                    Per-environment SHA HIE endpoint status.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {health ? (
                    <HieHealthCard health={health} />
                  ) : (
                    <div
                      className="text-muted-foreground py-8 text-center text-sm"
                      data-ocid="compliance.dashboard.hie_health.empty_state"
                    >
                      No HIE health data available.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ---------------- Bottom: recent audit + pending claims ---------------- */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div
              className="lg:col-span-2"
              data-ocid="compliance.dashboard.recent_audit.section"
            >
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <ClipboardList className="text-primary size-5" />
                      Recent audit entries
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate({ to: "/compliance/audit" })}
                      data-ocid="compliance.dashboard.recent_audit.view_all_button"
                    >
                      View all
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="px-0 pb-0">
                  {recentAudit.length === 0 ? (
                    <div
                      className="text-muted-foreground py-10 text-center text-sm"
                      data-ocid="compliance.dashboard.recent_audit.empty_state"
                    >
                      No audit entries recorded yet.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-6">Timestamp</TableHead>
                          <TableHead>Actor</TableHead>
                          <TableHead>Action</TableHead>
                          <TableHead>Outcome</TableHead>
                          <TableHead className="pr-6">Detail</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentAudit.map((entry, i) => (
                          <AuditRow
                            key={entry.id.toString()}
                            entry={entry}
                            index={i}
                          />
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>

            <div data-ocid="compliance.dashboard.pending_claims.section">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <FileText className="text-primary size-5" />
                      Pending claims
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate({ to: "/compliance/claims" })}
                      data-ocid="compliance.dashboard.pending_claims.view_all_button"
                    >
                      View all
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {draftClaims.length === 0 ? (
                    <div
                      className="text-muted-foreground py-10 text-center text-sm"
                      data-ocid="compliance.dashboard.pending_claims.empty_state"
                    >
                      No draft claims pending submission.
                    </div>
                  ) : (
                    draftClaims.slice(0, 8).map((claim, i) => (
                      <PendingClaimRow
                        key={claim.claimReference}
                        claim={claim}
                        index={i}
                        onOpen={() =>
                          navigate({
                            to: "/compliance/claims/$claimReference",
                            params: { claimReference: claim.claimReference },
                          })
                        }
                      />
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Summary card                                                       */
/* ------------------------------------------------------------------ */

function SummaryCard({
  icon,
  label,
  value,
  sub,
  toneClass,
  marker,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  toneClass: string;
  marker: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card data-ocid={marker}>
        <CardContent className="flex items-center gap-3 py-4">
          <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
            {icon}
          </div>
          <div className="min-w-0">
            <p
              className={`font-display text-2xl font-bold tabular-nums truncate ${toneClass}`}
            >
              {value}
            </p>
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">
              {sub}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* DHA readiness row                                                  */
/* ------------------------------------------------------------------ */

function ReadinessRow({
  item,
  index,
}: {
  item: DHAReadinessItem;
  index: number;
}) {
  const tone = hieLevelTone(item.level);
  const isReady = item.completionPercent >= 100;
  return (
    <div
      data-ocid={`compliance.dashboard.readiness.item.${index + 1}`}
      className="bg-muted/30 flex flex-col gap-2 rounded-lg p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isReady ? (
              <CheckCircle2 className="text-compliance-ok size-4 shrink-0" />
            ) : item.level === "down" ? (
              <XCircle className="text-compliance-fail size-4 shrink-0" />
            ) : (
              <AlertTriangle className="text-compliance-warn size-4 shrink-0" />
            )}
            <span className="text-foreground text-sm font-medium">
              {item.label}
            </span>
          </div>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {item.description}
          </p>
        </div>
        <Badge
          className={`shrink-0 ${isReady ? "bg-compliance-ok text-compliance-ok-foreground" : item.level === "down" ? "bg-compliance-fail text-compliance-fail-foreground" : "bg-compliance-warn text-compliance-warn-foreground"}`}
          data-ocid={`compliance.dashboard.readiness.status.${index + 1}`}
        >
          {isReady ? "Ready" : tone.label}
        </Badge>
      </div>
      <div className="flex items-center gap-2">
        <Progress
          value={item.completionPercent}
          className="h-1.5"
          data-ocid={`compliance.dashboard.readiness.progress.${index + 1}`}
        />
        <span className="text-muted-foreground w-10 shrink-0 text-right text-xs tabular-nums">
          {item.completionPercent}%
        </span>
      </div>
      {item.lastVerifiedAt !== undefined && (
        <p className="text-muted-foreground text-xs">
          Last verified {formatDateTime(item.lastVerifiedAt)}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HIE health card                                                    */
/* ------------------------------------------------------------------ */

function HieHealthCard({ health }: { health: HieHealthStatus }) {
  const reachable = health.isReachable;
  return (
    <div
      className="flex flex-col gap-3"
      data-ocid="compliance.dashboard.hie_health.card"
    >
      <div className="bg-muted/30 flex items-center justify-between rounded-lg p-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block size-2.5 rounded-full ${
              reachable ? "bg-hie-operational" : "bg-hie-down"
            }`}
          />
          <span className="text-foreground text-sm font-medium capitalize">
            {health.environment}
          </span>
        </div>
        <Badge
          className={
            reachable
              ? "bg-compliance-ok text-compliance-ok-foreground text-xs"
              : "bg-compliance-fail text-compliance-fail-foreground text-xs"
          }
          data-ocid="compliance.dashboard.hie_health.reachability"
        >
          {reachable ? "Reachable" : "Not reachable"}
        </Badge>
      </div>
      <div className="flex flex-col gap-2">
        <div
          className="flex items-start justify-between gap-2"
          data-ocid="compliance.dashboard.hie_health.component.1"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block size-2 shrink-0 rounded-full ${
                  health.lastTokenRefresh !== undefined
                    ? "bg-hie-operational"
                    : "bg-hie-down"
                }`}
              />
              <span className="text-foreground text-sm font-medium">
                Token refresh
              </span>
            </div>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Last token refresh
            </p>
          </div>
          <span className="text-muted-foreground text-right text-xs tabular-nums">
            {formatDateTime(health.lastTokenRefresh)}
          </span>
        </div>
        <div
          className="flex items-start justify-between gap-2"
          data-ocid="compliance.dashboard.hie_health.component.2"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block size-2 shrink-0 rounded-full ${
                  health.lastSuccessfulRegistryCall !== undefined
                    ? "bg-hie-operational"
                    : "bg-hie-down"
                }`}
              />
              <span className="text-foreground text-sm font-medium">
                Registry call
              </span>
            </div>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Last successful registry lookup
            </p>
          </div>
          <span className="text-muted-foreground text-right text-xs tabular-nums">
            {formatDateTime(health.lastSuccessfulRegistryCall)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Audit row (recent)                                                 */
/* ------------------------------------------------------------------ */

function AuditRow({
  entry,
  index,
}: {
  entry: AuditLogEntry;
  index: number;
}) {
  const outcomeTone =
    entry.outcome === "success"
      ? "text-compliance-ok"
      : entry.outcome === "failure"
        ? "text-compliance-fail"
        : "text-compliance-warn";
  return (
    <TableRow
      className="bg-audit-tint/40 transition-smooth hover:bg-audit-tint"
      data-ocid={`compliance.dashboard.recent_audit.item.${index + 1}`}
    >
      <TableCell className="text-muted-foreground pl-6 text-xs whitespace-nowrap">
        {formatDateTime(entry.timestamp)}
      </TableCell>
      <TableCell className="text-sm font-medium">{entry.actorLabel}</TableCell>
      <TableCell className="text-sm">{decodeAuditActionLabel(entry)}</TableCell>
      <TableCell>
        <span
          className={`flex items-center gap-1 text-xs font-medium capitalize ${outcomeTone}`}
          data-ocid={`compliance.dashboard.recent_audit.outcome.${index + 1}`}
        >
          <span className="inline-block size-1.5 rounded-full bg-current" />
          {entry.outcome}
        </span>
      </TableCell>
      <TableCell className="text-muted-foreground pr-6 text-xs max-w-xs truncate">
        {entry.detail}
      </TableCell>
    </TableRow>
  );
}

/* ------------------------------------------------------------------ */
/* Pending claim row                                                  */
/* ------------------------------------------------------------------ */

function PendingClaimRow({
  claim,
  index,
  onOpen,
}: {
  claim: ClaimSummary;
  index: number;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      data-ocid={`compliance.dashboard.pending_claims.item.${index + 1}`}
      className="bg-muted/30 hover:bg-muted/60 flex flex-col gap-1 rounded-lg p-3 text-left transition-smooth"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-foreground font-mono text-xs font-medium">
          {claim.claimReference}
        </span>
        <Badge
          variant="secondary"
          className="text-xs capitalize"
          data-ocid={`compliance.dashboard.pending_claims.status.${index + 1}`}
        >
          {claim.status}
        </Badge>
      </div>
      <span className="text-foreground text-sm font-medium">
        {claim.patientName}
      </span>
      <span className="text-muted-foreground text-xs">
        {claim.facilityName} · KES{" "}
        {Number(claim.totalClaimedKES).toLocaleString("en-KE")}
      </span>
    </button>
  );
}
