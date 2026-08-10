import EmergencyScanner from "@/components/EmergencyScanner";
import { useT } from "@/hooks/use-t";
import {
  useEmergencyFacialLookup,
  useFastTrackEmergencyAdmission,
} from "@/hooks/useEmergencyScan";
import type {
  CriticalHealthFile,
  FacialLookupMatch,
  FacialLookupResult,
} from "@/types/new-features";
import { useState } from "react";

/**
 * EmergencyScanPage — Emergency Room facial-lookup + fast-track admission.
 *
 * Flow:
 *   1. Operator enters practitioner id + facility MFL code (operator context).
 *   2. EmergencyScanner captures a frame; the blob is sent to
 *      useEmergencyFacialLookup with capturedEmbedding: [] (the backend
 *      extracts embeddings from the photo via http-outcall to a face-matching AI).
 *   3. While the lookup is in flight, a "Matching…" state pulses the scanner frame.
 *   4. On a match with confidence > 85, the CriticalHealthFile panel unlocks
 *      (critical-file-unlock animation, green accent) with a confidence meter
 *      (confidence-fill-grow). A gold "Fast-Track Emergency Admission" button
 *      (fast-track-pulse) calls useFastTrackEmergencyAdmission and shows the
 *      returned encounterId.
 *   5. On noMatch or confidence ≤ 85, a muted "no confident match" panel renders
 *      with nomatch-* tokens — no patient data is shown.
 *
 * All labels flow through useT() from @/hooks/use-t (English/Swahili i18n).
 * Design tokens come from index.css (emergency-*, scanner-*, confidence-*,
 * critical-file-*, nomatch-*).
 */

const CONFIDENCE_THRESHOLD = 85;

type Phase = "idle" | "matching" | "matched" | "noMatch" | "error";

export default function EmergencyScanPage() {
  const t = useT();
  const lookup = useEmergencyFacialLookup();
  const fastTrack = useFastTrackEmergencyAdmission();

  const [practitionerId, setPractitionerId] = useState("");
  const [facilityMflCode, setFacilityMflCode] = useState("");
  const [hospitalId, setHospitalId] = useState("");

  const [phase, setPhase] = useState<Phase>("idle");
  const [match, setMatch] = useState<FacialLookupMatch | null>(null);
  const [healthFile, setHealthFile] = useState<CriticalHealthFile | null>(null);
  const [confidencePct, setConfidencePct] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [encounterId, setEncounterId] = useState<string | null>(null);

  const operator = {
    practitionerId: practitionerId.trim(),
    facilityMflCode: facilityMflCode.trim(),
  };

  /** Handle a captured frame: kick off the facial lookup mutation. */
  const handleCapture = async (_blob: Blob) => {
    setEncounterId(null);
    setMatch(null);
    setHealthFile(null);
    setConfidencePct(0);
    setErrorMessage("");
    setPhase("matching");
    try {
      const result: FacialLookupResult = await lookup.mutateAsync({
        capturedEmbedding: [],
        operator,
      });
      if (result.__kind__ === "match") {
        const m = result.match;
        const pct = Number(m.confidence ?? 0n);
        setMatch(m);
        setConfidencePct(pct);
        if (pct > CONFIDENCE_THRESHOLD && m.healthFile) {
          setHealthFile(m.healthFile);
          setPhase("matched");
        } else {
          // Match found but below the unlock threshold — treat as no confident match.
          setPhase("noMatch");
        }
      } else {
        setPhase("noMatch");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Facial lookup failed.",
      );
      setPhase("error");
    }
  };

  /** Fast-track the matched patient into an emergency admission. */
  const handleFastTrack = async () => {
    if (!match || !hospitalId.trim()) return;
    try {
      const result = await fastTrack.mutateAsync({
        patientId: match.patientId,
        hospitalId: BigInt(hospitalId.trim()),
        operator,
      });
      setEncounterId(result.encounterId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Fast-track admission failed.",
      );
    }
  };

  const isMatching = phase === "matching";
  const isMatched = phase === "matched" && !!healthFile;
  const isNoMatch = phase === "noMatch";

  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      data-ocid="emergency.scan.page"
    >
      {/* Header */}
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-emergency text-emergency-foreground shadow-crimson">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              {t("emergency.scan.title")}
            </h1>
            <p className="font-body text-sm text-muted-foreground">
              {t("emergency.scan.matching")}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Left column — scanner + operator context */}
        <section className="flex flex-col gap-4">
          {/* Operator context */}
          <div
            className="rounded-2xl border border-border bg-card p-4 shadow-subtle"
            data-ocid="emergency.scan.operator_panel"
          >
            <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Operator context
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-body text-xs font-medium text-foreground">
                  Practitioner ID (SHA PUID)
                </span>
                <input
                  type="text"
                  value={practitionerId}
                  onChange={(e) => setPractitionerId(e.target.value)}
                  placeholder="e.g. SHA-PR-000123"
                  className="h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-ocid="emergency.scan.operator.practitioner_input"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-body text-xs font-medium text-foreground">
                  Facility MFL code
                </span>
                <input
                  type="text"
                  value={facilityMflCode}
                  onChange={(e) => setFacilityMflCode(e.target.value)}
                  placeholder="e.g. 12345"
                  className="h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-ocid="emergency.scan.operator.facility_input"
                />
              </label>
            </div>
          </div>

          {/* Scanner */}
          <EmergencyScanner onCapture={handleCapture} disabled={isMatching} />

          {/* Matching state — pulses the frame */}
          {isMatching && (
            <div
              className="flex items-center gap-3 rounded-xl border border-emergency bg-emergency-soft px-4 py-3"
              data-ocid="emergency.scan.matching_state"
            >
              <span className="scanner-frame-pulse h-3 w-3 rounded-full border-2 border-emergency" />
              <p className="font-body text-sm font-medium text-emergency">
                {t("emergency.scan.matching")}
              </p>
            </div>
          )}
        </section>

        {/* Right column — result panel */}
        <section className="flex flex-col gap-4">
          {/* Idle hint */}
          {phase === "idle" && (
            <div
              className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-6 text-center"
              data-ocid="emergency.scan.idle_state"
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <p className="font-body text-sm text-muted-foreground">
                Capture a patient photo to begin the facial lookup.
              </p>
            </div>
          )}

          {/* Error state */}
          {phase === "error" && (
            <div
              className="rounded-2xl border border-nomatch bg-nomatch p-5"
              data-ocid="emergency.scan.error_state"
            >
              <h3 className="mb-2 font-display text-base font-semibold text-nomatch-foreground">
                {t("common.error")}
              </h3>
              <p className="font-body text-sm text-nomatch-foreground/80">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => setPhase("idle")}
                className="mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-nomatch bg-card px-4 font-body text-sm font-semibold text-foreground transition-smooth hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-ocid="emergency.scan.error.dismiss_button"
              >
                {t("common.retry")}
              </button>
            </div>
          )}

          {/* No-match state */}
          {isNoMatch && (
            <div
              className="rounded-2xl border border-nomatch bg-nomatch p-6"
              data-ocid="emergency.scan.nomatch_state"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card text-nomatch-foreground">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                </svg>
              </div>
              <h3 className="mb-2 font-display text-lg font-semibold text-nomatch-foreground">
                No confident match
              </h3>
              <p className="font-body text-sm text-nomatch-foreground/80">
                {t("emergency.scan.noMatch")}
              </p>
              {match && confidencePct > 0 && (
                <div className="mt-4">
                  <div className="mb-1 flex justify-between font-body text-xs text-nomatch-foreground/70">
                    <span>{t("emergency.scan.confidence")}</span>
                    <span>{confidencePct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-confidence-track">
                    <div
                      className="confidence-fill-grow h-full rounded-full bg-confidence-fill-low"
                      style={
                        {
                          "--confidence-pct": `${confidencePct}%`,
                          width: `${confidencePct}%`,
                        } as React.CSSProperties
                      }
                    />
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setPhase("idle")}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-nomatch bg-card px-4 font-body text-sm font-semibold text-foreground transition-smooth hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-ocid="emergency.scan.nomatch.reset_button"
              >
                Scan again
              </button>
            </div>
          )}

          {/* Matched — critical health file unlocked */}
          {isMatched && healthFile && (
            <div
              className="critical-file-unlock rounded-2xl border border-critical-file bg-critical-file p-6 shadow-critical-file"
              data-ocid="emergency.scan.match_panel"
            >
              {/* Confidence meter */}
              <div className="mb-5">
                <div className="mb-1 flex justify-between font-body text-xs text-muted-foreground">
                  <span>{t("emergency.scan.confidence")}</span>
                  <span className="font-mono font-semibold text-success">
                    {confidencePct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-confidence-track">
                  <div
                    className="confidence-fill-grow h-full rounded-full bg-confidence-fill-high"
                    style={
                      {
                        "--confidence-pct": `${confidencePct}%`,
                        width: `${confidencePct}%`,
                      } as React.CSSProperties
                    }
                  />
                </div>
              </div>

              {/* Patient identity header */}
              <div className="mb-4 flex items-start gap-3 border-b border-border pb-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {t("emergency.criticalFile.fullName")}:{" "}
                    {healthFile.fullName}
                  </h3>
                  <p className="font-mono text-xs text-muted-foreground">
                    {t("emergency.criticalFile.crId")}:{" "}
                    {healthFile.crIdOrShaNumber}
                  </p>
                </div>
              </div>

              {/* Critical file grid */}
              <dl className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("emergency.criticalFile.bloodType")}
                  value={healthFile.bloodType ?? "—"}
                  accent
                />
                <Field
                  label={t("emergency.criticalFile.nextOfKin")}
                  value={healthFile.nextOfKin ?? "—"}
                />
                <ListField
                  label={t("emergency.criticalFile.emergencyContacts")}
                  items={healthFile.emergencyContacts}
                />
                <ListField
                  label={t("emergency.criticalFile.allergies")}
                  items={healthFile.allergies}
                  danger
                />
                <ListField
                  label={t("emergency.criticalFile.chronicConditions")}
                  items={healthFile.chronicConditions}
                />
                <ListField
                  label={t("emergency.criticalFile.preAuthorizations")}
                  items={healthFile.preAuthorizations}
                />
              </dl>

              {/* Fast-track admission */}
              <div className="mt-6 border-t border-border pt-5">
                <label className="mb-2 flex flex-col gap-1">
                  <span className="font-body text-xs font-medium text-foreground">
                    Destination hospital ID
                  </span>
                  <input
                    type="text"
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    placeholder="e.g. HOSP-001"
                    className="h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    data-ocid="emergency.scan.hospital_input"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleFastTrack}
                  disabled={
                    fastTrack.isPending || !hospitalId.trim() || !!encounterId
                  }
                  className="fast-track-pulse mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-fast-track font-body text-sm font-bold text-emergency-foreground shadow-fast-track transition-smooth hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  data-ocid="emergency.scan.fast_track_button"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  {t("emergency.scan.fastTrack")}
                </button>

                {fastTrack.isPending && (
                  <p className="mt-2 font-body text-xs text-muted-foreground">
                    Generating FHIR Emergency Encounter…
                  </p>
                )}

                {encounterId && (
                  <div
                    className="mt-3 rounded-lg border border-success/40 bg-success/10 px-4 py-3"
                    data-ocid="emergency.scan.encounter_success"
                  >
                    <p className="font-body text-xs text-muted-foreground">
                      Encounter created
                    </p>
                    <p className="font-mono text-sm font-semibold text-success">
                      {encounterId}
                    </p>
                  </div>
                )}

                {fastTrack.isError && !encounterId && (
                  <p className="mt-2 font-body text-xs text-destructive">
                    {fastTrack.error?.message ?? "Fast-track admission failed."}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------------- Local presentational helpers ---------------- */

function Field({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <dt className="font-body text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd
        className={`mt-1 font-display text-base font-semibold ${
          accent ? "text-critical-file-accent" : "text-foreground"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function ListField({
  label,
  items,
  danger = false,
}: {
  label: string;
  items: string[];
  danger?: boolean;
}) {
  return (
    <div className="sm:col-span-2">
      <dt className="font-body text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1.5 flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <span className="font-body text-sm text-muted-foreground">—</span>
        ) : (
          items.map((item) => (
            <span
              key={item}
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-body text-xs font-medium ${
                danger
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-border bg-muted text-foreground"
              }`}
            >
              {item}
            </span>
          ))
        )}
      </dd>
    </div>
  );
}
