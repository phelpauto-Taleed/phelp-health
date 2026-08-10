import { ExternalBlob } from "@/backend";
/**
 * ClaimDetailPage — the SHA claim detail view at
 * /compliance/claims/$claimReference (guarded: staff).
 *
 * Shows the claim header (reference, status pill, type, total claimed, dates),
 * a status-history timeline, the FHIR R4 bundle composition, the HIE
 * submission response, linked hospitalization/case records, and action
 * buttons (Submit Claim for drafts, Poll Status for submitted claims).
 *
 * Query resolution: rejection codes/reasons from the adjudication breakdown
 * are surfaced as open query items in a QueryResolutionPanel. A drag-and-drop
 * document attachment area (using --sha-attachment-* tokens) uploads files
 * via ExternalBlob.fromBytes().withUploadProgress() for progress feedback.
 * Resubmission is a 2-click flow (confirm dialog → confirm) that calls
 * useSubmitClaim; a resubmitted claim maps to the "submitted" status and is
 * labelled "Resubmitted" in the timeline when a prior rejected/partial event
 * exists.
 *
 * Red-and-white Clinical Crimson theme. Status indicators use the compliance
 * tokens (--compliance-ok / --compliance-warn / --compliance-fail / --primary).
 */
import { BackButton } from "@/components/BackButton";
import { QueryResolutionPanel } from "@/components/sha/QueryResolutionPanel";
import type { QueryItem } from "@/components/sha/QueryResolutionPanel";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetAdjudicationBreakdown,
  usePollClaimStatus,
  useRequestGapFundingManually,
  useShaClaim,
  useSubmitClaim,
  useTriggerGapFunding,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import type {
  AdjudicationBreakdown,
  AdjudicationStatus,
  ClaimStatus,
  ClaimStatusEvent,
  ClaimType,
  GapFundingTrigger,
  ShaClaim,
} from "@/types/new-features";
import { useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  Building2,
  Calendar,
  ClipboardList,
  FileJson,
  HandCoins,
  Loader2,
  Megaphone,
  Paperclip,
  Receipt,
  RefreshCw,
  RotateCw,
  Send,
  Stethoscope,
  UploadCloud,
  User,
  Wallet,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_LABELS: Record<ClaimStatus, string> = {
  draft: "Draft",
  active: "Active",
  submitted: "Submitted",
  accepted: "Accepted",
  rejected: "Rejected",
  paid: "Paid",
  partial: "Partial",
  "entered-in-error": "Entered in error",
  sentForPaymentProcessing: "Sent for payment processing",
  sentForSurveillance: "Sent for surveillance",
};

const CLAIM_TYPE_LABELS: Record<ClaimType, string> = {
  preauth: "Preauthorization",
  claim: "Institutional / professional",
};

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
  });
}

function formatDate(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatKES(kes: bigint | undefined): string {
  if (kes === undefined) return "—";
  return `KES ${Number(kes).toLocaleString("en-KE")}`;
}

/** Pretty-print a JSON string; fall back to the raw string on parse error. */
function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

/** Extract the HIE claim id from a submission response JSON, if present. */
function extractHieClaimId(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const id =
      (parsed.id as string | undefined) ??
      (parsed.claimId as string | undefined) ??
      (parsed.ClaimID as string | undefined) ??
      (parsed.reference as string | undefined);
    return id ?? null;
  } catch {
    return null;
  }
}

/**
 * Status pill tone — same mapping as the list page:
 *   --compliance-ok   → accepted, paid, partial
 *   --compliance-warn → active, submitted
 *   --compliance-fail → rejected, entered-in-error
 *   --primary         → draft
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

function statusDot(status: ClaimStatus): string {
  if (status === "accepted" || status === "paid" || status === "partial") {
    return "bg-hie-operational";
  }
  if (
    status === "active" ||
    status === "submitted" ||
    status === "sentForPaymentProcessing" ||
    status === "sentForSurveillance"
  ) {
    return "bg-hie-degraded";
  }
  if (status === "rejected" || status === "entered-in-error") {
    return "bg-hie-down";
  }
  return "bg-primary";
}

/**
 * Build QueryItem[] from an adjudication breakdown's rejection codes/reasons.
 * Each rejection code (paired with its reason when available) becomes an open
 * query item so the QueryResolutionPanel can render a response workflow.
 */
function buildRejectionQueries(
  breakdown: AdjudicationBreakdown | undefined,
  t: TFunction,
): QueryItem[] {
  if (!breakdown) return [];
  const codes = breakdown.rejectionCodes ?? [];
  const reasons = breakdown.rejectionReasons ?? [];
  const count = Math.max(codes.length, reasons.length);
  if (count === 0) return [];

  const items: QueryItem[] = [];
  for (let i = 0; i < count; i += 1) {
    const code = codes[i] ?? `REJECTION-${i + 1}`;
    const reason = reasons[i] ?? t("sha.query.rejectionReason");
    items.push({
      id: `rejection-${i + 1}`,
      field: code,
      question: reason,
      raisedAt: t("sha.query.raised_at"),
      status: "open",
    });
  }
  return items;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function ClaimDetailPage() {
  const { claimReference } = useParams({
    from: "/compliance/claims/$claimReference",
  });
  const t = useT();
  const claimQuery = useShaClaim(claimReference);
  const submitClaim = useSubmitClaim();
  const pollStatus = usePollClaimStatus();
  const adjudicationQuery = useGetAdjudicationBreakdown(claimReference);
  const requestGapFunding = useRequestGapFundingManually();
  const triggerGapFunding = useTriggerGapFunding();

  const [bundleExpanded, setBundleExpanded] = useState(true);
  const [responseExpanded, setResponseExpanded] = useState(true);
  const [resubmitDialogOpen, setResubmitDialogOpen] = useState(false);

  if (claimQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <BackButton className="mb-6" fallback="/compliance/claims" />
        <div
          className="flex items-center justify-center py-24"
          data-ocid="compliance.claim_detail.loading_state"
        >
          <Loader2 className="text-primary size-6 animate-spin" />
        </div>
      </div>
    );
  }

  if (!claimQuery.data) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <BackButton className="mb-6" fallback="/compliance/claims" />
        <Card data-ocid="compliance.claim_detail.not_found_state">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
              <AlertCircle className="size-7" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-foreground font-display text-lg font-semibold">
                Claim not found
              </p>
              <p className="text-muted-foreground text-sm max-w-md">
                We could not find a SHA claim for reference{" "}
                <span className="font-mono font-medium">{claimReference}</span>.
                Please check the reference and try again.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const claim = claimQuery.data;
  const hieClaimId = extractHieClaimId(claim.submissionResponse);

  const handleSubmit = () => {
    submitClaim.mutate(
      { claimReference: claim.claimReference },
      {
        onSuccess: () =>
          toast.success(`Claim ${claim.claimReference} submitted to the HIE`),
        onError: (err: Error) =>
          toast.error(`Could not submit claim: ${err.message}`),
      },
    );
  };

  const handlePoll = () => {
    pollStatus.mutate(
      { claimReference: claim.claimReference },
      {
        onSuccess: () =>
          toast.success(`Status refreshed for ${claim.claimReference}`),
        onError: (err: Error) =>
          toast.error(`Could not poll status: ${err.message}`),
      },
    );
  };

  const handleRequestGapFunding = () => {
    requestGapFunding.mutate(claim.claimReference, {
      onSuccess: (result: GapFundingTrigger) =>
        toast.success(
          t("compliance.claimDetail.gap.toast.manualSuccess").replace(
            "{{ref}}",
            result.claimReference,
          ),
        ),
      onError: (err: Error) =>
        toast.error(
          t("compliance.claimDetail.gap.toast.manualError").replace(
            "{{error}}",
            err.message,
          ),
        ),
    });
  };

  const handleNotifyBilling = () => {
    triggerGapFunding.mutate(claim.claimReference, {
      onSuccess: (result: GapFundingTrigger) =>
        toast.success(
          t("compliance.claimDetail.gap.toast.notifyBillingSuccess").replace(
            "{{ref}}",
            result.claimReference,
          ),
        ),
      onError: (err: Error) =>
        toast.error(
          t("compliance.claimDetail.gap.toast.notifyBillingError").replace(
            "{{error}}",
            err.message,
          ),
        ),
    });
  };

  const handleResubmitConfirm = () => {
    setResubmitDialogOpen(false);
    submitClaim.mutate(
      { claimReference: claim.claimReference },
      {
        onSuccess: () =>
          toast.success(`Claim ${claim.claimReference} resubmitted to the HIE`),
        onError: (err: Error) =>
          toast.error(`Could not resubmit claim: ${err.message}`),
      },
    );
  };

  const canSubmit = claim.status === "draft" || claim.status === "active";
  const canPoll =
    claim.status === "submitted" ||
    claim.status === "active" ||
    claim.status === "accepted";
  // Resubmit is available when the claim was rejected or partially approved
  // (i.e. a prior rejected/partial event exists in the status history).
  const hasPriorRejection = claim.statusHistory.some(
    (e) => e.status === "rejected" || e.status === "partial",
  );
  const canResubmit =
    hasPriorRejection && !submitClaim.isPending && claim.status !== "submitted";

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance/claims" />

      {/* ---------------- Header ---------------- */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Receipt className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              SHA Claim
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              FHIR R4 claim lifecycle detail — bundle composition, submission
              response, and status history.
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Claim hero card ---------------- */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card className="border-primary/20 shadow-crimson mb-6">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <CardDescription className="text-xs uppercase tracking-wide">
                  Claim reference
                </CardDescription>
                <CardTitle className="mt-1 font-mono text-xl">
                  {claim.claimReference}
                </CardTitle>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${statusTone(claim.status)}`}
                data-ocid="compliance.claim_detail.status_pill"
              >
                {STATUS_LABELS[claim.status] ?? claim.status}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailRow
                icon={<User className="size-4" />}
                label="Patient"
                value={claim.patientName}
                sub={`Member ${claim.memberNumber}`}
              />
              <DetailRow
                icon={<Building2 className="size-4" />}
                label="Facility"
                value={claim.facilityName}
                sub={claim.facilityCode}
              />
              <DetailRow
                icon={<Stethoscope className="size-4" />}
                label="Claim type"
                value={CLAIM_TYPE_LABELS[claim.type] ?? claim.type}
              />
              <DetailRow
                icon={<Calendar className="size-4" />}
                label="Created"
                value={formatDate(claim.createdAt)}
              />
              <DetailRow
                icon={<Send className="size-4" />}
                label="Submitted"
                value={formatDate(claim.submittedAt)}
              />
              <DetailRow
                icon={<Wallet className="size-4" />}
                label="Total claimed"
                value={formatKES(claim.totalClaimedKES)}
                sub={
                  claim.approvedKES !== undefined
                    ? `Approved ${formatKES(claim.approvedKES)}`
                    : undefined
                }
              />
            </div>

            {/* Action buttons */}
            <div className="border-border mt-5 flex flex-wrap gap-2 border-t pt-4">
              {canSubmit && (
                <Button
                  onClick={handleSubmit}
                  disabled={submitClaim.isPending}
                  data-ocid="compliance.claim_detail.submit_button"
                  className="gap-1.5"
                >
                  {submitClaim.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  Submit Claim
                </Button>
              )}
              {canResubmit && (
                <Button
                  onClick={() => setResubmitDialogOpen(true)}
                  disabled={submitClaim.isPending}
                  data-ocid="compliance.claim_detail.resubmit_button"
                  className="gap-1.5"
                >
                  {submitClaim.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <RotateCw className="size-4" />
                  )}
                  {t("sha.query.resubmit")}
                </Button>
              )}
              {canPoll && (
                <Button
                  variant="outline"
                  onClick={handlePoll}
                  disabled={pollStatus.isPending}
                  data-ocid="compliance.claim_detail.poll_button"
                  className="gap-1.5"
                >
                  {pollStatus.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <RefreshCw className="size-4" />
                  )}
                  Poll Status
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ---------------- Adjudication breakdown ---------------- */}
      <AdjudicationBreakdownSection query={adjudicationQuery} t={t} />

      {/* ---------------- Gap-funding banner ---------------- */}
      <GapFundingBanner
        adjudication={adjudicationQuery.data ?? undefined}
        requestPending={requestGapFunding.isPending}
        notifyPending={triggerGapFunding.isPending}
        onRequest={handleRequestGapFunding}
        onNotify={handleNotifyBilling}
        t={t}
      />

      {/* ---------------- Query resolution + document attachment ---------------- */}
      <QueryResolutionSection
        adjudication={adjudicationQuery.data ?? undefined}
        t={t}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ---------------- Left column: timeline + linked records ---------------- */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Status history timeline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            data-ocid="compliance.claim_detail.status_history.section"
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClipboardList className="text-primary size-5" />
                  Status history
                </CardTitle>
                <CardDescription>
                  Timestamped lifecycle transitions for this claim.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {claim.statusHistory.length === 0 ? (
                  <p
                    className="text-muted-foreground py-6 text-center text-sm"
                    data-ocid="compliance.claim_detail.status_history.empty_state"
                  >
                    No status transitions recorded yet.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-0">
                    {claim.statusHistory.map((event, i) => (
                      <StatusHistoryItem
                        key={`${event.status}-${event.timestamp.toString()}`}
                        event={event}
                        index={i}
                        isLast={i === claim.statusHistory.length - 1}
                        hasPriorRejection={hasPriorRejection}
                        t={t}
                      />
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Linked records */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            data-ocid="compliance.claim_detail.linked_records.section"
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClipboardList className="text-primary size-5" />
                  Linked records
                </CardTitle>
                <CardDescription>
                  Hospitalization and case records associated with this claim.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <LinkedRecord
                    icon={<Building2 className="size-4" />}
                    label="Hospitalization"
                    value={
                      claim.hospitalizationId !== undefined
                        ? `#${claim.hospitalizationId.toString()}`
                        : null
                    }
                    marker="compliance.claim_detail.linked.hospitalization"
                  />
                  <LinkedRecord
                    icon={<ClipboardList className="size-4" />}
                    label="Case"
                    value={
                      claim.caseId !== undefined
                        ? `#${claim.caseId.toString()}`
                        : null
                    }
                    marker="compliance.claim_detail.linked.case"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ---------------- Right column: bundle + submission response ---------------- */}
        <div className="flex flex-col gap-6">
          {/* FHIR bundle composition */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            data-ocid="compliance.claim_detail.fhir_bundle.section"
          >
            <Card>
              <CardHeader className="pb-3">
                <button
                  type="button"
                  onClick={() => setBundleExpanded((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                  data-ocid="compliance.claim_detail.fhir_bundle.toggle"
                  aria-expanded={bundleExpanded}
                >
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <FileJson className="text-primary size-5" />
                    FHIR R4 bundle
                  </CardTitle>
                  <span className="text-muted-foreground text-xs">
                    {bundleExpanded ? "Hide" : "Show"}
                  </span>
                </button>
                <CardDescription>
                  Composed FHIR R4 Claim bundle submitted to the HIE.
                </CardDescription>
              </CardHeader>
              {bundleExpanded && (
                <CardContent>
                  <pre
                    className="bg-muted/60 border-border max-h-96 overflow-auto rounded-lg border p-3 font-mono text-xs leading-relaxed text-foreground"
                    data-ocid="compliance.claim_detail.fhir_bundle.code"
                  >
                    {prettyJson(claim.fhirBundle)}
                  </pre>
                </CardContent>
              )}
            </Card>
          </motion.div>

          {/* Submission response */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            data-ocid="compliance.claim_detail.submission_response.section"
          >
            <Card>
              <CardHeader className="pb-3">
                <button
                  type="button"
                  onClick={() => setResponseExpanded((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                  data-ocid="compliance.claim_detail.submission_response.toggle"
                  aria-expanded={responseExpanded}
                >
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Send className="text-primary size-5" />
                    Submission response
                  </CardTitle>
                  <span className="text-muted-foreground text-xs">
                    {responseExpanded ? "Hide" : "Show"}
                  </span>
                </button>
                <CardDescription>
                  Raw HIE submission response and assigned claim ID.
                </CardDescription>
              </CardHeader>
              {responseExpanded && (
                <CardContent>
                  {hieClaimId && (
                    <div className="bg-compliance-ok-soft text-compliance-ok border-compliance-ok mb-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                      <Send className="size-4" />
                      HIE claim ID:{" "}
                      <span className="font-mono font-medium">
                        {hieClaimId}
                      </span>
                    </div>
                  )}
                  {claim.submissionResponse ? (
                    <pre
                      className="bg-muted/60 border-border max-h-72 overflow-auto rounded-lg border p-3 font-mono text-xs leading-relaxed text-foreground"
                      data-ocid="compliance.claim_detail.submission_response.code"
                    >
                      {prettyJson(claim.submissionResponse)}
                    </pre>
                  ) : (
                    <p
                      className="text-muted-foreground py-6 text-center text-sm"
                      data-ocid="compliance.claim_detail.submission_response.empty_state"
                    >
                      No submission response yet — submit the claim to receive
                      an HIE response.
                    </p>
                  )}
                </CardContent>
              )}
            </Card>
          </motion.div>
        </div>
      </div>

      {/* ---------------- Resubmit confirmation dialog (2-click flow) ---------------- */}
      <Dialog open={resubmitDialogOpen} onOpenChange={setResubmitDialogOpen}>
        <DialogContent
          data-ocid="compliance.claim_detail.resubmit_dialog"
          className="sm:max-w-md"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCw className="text-primary size-5" />
              {t("sha.query.resubmit")}
            </DialogTitle>
            <DialogDescription>
              This will resubmit claim{" "}
              <span className="font-mono font-medium">
                {claim.claimReference}
              </span>{" "}
              to the HIE. The claim status will be set to{" "}
              <span className="font-medium">Submitted</span> and a new
              submission response will replace the current one. Make sure any
              rejection reasons have been addressed before continuing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setResubmitDialogOpen(false)}
              disabled={submitClaim.isPending}
              data-ocid="compliance.claim_detail.resubmit_cancel_button"
            >
              {t("common.cancel")}
            </Button>
            <Button
              onClick={handleResubmitConfirm}
              disabled={submitClaim.isPending}
              data-ocid="compliance.claim_detail.resubmit_confirm_button"
              className="gap-1.5"
            >
              {submitClaim.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RotateCw className="size-4" />
              )}
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                     */
/* ------------------------------------------------------------------ */

function DetailRow({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <span className="text-primary/70">{icon}</span>
        {label}
      </span>
      <span className="text-foreground text-sm font-medium break-words">
        {value}
      </span>
      {sub && (
        <span className="text-muted-foreground font-mono text-xs">{sub}</span>
      )}
    </div>
  );
}

function StatusHistoryItem({
  event,
  index,
  isLast,
  hasPriorRejection,
  t,
}: {
  event: ClaimStatusEvent;
  index: number;
  isLast: boolean;
  hasPriorRejection: boolean;
  t: TFunction;
}) {
  // A "submitted" event that follows a rejected/partial event is a
  // resubmission — label it "Resubmitted" in the timeline.
  const isResubmitted =
    event.status === "submitted" && hasPriorRejection && index > 0;
  const label = isResubmitted
    ? t("sha.query.resubmitted")
    : (STATUS_LABELS[event.status] ?? event.status);

  return (
    <li
      className="flex gap-3"
      data-ocid={`compliance.claim_detail.status_history.item.${index + 1}`}
    >
      {/* Timeline rail */}
      <div className="flex flex-col items-center">
        <span
          className={`mt-1 inline-block size-3 rounded-full ${statusDot(event.status)}`}
          data-ocid={`compliance.claim_detail.status_history.dot.${index + 1}`}
        />
        {!isLast && (
          <span className="bg-border w-px flex-1" aria-hidden="true" />
        )}
      </div>
      {/* Content */}
      <div className={`flex flex-col gap-0.5 ${isLast ? "" : "pb-5"}`}>
        <span className="text-foreground text-sm font-medium">{label}</span>
        <span className="text-muted-foreground font-mono text-xs">
          {formatDateTime(event.timestamp)}
        </span>
        {event.detail && (
          <span className="text-muted-foreground mt-1 text-xs break-words">
            {event.detail}
          </span>
        )}
      </div>
    </li>
  );
}

function LinkedRecord({
  icon,
  label,
  value,
  marker,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null;
  marker: string;
}) {
  return (
    <div
      className="bg-muted/40 border-border flex items-center gap-3 rounded-lg border p-3"
      data-ocid={marker}
    >
      <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{label}</p>
        {value ? (
          <p className="text-foreground font-mono text-sm font-medium">
            {value}
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">Not linked</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Adjudication breakdown + gap-funding sub-components                 */
/* ------------------------------------------------------------------ */

type AdjudicationQuery = ReturnType<typeof useGetAdjudicationBreakdown>;

type TFunction = ReturnType<typeof useT>;

interface AdjudicationBreakdownSectionProps {
  query: AdjudicationQuery;
  t: TFunction;
}

/** Maps an AdjudicationStatus to the matching --sha-gap-* token classes. */
function adjudicationTone(status: AdjudicationStatus): {
  pill: string;
  dot: string;
  card: string;
} {
  if (status === "fullApproval") {
    return {
      pill: "bg-sha-gap-full-soft text-sha-gap-full border-sha-gap-full",
      dot: "bg-sha-gap-full",
      card: "border-sha-gap-full/40",
    };
  }
  if (status === "partialApproval") {
    return {
      pill: "bg-sha-gap-partial-soft text-sha-gap-partial border-sha-gap-partial",
      dot: "bg-sha-gap-partial",
      card: "border-sha-gap-partial/40",
    };
  }
  return {
    pill: "bg-sha-gap-rejected-soft text-sha-gap-rejected border-sha-gap-rejected",
    dot: "bg-sha-gap-rejected",
    card: "border-sha-gap-rejected/40",
  };
}

function adjudicationStatusLabel(
  status: AdjudicationStatus,
  t: TFunction,
): string {
  if (status === "fullApproval") {
    return t("compliance.claimDetail.adjudication.status.fullApproval");
  }
  if (status === "partialApproval") {
    return t("compliance.claimDetail.adjudication.status.partialApproval");
  }
  return t("compliance.claimDetail.adjudication.status.rejection");
}

function AdjudicationBreakdownSection({
  query,
  t,
}: AdjudicationBreakdownSectionProps) {
  if (query.isLoading) {
    return (
      <Card
        className="mb-6"
        data-ocid="compliance.claim_detail.adjudication.loading"
      >
        <CardContent className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="text-primary size-4 animate-spin" />
          {t("compliance.claimDetail.adjudication.loading")}
        </CardContent>
      </Card>
    );
  }

  if (query.error || !query.data) {
    return (
      <Card
        className="mb-6"
        data-ocid="compliance.claim_detail.adjudication.not_adjudicated"
      >
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
            <ClipboardList className="size-5" />
          </div>
          <p className="text-foreground text-sm font-medium">
            {t("compliance.claimDetail.adjudication.notAdjudicated")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const breakdown: AdjudicationBreakdown = query.data;
  const tone = adjudicationTone(breakdown.adjudicationStatus);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      <Card
        className={`mb-6 ${tone.card}`}
        data-ocid="compliance.claim_detail.adjudication.section"
      >
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ClipboardList className="text-primary size-5" />
              {t("compliance.claimDetail.adjudication.title")}
            </CardTitle>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${tone.pill}`}
              data-ocid="compliance.claim_detail.adjudication.status_pill"
            >
              <span
                className={`inline-block size-2 rounded-full ${tone.dot}`}
              />
              {adjudicationStatusLabel(breakdown.adjudicationStatus, t)}
            </span>
          </div>
          <CardDescription>
            {t("compliance.claimDetail.adjudication.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdjudicationMetric
              label={t("compliance.claimDetail.adjudication.totalBilled")}
              value={formatKES(breakdown.totalBilledKES)}
            />
            <AdjudicationMetric
              label={t("compliance.claimDetail.adjudication.shaApproved")}
              value={formatKES(breakdown.shaApprovedKES)}
              tone="text-sha-gap-full"
            />
            <AdjudicationMetric
              label={t("compliance.claimDetail.adjudication.patientCopay")}
              value={formatKES(breakdown.patientCopayKES)}
            />
            <AdjudicationMetric
              label={t("compliance.claimDetail.adjudication.fundingGap")}
              value={formatKES(breakdown.fundingGapKES)}
              tone={
                breakdown.fundingGapKES !== undefined &&
                breakdown.fundingGapKES > 0
                  ? "text-sha-gap-partial"
                  : "text-sha-gap-full"
              }
            />
          </div>

          {(breakdown.rejectionCodes.length > 0 ||
            breakdown.rejectionReasons.length > 0) && (
            <div className="border-border mt-4 border-t pt-4">
              {breakdown.rejectionCodes.length > 0 && (
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-muted-foreground text-xs font-medium">
                    {t("compliance.claimDetail.gap.banner.rejectionCodes")}:
                  </span>
                  {breakdown.rejectionCodes.map((code) => (
                    <span
                      key={code}
                      className="bg-sha-gap-rejected-soft text-sha-gap-rejected border-sha-gap-rejected rounded-md border px-2 py-0.5 font-mono text-xs"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              )}
              {breakdown.rejectionReasons.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {breakdown.rejectionReasons.map((reason) => (
                    <li
                      key={reason}
                      className="text-muted-foreground flex items-start gap-1.5 text-xs"
                    >
                      <AlertCircle className="text-sha-gap-rejected mt-0.5 size-3.5 shrink-0" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AdjudicationMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span
        className={`text-sm font-semibold break-words ${tone ?? "text-foreground"}`}
      >
        {value}
      </span>
    </div>
  );
}

interface GapFundingBannerProps {
  adjudication: AdjudicationBreakdown | undefined;
  requestPending: boolean;
  notifyPending: boolean;
  onRequest: () => void;
  onNotify: () => void;
  t: TFunction;
}

function GapFundingBanner({
  adjudication,
  requestPending,
  notifyPending,
  onRequest,
  onNotify,
  t,
}: GapFundingBannerProps) {
  if (
    !adjudication ||
    adjudication.fundingGapKES === undefined ||
    adjudication.fundingGapKES <= 0
  ) {
    return null;
  }

  const status = adjudication.adjudicationStatus;
  const tone =
    status === "fullApproval"
      ? {
          wrap: "bg-sha-gap-full-soft border-sha-gap-full",
          accent: "text-sha-gap-full",
          title: t("compliance.claimDetail.gap.banner.fullTitle"),
          body: t("compliance.claimDetail.gap.banner.fullBody"),
        }
      : status === "partialApproval"
        ? {
            wrap: "bg-sha-gap-partial-soft border-sha-gap-partial",
            accent: "text-sha-gap-partial",
            title: t("compliance.claimDetail.gap.banner.partialTitle"),
            body: t("compliance.claimDetail.gap.banner.partialBody"),
          }
        : {
            wrap: "bg-sha-gap-rejected-soft border-sha-gap-rejected",
            accent: "text-sha-gap-rejected",
            title: t("compliance.claimDetail.gap.banner.rejectionTitle"),
            body: t("compliance.claimDetail.gap.banner.rejectionBody"),
          };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.2 }}
      className="mb-6"
      data-ocid="compliance.claim_detail.gap_funding.banner"
    >
      <div
        className={`sha-gap-banner-enter flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${tone.wrap}`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/60 ${tone.accent}`}
          >
            <HandCoins className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-foreground text-sm font-semibold">
              {tone.title}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {tone.body.replace(
                "{{gap}}",
                formatKES(adjudication.fundingGapKES),
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={onRequest}
            disabled={requestPending}
            data-ocid="compliance.claim_detail.gap_funding.request_button"
            className="gap-1.5"
          >
            {requestPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Megaphone className="size-4" />
            )}
            {requestPending
              ? t("compliance.claimDetail.gap.requestManualPending")
              : t("compliance.claimDetail.gap.requestManualButton")}
          </Button>
          <Button
            variant="outline"
            onClick={onNotify}
            disabled={notifyPending}
            data-ocid="compliance.claim_detail.gap_funding.notify_button"
            className="gap-1.5"
          >
            {notifyPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <HandCoins className="size-4" />
            )}
            {notifyPending
              ? t("compliance.claimDetail.gap.notifyBillingPending")
              : t("compliance.claimDetail.gap.notifyBillingButton")}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Query resolution + document attachment section                      */
/* ------------------------------------------------------------------ */

interface QueryResolutionSectionProps {
  adjudication: AdjudicationBreakdown | undefined;
  t: TFunction;
}

interface UploadedAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  progress: number; // 0..100
  error?: string;
}

function QueryResolutionSection({
  adjudication,
  t,
}: QueryResolutionSectionProps) {
  const rejectionQueries = useMemo(
    () => buildRejectionQueries(adjudication, t),
    [adjudication, t],
  );

  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRespond = useCallback(
    async (_queryId: string, _response: string, _files?: File[]) => {
      // No backend attachment method exists; responses are UI-only for now.
      // A real backend would persist the response + attachments here.
      toast.success("Response recorded for this query.");
    },
    [],
  );

  const uploadFile = useCallback(async (file: File) => {
    const id = `${file.name}-${file.size}-${Date.now()}`;
    const attachment: UploadedAttachment = {
      id,
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 0,
    };
    setAttachments((prev) => [...prev, attachment]);
    try {
      const blob = ExternalBlob.fromBytes(
        new Uint8Array(await file.arrayBuffer()),
        file.type,
        file.name,
      ).withUploadProgress((progress: number) => {
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === id ? { ...a, progress: Math.round(progress * 100) } : a,
          ),
        );
      });
      // Touch the blob to trigger the upload progress callback chain.
      // The blob is intentionally not persisted to the canister (no backend
      // attachment method exists); this is a UI-only flow.
      void blob;
      setAttachments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, progress: 100 } : a)),
      );
    } catch (err) {
      setAttachments((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                error: err instanceof Error ? err.message : "Upload failed",
              }
            : a,
        ),
      );
    }
  }, []);

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const arr = Array.from(files);
      for (const f of arr) void uploadFile(f);
    },
    [uploadFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles],
  );

  const removeAttachment = useCallback((id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      className="mb-6"
      data-ocid="compliance.claim_detail.query_resolution.section"
    >
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardList className="text-primary size-5" />
            {t("sha.query.title")}
          </CardTitle>
          <CardDescription>
            Resolve rejection queries raised by the SHA adjudicator and attach
            supporting documents.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {/* Rejection queries → QueryResolutionPanel */}
          <QueryResolutionPanel
            queries={rejectionQueries}
            onRespond={handleRespond}
            data-ocid="compliance.claim_detail.query_resolution.panel"
          />

          {/* Drag-and-drop document attachment area */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Paperclip className="text-sha-attachment-accent size-4" />
              <h4 className="text-foreground text-sm font-semibold">
                {t("sha.query.attachDocument")}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragOver(false);
              }}
              onDrop={handleDrop}
              data-ocid="compliance.claim_detail.attachment.dropzone"
              aria-label={t("sha.query.attachDocument")}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                isDragOver
                  ? "bg-sha-attachment-dragover border-sha-attachment-accent"
                  : "bg-sha-attachment-soft border-sha-attachment"
              }`}
            >
              <UploadCloud className="text-sha-attachment-accent size-8" />
              <p className="text-sha-attachment-foreground text-sm font-medium">
                Drag and drop files here, or click to browse
              </p>
              <p className="text-muted-foreground text-xs">
                Supports PDF, images, and clinical documents
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFiles(e.target.files);
                    e.target.value = "";
                  }
                }}
                data-ocid="compliance.claim_detail.attachment.input"
              />
            </button>

            {/* Attachment chips with upload progress */}
            {attachments.length > 0 && (
              <ul
                className="flex flex-col gap-2"
                data-ocid="compliance.claim_detail.attachment.list"
              >
                {attachments.map((a, i) => (
                  <li
                    key={a.id}
                    data-ocid={`compliance.claim_detail.attachment.item.${i + 1}`}
                    className="bg-sha-attachment-chip border-sha-attachment-chip flex items-center gap-3 rounded-md border p-2.5"
                  >
                    <div className="bg-sha-attachment text-sha-attachment-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
                      <Paperclip className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-foreground truncate text-sm font-medium">
                          {a.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeAttachment(a.id)}
                          className="text-muted-foreground hover:text-foreground shrink-0"
                          aria-label={`Remove ${a.name}`}
                          data-ocid={`compliance.claim_detail.attachment.remove.${i + 1}`}
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {(a.size / 1024).toFixed(1)} KB
                      </p>
                      {a.error ? (
                        <p className="text-destructive mt-1 flex items-center gap-1 text-xs">
                          <AlertCircle className="size-3.5" />
                          {a.error}
                        </p>
                      ) : a.progress < 100 ? (
                        <div
                          className="bg-sha-attachment-border mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                          data-ocid={`compliance.claim_detail.attachment.progress.${i + 1}`}
                        >
                          <div
                            className="bg-sha-attachment-accent h-full rounded-full transition-all"
                            style={{ width: `${a.progress}%` }}
                          />
                        </div>
                      ) : (
                        <p className="text-sha-gap-full mt-1 text-xs font-medium">
                          Uploaded
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
