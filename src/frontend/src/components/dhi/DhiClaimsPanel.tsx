import {
  ClaimStatus,
  type DhiClaimLedgerEntry,
  DhiFhirBundleSection,
  type DhiValidationIssue,
  ShaScheme,
} from "@/backend";
import {
  useDhiClaimLedger,
  usePreviewDhiFhirBundle,
  useResubmitDhiClaim,
  useValidateDhiFhirBundle,
} from "@/hooks/use-dhi-dashboard";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * DhiClaimsPanel — Claims / Billing Manager panel for the SHA & Pharmacy DHI
 * Dashboard. Mirrors DhiPharmacyPanel.tsx structure: bg-dhi-card border-dhi
 * shadow-dhi rounded-2xl border p-6, lg:grid-cols-12 layout, min-h-[44px] touch
 * targets, data-ocid markers, useT(), cn, sonner toast.
 *
 * Three sections:
 *   1. FHIR Bundle Preview — 6 collapsible sections + Full Bundle, monospace
 *      JSON, dhi-fade animation. Calls usePreviewDhiFhirBundle().mutate(id).
 *   2. Validation Engine — calls useValidateDhiFhirBundle().mutate(id). Valid
 *      badge (emerald) / Error badge (rose); lists DhiValidationIssue with
 *      severity colors (error=rose, warning=amber).
 *   3. Claims Tracking Ledger — table of DhiClaimLedgerEntry with fund
 *      category badges, color-coded adjudication status, demo badge, View
 *      Details (loads preview + validation) and Re-submit actions.
 */
export function DhiClaimsPanel() {
  const t = useT();
  const ledger = useDhiClaimLedger();
  const preview = usePreviewDhiFhirBundle();
  const validate = useValidateDhiFhirBundle();
  const resubmit = useResubmitDhiClaim();

  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);

  const entries = ledger.data?.entries ?? [];

  function handleViewDetails(claimId: string) {
    setSelectedClaimId(claimId);
    preview.mutate(claimId);
    validate.mutate(claimId);
  }

  function handleResubmit(claimId: string) {
    resubmit.mutate(claimId, {
      onSuccess: () => {
        toast.success(t("dhi.claims.resubmitted" as never));
        ledger.refetch();
      },
      onError: () => {
        toast.error(t("dhi.claims.resubmitFailed" as never));
      },
    });
  }

  return (
    <section
      data-ocid="dhi.panel.billingManager"
      className="bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-12">
        <div className="flex items-center gap-2">
          <FileText className="text-dhi-primary h-5 w-5" aria-hidden />
          <h2
            data-ocid="dhi.claims.title"
            className="text-dhi-primary text-lg font-semibold"
          >
            {t("dhi.claims.title" as never)}
          </h2>
        </div>
      </div>

      {/* Claims Tracking Ledger — full width */}
      <div className="lg:col-span-12">
        <ClaimsLedgerTable
          entries={entries}
          isLoading={ledger.isLoading}
          isError={ledger.isError}
          selectedClaimId={selectedClaimId}
          onViewDetails={handleViewDetails}
          onResubmit={handleResubmit}
          resubmittingId={
            resubmit.isPending ? (resubmit.variables ?? null) : null
          }
        />
      </div>

      {/* FHIR Bundle Preview + Validation Engine — side by side on large screens */}
      <div className="lg:col-span-7">
        <FhirBundlePreview
          claimId={selectedClaimId}
          isPending={preview.isPending}
          isError={preview.isError}
          data={preview.data}
        />
      </div>
      <div className="lg:col-span-5">
        <ValidationEngine
          claimId={selectedClaimId}
          isPending={validate.isPending}
          isError={validate.isError}
          data={validate.data}
        />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Claims Tracking Ledger                                                      */
/* -------------------------------------------------------------------------- */

function ClaimsLedgerTable({
  entries,
  isLoading,
  isError,
  selectedClaimId,
  onViewDetails,
  onResubmit,
  resubmittingId,
}: {
  entries: DhiClaimLedgerEntry[];
  isLoading: boolean;
  isError: boolean;
  selectedClaimId: string | null;
  onViewDetails: (claimId: string) => void;
  onResubmit: (claimId: string) => void;
  resubmittingId: string | null;
}) {
  const t = useT();

  if (isLoading) {
    return (
      <div
        data-ocid="dhi.claims.ledger.loading_state"
        className="flex min-h-[120px] items-center justify-center gap-2 rounded-xl border border-dhi p-4"
      >
        <Loader2
          data-ocid="dhi.claims.ledger.loading_spinner"
          className="text-dhi-secondary h-5 w-5 animate-spin"
          aria-hidden
        />
        <span className="text-dhi-secondary text-sm">
          {t("dhi.claims.ledger" as never)}…
        </span>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        data-ocid="dhi.claims.ledger.error_state"
        className="bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center"
      >
        <XCircle className="text-dhi-status-rejected h-6 w-6" aria-hidden />
        <p className="text-dhi-status-rejected text-sm font-medium">
          {t("dhi.claims.resubmitFailed" as never)}
        </p>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div
        data-ocid="dhi.claims.ledger.empty_state"
        className="border-dhi flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center"
      >
        <FileText className="text-dhi-secondary h-6 w-6" aria-hidden />
        <p className="text-dhi-secondary text-sm">
          {t("dhi.claims.noClaims" as never)}
        </p>
      </div>
    );
  }

  return (
    <div
      data-ocid="dhi.claims.ledger.table"
      className="border-dhi overflow-x-auto rounded-xl border"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-dhi-muted/40 sticky top-0 z-10">
          <tr className="text-dhi-secondary text-xs uppercase tracking-wide">
            <th className="px-3 py-2 font-semibold">
              {t("dhi.claims.claimId" as never)}
            </th>
            <th className="px-3 py-2 font-semibold">
              {t("dhi.claims.submissionTimestamp" as never)}
            </th>
            <th className="px-3 py-2 font-semibold">
              {t("dhi.claims.fundCategory" as never)}
            </th>
            <th className="px-3 py-2 text-right font-semibold">
              {t("dhi.claims.claimValue" as never)}
            </th>
            <th className="px-3 py-2 font-semibold">
              {t("dhi.claims.adjudicationStatus" as never)}
            </th>
            <th className="px-3 py-2 text-right font-semibold">
              {t("dhi.claims.actions" as never)}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, idx) => (
            <tr
              key={entry.claimId}
              data-ocid={`dhi.claims.ledger.row.${idx + 1}`}
              className={cn(
                "border-dhi border-t transition-smooth",
                entry.claimId === selectedClaimId
                  ? "bg-dhi-primary/5"
                  : "hover:bg-dhi-muted/30",
              )}
            >
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-dhi-primary font-mono text-xs">
                    {entry.claimId}
                  </span>
                  {entry.isDemo && (
                    <span
                      data-ocid={`dhi.claims.ledger.demo.${idx + 1}`}
                      className="bg-dhi-status-pending/20 text-dhi-status-pending rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    >
                      {t("dhi.claims.demo" as never)}
                    </span>
                  )}
                </div>
              </td>
              <td className="text-dhi-secondary px-3 py-2 font-mono text-xs">
                {formatTimestamp(entry.submissionTimestamp)}
              </td>
              <td className="px-3 py-2">
                <FundCategoryBadge scheme={entry.fundCategory} />
              </td>
              <td className="text-dhi-primary px-3 py-2 text-right font-mono font-medium">
                {formatKes(entry.claimValueKes)}
              </td>
              <td className="px-3 py-2">
                <AdjudicationStatusBadge status={entry.adjudicationStatus} />
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    data-ocid={`dhi.claims.ledger.view_details.${idx + 1}`}
                    onClick={() => onViewDetails(entry.claimId)}
                    className="border-dhi text-dhi-primary hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-smooth focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden />
                    {t("dhi.claims.viewDetails" as never)}
                  </button>
                  <button
                    type="button"
                    data-ocid={`dhi.claims.ledger.resubmit.${idx + 1}`}
                    onClick={() => onResubmit(entry.claimId)}
                    disabled={resubmittingId === entry.claimId}
                    className="border-dhi text-dhi-primary hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resubmittingId === entry.claimId ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                    )}
                    {resubmittingId === entry.claimId
                      ? t("dhi.claims.resubmitting" as never)
                      : t("dhi.claims.resubmit" as never)}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FundCategoryBadge({ scheme }: { scheme: ShaScheme }) {
  const t = useT();
  const label = fundCategoryLabel(scheme, t);
  const className = fundCategoryClass(scheme);
  return (
    <span
      data-ocid={`dhi.claims.fund.${scheme.toLowerCase()}`}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        className,
      )}
    >
      {label}
    </span>
  );
}

function fundCategoryLabel(scheme: ShaScheme, t: (k: never) => string): string {
  switch (scheme) {
    case ShaScheme.PHCF:
      return t("dhi.claims.fund.phcf" as never);
    case ShaScheme.SHIF:
      return t("dhi.claims.fund.shif" as never);
    case ShaScheme.ECCIF:
      return t("dhi.claims.fund.eccif" as never);
    default:
      return scheme;
  }
}

function fundCategoryClass(scheme: ShaScheme): string {
  switch (scheme) {
    case ShaScheme.PHCF:
      return "bg-dhi-status-covered/15 text-dhi-status-covered";
    case ShaScheme.SHIF:
      return "bg-dhi-status-pending/15 text-dhi-status-pending";
    case ShaScheme.ECCIF:
      return "bg-dhi-status-rejected/15 text-dhi-status-rejected";
    default:
      return "bg-dhi-muted text-dhi-secondary";
  }
}

function AdjudicationStatusBadge({ status }: { status: ClaimStatus }) {
  const t = useT();
  const { label, className } = adjudicationStatus(status, t);
  return (
    <span
      data-ocid={`dhi.claims.status.${status}`}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        className,
      )}
    >
      {label}
    </span>
  );
}

function adjudicationStatus(
  status: ClaimStatus,
  t: (k: never) => string,
): { label: string; className: string } {
  const pending = "bg-dhi-status-pending/20 text-dhi-status-pending";
  const covered = "bg-dhi-status-covered/20 text-dhi-status-covered";
  const rejected = "bg-dhi-status-rejected/20 text-dhi-status-rejected";
  const neutral = "bg-dhi-muted text-dhi-secondary";

  switch (status) {
    case ClaimStatus.submitted:
      return {
        label: t("dhi.claims.status.submitted" as never),
        className: pending,
      };
    case ClaimStatus.inReview:
    case ClaimStatus.clinicalReview:
      return {
        label: t("dhi.claims.status.inReview" as never),
        className: pending,
      };
    case ClaimStatus.approved:
    case ClaimStatus.acknowledged:
      return {
        label: t("dhi.claims.status.approved" as never),
        className: covered,
      };
    case ClaimStatus.paymentCompleted:
    case ClaimStatus.sentForPaymentProcessing:
    case ClaimStatus.sentForPayment:
    case ClaimStatus.queued:
      return {
        label: t("dhi.claims.status.disbursed" as never),
        className: covered,
      };
    case ClaimStatus.rejected:
    case ClaimStatus.paymentDeclined:
      return {
        label: t("dhi.claims.status.flagged" as never),
        className: rejected,
      };
    default:
      return { label: status, className: neutral };
  }
}

/* -------------------------------------------------------------------------- */
/* FHIR Bundle Preview                                                         */
/* -------------------------------------------------------------------------- */

const FHIR_SECTIONS: { key: DhiFhirBundleSection; labelKey: string }[] = [
  { key: DhiFhirBundleSection.patient, labelKey: "dhi.claims.section.patient" },
  {
    key: DhiFhirBundleSection.encounter,
    labelKey: "dhi.claims.section.encounter",
  },
  {
    key: DhiFhirBundleSection.coverage,
    labelKey: "dhi.claims.section.coverage",
  },
  {
    key: DhiFhirBundleSection.medicationRequest,
    labelKey: "dhi.claims.section.medicationRequest",
  },
  {
    key: DhiFhirBundleSection.medicationDispense,
    labelKey: "dhi.claims.section.medicationDispense",
  },
  { key: DhiFhirBundleSection.claim, labelKey: "dhi.claims.section.claim" },
];

function FhirBundlePreview({
  claimId,
  isPending,
  isError,
  data,
}: {
  claimId: string | null;
  isPending: boolean;
  isError: boolean;
  data:
    | {
        sections: { section: DhiFhirBundleSection; json: string }[];
        fullBundleJson: string;
      }
    | undefined;
}) {
  const t = useT();
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  function toggle(section: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  return (
    <div
      data-ocid="dhi.claims.fhir_preview"
      className="border-dhi flex h-full flex-col gap-3 rounded-xl border p-4"
    >
      <div className="flex items-center gap-2">
        <FileText className="text-dhi-primary h-4 w-4" aria-hidden />
        <h3
          data-ocid="dhi.claims.fhir_preview.title"
          className="text-dhi-primary text-sm font-semibold"
        >
          {t("dhi.claims.fhirPreview" as never)}
        </h3>
      </div>

      {!claimId && (
        <div
          data-ocid="dhi.claims.fhir_preview.empty_state"
          className="border-dhi flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center"
        >
          <FileText className="text-dhi-secondary h-6 w-6" aria-hidden />
          <p className="text-dhi-secondary text-sm">
            {t("dhi.claims.selectClaim" as never)}
          </p>
        </div>
      )}

      {claimId && isPending && (
        <div
          data-ocid="dhi.claims.fhir_preview.loading_state"
          className="flex min-h-[160px] items-center justify-center gap-2"
        >
          <Loader2
            className="text-dhi-secondary h-5 w-5 animate-spin"
            aria-hidden
          />
          <span className="text-dhi-secondary text-sm">
            {t("dhi.claims.fhirPreview" as never)}…
          </span>
        </div>
      )}

      {claimId && isError && (
        <div
          data-ocid="dhi.claims.fhir_preview.error_state"
          className="bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border p-4 text-center"
        >
          <XCircle className="text-dhi-status-rejected h-6 w-6" aria-hidden />
          <p className="text-dhi-status-rejected text-sm font-medium">
            {t("dhi.claims.invalid" as never)}
          </p>
        </div>
      )}

      {claimId && !isPending && !isError && data && (
        <div className="flex flex-col gap-2">
          {FHIR_SECTIONS.map((section) => {
            const entry = data.sections.find((s) => s.section === section.key);
            const isOpen = openSections.has(section.key);
            return (
              <div
                key={section.key}
                data-ocid={`dhi.claims.fhir_preview.section.${section.key}`}
                className="border-dhi overflow-hidden rounded-lg border"
              >
                <button
                  type="button"
                  data-ocid={`dhi.claims.fhir_preview.toggle.${section.key}`}
                  onClick={() => toggle(section.key)}
                  aria-expanded={isOpen}
                  className="bg-dhi-muted/30 hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] text-dhi-primary flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="flex items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    )}
                    {t(section.labelKey as never)}
                  </span>
                </button>
                {isOpen && (
                  <pre
                    data-ocid={`dhi.claims.fhir_preview.json.${section.key}`}
                    className="bg-dhi-background/50 text-dhi-primary dhi-fade max-h-64 overflow-auto p-3 font-mono text-xs leading-relaxed"
                  >
                    {prettyJson(entry?.json ?? "{}")}
                  </pre>
                )}
              </div>
            );
          })}

          {/* Full Bundle */}
          <div
            data-ocid="dhi.claims.fhir_preview.section.full"
            className="border-dhi overflow-hidden rounded-lg border"
          >
            <button
              type="button"
              data-ocid="dhi.claims.fhir_preview.toggle.full"
              onClick={() => toggle("__full__")}
              aria-expanded={openSections.has("__full__")}
              className="bg-dhi-muted/30 hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] text-dhi-primary flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="flex items-center gap-2">
                {openSections.has("__full__") ? (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                )}
                {t("dhi.claims.fullBundle" as never)}
              </span>
            </button>
            {openSections.has("__full__") && (
              <pre
                data-ocid="dhi.claims.fhir_preview.json.full"
                className="bg-dhi-background/50 text-dhi-primary dhi-fade max-h-80 overflow-auto p-3 font-mono text-xs leading-relaxed"
              >
                {prettyJson(data.fullBundleJson)}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Validation Engine                                                           */
/* -------------------------------------------------------------------------- */

function ValidationEngine({
  claimId,
  isPending,
  isError,
  data,
}: {
  claimId: string | null;
  isPending: boolean;
  isError: boolean;
  data: { valid: boolean; issues: DhiValidationIssue[] } | undefined;
}) {
  const t = useT();

  return (
    <div
      data-ocid="dhi.claims.validation"
      className="border-dhi flex h-full flex-col gap-3 rounded-xl border p-4"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="text-dhi-primary h-4 w-4" aria-hidden />
        <h3
          data-ocid="dhi.claims.validation.title"
          className="text-dhi-primary text-sm font-semibold"
        >
          {t("dhi.claims.validation" as never)}
        </h3>
      </div>

      {!claimId && (
        <div
          data-ocid="dhi.claims.validation.empty_state"
          className="border-dhi flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center"
        >
          <ShieldCheck className="text-dhi-secondary h-6 w-6" aria-hidden />
          <p className="text-dhi-secondary text-sm">
            {t("dhi.claims.selectClaim" as never)}
          </p>
        </div>
      )}

      {claimId && isPending && (
        <div
          data-ocid="dhi.claims.validation.loading_state"
          className="flex min-h-[160px] items-center justify-center gap-2"
        >
          <Loader2
            className="text-dhi-secondary h-5 w-5 animate-spin"
            aria-hidden
          />
          <span className="text-dhi-secondary text-sm">
            {t("dhi.claims.validation" as never)}…
          </span>
        </div>
      )}

      {claimId && isError && (
        <div
          data-ocid="dhi.claims.validation.error_state"
          className="bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border p-4 text-center"
        >
          <XCircle className="text-dhi-status-rejected h-6 w-6" aria-hidden />
          <p className="text-dhi-status-rejected text-sm font-medium">
            {t("dhi.claims.invalid" as never)}
          </p>
        </div>
      )}

      {claimId && !isPending && !isError && data && (
        <div className="flex flex-col gap-3">
          {data.valid ? (
            <div
              data-ocid="dhi.claims.validation.valid_badge"
              className="bg-dhi-status-covered/15 text-dhi-status-covered flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              {t("dhi.claims.valid" as never)}
            </div>
          ) : (
            <div
              data-ocid="dhi.claims.validation.invalid_badge"
              className="bg-dhi-status-rejected/15 text-dhi-status-rejected flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
            >
              <XCircle className="h-4 w-4" aria-hidden />
              {t("dhi.claims.invalid" as never)}
            </div>
          )}

          {data.issues.length > 0 && (
            <ul
              data-ocid="dhi.claims.validation.issues"
              className="flex flex-col gap-2"
            >
              {data.issues.map((issue, idx) => (
                <li
                  key={`${issue.field}-${idx}`}
                  data-ocid={`dhi.claims.validation.issue.${idx + 1}`}
                  className={cn(
                    "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
                    issue.severity === "error"
                      ? "bg-dhi-status-rejected/10 border-dhi-status-rejected text-dhi-status-rejected"
                      : "bg-dhi-status-pending/10 border-dhi-status-pending text-dhi-status-pending",
                  )}
                >
                  {issue.severity === "error" ? (
                    <XCircle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-mono font-semibold">{issue.field}</p>
                    <p className="text-dhi-secondary mt-0.5">{issue.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function formatTimestamp(nanos: bigint): string {
  try {
    const ms = Number(nanos) / 1_000_000;
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
  } catch {
    return String(nanos);
  }
}

function formatKes(value: bigint): string {
  try {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString("en-KE", { maximumFractionDigits: 0 });
  } catch {
    return String(value);
  }
}

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
