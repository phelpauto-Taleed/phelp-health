/**
 * SystemHealthPage — the phelp.ai health agent diagnostic + self-healing console
 * at /admin/system-health.
 *
 * Surfaces the diagnostic engine runner, a circular health-score meter, a
 * filterable categorized issue log, an Auto-Fix All trigger, and a 5-step
 * self-healing repair progress modal. Filter state (severity + category)
 * persists via TanStack Router search params so views are shareable and
 * survive refresh. After a completed repair, the health score and issue log
 * refresh to reflect resolved issues; unresolved issues keep their severity.
 *
 * Red-and-white Clinical Crimson theme. All text via useT(). EN/SW bilingual.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Cog,
  FileCode2,
  HeartPulse,
  History,
  Loader2,
  Stethoscope,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import {
  useRecordSystemHealthRepair,
  useSystemHealthCheck,
} from "@/hooks/use-system-health";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import type {
  AuditOutcome,
  HealthCategory,
  HealthIssue,
  HealthSeverity,
  SystemHealthReport,
} from "@/types/system-health";

import { BackButton } from "@/components/BackButton";
import { ManualOverride } from "@/components/system-health/ManualOverride";
import { RepairLedger } from "@/components/system-health/RepairLedger";
import { RollbackControl } from "@/components/system-health/RollbackControl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

type SeverityFilter = "all" | HealthSeverity;
type CategoryFilter = "all" | HealthCategory;

const SEVERITY_FILTERS: SeverityFilter[] = [
  "all",
  "critical",
  "warning",
  "optional",
];
const CATEGORY_FILTERS: CategoryFilter[] = [
  "all",
  "route",
  "api",
  "state",
  "integration",
];

const REPAIR_STEP_KEYS = [
  "systemHealth.repair.steps.1",
  "systemHealth.repair.steps.2",
  "systemHealth.repair.steps.3",
  "systemHealth.repair.steps.4",
  "systemHealth.repair.steps.5",
] as const;

const REPAIR_STEP_DURATION_MS = 1400;

/** Map a 0-100 score to a color tier + CSS var override for the meter fill. */
function scoreTier(score: number): {
  label: "green" | "amber" | "red";
  fillVar: string;
} {
  if (score >= 80) return { label: "green", fillVar: "0.6 0.14 145" };
  if (score >= 50) return { label: "amber", fillVar: "0.75 0.16 70" };
  return { label: "red", fillVar: "0.55 0.24 27" };
}

function severityBadgeClass(sev: HealthSeverity): string {
  if (sev === "critical") return "severity-badge-critical";
  if (sev === "warning") return "severity-badge-warning";
  return "severity-badge-optional";
}

function severityIcon(sev: HealthSeverity) {
  if (sev === "critical")
    return <AlertOctagon className="h-3.5 w-3.5" aria-hidden />;
  if (sev === "warning")
    return <AlertTriangle className="h-3.5 w-3.5" aria-hidden />;
  return <Cog className="h-3.5 w-3.5" aria-hidden />;
}

function severityFilterKey(sev: SeverityFilter): TranslationKey {
  if (sev === "all") return "systemHealth.filter.all";
  if (sev === "critical") return "systemHealth.filter.critical";
  if (sev === "warning") return "systemHealth.filter.warning";
  return "systemHealth.filter.optional";
}

function severityLabelKey(sev: HealthSeverity): TranslationKey {
  if (sev === "critical") return "systemHealth.severity.critical";
  if (sev === "warning") return "systemHealth.severity.warning";
  return "systemHealth.severity.optional";
}

function categoryLabel(cat: HealthCategory): string {
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function SystemHealthPage() {
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // URL-persisted filter state (TanStack Router search params).
  const search = useSearch({ strict: false }) as {
    severity?: SeverityFilter;
    category?: CategoryFilter;
  };
  const severityFilter: SeverityFilter = search.severity ?? "all";
  const categoryFilter: CategoryFilter = search.category ?? "all";

  const updateSearch = useCallback(
    (patch: { severity?: SeverityFilter; category?: CategoryFilter }) => {
      const next = { ...search, ...patch };
      for (const key of Object.keys(next) as (keyof typeof next)[]) {
        if (!next[key] || next[key] === "all") delete next[key];
      }
      void navigate({
        to: "/admin/system-health",
        search: next,
        replace: true,
      });
    },
    [navigate, search],
  );

  // Diagnostic engine state.
  const [activeTab, setActiveTab] = useState("dashboard");
  const [report, setReport] = useState<SystemHealthReport | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  const healthCheck = useSystemHealthCheck();
  const recordRepair = useRecordSystemHealthRepair();

  // Repair modal state.
  const [repairModalOpen, setRepairModalOpen] = useState(false);
  const [repairStep, setRepairStep] = useState(0); // 0 = not started, 1..5 = step index
  const [repairCancelled, setRepairCancelled] = useState(false);
  const [repairCompleted, setRepairCompleted] = useState(false);
  const [repairScope, setRepairScope] = useState<"all" | HealthIssue | null>(
    null,
  );
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runDiagnostics = useCallback(() => {
    setCheckError(null);
    healthCheck.mutate(undefined, {
      onSuccess: (data) => {
        setReport(data);
        setActiveTab("dashboard");
      },
      onError: (err: unknown) => {
        setCheckError(err instanceof Error ? err.message : String(err));
      },
    });
  }, [healthCheck]);

  // Filtered issues derived from report + URL filters.
  const filteredIssues = useMemo<HealthIssue[]>(() => {
    if (!report) return [];
    return report.issues.filter((issue) => {
      if (severityFilter !== "all" && issue.severity !== severityFilter)
        return false;
      if (categoryFilter !== "all" && issue.category !== categoryFilter)
        return false;
      return true;
    });
  }, [report, severityFilter, categoryFilter]);

  const issueCounts = useMemo(() => {
    if (!report) return { critical: 0, warning: 0, optional: 0, total: 0 };
    const counts = {
      critical: 0,
      warning: 0,
      optional: 0,
      total: report.issues.length,
    };
    for (const issue of report.issues) {
      counts[issue.severity] += 1;
    }
    return counts;
  }, [report]);

  // ---- Repair workflow ----

  const clearStepTimer = useCallback(() => {
    if (stepTimerRef.current !== null) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearStepTimer;
  }, [clearStepTimer]);

  const advanceRepairStep = useCallback(
    (step: number) => {
      setRepairStep(step);
      if (step >= 5) {
        // Completion: persist to audit log, then refresh diagnostics.
        const scopeDesc =
          repairScope === "all"
            ? "Auto-Fix All Identified Bugs"
            : repairScope
              ? `Repair Issue: ${repairScope.errorMessage}`
              : "System health repair";
        const outcome: AuditOutcome = "success";
        recordRepair.mutate(
          { outcome, repairDescription: `system-health:${scopeDesc}` },
          {
            onSuccess: () => {
              setRepairCompleted(true);
              // Refresh the repair history ledger + re-run diagnostics.
              void queryClient.invalidateQueries({
                queryKey: ["system-health-repair-history"],
              });
              runDiagnostics();
            },
            onError: () => {
              // Even if audit-log persistence fails, mark complete + refresh.
              setRepairCompleted(true);
              runDiagnostics();
            },
          },
        );
        return;
      }
      // Schedule the next step.
      stepTimerRef.current = setTimeout(() => {
        advanceRepairStep(step + 1);
      }, REPAIR_STEP_DURATION_MS);
    },
    [recordRepair, repairScope, queryClient, runDiagnostics],
  );

  const startRepair = useCallback(
    (scope: "all" | HealthIssue) => {
      clearStepTimer();
      setRepairScope(scope);
      setRepairCancelled(false);
      setRepairCompleted(false);
      setRepairStep(0);
      setRepairModalOpen(true);
      // Kick off step 1 after a brief tick so the modal mounts first.
      stepTimerRef.current = setTimeout(() => advanceRepairStep(1), 120);
    },
    [advanceRepairStep, clearStepTimer],
  );

  const cancelRepair = useCallback(() => {
    clearStepTimer();
    setRepairCancelled(true);
    setRepairStep(0);
    // Persist a denied outcome so the audit log reflects the halt.
    const scopeDesc =
      repairScope === "all"
        ? "Auto-Fix All (cancelled)"
        : repairScope
          ? `Repair Issue (cancelled): ${repairScope.errorMessage}`
          : "System health repair (cancelled)";
    recordRepair.mutate({
      outcome: "denied",
      repairDescription: `system-health:${scopeDesc}`,
    });
  }, [clearStepTimer, recordRepair, repairScope]);

  const closeRepairModal = useCallback(() => {
    clearStepTimer();
    setRepairModalOpen(false);
    setRepairStep(0);
    setRepairCompleted(false);
    setRepairCancelled(false);
    setRepairScope(null);
  }, [clearStepTimer]);

  // Close modal on Escape (only after completion).
  useEffect(() => {
    if (!repairModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && repairCompleted) closeRepairModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [repairModalOpen, repairCompleted, closeRepairModal]);

  const score = report?.overallHealthScore ?? 0;
  const tier = scoreTier(score);
  const isChecking = healthCheck.isPending;
  const hasIssues = (report?.issues.length ?? 0) > 0;

  return (
    <div className="min-h-screen bg-background" data-ocid="systemHealth.page">
      <div className="container mx-auto max-w-7xl px-4 py-6">
        <BackButton fallback="/admin" />
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 mb-6 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <HeartPulse className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {t("systemHealth.title")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t("systemHealth.healthScore")}
              </p>
            </div>
          </div>
          <Button
            size="lg"
            className="shadow-crimson"
            onClick={runDiagnostics}
            disabled={isChecking}
            data-ocid="systemHealth.run_check_button"
          >
            {isChecking ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <Stethoscope className="mr-2 h-5 w-5" aria-hidden />
            )}
            {t("systemHealth.runCheck")}
          </Button>
        </motion.header>

        {checkError && (
          <div
            role="alert"
            className="severity-badge-critical mb-4 inline-flex px-3 py-2 text-sm"
            data-ocid="systemHealth.error_state"
          >
            {checkError}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger
              value="dashboard"
              data-ocid="systemHealth.tab.dashboard"
            >
              <Activity className="mr-2 h-4 w-4" aria-hidden />
              {t("systemHealth.healthScore")}
            </TabsTrigger>
            <TabsTrigger value="issues" data-ocid="systemHealth.tab.issues">
              <ClipboardList className="mr-2 h-4 w-4" aria-hidden />
              {t("systemHealth.issueLog.title")}
            </TabsTrigger>
            <TabsTrigger value="ledger" data-ocid="systemHealth.tab.ledger">
              <History className="mr-2 h-4 w-4" aria-hidden />
              {t("systemHealth.ledger.title")}
            </TabsTrigger>
          </TabsList>

          {/* ---------------- Dashboard tab ---------------- */}
          <TabsContent value="dashboard" className="mt-4">
            <Card data-ocid="systemHealth.health_score.section">
              <CardHeader>
                <CardTitle>{t("systemHealth.healthScore")}</CardTitle>
                <CardDescription>
                  {isChecking
                    ? t("systemHealth.loading")
                    : report
                      ? `${t("systemHealth.issueLog.title")}: ${issueCounts.total}`
                      : t("systemHealth.emptyState")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isChecking ? (
                  <div
                    className="flex flex-col items-center justify-center gap-3 py-12"
                    data-ocid="systemHealth.loading_state"
                  >
                    <Loader2
                      className="h-10 w-10 animate-spin text-primary"
                      aria-hidden
                    />
                    <p className="text-sm text-muted-foreground">
                      {t("systemHealth.loading")}
                    </p>
                  </div>
                ) : report ? (
                  <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-around">
                    {/* Circular health-score meter */}
                    <div
                      className="health-score-meter relative h-56 w-56"
                      style={
                        {
                          "--health-score-pct": `${score}`,
                          "--health-score-fill": tier.fillVar,
                        } as React.CSSProperties
                      }
                      data-ocid="systemHealth.health_score.meter"
                      role="meter"
                      aria-valuenow={score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={t("systemHealth.healthScore")}
                    >
                      <div className="relative z-10 flex flex-col items-center justify-center">
                        <span
                          className="font-mono text-5xl font-bold tabular-nums text-foreground"
                          data-ocid="systemHealth.health_score.value"
                        >
                          {score}
                        </span>
                        <span className="mt-1 font-mono text-lg font-semibold text-muted-foreground">
                          / 100
                        </span>
                      </div>
                    </div>

                    {/* Severity summary cards */}
                    <div
                      className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-3"
                      data-ocid="systemHealth.health_score.summary"
                    >
                      <SummaryTile
                        icon={<AlertOctagon className="h-4 w-4" aria-hidden />}
                        label={t("systemHealth.severity.critical")}
                        count={issueCounts.critical}
                        tone="critical"
                        dataOcid="systemHealth.health_score.critical_count"
                      />
                      <SummaryTile
                        icon={<AlertTriangle className="h-4 w-4" aria-hidden />}
                        label={t("systemHealth.severity.warning")}
                        count={issueCounts.warning}
                        tone="warning"
                        dataOcid="systemHealth.health_score.warning_count"
                      />
                      <SummaryTile
                        icon={<Cog className="h-4 w-4" aria-hidden />}
                        label={t("systemHealth.severity.optional")}
                        count={issueCounts.optional}
                        tone="optional"
                        dataOcid="systemHealth.health_score.optional_count"
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center justify-center gap-3 py-12 text-center"
                    data-ocid="systemHealth.empty_state"
                  >
                    <CheckCircle2
                      className="h-12 w-12 text-muted-foreground/50"
                      aria-hidden
                    />
                    <p className="text-sm text-muted-foreground">
                      {t("systemHealth.emptyState")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------------- Issues tab ---------------- */}
          <TabsContent value="issues" className="mt-4">
            <Card data-ocid="systemHealth.issue_log.section">
              <CardHeader>
                <CardTitle>{t("systemHealth.issueLog.title")}</CardTitle>
                <CardDescription>
                  {hasIssues
                    ? `${filteredIssues.length} / ${issueCounts.total}`
                    : t("systemHealth.noIssues")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Severity filter chips */}
                <div
                  className="mb-3 flex flex-wrap items-center gap-2"
                  data-ocid="systemHealth.issue_log.severity_filters"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("systemHealth.filter.all")}:
                  </span>
                  {SEVERITY_FILTERS.map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      className="filter-chip"
                      data-active={severityFilter === sev}
                      onClick={() => updateSearch({ severity: sev })}
                      data-ocid={`systemHealth.issue_log.severity_filter.${sev}`}
                    >
                      {t(severityFilterKey(sev))}
                    </button>
                  ))}
                </div>

                {/* Category filter chips */}
                <div
                  className="mb-4 flex flex-wrap items-center gap-2"
                  data-ocid="systemHealth.issue_log.category_filters"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("systemHealth.filter.category")}:
                  </span>
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="filter-chip"
                      data-active={categoryFilter === cat}
                      onClick={() => updateSearch({ category: cat })}
                      data-ocid={`systemHealth.issue_log.category_filter.${cat}`}
                    >
                      {cat === "all"
                        ? t("systemHealth.filter.all")
                        : categoryLabel(cat)}
                    </button>
                  ))}
                </div>

                {/* Issue log table */}
                {filteredIssues.length === 0 ? (
                  <div
                    className="flex flex-col items-center justify-center gap-3 py-12 text-center"
                    data-ocid="systemHealth.issue_log.empty_state"
                  >
                    <CheckCircle2
                      className="h-12 w-12 text-muted-foreground/50"
                      aria-hidden
                    />
                    <p className="text-sm text-muted-foreground">
                      {t("systemHealth.emptyState")}
                    </p>
                  </div>
                ) : (
                  <div
                    className="overflow-x-auto"
                    data-ocid="systemHealth.issue_log.table_wrap"
                  >
                    <table
                      className="issue-log-table"
                      data-ocid="systemHealth.issue_log.table"
                    >
                      <thead>
                        <tr>
                          <th>{t("systemHealth.severity.critical")}</th>
                          <th>{t("systemHealth.filter.category")}</th>
                          <th>{t("systemHealth.issueLog.file")}</th>
                          <th>{t("systemHealth.issueLog.component")}</th>
                          <th>{t("systemHealth.issueLog.error")}</th>
                          <th>{t("systemHealth.issueLog.impact")}</th>
                          <th className="text-right">
                            {t("systemHealth.repair.repairIssue")}
                          </th>
                          <th>{t("systemHealth.override.acknowledge")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredIssues.map((issue, idx) => (
                          <tr
                            key={`${issue.fileReference ?? "f"}-${idx}`}
                            data-ocid={`systemHealth.issue_log.row.${idx}`}
                          >
                            <td>
                              <span
                                className={severityBadgeClass(issue.severity)}
                                data-ocid={`systemHealth.issue_log.severity.${idx}`}
                              >
                                {severityIcon(issue.severity)}
                                {t(severityLabelKey(issue.severity))}
                              </span>
                            </td>
                            <td>
                              <span className="text-sm font-medium text-foreground">
                                {categoryLabel(issue.category)}
                              </span>
                            </td>
                            <td>
                              <span className="font-mono text-xs text-muted-foreground">
                                {issue.fileReference ?? "—"}
                              </span>
                            </td>
                            <td>
                              <span className="font-mono text-xs text-muted-foreground">
                                {issue.lineOrComponent ?? "—"}
                              </span>
                            </td>
                            <td>
                              <span className="text-sm text-foreground">
                                {issue.errorMessage}
                              </span>
                            </td>
                            <td>
                              <span className="text-sm text-muted-foreground">
                                {issue.impactAssessment}
                              </span>
                            </td>
                            <td className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startRepair(issue)}
                                disabled={recordRepair.isPending}
                                data-ocid={`systemHealth.issue_log.repair_button.${idx}`}
                              >
                                <Wrench
                                  className="mr-1.5 h-3.5 w-3.5"
                                  aria-hidden
                                />
                                {t("systemHealth.repair.repairIssue")}
                              </Button>
                            </td>
                            <td>
                              <ManualOverride
                                issueId={`${issue.fileReference ?? "f"}-${issue.errorMessage}`}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Auto-Fix All */}
                {hasIssues && (
                  <div
                    className="mt-6 flex justify-end"
                    data-ocid="systemHealth.auto_fix_all.section"
                  >
                    <Button
                      size="lg"
                      className="shadow-crimson"
                      onClick={() => startRepair("all")}
                      disabled={recordRepair.isPending}
                      data-ocid="systemHealth.auto_fix_all.button"
                    >
                      <Zap className="mr-2 h-5 w-5" aria-hidden />
                      {t("systemHealth.repair.autoFixAll")}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------------- Ledger tab ---------------- */}
          <TabsContent value="ledger" className="mt-4 space-y-4">
            <RepairLedger />
            <RollbackControl />
          </TabsContent>
        </Tabs>
      </div>

      {/* ---------------- Repair progress modal ---------------- */}
      <AnimatePresence>
        {repairModalOpen && (
          <RepairProgressModal
            step={repairStep}
            completed={repairCompleted}
            cancelled={repairCancelled}
            stepLabels={REPAIR_STEP_KEYS.map((k) => t(k))}
            inProgressLabel={t("systemHealth.repair.inProgress")}
            cancelLabel={t("systemHealth.repair.cancel")}
            closeLabel={t("systemHealth.repair.close")}
            onCancel={cancelRepair}
            onClose={closeRepairModal}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SummaryTile                                                         */
/* ------------------------------------------------------------------ */

function SummaryTile({
  icon,
  label,
  count,
  tone,
  dataOcid,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  tone: HealthSeverity;
  dataOcid: string;
}) {
  return (
    <div
      className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
      data-ocid={dataOcid}
    >
      <span className={severityBadgeClass(tone)}>{icon}</span>
      <div className="min-w-0">
        <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
          {count}
        </p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RepairProgressModal                                                 */
/* ------------------------------------------------------------------ */

function RepairProgressModal({
  step,
  completed,
  cancelled,
  stepLabels,
  inProgressLabel,
  cancelLabel,
  closeLabel,
  onCancel,
  onClose,
}: {
  step: number;
  completed: boolean;
  cancelled: boolean;
  stepLabels: string[];
  inProgressLabel: string;
  cancelLabel: string;
  closeLabel: string;
  onCancel: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="repair-progress-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      // biome-ignore lint/a11y/useSemanticElements: animated overlay requires motion.div; native <dialog> breaks AnimatePresence exit
      role="dialog"
      aria-modal="true"
      aria-label={inProgressLabel}
      data-ocid="systemHealth.repair.modal"
    >
      <motion.div
        className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-crimson-lg"
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 12 }}
        transition={{ duration: 0.25 }}
        data-ocid="systemHealth.repair.modal.panel"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="text-lg font-semibold text-foreground">
              {inProgressLabel}
            </h2>
          </div>
          {completed && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-label={closeLabel}
              data-ocid="systemHealth.repair.close_button"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>

        {/* Indeterminate progress bar */}
        {!completed && !cancelled && (
          <div
            className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            data-ocid="systemHealth.repair.progress_bar"
          >
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ x: ["-100%", "100%"] }}
              transition={{
                duration: 1.4,
                repeat: Number.POSITIVE_INFINITY,
                ease: "easeInOut",
              }}
              style={{ width: "50%" }}
            />
          </div>
        )}

        {/* Step indicators */}
        <ol className="space-y-3" data-ocid="systemHealth.repair.steps">
          {stepLabels.map((label, idx) => {
            const stepNum = idx + 1;
            const isComplete = completed || stepNum < step;
            const isActive = !completed && !cancelled && stepNum === step;
            const isPending = !isComplete && !isActive;
            const stepClass = isComplete
              ? "repair-progress-modal-step-complete"
              : isActive
                ? "repair-progress-modal-step-active"
                : "repair-progress-modal-step-pending";
            return (
              <li
                key={stepNum}
                className="flex items-start gap-3"
                data-ocid={`systemHealth.repair.step.${stepNum}`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground ${stepClass}`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                  ) : isActive ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    stepNum
                  )}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <p
                    className={`text-sm ${
                      isPending ? "text-muted-foreground" : "text-foreground"
                    }`}
                  >
                    {label}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Footer actions */}
        <div className="mt-6 flex justify-end gap-2">
          {!completed && !cancelled && (
            <Button
              variant="outline"
              onClick={onCancel}
              data-ocid="systemHealth.repair.cancel_button"
            >
              {cancelLabel}
            </Button>
          )}
          {cancelled && (
            <Button
              variant="outline"
              onClick={onClose}
              data-ocid="systemHealth.repair.close_button"
            >
              {closeLabel}
            </Button>
          )}
          {completed && (
            <Button
              onClick={onClose}
              className="shadow-crimson"
              data-ocid="systemHealth.repair.close_button"
            >
              {closeLabel}
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
