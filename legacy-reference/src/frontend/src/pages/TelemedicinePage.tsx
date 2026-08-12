import {
  CallModality,
  type DiagnosisCondition,
  type Doctor,
  type Hospital,
  type PreliminaryDiagnosis,
  type RankedCandidate,
  type RedFlag,
  SeverityTier,
  type TelemedicineCall,
  type TriageConversation,
  type TriageStep,
  type Vitals,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { ConversationThread } from "@/components/triage/ConversationThread";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { VitalsDisplay } from "@/components/vitals/VitalsDisplay";
import { VitalsForm } from "@/components/vitals/VitalsForm";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { isVerified } from "@/lib/verification-status";
import { useAuth, useAuthenticatedBackend } from "@/stores/auth-store";
import { useI18nStore } from "@/stores/i18n-store";
import { useTriageStore } from "@/stores/triage-store";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Brain,
  ChevronDown,
  Clock,
  FileText,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneOff,
  Pill,
  ShieldAlert,
  Stethoscope,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type CallState = "idle" | "connecting" | "active" | "ended";

export function TelemedicinePage() {
  const { actor } = useAuthenticatedBackend();
  const { user } = useAuth();
  const { locale } = useI18nStore();
  const isSw = locale === "swahili";
  const patientId = user?.patientId;
  const [tab, setTab] = useState("connect");
  const [activeCall, setActiveCall] = useState<TelemedicineCall | null>(null);
  const [callState, setCallState] = useState<CallState>("idle");
  const [noDoctor, setNoDoctor] = useState(false);

  // Read the doctor the patient confirmed from the ranked candidates list.
  // TriagePage stores the chosen RankedCandidate in triage-store and
  // navigates here. We open the telemedicine call for that doctor on mount
  // (startTelemedicineCall) and hydrate the active call from the result.
  const selectedCandidate = useTriageStore((s) => s.selectedCandidate);
  const clearSelectedCandidate = useTriageStore((s) => s.setSelectedCandidate);
  const triageSessionId = useTriageStore((s) => s.sessionId);

  // Fetch hospitals so we can resolve each doctor's hospitalId to a name in
  // the active call screen (fast-path cache; CallScreen falls back to its
  // own on-demand query when the hospital is not yet loaded here).
  const hospitalsQuery = useQuery<Hospital[]>({
    queryKey: ["hospitals"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listHospitals();
    },
    enabled: !!actor,
  });
  const hospitalMap = new Map(
    (hospitalsQuery.data ?? []).map((h) => [h.id.toString(), h]),
  );

  // Open the telemedicine call for the patient-confirmed doctor. This runs
  // once when a selectedCandidate is present and no call is active yet, then
  // clears the selection so a later visit to /telemedicine does not re-open
  // the same call.
  const startSelectedCall = useMutation({
    mutationFn: async (candidate: RankedCandidate) => {
      if (!actor) throw new Error("Backend not ready");
      if (patientId === undefined) throw new Error("No patient profile");
      setCallState("connecting");
      const res = await actor.startTelemedicineCall(
        patientId,
        candidate.doctor.id,
        triageSessionId,
        CallModality.video,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok as TelemedicineCall;
    },
    onSuccess: (call) => {
      setActiveCall(call);
      setCallState("active");
      setTab("call");
      toast.success(
        `Connected to Dr. ${selectedCandidate?.doctor.name ?? "Doctor"}`,
      );
      clearSelectedCandidate(null);
    },
    onError: (e) => {
      setCallState("idle");
      const reason = errorToString(e);
      toast.error(
        isSw
          ? `Imeshindwa kuanza simu: ${reason}`
          : `Could not start call: ${reason}`,
      );
    },
  });

  // Trigger the auto-start once when a selected candidate is present and no
  // call is active or pending. The mutation guards itself against re-entry.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally fire once when a selected candidate arrives; startSelectedCall is a stable mutation object
  useEffect(() => {
    if (
      selectedCandidate &&
      activeCall === null &&
      callState === "idle" &&
      !startSelectedCall.isPending &&
      !startSelectedCall.isError
    ) {
      startSelectedCall.mutate(selectedCandidate);
    }
  }, [selectedCandidate, activeCall === null, callState === "idle"]);

  // Single auto-connect flow: allocate the next available doctor, then start
  // a telemedicine call with the top-ranked candidate. The member never sees
  // a doctor directory — one button, one connection.
  const connectDoctor = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      if (patientId === undefined) throw new Error("No patient profile");
      if (triageSessionId === null) {
        throw new Error("__NO_TRIAGE_SESSION__");
      }
      setCallState("connecting");
      setNoDoctor(false);
      const candidates = await actor.allocateDoctor({
        patientId,
        triageSessionId,
        reason: "Member requested to speak with a doctor from telemedicine.",
        preferredSpecialization: undefined,
        diagnosisSummary: undefined,
        triageConditions: undefined,
      });
      if (!candidates || candidates.length === 0) {
        throw new Error("__NO_DOCTOR__");
      }
      const candidate = candidates[0];
      const res = await actor.startTelemedicineCall(
        patientId,
        candidate.doctor.id,
        triageSessionId,
        CallModality.video,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return { call: res.ok as TelemedicineCall, candidate };
    },
    onSuccess: ({ call, candidate }) => {
      setActiveCall(call);
      setCallState("active");
      setTab("call");
      toast.success(`Connected to Dr. ${candidate.doctor.name}`);
    },
    onError: (e) => {
      setCallState("idle");
      if (e.message === "__NO_DOCTOR__") {
        setNoDoctor(true);
      } else {
        const reason = errorToString(e);
        toast.error(
          isSw
            ? `Imeshindwa kuanza simu: ${reason}`
            : `Could not start call: ${reason}`,
        );
      }
    },
  });

  const endCall = useMutation({
    mutationFn: async (notes: string) => {
      if (!actor || !activeCall) throw new Error("No call");
      const res = await actor.endTelemedicineCall(activeCall.id, notes);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      setCallState("ended");
      toast.success("Call ended. Notes saved.");
    },
  });

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to access telemedicine consultations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="telemedicine.complete_profile.button"
            >
              <Link to="/profile">Complete registration</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
          Telemedicine
        </h1>
        <p className="text-muted-foreground mt-1">
          Connect with a licensed doctor for a video consultation.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="connect" data-ocid="telemedicine.tab.connect">
            <Video className="size-4" />
            Connect
          </TabsTrigger>
          <TabsTrigger
            value="call"
            data-ocid="telemedicine.tab.call"
            disabled={!activeCall}
          >
            <PhoneOff className="size-4" />
            Active Call
          </TabsTrigger>
          <TabsTrigger
            value="escalations"
            data-ocid="telemedicine.tab.escalations"
          >
            <FileText className="size-4" />
            Escalations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connect">
          <ConnectPanel
            connecting={connectDoctor.isPending || callState === "connecting"}
            noDoctor={noDoctor}
            onConnect={() => connectDoctor.mutate()}
          />
        </TabsContent>

        <TabsContent value="call">
          {activeCall && callState === "active" ? (
            <CallScreen
              call={activeCall}
              patientId={patientId}
              hospitalMap={hospitalMap}
              onEnd={(notes) => endCall.mutate(notes)}
              ending={endCall.isPending}
            />
          ) : (
            <Card>
              <CardContent className="text-muted-foreground py-10 text-center text-sm">
                No active call. Connect from the Connect tab.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="escalations">
          <EscalationTracker patientId={patientId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * ConnectPanel — the single member-facing entry point to telemedicine. One
 * prominent "Connect to a Doctor" button auto-allocates the next available
 * doctor and starts a video call. Shows a "Connecting..." state while
 * allocating, and a friendly "no doctor available" message with a retry
 * button when allocation returns no candidates. Red-and-white Phelp theme.
 */
function ConnectPanel({
  connecting,
  noDoctor,
  onConnect,
}: {
  connecting: boolean;
  noDoctor: boolean;
  onConnect: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-xl"
      >
        <Card className="border-primary/30 bg-card shadow-crimson-lg">
          <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
            <div className="bg-gradient-primary relative flex size-24 items-center justify-center rounded-full shadow-crimson">
              {connecting ? (
                <Loader2 className="text-primary-foreground size-10 animate-spin" />
              ) : (
                <Video className="text-primary-foreground size-10" />
              )}
              {connecting && (
                <span className="absolute -inset-2 rounded-full border-2 border-primary/30" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="font-display text-2xl font-bold text-foreground">
                {connecting ? "Connecting..." : "Connect to a Doctor"}
              </h2>
              <p className="text-muted-foreground max-w-md text-sm">
                {connecting
                  ? "Finding the next available doctor and starting your video call. This usually takes a few seconds."
                  : "Tap below to be connected with the next available licensed doctor for a video consultation. No need to browse — we'll match you automatically."}
              </p>
            </div>

            {noDoctor ? (
              <div
                className="bg-muted/40 border-border flex w-full flex-col items-center gap-3 rounded-lg border p-4"
                data-ocid="telemedicine.connect.empty_state"
              >
                <p className="text-foreground text-sm font-medium">
                  No doctor is currently available. Please try again.
                </p>
                <Button
                  onClick={onConnect}
                  disabled={connecting}
                  className="shadow-crimson"
                  data-ocid="telemedicine.connect.retry_button"
                >
                  {connecting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Video className="size-4" />
                  )}
                  Try again
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                onClick={onConnect}
                disabled={connecting}
                className="shadow-crimson-lg h-14 px-8 text-base"
                data-ocid="telemedicine.connect.primary_button"
              >
                {connecting ? (
                  <>
                    <Loader2 className="size-5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Video className="size-5" />
                    Connect to a Doctor
                  </>
                )}
              </Button>
            )}

            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <ShieldAlert className="size-3.5" />
              For emergencies, call the ambulance service directly.
            </p>

            <Link
              to="/telemedicine/doctors"
              className="text-primary hover:text-primary/80 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 transition-smooth hover:underline"
              data-ocid="telemedicine.connect.browse_doctors.link"
            >
              <Stethoscope className="size-3.5" />
              {t("telemedicine.doctors.browseDoctors")}
            </Link>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function CallScreen({
  call,
  patientId,
  hospitalMap,
  onEnd,
  ending,
}: {
  call: TelemedicineCall;
  patientId: bigint;
  hospitalMap: Map<string, Hospital>;
  onEnd: (notes: string) => void;
  ending: boolean;
}) {
  const { actor } = useAuthenticatedBackend();
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [notes, setNotes] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [showPrescription, setShowPrescription] = useState(false);
  const [showVitalsForm, setShowVitalsForm] = useState(false);

  // Fetch the latest call state so the vitals display stays in sync after
  // saves (the VitalsForm invalidates this query on success).
  const callQuery = useQuery<TelemedicineCall | null>({
    queryKey: ["telemedicine-call", call.id.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCall(call.id);
    },
    enabled: !!actor,
  });
  const currentVitals: Vitals | undefined = callQuery.data?.vitals;

  // Fetch the doctor's profile so we can show their name, specialization,
  // hospital, branch, and region in the call header instead of the raw id.
  const doctorQuery = useQuery<Doctor | null>({
    queryKey: ["doctor", call.doctorId.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDoctor(call.doctorId);
    },
    enabled: !!actor,
  });
  const doctor = doctorQuery.data ?? null;

  // Resolve the doctor's hospital name. Prefer the parent's hospitalMap if
  // the hospital is already loaded; otherwise fetch it on demand.
  const hospitalFromMap = hospitalMap.get(doctor?.hospitalId.toString() ?? "");
  const hospitalQuery = useQuery<Hospital | null>({
    queryKey: ["hospital", doctor?.hospitalId.toString() ?? ""],
    queryFn: async () => {
      if (!actor || !doctor) return null;
      return actor.getHospital(doctor.hospitalId);
    },
    enabled: !!actor && !!doctor && !hospitalFromMap,
  });
  const hospital = hospitalFromMap ?? hospitalQuery.data ?? null;

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const fmt = (s: number) =>
    `${Math.floor(s / 60)
      .toString()
      .padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
  const isIvr = call.modality === CallModality.ivr;

  return (
    <div className="flex flex-col gap-4">
      {/* Doctor profile header */}
      <Card className="border-primary/30 bg-card shadow-subtle">
        <CardContent className="flex items-start gap-4 py-5">
          <Avatar className="border-border size-14 border">
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
              {doctorQuery.isLoading
                ? "…"
                : (doctor?.name ?? "Dr")
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            {doctorQuery.isLoading ? (
              <div
                className="flex items-center gap-2"
                data-ocid="telemedicine.call.doctor.loading_state"
              >
                <Loader2 className="text-primary size-4 animate-spin" />
                <span className="text-muted-foreground text-sm">
                  Loading doctor profile…
                </span>
              </div>
            ) : doctor ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-foreground font-display text-lg font-semibold">
                    Dr. {doctor.name}
                  </h2>
                  {isVerified(doctor.verificationStatus) && (
                    <BadgeCheck
                      className="text-success size-4 shrink-0"
                      aria-label="Verified doctor"
                    />
                  )}
                </div>
                <p className="text-muted-foreground text-sm">
                  {doctor.specialization}
                </p>
                <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="flex items-center gap-1">
                    <Stethoscope className="size-3" />
                    {hospital?.name ?? "Unknown hospital"}
                    {doctor.branchName ? ` · ${doctor.branchName}` : ""}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" />
                    {doctor.region}
                  </span>
                </div>
              </>
            ) : (
              <div
                className="text-muted-foreground text-sm"
                data-ocid="telemedicine.call.doctor.empty_state"
              >
                Doctor profile unavailable (#{call.doctorId.toString()}).
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Call viewport */}
      <Card className="border-primary/30 overflow-hidden shadow-crimson">
        <div className="bg-gradient-primary relative flex aspect-video items-center justify-center">
          {isIvr ? (
            <div className="flex flex-col items-center gap-3 text-primary-foreground">
              <Volume2 className="size-12" />
              <p className="font-medium">IVR Voice Call</p>
              <p className="text-sm opacity-80">Legacy audio fallback</p>
            </div>
          ) : videoOff ? (
            <div className="flex flex-col items-center gap-3 text-primary-foreground">
              <Avatar className="size-20 border-2 border-primary-foreground/30">
                <AvatarFallback className="bg-primary-foreground/10 text-primary-foreground text-2xl font-bold">
                  Dr
                </AvatarFallback>
              </Avatar>
              <p className="font-medium">Camera off</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-primary-foreground">
              <Video className="size-12" />
              <p className="font-medium">Video call in progress</p>
            </div>
          )}
          {/* Self view */}
          <div className="bg-card/20 absolute right-3 bottom-3 flex size-24 items-center justify-center rounded-lg border border-primary-foreground/20 backdrop-blur">
            <span className="text-primary-foreground text-xs">You</span>
          </div>
          {/* Timer */}
          <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-foreground/30 px-3 py-1 text-primary-foreground text-sm backdrop-blur">
            <Clock className="size-3.5" />
            {fmt(seconds)}
          </div>
        </div>
        <CardContent className="flex items-center justify-center gap-3 py-4">
          <CallButton
            icon={muted ? MicOff : Mic}
            active={!muted}
            onClick={() => setMuted((m) => !m)}
            label={muted ? "Unmute" : "Mute"}
            marker="telemedicine.mute.button"
          />
          {!isIvr && (
            <CallButton
              icon={videoOff ? VideoOff : Video}
              active={!videoOff}
              onClick={() => setVideoOff((v) => !v)}
              label={videoOff ? "Camera on" : "Camera off"}
              marker="telemedicine.video.button"
            />
          )}
          <button
            type="button"
            onClick={() => onEnd(notes)}
            disabled={ending}
            data-ocid="telemedicine.endcall.button"
            aria-label="End call"
            className="bg-destructive hover:bg-destructive/90 flex size-14 items-center justify-center rounded-full text-destructive-foreground transition-smooth disabled:opacity-50"
          >
            {ending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <PhoneOff className="size-5" />
            )}
          </button>
        </CardContent>
      </Card>

      {/* IVR fallback indicator */}
      {isIvr && (
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="flex items-center gap-3 py-4">
            <Volume2 className="text-warning size-5" />
            <p className="text-foreground text-sm">
              IVR fallback active — this patient is on a legacy voice line
              without video support.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Triage conversation review */}
      <TriageConversationReview
        triageSessionId={call.triageSessionId}
        marker="telemedicine.call.triage"
      />

      {/* AI preliminary diagnosis — doctor review */}
      {call.triageSessionId != null && (
        <DiagnosisReviewCard
          triageSessionId={call.triageSessionId}
          marker="telemedicine.call.diagnosis"
        />
      )}

      {/* Vitals — captured at the telemedicine stage, not during triage */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <Activity className="size-5" />
              </div>
              <div>
                <CardTitle className="text-base">Vitals</CardTitle>
                <CardDescription className="text-xs">
                  Recorded during this consultation
                </CardDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowVitalsForm((s) => !s)}
              aria-expanded={showVitalsForm}
              data-ocid="telemedicine.vitals.toggle"
            >
              <Activity className="size-4" />
              {showVitalsForm ? "Hide form" : "Record vitals"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <VitalsDisplay
            vitals={currentVitals}
            marker="telemedicine.vitals.display"
          />
          <AnimatePresence initial={false}>
            {showVitalsForm && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="bg-muted/40 rounded-lg p-4">
                  <VitalsForm
                    callId={call.id}
                    initial={currentVitals}
                    marker="telemedicine.vitals.form"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Notes & prescription */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="text-primary size-5" />
              <CardTitle className="text-lg">Call notes</CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPrescription((s) => !s)}
              data-ocid="telemedicine.prescription.toggle"
            >
              <Pill className="size-4" />
              {showPrescription ? "Hide" : "Add"} prescription
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              Consultation notes
            </Label>
            <Textarea
              placeholder="Symptoms observed, advice given, follow-up plan..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              data-ocid="telemedicine.notes.input"
            />
          </div>
          {showPrescription && (
            <PrescriptionForm
              callId={call.id}
              doctorId={call.doctorId}
              patientId={patientId}
            />
          )}
          <div className="flex justify-end">
            <Button
              onClick={() => onEnd(notes)}
              disabled={ending || !notes}
              className="shadow-crimson"
              data-ocid="telemedicine.save.button"
            >
              {ending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PhoneOff className="size-4" />
              )}
              End call & save
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CallButton({
  icon: Icon,
  active,
  onClick,
  label,
  marker,
}: {
  icon: typeof Mic;
  active: boolean;
  onClick: () => void;
  label: string;
  marker: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-ocid={marker}
      aria-label={label}
      className={`flex size-14 items-center justify-center rounded-full transition-smooth ${
        active
          ? "bg-card border-border border text-foreground hover:bg-muted"
          : "bg-primary text-primary-foreground"
      }`}
    >
      <Icon className="size-5" />
    </button>
  );
}

function PrescriptionForm({
  callId,
  doctorId,
  patientId,
}: { callId: bigint; doctorId: bigint; patientId: bigint }) {
  const { actor } = useAuthenticatedBackend();
  const [medication, setMedication] = useState("");
  const [dosage, setDosage] = useState("");
  const [instructions, setInstructions] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.addPrescription(
        callId,
        patientId,
        doctorId,
        medication,
        dosage,
        instructions,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Prescription saved");
      setMedication("");
      setDosage("");
      setInstructions("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className="bg-muted/40 flex flex-col gap-3 rounded-lg p-4"
    >
      <p className="text-foreground flex items-center gap-2 text-sm font-semibold">
        <Pill className="text-primary size-4" />
        New prescription
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="mb-1 block text-xs font-medium">Medication</Label>
          <Input
            value={medication}
            onChange={(e) => setMedication(e.target.value)}
            placeholder="Amoxicillin 500mg"
            data-ocid="telemedicine.prescription.medication.input"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs font-medium">Dosage</Label>
          <Input
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="1 tablet, 3x daily"
            data-ocid="telemedicine.prescription.dosage.input"
          />
        </div>
      </div>
      <div>
        <Label className="mb-1 block text-xs font-medium">Instructions</Label>
        <Textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Take with food. Complete full course."
          rows={2}
          data-ocid="telemedicine.prescription.instructions.input"
        />
      </div>
      <Button
        size="sm"
        onClick={() => save.mutate()}
        disabled={save.isPending || !medication}
        className="w-fit"
        data-ocid="telemedicine.prescription.save_button"
      >
        {save.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        Save prescription
      </Button>
    </motion.div>
  );
}

function EscalationTracker({ patientId }: { patientId: bigint }) {
  const { actor } = useAuthenticatedBackend();
  const [reviewSessionId, setReviewSessionId] = useState<bigint | null>(null);
  const sessionsQuery = useQuery({
    queryKey: ["triage-sessions-patient", patientId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listTriageSessionsForPatient(patientId);
    },
    enabled: !!actor,
  });
  const escalated = sessionsQuery.data?.filter((s) => s.escalated) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="text-primary size-5" />
            <CardTitle className="text-lg">Escalation status</CardTitle>
          </div>
          <CardDescription>
            Triaged sessions that were escalated to a doctor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {escalated.length === 0 ? (
            <p
              className="text-muted-foreground text-sm"
              data-ocid="telemedicine.escalation.empty_state"
            >
              No escalations yet. Severe triage results will appear here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {escalated.map((s, i) => {
                const isOpen = reviewSessionId === s.id;
                return (
                  <div
                    key={s.id.toString()}
                    data-ocid={`telemedicine.escalation.item.${i + 1}`}
                    className="bg-muted/40 rounded-lg"
                  >
                    <div className="flex items-center justify-between p-3">
                      <div>
                        <p className="text-foreground font-medium">
                          Session #{s.id.toString()}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {new Date(Number(s.startedAt) / 1e6).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={s.escalated ? "default" : "secondary"}>
                          {s.escalated ? "Escalated" : "Resolved"}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setReviewSessionId((cur) =>
                              cur === s.id ? null : s.id,
                            )
                          }
                          aria-expanded={isOpen}
                          aria-controls={`triage-review-${s.id.toString()}`}
                          data-ocid={`telemedicine.escalation.review_button.${i + 1}`}
                        >
                          <MessageSquareText className="size-4" />
                          {isOpen ? "Hide" : "Review"}
                        </Button>
                      </div>
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`triage-review-${s.id.toString()}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <div className="px-3 pb-3">
                            <TriageConversationReview
                              triageSessionId={s.id}
                              defaultOpen
                              marker={`telemedicine.escalation.triage.${i + 1}`}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * DiagnosisReviewCard — fetches and renders the AI-generated preliminary
 * diagnosis for a triage session via actor.getDiagnosis(sessionId). Shows a
 * ranked list of possible conditions (with rationale and confidence), red-flag
 * warnings, an overall severity badge, the recommendation, and the disclaimer.
 * Red-and-white theme: red accents for severe items and red flags.
 */
function DiagnosisReviewCard({
  triageSessionId,
  marker = "telemedicine.diagnosis",
}: {
  triageSessionId: bigint;
  marker?: string;
}) {
  const { actor } = useAuthenticatedBackend();

  const diagnosisQuery = useQuery<PreliminaryDiagnosis | null>({
    queryKey: ["diagnosis", triageSessionId.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDiagnosis(triageSessionId);
    },
    enabled: !!actor,
    retry: false,
  });

  const diagnosis = diagnosisQuery.data;
  const isLoading = diagnosisQuery.isLoading;
  const isError = diagnosisQuery.isError;

  const severityMap: Record<
    SeverityTier,
    { label: string; cls: string; icon: typeof ShieldAlert }
  > = {
    [SeverityTier.red]: {
      label: "Critical",
      cls: "bg-destructive/10 text-destructive border-destructive/40",
      icon: ShieldAlert,
    },
    [SeverityTier.amber]: {
      label: "Urgent",
      cls: "bg-warning/10 text-warning border-warning/30",
      icon: AlertTriangle,
    },
    [SeverityTier.green]: {
      label: "Stable",
      cls: "bg-success/10 text-success border-success/30",
      icon: ShieldAlert,
    },
  };
  const sev = diagnosis ? severityMap[diagnosis.severity] : null;
  const SevIcon = sev?.icon ?? ShieldAlert;

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <Brain className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">
                AI preliminary diagnosis
              </CardTitle>
              <CardDescription className="text-xs">
                Session #{triageSessionId.toString()} · for doctor review
              </CardDescription>
            </div>
          </div>
          {sev && (
            <Badge
              variant="outline"
              className={`${sev.cls} shrink-0`}
              data-ocid={`${marker}.severity.badge`}
            >
              <SevIcon className="size-3.5" />
              {sev.label}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isLoading ? (
          <div
            className="flex items-center justify-center gap-2 py-10"
            data-ocid={`${marker}.loading_state`}
          >
            <Loader2 className="text-primary size-5 animate-spin" />
            <span className="text-muted-foreground text-sm">
              Loading diagnosis…
            </span>
          </div>
        ) : isError ? (
          <div
            className="bg-destructive/5 border-destructive/30 text-destructive flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm"
            data-ocid={`${marker}.error_state`}
          >
            <p>Could not load the preliminary diagnosis.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => diagnosisQuery.refetch()}
              data-ocid={`${marker}.retry_button`}
            >
              Try again
            </Button>
          </div>
        ) : !diagnosis ? (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid={`${marker}.empty_state`}
          >
            <Brain className="text-muted-foreground/50 size-8" />
            <p>No preliminary diagnosis is available for this session yet.</p>
          </div>
        ) : (
          <>
            {/* Ranked conditions */}
            {diagnosis.conditions.length > 0 && (
              <div className="flex flex-col gap-2">
                <h4 className="text-foreground text-sm font-semibold">
                  Possible conditions
                </h4>
                <ol className="flex flex-col gap-2">
                  {diagnosis.conditions.map((c, i) => (
                    <ConditionRow
                      key={`cond-${i}-${c.conditionLabel}`}
                      condition={c}
                      rank={i + 1}
                      marker={marker}
                    />
                  ))}
                </ol>
              </div>
            )}

            {/* Red flags */}
            {diagnosis.redFlags.length > 0 && (
              <div className="flex flex-col gap-2">
                <h4 className="text-destructive flex items-center gap-1.5 text-sm font-semibold">
                  <AlertTriangle className="size-4" />
                  Red flags
                </h4>
                <div className="flex flex-col gap-2">
                  {diagnosis.redFlags.map((f, i) => (
                    <RedFlagRow
                      key={`flag-${i}-${f.symptom}`}
                      flag={f}
                      marker={marker}
                      index={i + 1}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Recommendation */}
            {diagnosis.recommendation && (
              <div className="bg-primary/5 border-primary/20 rounded-lg border p-3">
                <p className="text-foreground text-sm">
                  <span className="font-semibold">Recommendation: </span>
                  {diagnosis.recommendation}
                </p>
              </div>
            )}

            {/* Disclaimer */}
            {diagnosis.disclaimer && (
              <div className="text-muted-foreground flex items-start gap-2 text-xs">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                <p>{diagnosis.disclaimer}</p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ConditionRow({
  condition,
  rank,
  marker,
}: {
  condition: DiagnosisCondition;
  rank: number;
  marker: string;
}) {
  const t = useT();
  return (
    <li
      className="bg-muted/40 flex flex-col gap-1 rounded-lg p-3"
      data-ocid={`${marker}.condition.item.${rank}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
            {rank}
          </span>
          <span className="text-foreground font-medium">
            {condition.conditionLabel}
          </span>
        </div>
        <Badge
          variant="outline"
          className="bg-primary/5 text-primary shrink-0"
          data-ocid={`${marker}.confidence.badge.${rank}`}
        >
          {t("telemedicine.diagnosis.rankLabel").replace(
            "{rank}",
            condition.confidenceRank.toString(),
          )}
        </Badge>
      </div>
      {condition.rationale && (
        <p className="text-muted-foreground pl-8 text-xs">
          {condition.rationale}
        </p>
      )}
    </li>
  );
}

function RedFlagRow({
  flag,
  marker,
  index,
}: {
  flag: RedFlag;
  marker: string;
  index: number;
}) {
  return (
    <div
      className="bg-destructive/5 border-destructive/30 flex flex-col gap-1.5 rounded-lg border p-3"
      data-ocid={`${marker}.redflag.item.${index}`}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="text-destructive size-4 shrink-0" />
        <span className="text-foreground text-sm font-medium">
          {flag.symptom}
        </span>
      </div>
      <div className="text-muted-foreground pl-6 text-xs">
        Standard: {flag.standard}
      </div>
      {flag.matchedKeywords.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pl-6">
          {flag.matchedKeywords.map((kw, k) => (
            <Badge
              key={`kw-${index}-${k}-${kw}`}
              variant="outline"
              className="bg-destructive/10 text-destructive border-destructive/20 text-[10px]"
            >
              {kw}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * TriageConversationReview — collapsible panel that fetches and displays the
 * full triage conversation transcript for a given triageSessionId using the
 * getTriageConversation backend method. Renders via ConversationThread with
 * the "doctor" variant. Hides gracefully when there is no triageSessionId.
 */
function TriageConversationReview({
  triageSessionId,
  defaultOpen = false,
  marker = "telemedicine.triage",
}: {
  triageSessionId: bigint | null | undefined;
  defaultOpen?: boolean;
  marker?: string;
}) {
  const t = useT();
  const { actor } = useAuthenticatedBackend();
  const [open, setOpen] = useState(defaultOpen);

  const conversationQuery = useQuery<TriageConversation | null>({
    queryKey: ["triage-conversation", triageSessionId?.toString()],
    queryFn: async () => {
      if (!actor || triageSessionId == null) return null;
      const res = await actor.getTriageConversation(triageSessionId);
      if (res.__kind__ === "err") {
        throw new Error(errorToString(res.err));
      }
      return res.ok;
    },
    enabled: !!actor && triageSessionId != null && open,
    retry: false,
  });

  // No triage session associated — hide the review affordance entirely.
  if (triageSessionId == null) return null;

  const steps: TriageStep[] = conversationQuery.data?.steps ?? [];
  const isLoading = conversationQuery.isLoading;
  const isError = conversationQuery.isError;

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          data-ocid={`${marker}.toggle`}
          className="flex w-full items-center justify-between gap-2 text-left transition-smooth"
        >
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <MessageSquareText className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base">
                {t("triage.conversation.title")}
              </CardTitle>
              <CardDescription className="text-xs">
                Session #{triageSessionId.toString()} · doctor review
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
              {isLoading ? (
                <div
                  className="flex items-center justify-center gap-2 py-10"
                  data-ocid={`${marker}.loading_state`}
                >
                  <Loader2 className="text-primary size-5 animate-spin" />
                  <span className="text-muted-foreground text-sm">
                    Loading conversation…
                  </span>
                </div>
              ) : isError ? (
                <div
                  className="bg-destructive/5 border-destructive/30 text-destructive flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm"
                  data-ocid={`${marker}.error_state`}
                >
                  <p>Could not load the triage conversation.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => conversationQuery.refetch()}
                    data-ocid={`${marker}.retry_button`}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <ConversationThread
                  steps={steps}
                  variant="doctor"
                  marker={marker}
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
