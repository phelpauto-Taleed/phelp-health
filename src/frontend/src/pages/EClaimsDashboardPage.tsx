import { BackButton } from "@/components/BackButton";
import {
  useGetAdjudicationBreakdown,
  useShaClaim,
  useShaClaims,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import type {
  AdjudicationBreakdown,
  ClaimStatus,
  ClaimStatusEvent,
  ClaimSummary,
  ShaClaim,
} from "@/types/new-features";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  FileText,
  Loader2,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

type ColumnKey = "submitted" | "approved" | "rejected" | "disbursed";

const COLUMN_STATUSES: Record<ColumnKey, ClaimStatus[]> = {
  submitted: ["submitted", "active", "accepted", "sentForPaymentProcessing"],
  approved: ["accepted", "paid", "partial"],
  rejected: ["rejected", "entered-in-error", "sentForSurveillance"],
  disbursed: ["paid", "partial", "sentForPaymentProcessing"],
};

function formatKES(amount: bigint | number | undefined | null): string {
  const value = typeof amount === "bigint" ? Number(amount) : (amount ?? 0);
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

function formatDate(date: unknown): string {
  if (date === undefined || date === null) return "—";
  const d = new Date(
    typeof date === "bigint" ? Number(date) : (date as string | number | Date),
  );
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusTone(status: ClaimStatus): {
  className: string;
  dot: string;
} {
  const map: Record<ClaimStatus, { className: string; dot: string }> = {
    draft: {
      className: "bg-muted text-muted-foreground border-border",
      dot: "bg-muted-foreground",
    },
    active: {
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
      dot: "bg-amber-500",
    },
    submitted: {
      className:
        "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
      dot: "bg-blue-500",
    },
    accepted: {
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
      dot: "bg-emerald-500",
    },
    rejected: {
      className:
        "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
      dot: "bg-red-500",
    },
    paid: {
      className:
        "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900",
      dot: "bg-green-500",
    },
    partial: {
      className:
        "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900",
      dot: "bg-violet-500",
    },
    "entered-in-error": {
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900",
      dot: "bg-rose-500",
    },
    sentForPaymentProcessing: {
      className:
        "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-900",
      dot: "bg-cyan-500",
    },
    sentForSurveillance: {
      className:
        "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900",
      dot: "bg-orange-500",
    },
  };
  return map[status] ?? map.draft;
}

function StatusPill({ status }: { status: ClaimStatus }) {
  const tone = statusTone(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      <span className="capitalize">
        {status.replace(/([A-Z])/g, " $1").toLowerCase()}
      </span>
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  ocid,
}: {
  icon: typeof FileText;
  label: string;
  value: string;
  tone: string;
  ocid: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      data-ocid={ocid}
      className={`rounded-xl border bg-card p-4 shadow-subtle ${tone}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <p className="mt-2 font-display text-2xl font-semibold text-foreground">
        {value}
      </p>
    </motion.div>
  );
}

function ClaimCard({
  claim,
  onSelect,
  index,
}: {
  claim: ClaimSummary;
  onSelect: (ref: string) => void;
  index: number;
}) {
  const t = useT();
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.3) }}
      onClick={() => onSelect(claim.claimReference)}
      data-ocid={`eclaims.claim.item.${index + 1}`}
      className="w-full rounded-lg border border-border bg-card p-3 text-left shadow-subtle transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs font-medium text-foreground">
            {claim.claimReference}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {t("sha.eclaims.card.patient")}:{" "}
            {claim.patientName || claim.patientId}
          </p>
        </div>
        <StatusPill status={claim.status} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-[10px] uppercase text-muted-foreground">
            {t("sha.eclaims.card.amount")}
          </p>
          <span className="font-display text-sm font-semibold text-foreground">
            {formatKES(claim.totalClaimedKES)}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {formatDate(claim.submittedAt ?? claim.createdAt)}
        </span>
      </div>
    </motion.button>
  );
}

function ColumnHeader({
  icon: Icon,
  title,
  count,
  hint,
  tone,
  ocid,
}: {
  icon: typeof FileText;
  title: string;
  count: number;
  hint: string;
  tone: string;
  ocid: string;
}) {
  return (
    <div
      data-ocid={ocid}
      className={`flex items-center gap-2 rounded-t-lg border-b-2 bg-card px-3 py-2.5 ${tone}`}
    >
      <Icon className="h-4 w-4" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {title}
        </p>
        <p className="truncate text-[10px] text-muted-foreground">{hint}</p>
      </div>
      <span className="rounded-full bg-background px-2 py-0.5 text-xs font-semibold text-foreground">
        {count}
      </span>
    </div>
  );
}

function Column({
  columnKey,
  icon,
  title,
  hint,
  tone,
  claims,
  onSelect,
  emptyLabel,
  ocidBase,
}: {
  columnKey: ColumnKey;
  icon: typeof FileText;
  title: string;
  hint: string;
  tone: string;
  claims: ClaimSummary[];
  onSelect: (ref: string) => void;
  emptyLabel: string;
  ocidBase: string;
}) {
  const filtered = claims.filter((c) =>
    COLUMN_STATUSES[columnKey].includes(c.status),
  );

  return (
    <section
      data-ocid={`${ocidBase}.column.${columnKey}`}
      className="flex flex-col rounded-lg border border-border bg-background/40"
    >
      <ColumnHeader
        icon={icon}
        title={title}
        count={filtered.length}
        hint={hint}
        tone={tone}
        ocid={`${ocidBase}.column.${columnKey}.header`}
      />
      <div className="flex flex-1 flex-col gap-2 p-2">
        {filtered.length === 0 ? (
          <div
            data-ocid={`${ocidBase}.column.${columnKey}.empty_state`}
            className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
          >
            {emptyLabel}
          </div>
        ) : (
          filtered.map((claim, i) => (
            <ClaimCard
              key={claim.claimReference}
              claim={claim}
              onSelect={onSelect}
              index={i}
            />
          ))
        )}
      </div>
    </section>
  );
}

function AdjudicationRow({
  label,
  amount,
  tone,
}: {
  label: string;
  amount: bigint | number | undefined | null;
  tone: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`font-mono text-sm font-semibold ${tone}`}>
        {formatKES(amount)}
      </span>
    </div>
  );
}

function TimelineEvent({
  event,
  index,
}: {
  event: ClaimStatusEvent;
  index: number;
}) {
  return (
    <div
      data-ocid={`eclaims.detail.timeline.item.${index + 1}`}
      className="relative flex gap-3 pb-4 last:pb-0"
    >
      {index > 0 && (
        <span className="absolute left-[7px] top-4 h-full w-px bg-border" />
      )}
      <span className="mt-1 h-3.5 w-3.5 flex-shrink-0 rounded-full border-2 border-primary bg-background" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-foreground capitalize">
            {event.status?.replace(/([A-Z])/g, " $1").toLowerCase() ?? "—"}
          </p>
          <span className="text-[10px] text-muted-foreground">
            {formatDate(event.timestamp)}
          </span>
        </div>
        {event.detail && (
          <p className="mt-0.5 text-xs text-muted-foreground">{event.detail}</p>
        )}
      </div>
    </div>
  );
}

function ClaimDetailModal({
  claimReference,
  onClose,
}: {
  claimReference: string;
  onClose: () => void;
}) {
  const t = useT();
  const { data: claim, isLoading: claimLoading } = useShaClaim(claimReference);
  const { data: breakdown, isLoading: breakdownLoading } =
    useGetAdjudicationBreakdown(claimReference);

  const loading = claimLoading || breakdownLoading;
  const claimData = claim as ShaClaim | null | undefined;
  const breakdownData = breakdown as AdjudicationBreakdown | null | undefined;

  return (
    <div
      data-ocid="eclaims.detail.modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      // biome-ignore lint/a11y/useSemanticElements: framer-motion animated modal
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card shadow-lg"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-5 py-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {t("sha.eclaims.detail.title")}
            </p>
            <p className="truncate font-mono text-sm font-semibold text-foreground">
              {claimData?.claimReference ?? claimReference}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-ocid="eclaims.detail.close_button"
            aria-label={t("sha.eclaims.detail.close")}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div
            data-ocid="eclaims.detail.loading_state"
            className="flex flex-col items-center justify-center gap-2 p-12 text-muted-foreground"
          >
            <Loader2 className="h-6 w-6 animate-spin" />
            <p className="text-sm">{t("sha.eclaims.loading")}</p>
          </div>
        ) : !claimData ? (
          <div
            data-ocid="eclaims.detail.error_state"
            className="flex flex-col items-center justify-center gap-2 p-12 text-muted-foreground"
          >
            <AlertTriangle className="h-6 w-6" />
            <p className="text-sm">{t("sha.eclaims.error")}</p>
          </div>
        ) : (
          <div className="space-y-5 p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">
                  {t("sha.eclaims.card.patient")}
                </p>
                <p className="truncate text-sm font-medium text-foreground">
                  {claimData.patientName || claimData.patientId}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">
                  {t("sha.eclaims.columns.status")}
                </p>
                <div className="mt-0.5">
                  <StatusPill status={claimData.status} />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">
                  {t("sha.eclaims.detail.subtitle")}
                </p>
                <p className="text-sm font-medium text-foreground">
                  {formatDate(claimData.submittedAt ?? claimData.createdAt)}
                </p>
              </div>
            </div>

            <div
              data-ocid="eclaims.detail.adjudication"
              className="rounded-lg border border-border bg-background/40 p-4"
            >
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("sha.eclaims.detail.adjudication_title")}
              </p>
              <p className="mb-2 text-[10px] text-muted-foreground">
                {t("sha.eclaims.detail.adjudication_subtitle")}
              </p>
              {breakdownData ? (
                <>
                  <AdjudicationRow
                    label={t("sha.eclaims.detail.total_billed")}
                    amount={breakdownData.totalBilledKES}
                    tone="text-foreground"
                  />
                  <AdjudicationRow
                    label={t("sha.eclaims.detail.sha_approved")}
                    amount={breakdownData.shaApprovedKES}
                    tone="text-emerald-600 dark:text-emerald-400"
                  />
                  <AdjudicationRow
                    label={t("sha.eclaims.detail.patient_copay")}
                    amount={breakdownData.patientCopayKES}
                    tone="text-amber-600 dark:text-amber-400"
                  />
                  <AdjudicationRow
                    label={t("sha.eclaims.detail.funding_gap")}
                    amount={breakdownData.fundingGapKES}
                    tone="text-red-600 dark:text-red-400"
                  />
                  {(breakdownData.rejectionCodes?.length ?? 0) > 0 && (
                    <div className="mt-3 rounded-md border border-red-200 bg-red-50/50 p-2 dark:border-red-900 dark:bg-red-950/30">
                      <p className="text-[10px] font-semibold uppercase text-red-700 dark:text-red-300">
                        {t("sha.eclaims.detail.not_adjudicated")}
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {breakdownData.rejectionCodes?.map((code, i) => (
                          <li
                            key={code || `rej-${i}`}
                            className="font-mono text-xs text-red-700 dark:text-red-300"
                          >
                            {code}
                            {breakdownData.rejectionReasons?.[i]
                              ? ` — ${breakdownData.rejectionReasons[i]}`
                              : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-2 text-xs text-muted-foreground">
                  {t("sha.eclaims.detail.not_adjudicated")}
                </p>
              )}
            </div>

            <div
              data-ocid="eclaims.detail.timeline"
              className="rounded-lg border border-border bg-background/40 p-4"
            >
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("sha.eclaims.detail.timeline_title")}
              </p>
              <p className="mb-3 text-[10px] text-muted-foreground">
                {t("sha.eclaims.detail.timeline_subtitle")}
              </p>
              {claimData.statusHistory?.length ? (
                claimData.statusHistory.map((event, i) => (
                  <TimelineEvent
                    key={event.timestamp || `evt-${i}`}
                    event={event}
                    index={i}
                  />
                ))
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("sha.eclaims.detail.no_timeline")}
                </p>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function EClaimsDashboardPage() {
  const t = useT();
  const [selectedClaimRef, setSelectedClaimRef] = useState<string | null>(null);

  const { data: claims, isLoading, isError } = useShaClaims();

  const stats = useMemo(() => {
    const list = (claims ?? []) as ClaimSummary[];
    const submitted = list.filter((c) =>
      ["submitted", "active", "accepted", "sentForPaymentProcessing"].includes(
        c.status,
      ),
    ).length;
    const approvedAmount = list
      .filter((c) => ["paid", "partial", "accepted"].includes(c.status))
      .reduce(
        (sum, c) => sum + Number(c.approvedKES ?? c.totalClaimedKES ?? 0n),
        0,
      );
    const rejectedQueried = list.filter((c) =>
      ["rejected", "entered-in-error", "sentForSurveillance"].includes(
        c.status,
      ),
    ).length;
    const disbursed = list
      .filter((c) => ["paid", "partial"].includes(c.status))
      .reduce((sum, c) => sum + Number(c.approvedKES ?? 0n), 0);
    return { submitted, approvedAmount, rejectedQueried, disbursed };
  }, [claims]);

  const columns: Array<{
    key: ColumnKey;
    icon: typeof FileText;
    title: string;
    hint: string;
    tone: string;
    emptyLabel: string;
  }> = [
    {
      key: "submitted",
      icon: FileText,
      title: t("sha.eclaims.columns.submitted"),
      hint: t("sha.eclaims.columns.submitted_hint"),
      tone: "border-blue-400",
      emptyLabel: t("sha.eclaims.column.empty"),
    },
    {
      key: "approved",
      icon: CheckCircle2,
      title: t("sha.eclaims.columns.approved"),
      hint: t("sha.eclaims.columns.approved_hint"),
      tone: "border-emerald-400",
      emptyLabel: t("sha.eclaims.column.empty"),
    },
    {
      key: "rejected",
      icon: XCircle,
      title: t("sha.eclaims.columns.rejected"),
      hint: t("sha.eclaims.columns.rejected_hint"),
      tone: "border-red-400",
      emptyLabel: t("sha.eclaims.column.empty"),
    },
    {
      key: "disbursed",
      icon: Banknote,
      title: t("sha.eclaims.columns.disbursement"),
      hint: t("sha.eclaims.columns.disbursement_hint"),
      tone: "border-green-400",
      emptyLabel: t("sha.eclaims.column.empty"),
    },
  ];

  return (
    <div data-ocid="eclaims.page" className="min-h-screen bg-background pb-12">
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BackButton />
            <div>
              <h1 className="font-display text-xl font-semibold text-foreground sm:text-2xl">
                {t("sha.eclaims.title")}
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {t("sha.eclaims.subtitle")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section
          data-ocid="eclaims.section.stats"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <StatCard
            icon={FileText}
            label={t("sha.eclaims.stats.total_submitted")}
            value={String(stats.submitted)}
            tone="border-blue-200 dark:border-blue-900"
            ocid="eclaims.stats.total_submitted"
          />
          <StatCard
            icon={TrendingUp}
            label={t("sha.eclaims.stats.total_approved_amount")}
            value={formatKES(stats.approvedAmount)}
            tone="border-emerald-200 dark:border-emerald-900"
            ocid="eclaims.stats.total_approved_amount"
          />
          <StatCard
            icon={AlertTriangle}
            label={t("sha.eclaims.stats.total_rejected")}
            value={String(stats.rejectedQueried)}
            tone="border-red-200 dark:border-red-900"
            ocid="eclaims.stats.total_rejected"
          />
          <StatCard
            icon={Banknote}
            label={t("sha.eclaims.stats.total_disbursed")}
            value={formatKES(stats.disbursed)}
            tone="border-green-200 dark:border-green-900"
            ocid="eclaims.stats.total_disbursed"
          />
        </section>

        {isLoading ? (
          <div
            data-ocid="eclaims.loading_state"
            className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card py-16 text-muted-foreground"
          >
            <Loader2 className="h-6 w-6 animate-spin" />
            <p className="text-sm">{t("sha.eclaims.loading")}</p>
          </div>
        ) : isError ? (
          <div
            data-ocid="eclaims.error_state"
            className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card py-16 text-muted-foreground"
          >
            <AlertTriangle className="h-6 w-6" />
            <p className="text-sm">{t("sha.eclaims.error")}</p>
          </div>
        ) : (claims ?? []).length === 0 ? (
          <div
            data-ocid="eclaims.empty_state"
            className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card py-16 text-center"
          >
            <FileText className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {t("sha.eclaims.empty_title")}
            </p>
            <p className="max-w-sm text-xs text-muted-foreground">
              {t("sha.eclaims.empty_body")}
            </p>
          </div>
        ) : (
          <section
            data-ocid="eclaims.section.board"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
          >
            {columns.map((col) => (
              <Column
                key={col.key}
                columnKey={col.key}
                icon={col.icon}
                title={col.title}
                hint={col.hint}
                tone={col.tone}
                emptyLabel={col.emptyLabel}
                claims={(claims ?? []) as ClaimSummary[]}
                onSelect={setSelectedClaimRef}
                ocidBase="eclaims"
              />
            ))}
          </section>
        )}
      </main>

      {selectedClaimRef && (
        <ClaimDetailModal
          claimReference={selectedClaimRef}
          onClose={() => setSelectedClaimRef(null)}
        />
      )}
    </div>
  );
}
