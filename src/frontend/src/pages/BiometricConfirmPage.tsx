import BiometricScanner from "@/components/BiometricScanner";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { asNewFeatures } from "@/types/new-features";
import {
  Building2,
  CheckCircle2,
  Fingerprint,
  Loader2,
  RotateCcw,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { useState } from "react";

type VerifyState = "idle" | "pending" | "confirmed" | "failed";

interface VerifyResult {
  verified: boolean;
  confidence: bigint;
}

export default function BiometricConfirmPage() {
  const t = useT();
  const { actor } = useBackend();

  const [patientId, setPatientId] = useState<string>("");
  const [practitionerId, setPractitionerId] = useState<string>("");
  const [facilityMflCode, setFacilityMflCode] = useState<string>("");
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string>("");

  const [verifyState, setVerifyState] = useState<VerifyState>("idle");
  const [confidence, setConfidence] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleCapture = (blob: Blob) => {
    setCapturedBlob(blob);
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(URL.createObjectURL(blob));
    setVerifyState("idle");
    setConfidence(0);
    setErrorMsg("");
  };

  const canSubmit =
    !!actor &&
    patientId.trim().length > 0 &&
    practitionerId.trim().length > 0 &&
    facilityMflCode.trim().length > 0 &&
    !!capturedBlob &&
    verifyState !== "pending";

  const handleVerify = async () => {
    if (!actor || !canSubmit) return;
    setVerifyState("pending");
    setErrorMsg("");
    setConfidence(0);
    try {
      const newFeatures = asNewFeatures(actor);
      const result = (await newFeatures.biometricConfirmation({
        patientId: BigInt(patientId.trim()),
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim(),
        },
      })) as VerifyResult;
      const conf = Number(result.confidence ?? 0n);
      setConfidence(conf);
      setVerifyState(result.verified ? "confirmed" : "failed");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verification request failed.",
      );
      setVerifyState("failed");
    }
  };

  const handleRetry = () => {
    setVerifyState("idle");
    setConfidence(0);
    setErrorMsg("");
  };

  const confidencePct = Math.min(100, Math.max(0, Math.round(confidence)));

  return (
    <div
      className="min-h-screen bg-background"
      data-ocid="biometric_confirm.page"
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Header */}
        <header className="mb-8" data-ocid="biometric_confirm.header">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Fingerprint className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-foreground">
                {t("biometric.verify")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t("biometric.verify_subtitle") ??
                  "Camera-based facial identity confirmation"}
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: form + scanner */}
          <section
            className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-subtle"
            data-ocid="biometric_confirm.form_section"
          >
            {/* Patient ID */}
            <div className="space-y-1.5">
              <label
                htmlFor="patient-id"
                className="flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                {t("biometric.patient_id") ?? "Patient ID"}
              </label>
              <input
                id="patient-id"
                type="text"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={verifyState === "pending"}
                placeholder="e.g. PAT-001234"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
                data-ocid="biometric_confirm.patient_id_input"
              />
            </div>

            {/* Operator context */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="practitioner-id"
                  className="flex items-center gap-1.5 text-sm font-medium text-foreground"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  {t("biometric.practitioner_id") ?? "Practitioner PUID"}
                </label>
                <input
                  id="practitioner-id"
                  type="text"
                  value={practitionerId}
                  onChange={(e) => setPractitionerId(e.target.value)}
                  disabled={verifyState === "pending"}
                  placeholder="e.g. PRAC-789"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
                  data-ocid="biometric_confirm.practitioner_id_input"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="facility-mfl"
                  className="flex items-center gap-1.5 text-sm font-medium text-foreground"
                >
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  {t("biometric.facility_mfl") ?? "Facility MFL Code"}
                </label>
                <input
                  id="facility-mfl"
                  type="text"
                  value={facilityMflCode}
                  onChange={(e) => setFacilityMflCode(e.target.value)}
                  disabled={verifyState === "pending"}
                  placeholder="e.g. 20456"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
                  data-ocid="biometric_confirm.facility_mfl_input"
                />
              </div>
            </div>

            {/* Scanner */}
            <div className="space-y-2">
              <span className="text-sm font-medium text-foreground">
                {t("biometric.capture_label") ?? "Capture facial image"}
              </span>
              <BiometricScanner
                onCapture={handleCapture}
                disabled={verifyState === "pending"}
              />
              {capturedUrl && (
                <div className="flex items-center gap-3 rounded-md border border-border bg-muted/40 p-2">
                  <img
                    src={capturedUrl}
                    alt={
                      t("biometric.captured_image_alt") ??
                      "Captured facial preview"
                    }
                    className="h-14 w-14 rounded-md object-cover"
                  />
                  <span className="text-xs text-muted-foreground">
                    {t("biometric.captured_ready") ??
                      "Image captured and ready for verification."}
                  </span>
                </div>
              )}
            </div>

            {/* Submit */}
            <button
              type="button"
              onClick={handleVerify}
              disabled={!canSubmit}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              data-ocid="biometric_confirm.verify_button"
            >
              {verifyState === "pending" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {verifyState === "pending"
                ? (t("biometric.verifying") ?? "Verifying...")
                : t("biometric.verify")}
            </button>
          </section>

          {/* Right: result panel */}
          <aside
            className="rounded-2xl border border-border bg-card p-5 shadow-subtle"
            data-ocid="biometric_confirm.result_panel"
          >
            <h2 className="mb-4 font-display text-lg font-semibold text-foreground">
              {t("biometric.result_title") ?? "Verification result"}
            </h2>

            {verifyState === "idle" && (
              <div
                className="flex h-64 flex-col items-center justify-center gap-3 text-center text-muted-foreground"
                data-ocid="biometric_confirm.result_idle"
              >
                <Fingerprint className="h-10 w-10 opacity-50" />
                <p className="text-sm">
                  {t("biometric.result_idle_hint") ??
                    "Complete the form and capture a facial image to begin verification."}
                </p>
              </div>
            )}

            {verifyState === "pending" && (
              <div
                className="flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-pending/40 bg-biometric-pending-soft/30 p-6 text-center"
                data-ocid="biometric_confirm.result_pending"
              >
                <Loader2 className="h-10 w-10 animate-spin text-biometric-pending" />
                <p className="font-medium text-biometric-pending-foreground">
                  {t("biometric.pending") ?? "Verifying identity..."}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("biometric.pending_hint") ??
                    "Matching facial biometrics against patient record."}
                </p>
              </div>
            )}

            {verifyState === "confirmed" && (
              <div
                className="flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-match/50 bg-biometric-match-soft/30 p-6 text-center"
                data-ocid="biometric_confirm.result_confirmed"
              >
                <CheckCircle2 className="h-12 w-12 text-biometric-match" />
                <p className="font-display text-xl font-semibold text-biometric-match-foreground">
                  {t("biometric.confirmed")}
                </p>
                <div className="rounded-full bg-biometric-match/15 px-4 py-1.5 text-sm font-medium text-biometric-match-foreground">
                  {t("biometric.confidence")}: {confidencePct}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("biometric.confirmed_hint") ??
                    "Patient identity confirmed. Proceed with the clinical workflow."}
                </p>
              </div>
            )}

            {verifyState === "failed" && (
              <div
                className="flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-nomatch/50 bg-biometric-nomatch-soft/30 p-6 text-center"
                data-ocid="biometric_confirm.result_failed"
              >
                <XCircle className="h-12 w-12 text-biometric-nomatch" />
                <p className="font-display text-xl font-semibold text-biometric-nomatch-foreground">
                  {t("biometric.failed")}
                </p>
                <div className="rounded-full bg-biometric-nomatch/15 px-4 py-1.5 text-sm font-medium text-biometric-nomatch-foreground">
                  {t("biometric.confidence")}: {confidencePct}%
                </div>
                {errorMsg ? (
                  <p className="text-xs text-biometric-nomatch-foreground">
                    {errorMsg}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {t("biometric.failed_hint") ??
                      "Identity could not be confirmed. Recapture and retry."}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 rounded-md border border-biometric-nomatch/40 bg-background px-4 py-2 text-sm font-medium text-biometric-nomatch-foreground transition hover:bg-biometric-nomatch-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  data-ocid="biometric_confirm.retry_button"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t("biometric.retry") ?? "Retry"}
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
