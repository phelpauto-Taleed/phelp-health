import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { useI18nStore } from "@/stores/i18n-store";
import {
  type ClaimBundlePreview,
  type ClaimSubmission,
  type ClaimSubmissionResult,
  type ClaimSubmissionStatus,
  type Result,
  asDoctorWorkspace,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileJson,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
/**
 * FhirSubmitPanel — FHIR R4 JSON preview + one-click claim submission.
 *
 * Renders the generated HL7 FHIR R4 bundle as syntax-highlighted JSON on a
 * dark mono surface, shows the digital-signature status (attending doctor +
 * billing supervisor), exposes a crimson gradient submit button with a
 * heartbeat ring, surfaces submission result feedback, and lists previously
 * submitted claims for the SOAP note with a resubmit path for rejected ones.
 *
 * Backend contract (DoctorWorkspaceActor):
 *   previewClaimBundle(soapNoteId) -> Result<ClaimBundlePreview>
 *   submitClaimBundle(submissionId) -> Result<ClaimSubmissionResult>
 *   getClaimSubmissionStatus(submissionId) -> ?ClaimSubmission
 *
 * Type shapes (per new-features.ts):
 *   ClaimBundlePreview = { submissionId, fhirBundleJson }
 *   ClaimSubmissionResult = { submission: ClaimSubmission }
 *   ClaimSubmission = { id, soapNoteId, claimReference, status,
 *     fhirBundleJson, submittedAt, hieResponse, createdAt, updatedAt }
 *   ClaimSubmissionStatus = 'draft'|'previewed'|'submitted'|'accepted'|'rejected'
 *   SignatureStatus derives from the isFullySigned prop (the preview no longer
 *   carries a signatureStatus field).
 *
 * Design tokens: --ws-fhir-panel (dark mono surface), FHIR syntax-highlight
 * token colors, --gradient-ws-submit + ws-submit-pulse heartbeat ring,
 * --sig-* signature badges. Bilingual EN/SW via useT() + useI18nStore for
 * keys not yet in the i18n dictionary.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export interface FhirSubmitPanelProps {
  /** SOAP note id the claim bundle is generated from. */
  soapNoteId: number;
  /**
   * Whether the SOAP note is fully signed (attending doctor + billing
   * supervisor). The backend enforces this; the UI mirrors it so the submit
   * button is disabled and a warning is shown when not fully signed.
   */
  isFullySigned: boolean;
  /** Optional callback fired after a successful submission. */
  onSubmissionComplete?: () => void;
}

/* ------------------------------------------------------------------ */
/* Bilingual strings for keys not yet in the i18n dictionary           */
/* ------------------------------------------------------------------ */

type L = "english" | "swahili";

const STR = {
  copy: { english: "Copy JSON", swahili: "Nakili JSON" },
  copied: {
    english: "FHIR bundle copied to clipboard",
    swahili: "Furushi la FHIR limenakiliwa",
  },
  submit: {
    english: "Submit Claim to SHA HIE",
    swahili: "Wasilisha Dai kwa SHA HIE",
  },
  submitting: { english: "Submitting…", swahili: "Inawasilisha…" },
  resubmit: { english: "Resubmit Claim", swahili: "Wasilisha Dai Tena" },
  blocked: {
    english:
      "Submission blocked — both signatures required before SHA transmission.",
    swahili:
      "Uwasilishaji umefungwa — saini zote mbili zinahitajika kabla ya kutuma kwa SHA.",
  },
  loading: {
    english: "Generating FHIR R4 bundle…",
    swahili: "Inatengeneza furushi la FHIR R4…",
  },
  loadError: {
    english: "Failed to generate FHIR bundle.",
    swahili: "Imeshindwa kutengeneza furushi la FHIR.",
  },
  submitError: {
    english: "Claim submission failed.",
    swahili: "Uwasilishaji wa dai umeshindwa.",
  },
  claimRef: { english: "Claim Reference", swahili: "Rejeleo la Dai" },
  submittedAt: { english: "Submitted At", swahili: "Imewasilishwa" },
  hieResponse: { english: "HIE Response", swahili: "Jibu la HIE" },
  auditTitle: {
    english: "Submitted Claims Audit",
    swahili: "Ukaguzi wa Madai Yaliyowasilishwa",
  },
  auditEmpty: {
    english: "No claims submitted for this SOAP note yet.",
    swahili: "Hakuna madai yaliyowasilishwa kwa SOAP hii bado.",
  },
  bundleSnapshot: {
    english: "FHIR Bundle Snapshot",
    swahili: "Picha ya Furushi la FHIR",
  },
  noBundle: {
    english: "Bundle snapshot unavailable",
    swahili: "Picha ya furushi haipatikani",
  },
  viewBundle: { english: "View bundle", swahili: "Tazama furushi" },
  hideBundle: { english: "Hide bundle", swahili: "Ficha furushi" },
  attending: { english: "Attending Doctor", swahili: "Daktari Mkuu" },
  supervisor: { english: "Billing Supervisor", swahili: "Msimamizi wa Bili" },
  signed: { english: "Signed", swahili: "Imesainiwa" },
  awaiting: { english: "Awaiting", swahili: "Inasubiri" },
} as const;

function str(key: keyof typeof STR, locale: L): string {
  return STR[key][locale];
}

/* ------------------------------------------------------------------ */
/* Status label map (uses i18n where keys exist, bilingual fallback)  */
/* ------------------------------------------------------------------ */

const STATUS_LABEL_KEY: Partial<Record<ClaimSubmissionStatus, TranslationKey>> =
  {
    // No i18n keys exist yet for claim-submission statuses; the bilingual
    // `dict` fallback below handles all labels until keys are added.
  };

function statusLabel(
  status: ClaimSubmissionStatus,
  t: (k: TranslationKey) => string,
  locale: L,
): string {
  const dict: Record<
    ClaimSubmissionStatus,
    { english: string; swahili: string }
  > = {
    draft: { english: "Draft", swahili: "Rasimu" },
    previewed: { english: "Previewed", swahili: "Imekaguliwa" },
    submitted: { english: "Submitted", swahili: "Imewasilishwa" },
    accepted: { english: "Accepted", swahili: "Imekubaliwa" },
    rejected: { english: "Rejected", swahili: "Imekataliwa" },
  };
  const key = STATUS_LABEL_KEY[status];
  if (key) {
    try {
      return t(key);
    } catch {
      /* fall through */
    }
  }
  return dict[status][locale];
}

function statusBadgeClass(status: ClaimSubmissionStatus): string {
  switch (status) {
    case "accepted":
      return "bg-ws-submit-success";
    case "rejected":
      return "bg-destructive text-destructive-foreground";
    case "submitted":
      return "bg-warning text-warning-foreground";
    case "previewed":
      return "bg-info text-info-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

/* ------------------------------------------------------------------ */
/* FHIR JSON syntax highlighter                                        */
/* ------------------------------------------------------------------ */

/** Escape HTML special characters in a JSON token value. */
function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Render a JSON string as syntax-highlighted HTML using the --ws-fhir-*
 * token color classes. Keys are crimson, strings green, numbers amber,
 * booleans blue, nulls muted. Pretty-printed with 2-space indent.
 */
function highlightJson(jsonString: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return esc(jsonString);
  }
  const pretty = JSON.stringify(parsed, null, 2);
  // Tokenize the pretty-printed JSON. We use a single regex pass that
  // matches strings (which may be keys when followed by a colon), numbers,
  // booleans, and null, leaving punctuation/whitespace untouched.
  return pretty.replace(
    /("(?:\\.|[^"\\])*")(\s*:)?|(\b-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\btrue\b|\bfalse\b)|(\bnull\b)/g,
    (match, str, colon, num, bool, nul) => {
      if (str !== undefined) {
        if (colon !== undefined) {
          return `<span class="text-ws-fhir-key">${esc(str)}</span>${colon}`;
        }
        return `<span class="text-ws-fhir-string">${esc(str)}</span>`;
      }
      if (num !== undefined)
        return `<span class="text-ws-fhir-number">${esc(num)}</span>`;
      if (bool !== undefined)
        return `<span class="text-ws-fhir-bool">${esc(bool)}</span>`;
      if (nul !== undefined)
        return `<span class="text-ws-fhir-null">${esc(nul)}</span>`;
      return esc(match);
    },
  );
}

/* ------------------------------------------------------------------ */
/* Timestamp formatter                                                 */
/* ------------------------------------------------------------------ */

function formatTimestamp(ms: number | null, locale: L): string {
  if (!ms || ms <= 0) return "—";
  try {
    return new Date(ms).toLocaleString(
      locale === "swahili" ? "sw-KE" : "en-GB",
      {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      },
    );
  } catch {
    return new Date(ms).toISOString();
  }
}

/* ------------------------------------------------------------------ */
/* Query keys                                                          */
/* ------------------------------------------------------------------ */

const PREVIEW_KEY = (soapNoteId: number) =>
  ["doctor-workspace", "fhir-preview", soapNoteId] as const;
const SUBMISSION_KEY = (submissionId: number) =>
  ["doctor-workspace", "claim-submission", submissionId] as const;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function FhirSubmitPanel({
  soapNoteId,
  isFullySigned,
  onSubmissionComplete,
}: FhirSubmitPanelProps) {
  const t = useT();
  const locale = useI18nStore((s) => s.locale) as L;
  const { actor } = useBackend();
  const qc = useQueryClient();

  const [copied, setCopied] = useState(false);
  const [expandedSnapshots, setExpandedSnapshots] = useState<Set<number>>(
    new Set(),
  );
  const [lastResult, setLastResult] = useState<ClaimSubmissionResult | null>(
    null,
  );

  /* ---------------- Preview query ---------------- */
  const previewQuery = useQuery<ClaimBundlePreview, Error>({
    queryKey: PREVIEW_KEY(soapNoteId),
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res: Result<ClaimBundlePreview> =
        await asDoctorWorkspace(actor).previewClaimBundle(soapNoteId);
      if (!res.ok) throw new Error(res.error);
      return res.value;
    },
    enabled: !!actor && soapNoteId > 0,
    refetchOnWindowFocus: false,
  });

  const preview = previewQuery.data ?? null;
  const submissionId = preview?.submissionId ?? 0;

  /* ---------------- Submission status query (polls while submitting) -- */
  const statusQuery = useQuery<ClaimSubmission | null, Error>({
    queryKey: SUBMISSION_KEY(submissionId),
    queryFn: async () => {
      if (!actor || submissionId <= 0) return null;
      return asDoctorWorkspace(actor).getClaimSubmissionStatus(submissionId);
    },
    enabled: !!actor && submissionId > 0,
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      return s === "submitted" ? 4_000 : false;
    },
    refetchOnWindowFocus: false,
  });

  /* ---------------- Submit mutation ---------------- */
  const submitMutation = useMutation<ClaimSubmissionResult, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      if (submissionId <= 0) throw new Error("No submission id from preview");
      const res: Result<ClaimSubmissionResult> =
        await asDoctorWorkspace(actor).submitClaimBundle(submissionId);
      if (!res.ok) throw new Error(res.error);
      return res.value;
    },
    onSuccess: (result) => {
      setLastResult(result);
      void qc.invalidateQueries({ queryKey: SUBMISSION_KEY(submissionId) });
      void qc.invalidateQueries({ queryKey: PREVIEW_KEY(soapNoteId) });
      onSubmissionComplete?.();
      const accepted = result.submission.status === "accepted";
      if (accepted) {
        toast.success(
          locale === "swahili"
            ? "Dai limekubaliwa na SHA"
            : "Claim accepted by SHA",
        );
      } else if (result.submission.status === "rejected") {
        toast.error(
          locale === "swahili"
            ? "Dai limekataliwa na SHA"
            : "Claim rejected by SHA",
        );
      }
    },
    onError: (err) => {
      toast.error(str("submitError", locale), { description: err.message });
    },
  });

  /* ---------------- Copy to clipboard ---------------- */
  async function handleCopy() {
    if (!preview?.fhirBundleJson) return;
    try {
      await navigator.clipboard.writeText(preview.fhirBundleJson);
      setCopied(true);
      toast.success(str("copied", locale));
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      toast.error(
        locale === "swahili" ? "Imeshindwa kunakili" : "Failed to copy",
      );
    }
  }

  /* ---------------- Submit handler ---------------- */
  function handleSubmit() {
    if (!isFullySigned || submissionId <= 0 || submitMutation.isPending) return;
    submitMutation.mutate();
  }

  /* ---------------- Resubmit handler ---------------- */
  function handleResubmit() {
    if (submissionId <= 0 || submitMutation.isPending) return;
    submitMutation.mutate();
  }

  /* ---------------- Snapshot toggle ---------------- */
  function toggleSnapshot(id: number) {
    setExpandedSnapshots((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /* ---------------- Reset last result when soapNoteId changes -------- */
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional reset on soapNoteId change
  useEffect(() => {
    setLastResult(null);
    setExpandedSnapshots(new Set());
  }, [soapNoteId]);

  /* ---------------- Derived highlight HTML ---------------- */
  const highlightedHtml = useMemo(() => {
    if (!preview?.fhirBundleJson) return "";
    return highlightJson(preview.fhirBundleJson);
  }, [preview?.fhirBundleJson]);

  const isLoading = previewQuery.isLoading;
  const loadError = previewQuery.error;
  const canSubmit =
    isFullySigned && submissionId > 0 && !submitMutation.isPending;
  const currentStatus: ClaimSubmissionStatus | null =
    lastResult?.submission.status ?? statusQuery.data?.status ?? null;

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  return (
    <section
      data-ocid="fhir-submit-panel"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6"
      aria-labelledby="fhir-submit-panel-title"
    >
      {/* Header */}
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <FileJson className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2
            id="fhir-submit-panel-title"
            className="font-display text-lg font-semibold text-foreground"
          >
            {t("doctor.workspace.fhirPreview.title")}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("doctor.workspace.fhirPreview.description")}
        </p>
      </header>

      {/* Signature status indicator (derives from isFullySigned prop) */}
      <SignatureStatus fullySigned={isFullySigned} locale={locale} t={t} />

      {/* FHIR JSON preview panel */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {t("doctor.workspace.fhirPreview.resourceCount")}:
            </span>
          </div>
          <button
            type="button"
            data-ocid="fhir-submit-panel.copy-button"
            onClick={handleCopy}
            disabled={!preview?.fhirBundleJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={str("copy", locale)}
          >
            <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
            {copied
              ? locale === "swahili"
                ? "Imenakiliwa"
                : "Copied"
              : str("copy", locale)}
          </button>
        </div>

        <section
          data-ocid="fhir-submit-panel.bundle-preview"
          className="bg-ws-fhir-panel ws-fhir-line-enter max-h-[28rem] overflow-auto rounded-lg p-4 text-xs leading-relaxed sm:text-sm"
          aria-label={t("doctor.workspace.fhirPreview.title")}
        >
          {isLoading ? (
            <div
              data-ocid="fhir-submit-panel.loading-state"
              className="flex items-center gap-2 py-8 text-ws-fhir-panel-foreground"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{str("loading", locale)}</span>
            </div>
          ) : loadError ? (
            <div
              data-ocid="fhir-submit-panel.error-state"
              className="flex items-center gap-2 py-8 text-ws-fhir-panel-foreground"
            >
              <XCircle
                className="h-4 w-4 text-destructive"
                aria-hidden="true"
              />
              <span>{str("loadError", locale)}</span>
            </div>
          ) : !preview?.fhirBundleJson ? (
            <div className="py-8 text-ws-fhir-panel-foreground opacity-70">
              {locale === "swahili"
                ? "Hakuna furushi la FHIR linalopatikana."
                : "No FHIR bundle available."}
            </div>
          ) : (
            <pre
              className="whitespace-pre font-mono"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: intentional JSON syntax highlighting with escaped content
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />
          )}
        </section>
      </div>

      {/* Submit button + submission feedback */}
      <div className="flex flex-col gap-3">
        {isFullySigned ? (
          <button
            type="button"
            data-ocid="fhir-submit-panel.submit-button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="bg-ws-submit ws-submit-heartbeat inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold shadow-sm transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start"
            aria-label={str("submit", locale)}
          >
            {submitMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {str("submitting", locale)}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                {str("submit", locale)}
              </>
            )}
          </button>
        ) : (
          <div
            data-ocid="fhir-submit-panel.blocked-state"
            className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground"
            role="alert"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <span>{str("blocked", locale)}</span>
          </div>
        )}

        {/* Submission result feedback */}
        {lastResult && (
          <SubmissionFeedback result={lastResult} locale={locale} t={t} />
        )}

        {/* Live status from polling (when no local result yet) */}
        {!lastResult && currentStatus && (
          <div
            data-ocid="fhir-submit-panel.submission-status"
            className="flex items-center gap-2 text-sm"
          >
            <span className="text-muted-foreground">
              {t("doctor.workspace.fhirPreview.signatureStatus")}:
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(currentStatus)}`}
            >
              {statusLabel(currentStatus, t, locale)}
            </span>
          </div>
        )}
      </div>

      {/* Submitted claims audit */}
      <SubmittedClaimsAudit
        soapNoteId={soapNoteId}
        submissionId={submissionId}
        statusQuery={statusQuery}
        expandedSnapshots={expandedSnapshots}
        onToggleSnapshot={toggleSnapshot}
        onResubmit={handleResubmit}
        resubmitPending={submitMutation.isPending}
        canResubmit={isFullySigned && submissionId > 0}
        locale={locale}
        t={t}
      />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Signature status sub-component                                      */
/* ------------------------------------------------------------------ */

interface SignatureStatusProps {
  fullySigned: boolean;
  locale: L;
  t: (k: TranslationKey) => string;
}

function SignatureStatus({ fullySigned, locale, t }: SignatureStatusProps) {
  // The SOAP note signature roles are attending + billing supervisor per
  // SignatureRole. We surface both required signer slots and mark them
  // signed/awaiting based on the fullySigned prop (the preview no longer
  // carries a signatureStatus field, so the parent's isFullySigned flag is
  // the authoritative source).
  return (
    <div
      data-ocid="fhir-submit-panel.signature-status"
      className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3"
      aria-label={t("doctor.workspace.fhirPreview.signatureStatus")}
    >
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
        {t("doctor.workspace.fhirPreview.signatureStatus")}
      </div>
      <div className="flex flex-wrap gap-2">
        <SignerBadge
          label={str("attending", locale)}
          signed={fullySigned}
          roleClass="bg-ws-sig-role-doctor"
          locale={locale}
        />
        <SignerBadge
          label={str("supervisor", locale)}
          signed={fullySigned}
          roleClass="bg-ws-sig-role-supervisor"
          locale={locale}
        />
      </div>
      {fullySigned ? (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("doctor.workspace.fhirPreview.fullySigned")}
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-xs text-warning">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {t("doctor.workspace.fhirPreview.pendingSignatures")}
        </p>
      )}
    </div>
  );
}

interface SignerBadgeProps {
  label: string;
  signed: boolean;
  roleClass: string;
  locale: L;
}

function SignerBadge({ label, signed, roleClass, locale }: SignerBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        signed ? roleClass : "bg-muted text-muted-foreground"
      }`}
    >
      {signed ? (
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{label}</span>
      <span className="opacity-80">
        {signed ? str("signed", locale) : str("awaiting", locale)}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Submission feedback sub-component                                   */
/* ------------------------------------------------------------------ */

interface SubmissionFeedbackProps {
  result: ClaimSubmissionResult;
  locale: L;
  t: (k: TranslationKey) => string;
}

function SubmissionFeedback({ result, locale, t }: SubmissionFeedbackProps) {
  const submission = result.submission;
  const accepted = submission.status === "accepted";
  return (
    <output
      data-ocid="fhir-submit-panel.success-state"
      className={`flex flex-col gap-2 rounded-lg border p-3 text-sm ${
        accepted
          ? "border-success/40 bg-success/10 text-success-foreground"
          : "border-destructive/40 bg-destructive/10 text-destructive-foreground"
      }`}
    >
      <div className="flex items-center gap-2 font-medium">
        {accepted ? (
          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
        ) : (
          <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
        )}
        <span className={accepted ? "text-success" : "text-destructive"}>
          {statusLabel(submission.status, t, locale)}
        </span>
      </div>
      {submission.claimReference && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium">{str("claimRef", locale)}:</span>{" "}
          {submission.claimReference}
        </p>
      )}
      {submission.hieResponse && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium">{str("hieResponse", locale)}:</span>{" "}
          {submission.hieResponse}
        </p>
      )}
    </output>
  );
}

/* ------------------------------------------------------------------ */
/* Submitted claims audit sub-component                                */
/* ------------------------------------------------------------------ */

interface SubmittedClaimsAuditProps {
  soapNoteId: number;
  submissionId: number;
  statusQuery: ReturnType<typeof useQuery<ClaimSubmission | null, Error>>;
  expandedSnapshots: Set<number>;
  onToggleSnapshot: (id: number) => void;
  onResubmit: () => void;
  resubmitPending: boolean;
  canResubmit: boolean;
  locale: L;
  t: (k: TranslationKey) => string;
}

function SubmittedClaimsAudit({
  soapNoteId,
  submissionId,
  statusQuery,
  expandedSnapshots,
  onToggleSnapshot,
  onResubmit,
  resubmitPending,
  canResubmit,
  locale,
  t,
}: SubmittedClaimsAuditProps) {
  // The audit list is the current submission record (if any) for this SOAP
  // note. A full historical list would come from a listClaimSubmissions
  // backend method; until that lands we surface the live submission status
  // as the audit row, with resubmit enabled when the status is rejected.
  const submission = statusQuery.data ?? null;
  const hasSubmission = submission !== null && submissionId > 0;
  const isRejected = submission?.status === "rejected";

  return (
    <div
      data-ocid="fhir-submit-panel.audit"
      className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3"
      aria-label={str("auditTitle", locale)}
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <FileJson className="h-4 w-4 text-primary" aria-hidden="true" />
        {str("auditTitle", locale)}
      </h3>

      {!hasSubmission ? (
        <p
          data-ocid="fhir-submit-panel.audit-empty-state"
          className="text-sm text-muted-foreground"
        >
          {str("auditEmpty", locale)}
        </p>
      ) : (
        <ul
          data-ocid="fhir-submit-panel.audit-list"
          className="flex flex-col gap-2"
        >
          <li
            data-ocid="fhir-submit-panel.audit-item.1"
            className="flex flex-col gap-2 rounded-md border border-border bg-card p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                    submission!.status,
                  )}`}
                >
                  {statusLabel(submission!.status, t, locale)}
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  #{submissionId}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {formatTimestamp(submission!.submittedAt, locale)}
                </span>
                {isRejected && (
                  <button
                    type="button"
                    data-ocid="fhir-submit-panel.resubmit-button.1"
                    onClick={onResubmit}
                    disabled={!canResubmit || resubmitPending}
                    className="inline-flex items-center gap-1.5 rounded-md border border-primary bg-primary-foreground px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={str("resubmit", locale)}
                  >
                    {resubmitPending ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {str("resubmit", locale)}
                  </button>
                )}
              </div>
            </div>

            {submission!.claimReference && (
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">{str("claimRef", locale)}:</span>{" "}
                {submission!.claimReference}
              </p>
            )}
            {submission!.hieResponse && (
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">
                  {str("hieResponse", locale)}:
                </span>{" "}
                {submission!.hieResponse}
              </p>
            )}

            {/* Bundle snapshot toggle */}
            {submission!.fhirBundleJson ? (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  data-ocid="fhir-submit-panel.audit-toggle.1"
                  onClick={() => onToggleSnapshot(submissionId)}
                  className="inline-flex w-fit items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={expandedSnapshots.has(submissionId)}
                >
                  {expandedSnapshots.has(submissionId)
                    ? str("hideBundle", locale)
                    : str("viewBundle", locale)}
                </button>
                {expandedSnapshots.has(submissionId) && (
                  <pre
                    data-ocid="fhir-submit-panel.audit-bundle.1"
                    className="bg-ws-fhir-panel max-h-64 overflow-auto rounded-md p-3 text-xs"
                    aria-label={str("bundleSnapshot", locale)}
                  >
                    <code
                      className="font-mono"
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: intentional JSON syntax highlighting with escaped content
                      dangerouslySetInnerHTML={{
                        __html: highlightJson(submission!.fhirBundleJson),
                      }}
                    />
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {str("noBundle", locale)}
              </p>
            )}
          </li>
        </ul>
      )}

      {/* soapNoteId is referenced for future multi-submission expansion */}
      <span className="sr-only">{`SOAP note ${soapNoteId}`}</span>
    </div>
  );
}

export default FhirSubmitPanel;
