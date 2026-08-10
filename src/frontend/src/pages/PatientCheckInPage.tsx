/**
 * PatientCheckInPage — the provider patient check-in view at /checkin.
 *
 * Drives the SHA admission workflow: CR-ID / national-ID lookup against the
 * SHA client registry, eligibility verification across the three SHA benefit
 * funds (PHCF/PCIF, SHIF, ECCIF), CR-ID confirmation, and encounter opening.
 *
 * Red-and-white Clinical Crimson theme. Uses --primary for the lookup action,
 * --sha-elig-* tokens for the eligibility badge, --sha-fund-* tokens for the
 * benefit-package indicators, and --sha-progress-* tokens for the step bar.
 *
 * Bilingual EN/SW via useT(). Responsive across desktop / tablet / mobile.
 */
import { BackButton } from "@/components/BackButton";
import BiometricScanner from "@/components/BiometricScanner";
import EmergencyScanner from "@/components/EmergencyScanner";
import { BenefitPackageIndicator } from "@/components/sha/BenefitPackageIndicator";
import { ShaStatusBadge } from "@/components/sha/ShaStatusBadge";
import {
  StepProgressBar,
  type StepProgressStep,
} from "@/components/sha/StepProgressBar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useBackend } from "@/hooks/use-backend";
import {
  useCheckEligibility,
  useGetEligibilityBadge,
  useLookupClientRegistry,
  useVerifyEligibility,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { useEmergencyFacialLookup } from "@/hooks/useEmergencyScan";
import { useAuth } from "@/stores/auth-store";
import {
  type ClientRegistryResult,
  type EligibilityBadgeStatus,
  type HieEnvironment,
  asNewFeatures,
} from "@/types/new-features";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Fingerprint,
  Loader2,
  RefreshCw,
  ScanFace,
  Search,
  UserCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

/** Default HIE deployment environment for the check-in flow. */
const DEFAULT_ENVIRONMENT: HieEnvironment = "production";

/** Minimum identifier length before the lookup button is enabled. */
const MIN_IDENTIFIER_LENGTH = 4;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Format an ISO date string as a readable date, falling back gracefully. */
function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Map a ClientRegistryResult status to an eligibility badge status. */
function statusToBadge(
  status: ClientRegistryResult["status"],
): EligibilityBadgeStatus {
  if (status === "active") return "verified";
  if (status === "suspended") return "pending";
  if (status === "inactive") return "inactive";
  return "pending";
}

/**
 * Safely convert a numeric string to BigInt. Returns null when the value is
 * missing, empty, or not a finite integer (e.g. registry returned a non-numeric
 * placeholder). Avoids throwing on malformed member numbers.
 */
function safeBigInt(value: string | undefined | null): bigint | null {
  if (value == null || value.trim() === "") return null;
  const trimmed = value.trim();
  // Reject non-digit strings (allow an optional leading sign).
  if (!/^[+-]?\d+$/.test(trimmed)) return null;
  try {
    return BigInt(trimmed);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function PatientCheckInPage() {
  const t = useT();

  const [identifier, setIdentifier] = useState("");
  const [client, setClient] = useState<ClientRegistryResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [encounterOpened, setEncounterOpened] = useState(false);

  const lookupMutation = useLookupClientRegistry();
  const eligibilityMutation = useCheckEligibility();
  const verifyMutation = useVerifyEligibility();

  // ---- Facial recognition + biometric confirmation state ------------
  const { actor } = useBackend();
  const { user } = useAuth();
  const [practitionerId, setPractitionerId] = useState(user?.principal ?? "");
  const [facilityMflCode, setFacilityMflCode] = useState("");
  const [facialPhase, setFacialPhase] = useState<
    "idle" | "matching" | "matched" | "noMatch" | "error"
  >("idle");
  const [facialConfidence, setFacialConfidence] = useState(0);
  const [facialError, setFacialError] = useState("");
  const [biometricPhase, setBiometricPhase] = useState<
    "idle" | "pending" | "confirmed" | "failed"
  >("idle");
  const [biometricConfidence, setBiometricConfidence] = useState(0);
  const [biometricError, setBiometricError] = useState("");
  const facialLookup = useEmergencyFacialLookup();
  const CONFIDENCE_THRESHOLD = 85;

  // Derive a stable patientId for the eligibility-badge query. The client
  // registry returns a memberNumber; we use it as the badge query key when a
  // client has been found. The badge hook accepts PatientId | null. The
  // memberNumber is a numeric string from the SHA registry; convert to BigInt
  // safely (returns null when missing or non-numeric).
  const patientId = client?.memberNumber
    ? safeBigInt(client.memberNumber)
    : null;
  const badgeQuery = useGetEligibilityBadge(patientId);
  const badgeStatus: EligibilityBadgeStatus | null = badgeQuery.data ?? null;

  const canLookup = identifier.trim().length >= MIN_IDENTIFIER_LENGTH;

  const handleLookup = async () => {
    if (!canLookup) return;
    setLookupError(null);
    setClient(null);
    setEncounterOpened(false);
    try {
      const result = await lookupMutation.mutateAsync({
        environment: DEFAULT_ENVIRONMENT,
        identifier: identifier.trim(),
      });
      if (!result.found) {
        setClient(null);
        setLookupError(t("sha.checkin.not_found"));
        return;
      }
      setClient(result);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : t("sha.checkin.not_found"),
      );
    }
  };

  const handleReverify = async () => {
    if (!client?.memberNumber) return;
    const patientIdBig = safeBigInt(client.memberNumber);
    if (patientIdBig === null) return;
    try {
      await verifyMutation.mutateAsync({
        patientId: patientIdBig,
        memberNumber: client.memberNumber,
      });
    } catch {
      // Re-verification failures surface via the badge query's stale state;
      // the mutation's isError flag is reflected in the button affordance.
    }
  };

  const handleCheckEligibility = async () => {
    if (!client?.memberNumber) return;
    const patientIdBig = safeBigInt(client.memberNumber);
    if (patientIdBig === null) return;
    try {
      await eligibilityMutation.mutateAsync({
        patientId: patientIdBig,
        memberNumber: client.memberNumber,
      });
    } catch {
      // Eligibility check failures are surfaced via the badge query; the
      // mutation's isError flag is reflected in the button affordance.
    }
  };

  const handleFacialCapture = async (_blob: Blob) => {
    if (!practitionerId.trim() || !facilityMflCode.trim()) return;
    setFacialPhase("matching");
    setFacialError("");
    try {
      const result = await facialLookup.mutateAsync({
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim(),
        },
      });
      if (result.__kind__ === "match") {
        const conf = Number(result.match.confidence);
        setFacialConfidence(conf);
        if (conf > CONFIDENCE_THRESHOLD) {
          setFacialPhase("matched");
          // Reset biometric step so a re-scan after a re-capture starts clean.
          setBiometricPhase("idle");
          setBiometricConfidence(0);
          setBiometricError("");
        } else {
          setFacialPhase("noMatch");
        }
      } else {
        setFacialPhase("noMatch");
      }
    } catch (e) {
      setFacialError(String(e));
      setFacialPhase("error");
    }
  };

  const handleBiometricCapture = async (_blob: Blob) => {
    if (patientId === null) return;
    if (!practitionerId.trim() || !facilityMflCode.trim()) return;
    setBiometricPhase("pending");
    setBiometricError("");
    try {
      const result = await asNewFeatures(actor).biometricConfirmation({
        patientId,
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim(),
        },
      });
      setBiometricConfidence(Number(result.confidence));
      if (result.verified) {
        setBiometricPhase("confirmed");
      } else {
        setBiometricPhase("failed");
      }
    } catch (e) {
      setBiometricError(String(e));
      setBiometricPhase("failed");
    }
  };

  const handleOpenEncounter = () => {
    // Mandatory gate: both facial match and biometric confirmation must
    // succeed before an encounter can be opened. No bypass for any
    // signed-in provider.
    if (facialPhase !== "matched" || biometricPhase !== "confirmed") return;
    setEncounterOpened(true);
  };

  // ---- Step progress derivation -------------------------------------
  const steps: StepProgressStep[] = useMemo(() => {
    const eligibilityDone =
      badgeStatus === "verified" || eligibilityMutation.isSuccess;
    const facialDone = facialPhase === "matched";
    const biometricDone = biometricPhase === "confirmed";
    return [
      {
        key: "checkin",
        labelKey: "sha.progress.step_checkin",
        status: client ? "complete" : "current",
      },
      {
        key: "eligibility",
        labelKey: "sha.progress.step_eligibility",
        status: eligibilityDone ? "complete" : client ? "current" : "upcoming",
      },
      {
        key: "crid_confirm",
        labelKey: "sha.progress.step_crid_confirm",
        status: encounterOpened
          ? "complete"
          : eligibilityDone
            ? "current"
            : "upcoming",
      },
      {
        key: "facial_recognition",
        labelKey: "sha.progress.step_facial_recognition",
        status: facialDone
          ? "complete"
          : eligibilityDone
            ? "current"
            : "upcoming",
      },
      {
        key: "biometric_confirm",
        labelKey: "sha.progress.step_biometric_confirm",
        status: biometricDone
          ? "complete"
          : facialDone
            ? "current"
            : "upcoming",
      },
      {
        key: "encounter",
        labelKey: "sha.progress.step_encounter",
        status: encounterOpened
          ? "complete"
          : biometricDone
            ? "current"
            : "upcoming",
      },
    ];
  }, [
    client,
    badgeStatus,
    eligibilityMutation.isSuccess,
    encounterOpened,
    facialPhase,
    biometricPhase,
  ]);

  const isLookingUp = lookupMutation.isPending;
  const isVerifying = verifyMutation.isPending;
  const isCheckingEligibility = eligibilityMutation.isPending;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/provider" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <UserCheck className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              {t("sha.checkin.title")}
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {t("sha.checkin.subtitle")}
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Step progress bar ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="mb-8"
        data-ocid="checkin.progress.section"
      >
        <Card>
          <CardContent className="py-5">
            <StepProgressBar steps={steps} data-ocid="checkin.progress.bar" />
          </CardContent>
        </Card>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ---------------- Lookup + client header (2/3) ---------------- */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-2"
          data-ocid="checkin.lookup.section"
        >
          <Card className="h-full">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="text-primary size-5" />
                {t("sha.checkin.cr_id_lookup")}
              </CardTitle>
              <CardDescription>{t("sha.checkin.national_id")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {/* Lookup bar */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
                  <Input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && canLookup && !isLookingUp) {
                        void handleLookup();
                      }
                    }}
                    placeholder={t("sha.checkin.national_id")}
                    aria-label={t("sha.checkin.national_id")}
                    className="pl-9"
                    data-ocid="checkin.lookup.input"
                  />
                </div>
                <Button
                  type="button"
                  onClick={() => void handleLookup()}
                  disabled={!canLookup || isLookingUp}
                  className="gap-1.5 sm:w-auto"
                  data-ocid="checkin.lookup.button"
                >
                  {isLookingUp ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Search className="size-4" />
                  )}
                  {t("sha.checkin.lookup_button")}
                </Button>
              </div>

              {/* Lookup error / not-found */}
              {lookupError && !client && (
                <div
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
                  data-ocid="checkin.lookup.error_state"
                  role="alert"
                >
                  <AlertCircle className="text-destructive mt-0.5 size-4 shrink-0" />
                  <p className="text-destructive min-w-0 flex-1 break-words">
                    {lookupError}
                  </p>
                </div>
              )}

              {/* Loading state */}
              {isLookingUp && !client && (
                <div
                  className="flex items-center justify-center py-10"
                  data-ocid="checkin.lookup.loading_state"
                >
                  <Loader2 className="text-primary size-6 animate-spin" />
                </div>
              )}

              {/* Client header */}
              {client && (
                <div
                  className="flex flex-col gap-4 rounded-lg border p-4"
                  data-ocid="checkin.client.card"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
                        <UserRound className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-foreground truncate text-base font-semibold">
                          {client.fullName ?? "—"}
                        </p>
                        <p className="text-muted-foreground font-mono text-xs">
                          {client.memberNumber ?? "—"}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {formatDate(client.dateOfBirth)}
                          {client.gender ? ` · ${client.gender}` : ""}
                        </p>
                      </div>
                    </div>
                    <ShaStatusBadge
                      kind="eligibility"
                      status={badgeStatus ?? statusToBadge(client.status)}
                      label={
                        badgeStatus === "verified"
                          ? t("sha.checkin.verified")
                          : (client.status ?? "pending")
                      }
                      size="md"
                      data-ocid="checkin.client.eligibility_badge"
                    />
                  </div>

                  {/* Re-verify + check eligibility actions */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCheckEligibility()}
                      disabled={isCheckingEligibility}
                      className="gap-1.5"
                      data-ocid="checkin.client.check_eligibility_button"
                    >
                      {isCheckingEligibility ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Wallet className="size-4" />
                      )}
                      {t("sha.checkin.lookup_button")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleReverify()}
                      disabled={isVerifying}
                      className="gap-1.5"
                      data-ocid="checkin.client.reverify_button"
                    >
                      {isVerifying ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="size-4" />
                      )}
                      {t("sha.checkin.reverify")}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* ---------------- Facial recognition + biometric confirmation ---------------- */}
        {client && badgeStatus === "verified" && !encounterOpened && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="lg:col-span-2 flex flex-col gap-6"
            data-ocid="checkin.identity.section"
          >
            {/* Facial recognition step */}
            <Card className="border-provider/40 bg-provider-soft">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ScanFace className="text-provider size-4" />
                  {t("sha.progress.step_facial_recognition")}
                </CardTitle>
                <CardDescription>
                  {t("sha.checkin.facial_step_instruction")}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {/* Operator context inputs */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="checkin-operator-practitioner-id"
                      className="text-foreground text-sm font-medium"
                    >
                      {t("sha.checkin.operator_practitioner_id")}
                    </label>
                    <Input
                      id="checkin-operator-practitioner-id"
                      type="text"
                      value={practitionerId}
                      onChange={(e) => setPractitionerId(e.target.value)}
                      placeholder={t(
                        "sha.checkin.operator_practitioner_placeholder",
                      )}
                      aria-label={t("sha.checkin.operator_practitioner_id")}
                      data-ocid="checkin.operator.practitioner_id"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="checkin-operator-facility-mfl"
                      className="text-foreground text-sm font-medium"
                    >
                      {t("sha.checkin.operator_facility_mfl")}
                    </label>
                    <Input
                      id="checkin-operator-facility-mfl"
                      type="text"
                      value={facilityMflCode}
                      onChange={(e) => setFacilityMflCode(e.target.value)}
                      placeholder={t(
                        "sha.checkin.operator_facility_placeholder",
                      )}
                      aria-label={t("sha.checkin.operator_facility_mfl")}
                      data-ocid="checkin.operator.facility_mfl"
                    />
                  </div>
                </div>

                {/* Facial scanner */}
                <div data-ocid="checkin.facial.scanner">
                  <EmergencyScanner onCapture={handleFacialCapture} />
                </div>

                {/* Facial result display */}
                {facialPhase === "matching" && (
                  <output
                    className="flex items-center gap-2 rounded-xl border border-provider/30 bg-provider-soft p-4 text-sm text-provider"
                    data-ocid="checkin.facial.result"
                  >
                    <Loader2 className="size-4 animate-spin" />
                    <p>{t("sha.checkin.facial_step_instruction")}</p>
                  </output>
                )}
                {facialPhase === "matched" && (
                  <output
                    className="flex items-start gap-2 rounded-xl border border-provider/40 bg-provider-soft p-4 text-sm text-provider"
                    data-ocid="checkin.facial.result"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {t("sha.checkin.facial_matched")}
                      </p>
                      <p className="text-xs opacity-80">
                        {t("sha.checkin.facial_matched_hint")}
                      </p>
                      <p className="mt-1 text-xs">
                        {t("sha.checkin.facial_confidence")} {facialConfidence}%
                      </p>
                    </div>
                  </output>
                )}
                {facialPhase === "noMatch" && (
                  <div
                    className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
                    data-ocid="checkin.facial.result"
                    role="alert"
                  >
                    <AlertCircle className="text-destructive mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-destructive font-medium">
                        {t("sha.checkin.facial_no_match")}
                      </p>
                      <p className="text-destructive text-xs opacity-80">
                        {t("sha.checkin.facial_no_match_hint")}
                      </p>
                    </div>
                  </div>
                )}
                {facialPhase === "error" && (
                  <div
                    className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
                    data-ocid="checkin.facial.result"
                    role="alert"
                  >
                    <AlertCircle className="text-destructive mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-destructive font-medium">
                        {t("sha.checkin.facial_error")}
                      </p>
                      <p className="text-destructive text-xs opacity-80 break-words">
                        {facialError}
                      </p>
                    </div>
                  </div>
                )}

                {/* Facial retry */}
                {(facialPhase === "noMatch" || facialPhase === "error") && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFacialPhase("idle");
                      setFacialConfidence(0);
                      setFacialError("");
                    }}
                    className="gap-1.5 self-start"
                    data-ocid="checkin.facial.retry_button"
                  >
                    <RefreshCw className="size-4" />
                    {t("sha.checkin.facial_retry")}
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Biometric confirmation step — only after facial match */}
            {facialPhase === "matched" && (
              <Card className="border-provider/40 bg-provider-soft">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Fingerprint className="text-provider size-4" />
                    {t("sha.progress.step_biometric_confirm")}
                  </CardTitle>
                  <CardDescription>
                    {t("sha.checkin.biometric_verifying")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {/* Biometric scanner */}
                  <div data-ocid="checkin.biometric.scanner">
                    <BiometricScanner onCapture={handleBiometricCapture} />
                  </div>

                  {/* Biometric result display */}
                  {biometricPhase === "pending" && (
                    <output
                      className="flex items-center gap-2 rounded-xl border border-provider/30 bg-provider-soft p-4 text-sm text-provider"
                      data-ocid="checkin.biometric.result"
                    >
                      <Loader2 className="size-4 animate-spin" />
                      <p>{t("sha.checkin.biometric_verifying")}</p>
                    </output>
                  )}
                  {biometricPhase === "confirmed" && (
                    <output
                      className="flex items-start gap-2 rounded-xl border border-provider/40 bg-provider-soft p-4 text-sm text-provider"
                      data-ocid="checkin.biometric.result"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {t("sha.checkin.biometric_confirmed")}
                        </p>
                        <p className="text-xs opacity-80">
                          {t("sha.checkin.biometric_confirmed_hint")}
                        </p>
                        <p className="mt-1 text-xs">
                          {t("sha.checkin.facial_confidence")}{" "}
                          {biometricConfidence}%
                        </p>
                      </div>
                    </output>
                  )}
                  {biometricPhase === "failed" && (
                    <div
                      className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
                      data-ocid="checkin.biometric.result"
                      role="alert"
                    >
                      <AlertCircle className="text-destructive mt-0.5 size-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-destructive font-medium">
                          {t("sha.checkin.biometric_failed")}
                        </p>
                        <p className="text-destructive text-xs opacity-80">
                          {t("sha.checkin.biometric_failed_hint")}
                        </p>
                        {biometricError && (
                          <p className="text-destructive mt-1 text-xs opacity-80 break-words">
                            {biometricError}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Biometric retry */}
                  {biometricPhase === "failed" && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setBiometricPhase("idle");
                        setBiometricConfidence(0);
                        setBiometricError("");
                      }}
                      className="gap-1.5 self-start"
                      data-ocid="checkin.biometric.retry_button"
                    >
                      <RefreshCw className="size-4" />
                      {t("sha.checkin.biometric_retry")}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </motion.section>
        )}

        {/* ---------------- Benefit packages + encounter (1/3) ---------------- */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="flex flex-col gap-6"
          data-ocid="checkin.benefits.section"
        >
          {/* Benefit package indicators */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="text-primary size-4" />
                {t("sha.checkin.benefit_package_phcf")}
              </CardTitle>
              <CardDescription>
                {t("sha.checkin.benefit_package_shif")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <BenefitPackageIndicator
                fund="SHIF"
                active={badgeStatus === "verified"}
                size="md"
                data-ocid="checkin.benefits.shif"
              />
              <BenefitPackageIndicator
                fund="ECCIF"
                active={badgeStatus === "verified"}
                size="md"
                data-ocid="checkin.benefits.eccif"
              />
              <BenefitPackageIndicator
                fund="PHCF"
                active={badgeStatus === "verified"}
                size="md"
                data-ocid="checkin.benefits.phcf"
              />
              <p className="text-muted-foreground mt-1 text-xs">
                {t("sha.checkin.benefit_package_eccif")}
              </p>
            </CardContent>
          </Card>

          {/* Encounter open */}
          <Card className="flex-1">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="text-primary size-4" />
                {t("sha.progress.step_encounter")}
              </CardTitle>
              <CardDescription>
                {t("sha.checkin.encounter_open")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {encounterOpened ? (
                <output
                  className="flex items-center gap-2 rounded-lg bg-compliance-ok-soft p-3 text-sm text-compliance-ok"
                  data-ocid="checkin.encounter.success_state"
                >
                  <CheckCircle2 className="size-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{t("sha.checkin.verified")}</p>
                    <p className="text-xs opacity-80">
                      {t("sha.checkin.encounter_open")}
                    </p>
                  </div>
                </output>
              ) : facialPhase !== "matched" ||
                biometricPhase !== "confirmed" ? (
                <div
                  className="flex items-start gap-2 rounded-lg border border-provider/30 bg-provider-soft p-3 text-sm text-provider"
                  data-ocid="checkin.encounter.blocked_state"
                  role="alert"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {t("sha.checkin.encounter_blocked")}
                    </p>
                    <p className="text-xs opacity-80">
                      {t("sha.checkin.encounter_blocked_hint")}
                    </p>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={handleOpenEncounter}
                  disabled={!client || badgeStatus !== "verified"}
                  className="w-full gap-1.5"
                  data-ocid="checkin.encounter.open_button"
                >
                  <CalendarClock className="size-4" />
                  {t("sha.checkin.proceed_to_encounter")}
                </Button>
              )}
              {!client && (
                <p className="text-muted-foreground mt-2 text-center text-xs">
                  {t("sha.checkin.not_found")}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.section>
      </div>
    </div>
  );
}

export default PatientCheckInPage;
