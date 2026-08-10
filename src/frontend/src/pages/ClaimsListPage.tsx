import type { PatientId } from "@/backend";
/**
 * ClaimsListPage — the SHA claims list view at /compliance/claims (guarded:
 * staff). Shows all SHA claims with their reference (SHA-CLAIM-XXXXXX),
 * patient, hospital, claim type, status pill, total claimed KES, and
 * created/submitted dates.
 *
 * Filter bar (status, facility, patient, date range) persisted in URL search
 * params via TanStack Router's `useSearch`/`useNavigate` — mirrors the
 * AuditTrailPage pattern. Clicking a row navigates to the claim detail view.
 *
 * Red-and-white Clinical Crimson theme. Status pills use the compliance
 * tokens (--compliance-ok / --compliance-warn / --compliance-fail / --primary)
 * per the SHA HIE design system.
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
import { useShaClaims } from "@/hooks/use-sha-hie";
import type {
  ClaimFilter,
  ClaimStatus,
  ClaimSummary,
  ClaimType,
} from "@/types/new-features";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  ChevronRight,
  FileText,
  Filter,
  Loader2,
  Plus,
  Receipt,
  ScrollText,
  Wallet,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_OPTIONS: { value: ClaimStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "submitted", label: "Submitted" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Partial" },
  { value: "entered-in-error", label: "Entered in error" },
  { value: "sentForPaymentProcessing", label: "Sent for payment processing" },
  { value: "sentForSurveillance", label: "Sent for surveillance" },
];

const STATUS_LABELS: Record<ClaimStatus, string> = Object.fromEntries(
  STATUS_OPTIONS.map((o) => [o.value, o.label]),
) as Record<ClaimStatus, string>;

const CLAIM_TYPE_LABELS: Record<ClaimType, string> = {
  preauth: "Preauthorization",
  claim: "Institutional / professional",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDate(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatKES(kes: bigint): string {
  return `KES ${Number(kes).toLocaleString("en-KE")}`;
}

/**
 * Status pill tone — maps a ClaimStatus to one of the four compliance/primary
 * surfaces defined in the task:
 *   --compliance-ok     → accepted, paid, partial (positive terminal states)
 *   --compliance-warn   → active, submitted (in-flight / awaiting review)
 *   --compliance-fail   → rejected, entered-in-error
 *   --primary           → draft (not yet submitted)
 */
function statusTone(status: ClaimStatus): string {
  if (status === "accepted" || status === "paid" || status === "partial") {
    return "bg-compliance-ok-soft text-compliance-ok border-compliance-ok";
  }
  if (
    status === "active" ||
    status === "submitted" ||
    status === "sentForPaymentProcessing" ||
    status === "sentForSurveillance"
  ) {
    return "bg-compliance-warn-soft text-compliance-warn border-compliance-warn";
  }
  if (status === "rejected" || status === "entered-in-error") {
    return "bg-compliance-fail-soft text-compliance-fail border-compliance-fail";
  }
  return "bg-primary/10 text-primary border-primary/30";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function ClaimsListPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    status?: ClaimStatus;
    facility?: string;
    patient?: string;
    from?: string;
    to?: string;
  };

  // Build the backend filter from URL search params.
  const filter: ClaimFilter = useMemo(() => {
    const f: ClaimFilter = {};
    if (search.status) f.status = search.status;
    if (search.facility?.trim()) {
      f.facilityCode = search.facility.trim();
    }
    if (search.patient?.trim()) {
      const pid = BigInt(search.patient.trim());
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
  }, [search.status, search.facility, search.patient, search.from, search.to]);

  const claimsQuery = useShaClaims(
    Object.keys(filter).length > 0 ? filter : undefined,
  );
  const claims = useMemo(() => claimsQuery.data ?? [], [claimsQuery.data]);

  // Sort by created date descending (newest first).
  const sortedClaims = useMemo(
    () => [...claims].sort((a, b) => Number(b.createdAt) - Number(a.createdAt)),
    [claims],
  );

  // Summary counts for the status strip.
  const counts = useMemo(() => {
    const c: Record<string, number> = {
      total: claims.length,
      pending: 0,
      rejected: 0,
      paid: 0,
    };
    for (const cl of claims) {
      if (
        cl.status === "draft" ||
        cl.status === "active" ||
        cl.status === "submitted"
      ) {
        c.pending += 1;
      }
      if (cl.status === "rejected" || cl.status === "entered-in-error") {
        c.rejected += 1;
      }
      if (cl.status === "paid" || cl.status === "partial") c.paid += 1;
    }
    return c;
  }, [claims]);

  const totalClaimedKES = useMemo(
    () => claims.reduce((sum, c) => sum + c.totalClaimedKES, 0n),
    [claims],
  );

  const hasFilters =
    !!search.status ||
    !!search.facility ||
    !!search.patient ||
    !!search.from ||
    !!search.to;

  const updateSearch = (patch: Partial<typeof search>) => {
    const next = { ...search, ...patch };
    // Strip empty values so the URL stays clean.
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      if (!next[key]) delete next[key];
    }
    void navigate({ to: "/compliance/claims", search: next, replace: true });
  };

  const clearFilters = () => {
    void navigate({ to: "/compliance/claims", search: {}, replace: true });
  };

  const openClaim = (claimReference: string) => {
    void navigate({
      to: "/compliance/claims/$claimReference",
      params: { claimReference },
    });
  };

  const handleCreate = () => {
    void navigate({ to: "/compliance/claims/new" });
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
              SHA Claims
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Social Health Authority claim lifecycle (draft → submit →
              adjudication → payment). Filters persist in the URL for shareable
              views.
            </p>
          </div>
          <Button
            onClick={handleCreate}
            data-ocid="compliance.claims.create_button"
            className="gap-1.5"
          >
            <Plus className="size-4" />
            Create Claim
          </Button>
        </div>
      </motion.header>

      {/* ---------------- Status strip ---------------- */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Total claims"
          value={counts.total}
          icon={<Receipt className="size-4" />}
          tone="primary"
          marker="compliance.claims.stat.total"
        />
        <SummaryCard
          label="Pending"
          value={counts.pending}
          icon={<FileText className="size-4" />}
          tone="warning"
          marker="compliance.claims.stat.pending"
        />
        <SummaryCard
          label="Rejected"
          value={counts.rejected}
          icon={<X className="size-4" />}
          tone="fail"
          marker="compliance.claims.stat.rejected"
        />
        <SummaryCard
          label="Total claimed"
          value={formatKES(totalClaimedKES)}
          icon={<Wallet className="size-4" />}
          tone="ok"
          marker="compliance.claims.stat.total_claimed"
          isText
        />
      </div>

      {/* ---------------- Filter bar ---------------- */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mb-6"
        data-ocid="compliance.claims.filters.section"
      >
        <Card>
          <CardContent className="flex flex-col gap-4 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Filter className="text-primary size-4" />
              Filters
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {/* Status */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Status</span>
                <Select
                  value={search.status ?? "all"}
                  onValueChange={(v) =>
                    updateSearch({
                      status: v === "all" ? undefined : (v as ClaimStatus),
                    })
                  }
                >
                  <SelectTrigger data-ocid="compliance.claims.status.select">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value="all"
                      data-ocid="compliance.claims.status.option.all"
                    >
                      All statuses
                    </SelectItem>
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        data-ocid={`compliance.claims.status.option.${opt.value}`}
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Facility code */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">
                  Facility code
                </span>
                <Input
                  value={search.facility ?? ""}
                  onChange={(e) => updateSearch({ facility: e.target.value })}
                  placeholder="e.g. KMHFL-12345…"
                  data-ocid="compliance.claims.facility.input"
                />
              </div>
              {/* Patient ID */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">
                  Patient ID
                </span>
                <Input
                  value={search.patient ?? ""}
                  onChange={(e) => updateSearch({ patient: e.target.value })}
                  placeholder="Numeric patient ID…"
                  inputMode="numeric"
                  data-ocid="compliance.claims.patient.input"
                />
              </div>
              {/* From date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">From date</span>
                <Input
                  type="date"
                  value={search.from ?? ""}
                  onChange={(e) => updateSearch({ from: e.target.value })}
                  data-ocid="compliance.claims.from_date.input"
                />
              </div>
              {/* To date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">To date</span>
                <Input
                  type="date"
                  value={search.to ?? ""}
                  onChange={(e) => updateSearch({ to: e.target.value })}
                  data-ocid="compliance.claims.to_date.input"
                />
              </div>
            </div>
            {hasFilters && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  data-ocid="compliance.claims.clear_filters_button"
                >
                  <X className="size-3.5" />
                  Clear filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ---------------- Claims table ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="compliance.claims.table.section"
      >
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-lg">
              <span className="flex items-center gap-2">
                <Receipt className="text-primary size-4" />
                Claims
                <span className="text-muted-foreground text-sm font-normal">
                  ({sortedClaims.length})
                </span>
              </span>
              <span className="text-muted-foreground text-xs font-normal">
                Sorted by created date, newest first
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {claimsQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="compliance.claims.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : sortedClaims.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="compliance.claims.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <Receipt className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  No claims match your filters
                </p>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Adjust the filters above, or clear them to see the full claims
                  list. New claims appear here once created.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Claim reference</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Hospital</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">
                        Total claimed
                      </TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className="pr-6 text-right">View</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedClaims.map((claim, i) => (
                      <ClaimRow
                        key={claim.claimReference}
                        claim={claim}
                        index={i}
                        onOpen={() => openClaim(claim.claimReference)}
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
/* Claim row                                                          */
/* ------------------------------------------------------------------ */

function ClaimRow({
  claim,
  index,
  onOpen,
}: {
  claim: ClaimSummary;
  index: number;
  onOpen: () => void;
}) {
  return (
    <TableRow
      className="cursor-pointer transition-smooth hover:bg-muted/40"
      onClick={onOpen}
      data-ocid={`compliance.claims.item.${index + 1}`}
    >
      <TableCell className="pl-6">
        <span className="text-foreground font-mono text-sm font-medium">
          {claim.claimReference}
        </span>
      </TableCell>
      <TableCell className="text-sm">
        <span className="text-foreground font-medium">{claim.patientName}</span>
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {claim.facilityName}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
        {CLAIM_TYPE_LABELS[claim.type] ?? claim.type}
      </TableCell>
      <TableCell>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusTone(claim.status)}`}
          data-ocid={`compliance.claims.status_pill.${index + 1}`}
        >
          {STATUS_LABELS[claim.status] ?? claim.status}
        </span>
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        {formatKES(claim.totalClaimedKES)}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
        {formatDate(claim.createdAt)}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
        {formatDate(claim.submittedAt)}
      </TableCell>
      <TableCell className="pr-6 text-right">
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          data-ocid={`compliance.claims.view_button.${index + 1}`}
          aria-label={`View claim ${claim.claimReference}`}
        >
          <ChevronRight className="size-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

/* ------------------------------------------------------------------ */
/* Summary card                                                       */
/* ------------------------------------------------------------------ */

function SummaryCard({
  label,
  value,
  icon,
  tone,
  marker,
  isText: _isText,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone: "primary" | "warning" | "fail" | "ok";
  marker: string;
  isText?: boolean;
}) {
  const toneCls =
    tone === "primary"
      ? "bg-primary/10 text-primary"
      : tone === "warning"
        ? "bg-compliance-warn-soft text-compliance-warn"
        : tone === "fail"
          ? "bg-compliance-fail-soft text-compliance-fail"
          : "bg-compliance-ok-soft text-compliance-ok";
  return (
    <Card data-ocid={marker}>
      <CardContent className="flex items-center gap-3 py-4">
        <div
          className={`flex size-10 items-center justify-center rounded-lg ${toneCls}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-foreground font-display text-xl font-bold tabular-nums truncate">
            {value}
          </p>
          <p className="text-muted-foreground text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
