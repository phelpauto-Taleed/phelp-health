import {
  type DiagnosisCondition,
  type PatientId,
  type PreliminaryDiagnosis,
  type RedFlag,
  SeverityTier,
  type TelemedicineCall,
  type TelemedicineClaimInput,
  type TelemedicineClaimResult,
  type TriageConversation,
  type TriageStep,
  type Vitals,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Icd11Selector } from "@/components/sha/Icd11Selector";
import { TariffMappingDisplay } from "@/components/sha/TariffMappingDisplay";
import { ConversationThread } from "@/components/triage/ConversationThread";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VitalsDisplay } from "@/components/vitals/VitalsDisplay";
import { VitalsForm } from "@/components/vitals/VitalsForm";
import { useBackend } from "@/hooks/use-backend";
import {
  useGetEligibilityBadge,
  useInterventionCodes,
  useVerifyEligibility,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import type { EligibilityBadgeStatus } from "@/types/new-features";
import type { Icd11Code } from "@/types/new-features";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * ProviderTelemedicinePage — provider-side telemedicine console. A doctor
 * enters a call ID, loads the call via `actor.getCall`, reviews the AI
 * preliminary diagnosis and full triage conversation, and records vitals
 * using the shared VitalsForm / VitalsDisplay components. Matches the
 * red-and-white Phelp Health theme.
 */
export function ProviderTelemedicinePage() {
  const { actor } = useBackend();
  const [callIdInput, setCallIdInput] = useState("");
  const [loadedCallId, setLoadedCallId] = useState<bigint | null>(null);

  const callQuery = useQuery<TelemedicineCall | null>({
    queryKey: ["telemedicine-call", loadedCallId?.toString() ?? "none"],
    queryFn: async () => {
      if (!actor || loadedCallId === null) return null;
      return actor.getCall(loadedCallId);
    },
    enabled: !!actor && loadedCallId !== null,
    retry: false,
  });

  const handleLoad = () => {
    const trimmed = callIdInput.trim();
    if (!trimmed) {
      toast.error("Enter a call ID first.");
      return;
    }
    const parsed = BigInt(trimmed);
    if (parsed < 0n) {
      toast.error("Call ID must be a positive number.");
      return;
    }
    setLoadedCallId(parsed);
  };

  const call = callQuery.data ?? null;
  const currentVitals: Vitals | undefined = call?.vitals;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <Stethoscope className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Provider Telemedicine
        </h1>
        <p className="text-muted-foreground mt-1">
          Load an active consultation by call ID, review the AI preliminary
          assessment, and record the patient's vitals.
        </p>
      </motion.header>

      {/* Call lookup */}
      <Card className="border-primary/30 mb-6">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <CalendarClock className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">Load consultation</CardTitle>
              <CardDescription className="text-xs">
                Enter the telemedicine call ID shared with you.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label
                htmlFor="call-id-input"
                className="mb-1.5 block text-sm font-medium"
              >
                Call ID
              </Label>
              <Input
                id="call-id-input"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 7"
                value={callIdInput}
                onChange={(e) => setCallIdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLoad();
                }}
                data-ocid="provider_telemedicine.call_id.input"
              />
            </div>
            <Button
              type="button"
              onClick={handleLoad}
              disabled={callQuery.isFetching}
              className="shadow-crimson"
              data-ocid="provider_telemedicine.load.button"
            >
              {callQuery.isFetching ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CalendarClock className="size-4" />
              )}
              Load call
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loaded call detail */}
      {loadedCallId === null ? (
        <EmptyCallState />
      ) : callQuery.isLoading ? (
        <CallLoading />
      ) : callQuery.isError ? (
        <CallError callId={loadedCallId} onRetry={() => callQuery.refetch()} />
      ) : call === null ? (
        <CallNotFound callId={loadedCallId} />
      ) : (
        <CallDetail call={call} currentVitals={currentVitals} />
      )}
    </div>
  );
}

/* ---------------- Loaded call detail ---------------- */
function CallDetail({
  call,
  currentVitals,
}: {
  call: TelemedicineCall;
  currentVitals: Vitals | undefined;
}) {
  const startedAt = new Date(Number(call.startedAt) / 1e6).toLocaleString();
  const endedAt = call.endedAt
    ? new Date(Number(call.endedAt) / 1e6).toLocaleString()
    : null;
  const triageSessionId = call.triageSessionId ?? null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-6"
    >
      {/* Call summary */}
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <User className="size-5" />
              </div>
              <div>
                <CardTitle className="text-base">
                  Call #{call.id.toString()}
                </CardTitle>
                <CardDescription className="text-xs">
                  Patient #{call.patientId.toString()} · Doctor #
                  {call.doctorId.toString()}
                </CardDescription>
              </div>
            </div>
            <Badge
              variant={endedAt ? "secondary" : "default"}
              data-ocid="provider_telemedicine.status.badge"
            >
              {endedAt ? "Ended" : "Active"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="text-muted-foreground grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs">Started</dt>
              <dd className="text-foreground font-medium">{startedAt}</dd>
            </div>
            {endedAt && (
              <div>
                <dt className="text-xs">Ended</dt>
                <dd className="text-foreground font-medium">{endedAt}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs">Modality</dt>
              <dd className="text-foreground font-medium capitalize">
                {call.modality}
              </dd>
            </div>
            {triageSessionId != null && (
              <div>
                <dt className="text-xs">Triage session</dt>
                <dd className="text-foreground font-medium">
                  #{triageSessionId.toString()}
                </dd>
              </div>
            )}
          </dl>
          {call.notes && (
            <div className="bg-muted/40 mt-4 rounded-lg p-3">
              <p className="text-muted-foreground text-xs">Notes</p>
              <p className="text-foreground text-sm">{call.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pre-consultation eligibility check */}
      <EligibilitySection patientId={call.patientId} />

      {/* AI Preliminary Assessment — gives the doctor context before consulting */}
      <AiAssessmentCard triageSessionId={triageSessionId} />

      {/* Full triage conversation thread — doctor review variant */}
      <TriageConversationCard triageSessionId={triageSessionId} />

      {/* Vitals — recorded at the telemedicine stage */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <Activity className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">Vitals</CardTitle>
              <CardDescription className="text-xs">
                Record or update the patient's vitals for this consultation.
                Shared with the patient in real time.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <VitalsDisplay
            vitals={currentVitals}
            marker="provider_telemedicine.vitals.display"
          />
          <div className="bg-muted/40 rounded-lg p-4">
            <VitalsForm
              callId={call.id}
              initial={currentVitals}
              marker="provider_telemedicine.vitals.form"
            />
          </div>
        </CardContent>
      </Card>

      {/* Complete visit & submit telemedicine claim */}
      <CompleteVisitCard call={call} />
    </motion.div>
  );
}

/* ---------------- Eligibility section ---------------- */
function EligibilitySection({ patientId }: { patientId: PatientId }) {
  const t = useT();
  const badgeQuery = useGetEligibilityBadge(patientId);
  const verify = useVerifyEligibility();
  const [lastVerifiedMs, setLastVerifiedMs] = useState<number | null>(null);

  const badge = badgeQuery.data ?? null;

  // Track last-verified timestamp from a successful re-verify.
  useEffect(() => {
    if (verify.isSuccess && verify.data) {
      setLastVerifiedMs(Number(verify.data.verifiedAt) / 1_000_000);
    }
  }, [verify.isSuccess, verify.data]);

  const reverify = () => {
    verify.mutate(
      { patientId, memberNumber: "" },
      {
        onSuccess: () =>
          toast.success(t("telemedicine.eligibility.reverifySuccess" as never)),
        onError: () =>
          toast.error(t("telemedicine.eligibility.reverifyError" as never)),
      },
    );
  };

  const statusKey = badge
    ? (`telemedicine.eligibility.${badge}` as const)
    : "telemedicine.eligibility.unknown";
  const statusLabel = t(statusKey as never);

  const badgeClasses: Record<EligibilityBadgeStatus, string> = {
    verified:
      "bg-sha-elig-verified-soft text-sha-elig-verified border-sha-elig-verified",
    inactive:
      "bg-sha-elig-inactive-soft text-sha-elig-inactive border-sha-elig-inactive",
    pending:
      "bg-sha-elig-pending-soft text-sha-elig-pending border-sha-elig-pending",
    expired:
      "bg-sha-elig-expired-soft text-sha-elig-expired border-sha-elig-expired",
  };
  const badgeClass = badge
    ? badgeClasses[badge]
    : "bg-muted text-muted-foreground border-border";

  const lastVerifiedText = lastVerifiedMs
    ? t("telemedicine.eligibility.lastVerified" as never).replace(
        "{time}",
        new Date(lastVerifiedMs).toLocaleString(),
      )
    : t("telemedicine.eligibility.lastVerifiedNever" as never);

  return (
    <Card
      className="border-primary/30"
      data-ocid="provider_telemedicine.eligibility.card"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">
              {t("telemedicine.eligibility.title" as never)}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("telemedicine.eligibility.subtitle" as never)}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge
            variant="outline"
            className={`${badgeClass} border px-3 py-1`}
            data-ocid="provider_telemedicine.eligibility.badge"
          >
            {statusLabel}
          </Badge>
          <span
            className="text-muted-foreground text-xs"
            data-ocid="provider_telemedicine.eligibility.last_verified"
          >
            {lastVerifiedText}
          </span>
        </div>

        <Button
          type="button"
          onClick={reverify}
          disabled={verify.isPending}
          className="shadow-crimson w-fit"
          data-ocid="provider_telemedicine.eligibility.reverify_button"
        >
          {verify.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {t("telemedicine.eligibility.reverify" as never)}
        </Button>
      </CardContent>
    </Card>
  );
}

/* ---------------- Complete visit & billing ---------------- */
function CompleteVisitCard({ call }: { call: TelemedicineCall }) {
  const t = useT();
  const { actor } = useBackend();
  const [notes, setNotes] = useState("");
  const [icd11Codes, setIcd11Codes] = useState<Icd11Code[]>([]);
  const [amount, setAmount] = useState("");
  const [procedures, setProcedures] = useState("");
  const [prescriptions, setPrescriptions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [claimRef, setClaimRef] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<boolean | null>(null);

  const interventionCodesQuery = useInterventionCodes();
  const interventionCodes = interventionCodesQuery.data ?? [];

  const parseCodes = (raw: string): string[] =>
    raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

  const handleIcd11Select = (code: Icd11Code | null) => {
    if (!code) return;
    setIcd11Codes((prev) => {
      if (prev.some((c) => c.code === code.code)) return prev;
      return [...prev, code];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) {
      toast.error(t("telemedicine.billing.error" as never));
      return;
    }
    const diagCodes = icd11Codes.map((c) => c.code);
    const procCodes = parseCodes(procedures);
    const rxCodes = parseCodes(prescriptions);
    const trimmedAmount = amount.trim();
    if (!trimmedAmount || diagCodes.length === 0) {
      toast.error(t("sha.icd11.mandatory.required" as never));
      return;
    }
    const claimInput: TelemedicineClaimInput = {
      doctorId: call.doctorId,
      diagnosisIcd11Codes: diagCodes,
      totalBillingKES: BigInt(trimmedAmount),
      patientId: call.patientId,
      prescriptionCodes: rxCodes,
      hospitalId: call.hospitalId,
      telemedicineCallId: call.id,
      procedureCodes: procCodes,
    };
    setSubmitting(true);
    try {
      const res = await actor.completeVisit(call.id, notes, claimInput);
      if (res.__kind__ === "ok") {
        const ok = res.ok;
        setSubmitted(ok.claimResult?.submitted ?? false);
        setClaimRef(ok.claimResult?.claimReference ?? null);
        toast.success(
          t("telemedicine.billing.success" as never).replace(
            "{ref}",
            ok.claimResult?.claimReference ?? "",
          ),
        );
      } else {
        setSubmitted(false);
        toast.error(t("telemedicine.billing.error" as never));
      }
    } catch {
      setSubmitted(false);
      toast.error(t("telemedicine.billing.error" as never));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      className="border-primary/30"
      data-ocid="provider_telemedicine.billing.card"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">
              {t("telemedicine.billing.title" as never)}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("telemedicine.billing.subtitle" as never)}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
          data-ocid="provider_telemedicine.billing.form"
        >
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              {t("telemedicine.billing.diagnosis" as never)}
            </Label>
            <p className="text-muted-foreground mb-2 text-xs">
              {t("sha.icd11.mandatory.search" as never)}
            </p>
            <Icd11Selector
              value={undefined}
              onChange={handleIcd11Select}
              data-ocid="provider_telemedicine.billing.diagnosis.selector"
            />
            {icd11Codes.length === 0 ? (
              <p
                className="text-muted-foreground mt-2 text-xs"
                data-ocid="provider_telemedicine.billing.diagnosis.empty"
              >
                {t("sha.icd11.mandatory.select" as never)}
              </p>
            ) : (
              <div
                className="mt-3 flex flex-col gap-2"
                data-ocid="provider_telemedicine.billing.diagnosis.list"
              >
                {icd11Codes.map((code) => {
                  const intervention = interventionCodes.find(
                    (ic) => ic.code === code.code,
                  );
                  return (
                    <div
                      key={code.code}
                      className="bg-muted/40 rounded-lg p-3"
                      data-ocid={`provider_telemedicine.billing.diagnosis.item.${code.code}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-foreground text-sm font-medium">
                            {code.code}
                          </p>
                          {code.title && (
                            <p className="text-muted-foreground truncate text-xs">
                              {code.title}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-xs"
                          data-ocid={`provider_telemedicine.billing.diagnosis.badge.${code.code}`}
                        >
                          {t("sha.icd11.mandatory.validated" as never)}
                        </Badge>
                      </div>
                      {intervention && (
                        <div className="mt-2">
                          <TariffMappingDisplay
                            intervention={intervention}
                            data-ocid={`provider_telemedicine.billing.diagnosis.tariff.${code.code}`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <Label
              htmlFor="billing-amount"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("telemedicine.billing.amount" as never)}
            </Label>
            <Input
              id="billing-amount"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 2500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-ocid="provider_telemedicine.billing.amount.input"
            />
          </div>

          <div>
            <Label
              htmlFor="billing-procedures"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("telemedicine.billing.procedures" as never)}
            </Label>
            <Input
              id="billing-procedures"
              type="text"
              placeholder="PROC-001, PROC-002"
              value={procedures}
              onChange={(e) => setProcedures(e.target.value)}
              data-ocid="provider_telemedicine.billing.procedures.input"
            />
          </div>

          <div>
            <Label
              htmlFor="billing-prescriptions"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("telemedicine.billing.prescriptions" as never)}
            </Label>
            <Input
              id="billing-prescriptions"
              type="text"
              placeholder="RX-001, RX-002"
              value={prescriptions}
              onChange={(e) => setPrescriptions(e.target.value)}
              data-ocid="provider_telemedicine.billing.prescriptions.input"
            />
          </div>

          <div>
            <Label
              htmlFor="billing-notes"
              className="mb-1.5 block text-sm font-medium"
            >
              {t("telemedicine.billing.title" as never)}
            </Label>
            <Textarea
              id="billing-notes"
              rows={4}
              placeholder="Visit notes…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              data-ocid="provider_telemedicine.billing.notes.input"
            />
          </div>

          {submitted !== null && (
            <div
              className="bg-muted/40 rounded-lg p-3 text-sm"
              data-ocid="provider_telemedicine.billing.result"
            >
              {claimRef ? (
                <>
                  <p className="text-foreground font-medium">
                    {t("telemedicine.billing.claimRef" as never)}: {claimRef}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {submitted
                      ? "Submitted"
                      : t("telemedicine.billing.noClaim" as never)}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">
                  {t("telemedicine.billing.noClaim" as never)}
                </p>
              )}
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting || icd11Codes.length < 1}
            className="shadow-crimson w-fit"
            data-ocid="provider_telemedicine.billing.submit_button"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            {submitting
              ? t("telemedicine.billing.completing" as never)
              : t("telemedicine.billing.completeButton" as never)}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* ---------------- AI Preliminary Assessment ---------------- */
function AiAssessmentCard({
  triageSessionId,
}: {
  triageSessionId: bigint | null;
}) {
  const { actor } = useBackend();

  const diagnosisQuery = useQuery<PreliminaryDiagnosis | null>({
    queryKey: ["triage-diagnosis", triageSessionId?.toString() ?? "none"],
    queryFn: async () => {
      if (!actor || triageSessionId === null) return null;
      return actor.getDiagnosis(triageSessionId);
    },
    enabled: !!actor && triageSessionId !== null,
    retry: false,
  });

  if (triageSessionId === null) return null;

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <BrainCircuit className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">
              AI Preliminary Assessment
            </CardTitle>
            <CardDescription className="text-xs">
              Session #{triageSessionId.toString()} · for clinical context only
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {diagnosisQuery.isLoading ? (
          <div
            className="flex items-center justify-center gap-2 py-10"
            data-ocid="provider_telemedicine.diagnosis.loading_state"
          >
            <Loader2 className="text-primary size-5 animate-spin" />
            <span className="text-muted-foreground text-sm">
              Loading AI assessment…
            </span>
          </div>
        ) : diagnosisQuery.isError ? (
          <div
            className="border-destructive/30 bg-destructive/5 text-destructive flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm"
            data-ocid="provider_telemedicine.diagnosis.error_state"
          >
            <p>Could not load the AI assessment.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => diagnosisQuery.refetch()}
              data-ocid="provider_telemedicine.diagnosis.retry_button"
            >
              Try again
            </Button>
          </div>
        ) : !diagnosisQuery.data ? (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid="provider_telemedicine.diagnosis.empty_state"
          >
            <BrainCircuit className="size-8 opacity-40" />
            No AI assessment has been generated for this triage session yet.
          </div>
        ) : (
          <DiagnosisContent diagnosis={diagnosisQuery.data} />
        )}
      </CardContent>
    </Card>
  );
}

function DiagnosisContent({ diagnosis }: { diagnosis: PreliminaryDiagnosis }) {
  const generatedAt = new Date(
    Number(diagnosis.generatedAt) / 1e6,
  ).toLocaleString();
  const sev = severityMeta(diagnosis.severity);
  const SevIcon = sev.icon;
  const hasRedFlags = diagnosis.redFlags.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Severity + generated timestamp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge
          className={`${sev.className} px-3 py-1 text-sm`}
          data-ocid="provider_telemedicine.diagnosis.severity.badge"
        >
          <SevIcon className="size-3.5" />
          {sev.label} severity
        </Badge>
        <span className="text-muted-foreground text-xs">
          Generated {generatedAt}
        </span>
      </div>

      {/* Red flags — red accent warning badges */}
      {hasRedFlags && (
        <div
          className="border-destructive/30 bg-destructive/5 rounded-lg border p-4"
          data-ocid="provider_telemedicine.diagnosis.red_flags.section"
        >
          <div className="text-destructive mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <AlertTriangle className="size-4" />
            Red flags ({diagnosis.redFlags.length})
          </div>
          <ul
            className="flex flex-col gap-2"
            data-ocid="provider_telemedicine.diagnosis.red_flags.list"
          >
            {diagnosis.redFlags.map((flag, i) => (
              <RedFlagItem
                key={`rf-${i}-${flag.symptom}`}
                flag={flag}
                index={i}
              />
            ))}
          </ul>
        </div>
      )}

      {/* Ranked conditions */}
      <div>
        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
          Possible conditions (ranked)
        </p>
        <ol
          className="flex flex-col gap-2"
          data-ocid="provider_telemedicine.diagnosis.conditions.list"
        >
          {diagnosis.conditions.map((cond, i) => (
            <ConditionItem
              key={`cond-${i}-${cond.conditionLabel}`}
              condition={cond}
              index={i}
            />
          ))}
        </ol>
      </div>

      {/* Recommendation */}
      <div className="bg-muted/40 rounded-lg p-4">
        <p className="text-muted-foreground mb-1 text-xs font-semibold tracking-wider uppercase">
          Recommendation
        </p>
        <p className="text-foreground text-sm leading-relaxed">
          {diagnosis.recommendation}
        </p>
      </div>

      {/* Disclaimer */}
      <div className="border-border/60 bg-card flex items-start gap-2 rounded-lg border p-3">
        <TriangleAlert className="text-muted-foreground mt-0.5 size-4 shrink-0" />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {diagnosis.disclaimer}
        </p>
      </div>
    </div>
  );
}

function RedFlagItem({ flag, index }: { flag: RedFlag; index: number }) {
  return (
    <li
      data-ocid={`provider_telemedicine.diagnosis.red_flags.item.${index + 1}`}
      className="border-destructive/20 bg-card flex flex-col gap-1 rounded-lg border p-3"
    >
      <div className="flex items-center gap-2">
        <Badge
          variant="destructive"
          className="text-xs"
          data-ocid={`provider_telemedicine.diagnosis.red_flags.badge.${index + 1}`}
        >
          <AlertTriangle className="size-3" />
          {flag.symptom}
        </Badge>
      </div>
      {flag.matchedKeywords.length > 0 && (
        <p className="text-muted-foreground text-xs">
          Matched: {flag.matchedKeywords.join(", ")}
        </p>
      )}
      <p className="text-foreground text-xs">
        <span className="text-muted-foreground">Standard: </span>
        {flag.standard}
      </p>
    </li>
  );
}

function ConditionItem({
  condition,
  index,
}: {
  condition: DiagnosisCondition;
  index: number;
}) {
  const rank = condition.confidenceRank.toString();
  return (
    <li
      data-ocid={`provider_telemedicine.diagnosis.conditions.item.${index + 1}`}
      className="border-border bg-card flex items-start gap-3 rounded-lg border p-3"
    >
      <div className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
        {rank}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-foreground text-sm font-semibold break-words">
          {condition.conditionLabel}
        </p>
        <p className="text-muted-foreground mt-0.5 text-xs break-words">
          {condition.rationale}
        </p>
      </div>
    </li>
  );
}

function severityMeta(s: SeverityTier): {
  label: string;
  className: string;
  icon: typeof AlertTriangle;
} {
  if (s === SeverityTier.red)
    return {
      label: "Red",
      className: "bg-destructive text-destructive-foreground",
      icon: AlertTriangle,
    };
  if (s === SeverityTier.amber)
    return {
      label: "Amber",
      className: "bg-warning text-warning-foreground",
      icon: ShieldAlert,
    };
  return {
    label: "Green",
    className: "bg-success text-success-foreground",
    icon: CheckCircle2,
  };
}

/* ---------------- Triage conversation ---------------- */
function TriageConversationCard({
  triageSessionId,
}: {
  triageSessionId: bigint | null;
}) {
  const { actor } = useBackend();
  const [open, setOpen] = useState(true);

  const conversationQuery = useQuery<TriageConversation | null>({
    queryKey: ["triage-conversation", triageSessionId?.toString() ?? "none"],
    queryFn: async () => {
      if (!actor || triageSessionId == null) return null;
      const res = await actor.getTriageConversation(triageSessionId);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    enabled: !!actor && triageSessionId != null && open,
    retry: false,
  });

  if (triageSessionId === null) return null;

  const steps: TriageStep[] = conversationQuery.data?.steps ?? [];

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          data-ocid="provider_telemedicine.triage.toggle"
          className="flex w-full items-center justify-between gap-2 text-left transition-smooth"
        >
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <MessageSquareText className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">Triage conversation</CardTitle>
              <CardDescription className="text-xs">
                Session #{triageSessionId.toString()} · full Q/A transcript
              </CardDescription>
            </div>
          </div>
          <ChevronDown
            className={`text-muted-foreground size-5 shrink-0 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </CardHeader>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <CardContent className="pt-0">
              {conversationQuery.isLoading ? (
                <div
                  className="flex items-center justify-center gap-2 py-10"
                  data-ocid="provider_telemedicine.triage.loading_state"
                >
                  <Loader2 className="text-primary size-5 animate-spin" />
                  <span className="text-muted-foreground text-sm">
                    Loading conversation…
                  </span>
                </div>
              ) : conversationQuery.isError ? (
                <div
                  className="border-destructive/30 bg-destructive/5 text-destructive flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm"
                  data-ocid="provider_telemedicine.triage.error_state"
                >
                  <p>Could not load the triage conversation.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => conversationQuery.refetch()}
                    data-ocid="provider_telemedicine.triage.retry_button"
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <ConversationThread
                  steps={steps}
                  variant="doctor"
                  marker="provider_telemedicine.triage"
                  className="h-[45vh] w-full"
                />
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

/* ---------------- States ---------------- */
function EmptyCallState() {
  return (
    <Card>
      <CardContent
        className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center"
        data-ocid="provider_telemedicine.empty_state"
      >
        <Stethoscope className="size-10 opacity-40" />
        <div>
          <p className="text-foreground font-medium">No call loaded yet</p>
          <p className="text-sm">
            Enter a call ID above to open the consultation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function CallLoading() {
  return (
    <Card>
      <CardContent
        className="flex items-center justify-center gap-2 py-12"
        data-ocid="provider_telemedicine.loading_state"
      >
        <Loader2 className="text-primary size-5 animate-spin" />
        <span className="text-muted-foreground text-sm">Loading call…</span>
      </CardContent>
    </Card>
  );
}

function CallNotFound({ callId }: { callId: bigint }) {
  return (
    <Card className="border-warning/30 bg-warning/5">
      <CardContent
        className="flex flex-col items-center gap-2 py-10 text-center"
        data-ocid="provider_telemedicine.not_found_state"
      >
        <AlertCircle className="text-warning size-8" />
        <p className="text-foreground font-medium">
          Call #{callId.toString()} not found
        </p>
        <p className="text-muted-foreground text-sm">
          Check the ID and try again.
        </p>
      </CardContent>
    </Card>
  );
}

function CallError({
  callId,
  onRetry,
}: {
  callId: bigint;
  onRetry: () => void;
}) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent
        className="flex flex-col items-center gap-3 py-10 text-center"
        data-ocid="provider_telemedicine.error_state"
      >
        <AlertCircle className="text-destructive size-8" />
        <p className="text-foreground font-medium">
          Could not load call #{callId.toString()}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          data-ocid="provider_telemedicine.retry.button"
        >
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
