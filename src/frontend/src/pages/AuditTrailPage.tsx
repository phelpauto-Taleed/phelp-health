import type { PatientId } from "@/backend";
/**
 * AuditTrailPage — the audit-trail explorer at /compliance/audit.
 *
 * Filter bar (actor, action type, date range, patient ID) persisted in URL
 * search params via TanStack Router's `useSearch`/`useNavigate`. The audit
 * entries table is sortable by timestamp (descending by default) and shows
 * timestamp, actor, action, patient ID, purpose, endpoint, response status,
 * outcome, and detail.
 *
 * Red-and-white Clinical Crimson theme. Uses --audit-tint for row backgrounds
 * and --compliance-ok / --compliance-fail for outcome indicators.
 */
import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuditEntries } from "@/hooks/use-sha-hie";
import type {
  AuditAction,
  AuditFilter,
  AuditLogEntry,
  AuditOutcome,
} from "@/types/new-features";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowDownUp, Filter, Loader2, ScrollText, X } from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const ACTION_OPTIONS: { value: AuditAction; label: string }[] = [
  { value: "consentGrant", label: "Consent grant" },
  { value: "consentRevoke", label: "Consent revoke" },
  { value: "registryLookup", label: "Registry lookup" },
  { value: "claimCreate", label: "Claim create" },
  { value: "claimSubmit", label: "Claim submit" },
  { value: "claimPreauth", label: "Preauth submit" },
  { value: "claimStatusPoll", label: "Claim status poll" },
  { value: "eligibilityCheck", label: "Eligibility check" },
  { value: "credentialSet", label: "Credential set" },
  { value: "credentialRefresh", label: "Token refresh" },
  { value: "credentialAccess", label: "Credential access" },
  { value: "dsarCreate", label: "DSAR create" },
  { value: "dsarFulfill", label: "DSAR fulfill" },
  { value: "dataVaultHealthCheck", label: "Data Vault — Health Check" },
  { value: "dataVaultTokenizeRoute", label: "Data Vault — Tokenize Route" },
];

const ACTION_LABELS: Record<AuditAction, string> = Object.fromEntries(
  ACTION_OPTIONS.map((o) => [o.value, o.label]),
) as Record<AuditAction, string>;

/**
 * Data Vault audit events are stored on the backend under the
 * `credentialAccess` action with a `detail` prefix that identifies the
 * specific Data Vault sub-event. These prefixes are the contract between
 * the backend tokenization/routing code and this UI; the frontend
 * `AuditAction` display-superset keeps the two `dataVault*` literals
 * purely for filter-option labeling.
 */
const DATA_VAULT_HEALTH_CHECK_PREFIX = "data-vault:health-check:";
const DATA_VAULT_TOKENIZE_ROUTE_PREFIX = "data-vault:tokenize-route:";

/**
 * Maps a backend `AuditLogEntry` to the human-readable action label shown
 * in the Action column. Data Vault entries (stored as `credentialAccess`
 * with a `data-vault:*` detail prefix) are decoded back to their specific
 * labels; everything else falls back to the `ACTION_LABELS` map.
 */
function resolveAuditActionLabel(entry: AuditLogEntry): string {
  if (entry.action === "credentialAccess") {
    if (entry.detail.startsWith(DATA_VAULT_HEALTH_CHECK_PREFIX)) {
      return ACTION_LABELS.dataVaultHealthCheck;
    }
    if (entry.detail.startsWith(DATA_VAULT_TOKENIZE_ROUTE_PREFIX)) {
      return ACTION_LABELS.dataVaultTokenizeRoute;
    }
  }
  return ACTION_LABELS[entry.action] ?? entry.action;
}

/**
 * Returns the detail text to display in the Detail column. For Data Vault
 * entries (stored as `credentialAccess` with a `data-vault:*` prefix), the
 * prefix is stripped so only the human-readable payload is shown. All
 * other entries render `entry.detail` unchanged.
 */
function resolveAuditDetail(entry: AuditLogEntry): string {
  if (entry.action === "credentialAccess") {
    if (entry.detail.startsWith(DATA_VAULT_HEALTH_CHECK_PREFIX)) {
      return entry.detail.slice(DATA_VAULT_HEALTH_CHECK_PREFIX.length);
    }
    if (entry.detail.startsWith(DATA_VAULT_TOKENIZE_ROUTE_PREFIX)) {
      return entry.detail.slice(DATA_VAULT_TOKENIZE_ROUTE_PREFIX.length);
    }
  }
  return entry.detail;
}

/**
 * Translates a frontend display action (from the filter dropdown) into the
 * backend `AuditFilter.action` value. The two Data Vault display actions
 * (`dataVaultHealthCheck`, `dataVaultTokenizeRoute`) are stored on the
 * backend under `credentialAccess`, so the backend query must filter by
 * `credentialAccess`; the frontend then client-filters by detail prefix
 * (see `dataVaultDetailPrefix`). All other actions pass through unchanged.
 */
function toBackendAction(action: AuditAction): AuditAction {
  if (
    action === "dataVaultHealthCheck" ||
    action === "dataVaultTokenizeRoute"
  ) {
    return "credentialAccess";
  }
  return action;
}

/**
 * Returns the detail-prefix filter for a Data Vault display action, or
 * `null` when the action is not a Data Vault sub-event (no client-side
 * detail filtering needed).
 */
function dataVaultDetailPrefix(action: AuditAction): string | null {
  if (action === "dataVaultHealthCheck") return DATA_VAULT_HEALTH_CHECK_PREFIX;
  if (action === "dataVaultTokenizeRoute")
    return DATA_VAULT_TOKENIZE_ROUTE_PREFIX;
  return null;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDateTime(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function outcomeTone(outcome: AuditOutcome): string {
  if (outcome === "success") return "text-compliance-ok";
  if (outcome === "failure") return "text-compliance-fail";
  return "text-compliance-warn";
}

function outcomeDot(outcome: AuditOutcome): string {
  if (outcome === "success") return "bg-hie-operational";
  if (outcome === "failure") return "bg-hie-down";
  return "bg-hie-degraded";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function AuditTrailPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    actor?: string;
    action?: AuditAction;
    from?: string;
    to?: string;
    patientId?: string;
  };

  // Build the backend filter from URL search params. Data Vault display
  // actions (`dataVaultHealthCheck`, `dataVaultTokenizeRoute`) are stored
  // on the backend under `credentialAccess`, so the backend query filters
  // by `credentialAccess`; the frontend then client-filters by detail
  // prefix (see `dataVaultDetailPrefix` usage below).
  const filter: AuditFilter = useMemo(() => {
    const f: AuditFilter = {};
    if (search.actor?.trim()) f.actor = search.actor.trim();
    if (search.action) f.action = toBackendAction(search.action);
    if (search.patientId?.trim()) {
      const pid = BigInt(search.patientId.trim());
      if (!Number.isNaN(Number(pid))) f.patientId = pid as PatientId;
    }
    if (search.from) {
      const ms = new Date(search.from).getTime();
      if (!Number.isNaN(ms)) f.fromTimestamp = BigInt(ms * 1e6);
    }
    if (search.to) {
      const ms = new Date(search.to).getTime();
      if (!Number.isNaN(ms)) f.toTimestamp = BigInt((ms + 86_400_000) * 1e6);
    }
    return f;
  }, [search.actor, search.action, search.patientId, search.from, search.to]);

  const auditQuery = useAuditEntries(
    Object.keys(filter).length > 0 ? filter : undefined,
  );

  // When a Data Vault display action is selected, the backend returns all
  // `credentialAccess` entries; client-filter to only those whose detail
  // carries the matching `data-vault:*` prefix.
  const dataVaultPrefix = search.action
    ? dataVaultDetailPrefix(search.action)
    : null;

  const entries = useMemo(() => {
    const all = auditQuery.data ?? [];
    if (!dataVaultPrefix) return all;
    return all.filter((e) => e.detail.startsWith(dataVaultPrefix));
  }, [auditQuery.data, dataVaultPrefix]);

  // Sort by timestamp descending (default).
  const sortedEntries = useMemo(
    () =>
      [...entries].sort((a, b) => Number(b.timestamp) - Number(a.timestamp)),
    [entries],
  );

  const hasFilters =
    !!search.actor ||
    !!search.action ||
    !!search.from ||
    !!search.to ||
    !!search.patientId;

  const updateSearch = (patch: Partial<typeof search>) => {
    const next = { ...search, ...patch };
    // Strip empty values so the URL stays clean.
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      if (!next[key]) delete next[key];
    }
    void navigate({ to: "/compliance/audit", search: next, replace: true });
  };

  const clearFilters = () => {
    void navigate({ to: "/compliance/audit", search: {}, replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <ScrollText className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Audit Trail Explorer
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Immutable record of HIE-bound data actions (Kenya DHA 2023 §28).
              Filters persist in the URL for shareable views.
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Filter bar ---------------- */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mb-6"
        data-ocid="compliance.audit.filters.section"
      >
        <Card>
          <CardContent className="flex flex-col gap-4 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Filter className="text-primary size-4" />
              Filters
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {/* Actor */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Actor</span>
                <Input
                  value={search.actor ?? ""}
                  onChange={(e) => updateSearch({ actor: e.target.value })}
                  placeholder="Name or principal…"
                  data-ocid="compliance.audit.actor.input"
                />
              </div>
              {/* Action type */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">
                  Action type
                </span>
                <Select
                  value={search.action ?? "all"}
                  onValueChange={(v) =>
                    updateSearch({
                      action: v === "all" ? undefined : (v as AuditAction),
                    })
                  }
                >
                  <SelectTrigger data-ocid="compliance.audit.action.select">
                    <SelectValue placeholder="All actions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value="all"
                      data-ocid="compliance.audit.action.option.all"
                    >
                      All actions
                    </SelectItem>
                    {ACTION_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        data-ocid={`compliance.audit.action.option.${opt.value}`}
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* From date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">From date</span>
                <Input
                  type="date"
                  value={search.from ?? ""}
                  onChange={(e) => updateSearch({ from: e.target.value })}
                  data-ocid="compliance.audit.from_date.input"
                />
              </div>
              {/* To date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">To date</span>
                <Input
                  type="date"
                  value={search.to ?? ""}
                  onChange={(e) => updateSearch({ to: e.target.value })}
                  data-ocid="compliance.audit.to_date.input"
                />
              </div>
              {/* Patient ID */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">
                  Patient ID
                </span>
                <Input
                  value={search.patientId ?? ""}
                  onChange={(e) => updateSearch({ patientId: e.target.value })}
                  placeholder="Numeric patient ID…"
                  inputMode="numeric"
                  data-ocid="compliance.audit.patient_id.input"
                />
              </div>
            </div>
            {hasFilters && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  data-ocid="compliance.audit.clear_filters_button"
                >
                  <X className="size-3.5" />
                  Clear filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ---------------- Audit table ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="compliance.audit.table.section"
      >
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-lg">
              <span className="flex items-center gap-2">
                <ArrowDownUp className="text-muted-foreground size-4" />
                Audit entries
                <span className="text-muted-foreground text-sm font-normal">
                  ({sortedEntries.length})
                </span>
              </span>
              <span className="text-muted-foreground text-xs font-normal">
                Sorted by timestamp, newest first
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {auditQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="compliance.audit.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : sortedEntries.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="compliance.audit.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <ScrollText className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  No audit entries match your filters
                </p>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Adjust the filters above, or clear them to see the full audit
                  trail.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Timestamp</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Purpose</TableHead>
                      <TableHead>Claim ref</TableHead>
                      <TableHead>Outcome</TableHead>
                      <TableHead className="pr-6">Detail</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedEntries.map((entry, i) => (
                      <AuditTrailRow
                        key={entry.id.toString()}
                        entry={entry}
                        index={i}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Audit row                                                          */
/* ------------------------------------------------------------------ */

function AuditTrailRow({
  entry,
  index,
}: {
  entry: AuditLogEntry;
  index: number;
}) {
  const tone = outcomeTone(entry.outcome);
  const dot = outcomeDot(entry.outcome);
  return (
    <TableRow
      className="bg-audit-tint/40 transition-smooth hover:bg-audit-tint"
      data-ocid={`compliance.audit.item.${index + 1}`}
    >
      <TableCell className="text-muted-foreground pl-6 text-xs whitespace-nowrap font-mono">
        {formatDateTime(entry.timestamp)}
      </TableCell>
      <TableCell className="text-sm font-medium whitespace-nowrap">
        {entry.actorLabel}
      </TableCell>
      <TableCell className="text-sm whitespace-nowrap">
        {resolveAuditActionLabel(entry)}
      </TableCell>
      <TableCell className="text-sm">
        {entry.patientName ? (
          <div className="flex flex-col">
            <span className="text-foreground font-medium">
              {entry.patientName}
            </span>
            {entry.patientId !== undefined && (
              <span className="text-muted-foreground font-mono text-xs">
                #{entry.patientId.toString()}
              </span>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
        {entry.purpose ?? "—"}
      </TableCell>
      <TableCell className="text-muted-foreground font-mono text-xs whitespace-nowrap">
        {entry.claimReference ?? "—"}
      </TableCell>
      <TableCell>
        <span
          className={`flex items-center gap-1.5 text-xs font-medium capitalize ${tone}`}
          data-ocid={`compliance.audit.outcome.${index + 1}`}
        >
          <span className={`inline-block size-2 rounded-full ${dot}`} />
          {entry.outcome}
        </span>
      </TableCell>
      <TableCell className="text-muted-foreground pr-6 text-xs max-w-md">
        <span className="line-clamp-2">{resolveAuditDetail(entry)}</span>
      </TableCell>
    </TableRow>
  );
}
