import {
  CallModality,
  type Doctor,
  Language,
  type PreliminaryDiagnosis,
  type RankedCandidate,
  SeverityTier,
  type TriageSession,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { ChatInput } from "@/components/ChatInput";
import { ChatMessage } from "@/components/ChatMessage";
import { VoiceInputButton } from "@/components/triage/VoiceInputButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useIsAiConfigured } from "@/hooks/use-ai-settings";
import { useRetryToast } from "@/hooks/use-retry-toast";
import type { SpeechLang } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import type { TranslationKey } from "@/lib/i18n";
import {
  type RegistrationRole,
  interfaceFromRole,
  useAuth,
  useAuthenticatedBackend,
} from "@/stores/auth-store";
import { useI18nStore } from "@/stores/i18n-store";
import {
  type AiResponse,
  type TriageStepAnswer,
  useTriageLanguage,
  useTriageStore,
} from "@/stores/triage-store";
import { useVoiceOutputStore } from "@/stores/voice-output-store";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Languages,
  Loader2,
  LogIn,
  RotateCcw,
  Settings,
  ShieldAlert,
  Stethoscope,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { motion } from "motion/react";
import {
  Fragment,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

type Step = "chat" | "results";

/**
 * OLDCARTS clinical reasoning dimensions, mapped to bilingual thinking-hint
 * i18n keys. The thinking bubble rotates through these so the agent's
 * deliberation feels transparent — like ChatGPT's reasoning display — and
 * reflects the systematic symptom-probing framework the backend follows.
 * The three keys mirror the backend's straight-to-the-point assessment
 * pipeline: analyze symptoms, check for warning signs, then prepare the
 * structured assessment.
 */
const THINKING_HINT_KEYS: TranslationKey[] = [
  "triage.thinking.hint.analyzing",
  "triage.thinking.hint.warning",
  "triage.thinking.hint.preparing",
];

function localeToSpeechLang(locale: "english" | "swahili"): SpeechLang {
  return locale === "swahili" ? "sw" : "en";
}

/**
 * resolveRealError — surface the REAL backend error message captured by the
 * mutation's mutationFn (via errorToString(res.err)) instead of a generic
 * masking string. The mutation's `error.message` carries the actionable
 * backend variant (e.g. #forbidden, #notFound, #aiConfigError { message })
 * translated to a human-readable string by errorToString.
 *
 * Falls back to the provided generic i18n body when:
 *   - the real error message is empty/whitespace, OR
 *   - the real error is a known non-actionable transport string that carries
 *     no backend signal (e.g. "Backend not ready", "No patient profile",
 *     "No session" — these are frontend-side guards, not backend errors the
 *     user can act on differently from the generic retry guidance).
 *
 * The fallback is already locale-resolved by the caller (passed in as a
 * pre-translated i18n body), so this helper stays locale-agnostic.
 */
function resolveRealError(
  realError: string | undefined,
  fallbackBody: string,
): string {
  if (!realError) return fallbackBody;
  const trimmed = realError.trim();
  if (!trimmed) return fallbackBody;
  const NON_ACTIONABLE = new Set([
    "Backend not ready",
    "No patient profile",
    "No session",
  ]);
  if (NON_ACTIONABLE.has(trimmed)) return fallbackBody;
  return trimmed;
}

function severityBadge(s: SeverityTier) {
  if (s === SeverityTier.red)
    return {
      label: "Red — emergency",
      className: "bg-destructive text-destructive-foreground",
      icon: AlertTriangle,
    };
  if (s === SeverityTier.amber)
    return {
      label: "Amber — see a GP",
      className: "bg-warning text-warning-foreground",
      icon: ShieldAlert,
    };
  return {
    label: "Green — self-care",
    className: "bg-success text-success-foreground",
    icon: CheckCircle2,
  };
}

export function TriagePage() {
  const t = useT();
  const { wrapWithToast } = useRetryToast();
  // Use the AUTHENTICATED backend actor so the signed-in user's Internet
  // Identity is carried on startTriageSession (and all other triage calls).
  // The backend's startTriageSession checks triageIsPatientOrAdmin(caller,
  // input.patientId) and returns #err(#forbidden) for an anonymous caller —
  // which useBackend() produces. useAuthenticatedBackend() builds the actor
  // from the II identity, so the caller principal matches the patient.
  // The actor is null while the identity is absent or initializing; gate the
  // auto-fire effect on actor presence + isAuthenticated so we never fire
  // startTriageSession with a stale anonymous actor.
  const { actor, isAuthenticated, isInitializing } = useAuthenticatedBackend();
  const { user, roleQuery, patientQuery } = useAuth();
  const configuredQuery = useIsAiConfigured();
  const patientId = user?.patientId;
  const { locale, setLocale } = useI18nStore();
  const triageLang = useTriageLanguage();
  const store = useTriageStore();
  const navigate = useNavigate();

  // Distinguish the "authenticated but no patientId" failure modes so the
  // page never hangs silently on "Preparing your session...". The auto-fire
  // effect (below) gates on `patientId !== undefined`; when the user is
  // signed in and the actor is ready but patientId stays undefined, one of
  // three things is true:
  //   1. roleQuery errored (e.g. backend getCallerUserRole threw) → the
  //      useAuth hydration effect never ran → user stays null → patientId
  //      undefined. Surface "couldn't load your account" + Retry.
  //   2. roleQuery succeeded but patientQuery errored → user may or may not
  //      be hydrated (patientId undefined either way). Same recovery state.
  //   3. roleQuery + patientQuery both succeeded but no patient profile
  //      exists for this principal → user is hydrated with patientId
  //      undefined. Surface "you need a member account" + Register.
  // All three are gated on `isAuthenticated && actor && !isInitializing` so
  // they only fire once the II hydration window has settled — never during
  // the genuine "Preparing your session..." window.
  // NOTE: these vars are declared AFTER startSession (below) because they
  // reference startSession.isPending; the prior partial edit left them
  // above the mutation, which TS rejected as "used before declaration".

  const [step, setStep] = useState<Step>("chat");

  // "Thinking..." indicator — shown as an AI-side chat bubble the moment the
  // patient's symptom description is captured (typed submit OR voice end),
  // before the diagnosis arrives. Set synchronously at the start of handleSend
  // so the user sees immediate feedback; cleared once the diagnosis resolves
  // or fails. NOT shown during the initial disclaimer load — only after a
  // patient submission.
  const [isThinking, setIsThinking] = useState(false);

  // The AI's most recent preliminary diagnosis, rendered inline as an AI chat
  // bubble in the transcript once generation resolves. Multi-turn: each turn
  // appends a new AI reply to store.aiResponses (keyed by step count) so the
  // transcript interleaves user bubbles with their matching AI bubbles. This
  // local field mirrors the latest entry for DiagnosisResultsView gating.
  // Null until the backend returns the first diagnosis.
  const [diagnosis, setDiagnosis] = useState<PreliminaryDiagnosis | null>(null);

  // Diagnosis-generation error — when generateDiagnosis rejects (e.g. the
  // backend returns #err(#forbidden) or a network error), surface an AI-side
  // error bubble with a retry affordance instead of silently failing. Cleared
  // on a successful retry. Null when there is no error.
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);

  const isSw = locale === "swahili";
  const speechLang = localeToSpeechLang(locale);

  // Dr. Love voice output (TTS). The mute/unmute preference is persisted in
  // useVoiceOutputStore; the synthesis hook owns the transient speaking
  // state and the chosen male voice. lastInputWasVoice tracks whether the
  // current turn originated from the microphone (auto-speak) or the typed
  // input (silent unless replay is tapped).
  const voiceOutputEnabled = useVoiceOutputStore((s) => s.voiceOutputEnabled);
  const toggleVoiceOutput = useVoiceOutputStore((s) => s.toggleVoiceOutput);
  const { speak, stop, speakingId, noMaleVoice, supported } =
    useSpeechSynthesis({ lang: speechLang, enabled: voiceOutputEnabled });
  const lastInputWasVoice = useRef(false);

  // Stop any in-flight speech when the member navigates away from triage so
  // the agent does not keep talking after the surface unmounts.
  useEffect(
    () => () => {
      stop();
    },
    [stop],
  );

  // Fetch disclaimer text from backend (fallback to i18n). Used as the first
  // AI chat bubble in the conversation.
  const disclaimerQuery = useQuery({
    queryKey: ["triage-disclaimer", triageLang],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getTriageDisclaimer(triageLang);
    },
    enabled: !!actor,
  });

  // Validate a persisted session on reload. triage-store now persists
  // sessionId (partialize v4), so a page reload reuses the stored session
  // instead of re-firing the auto-fire startTriageSession effect. But the
  // backend may have expired or invalidated that session (e.g. canister
  // upgrade, TTL, or a rejected principal). This query runs on mount when a
  // persisted sessionId exists; if the backend returns null (session
  // expired/invalid), we call store.clearSessionId() so the existing
  // auto-fire effect (which gates on !store.sessionId) re-fires and starts a
  // fresh session. Placed near disclaimerQuery/patientProfileQuery and gated
  // on !!actor && !!store.sessionId so it only runs when there is something
  // to validate. staleTime: Infinity prevents redundant re-validation on
  // refocus; the query is one-shot per persisted session.
  const sessionValidationQuery = useQuery({
    queryKey: ["triage-session-validate", store.sessionId?.toString()],
    queryFn: async () => {
      if (!actor || !store.sessionId) return null;
      return actor.getTriageSession(store.sessionId);
    },
    enabled: !!actor && !!store.sessionId,
    staleTime: Number.POSITIVE_INFINITY,
  });

  // Clear the persisted sessionId when the backend reports the session no
  // longer exists. This unblocks the auto-fire startTriageSession effect
  // (gated on !store.sessionId) so a fresh session is started. Only act on a
  // resolved, non-loading query with a definitive null result — never on a
  // transient error (which could be a network blip) to avoid wiping a valid
  // session on a flaky connection.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally react only to the resolved validation result
  useEffect(() => {
    if (
      store.sessionId &&
      !sessionValidationQuery.isLoading &&
      !sessionValidationQuery.isError &&
      sessionValidationQuery.data === null
    ) {
      store.clearSessionId();
    }
  }, [
    store.sessionId,
    sessionValidationQuery.isLoading,
    sessionValidationQuery.isError,
    sessionValidationQuery.data,
  ]);

  // Fetch the patient's profile to derive the phone prefix (e.g. "+254") for
  // Kenya-aware regional context in the backend's AI prompts. useAuth() does
  // not expose the phone, so we fetch the patient profile separately. The
  // prefix is threaded into generateDiagnosis so the backend can infer local
  // the backend can infer local care pathways (SHA/NHIF, MoH/WHO guidelines).
  const patientProfileQuery = useQuery({
    queryKey: ["triage-patient-profile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyPatientProfile();
    },
    enabled: !!actor,
  });
  const phonePrefix = patientProfileQuery.data?.phone?.match(/^\+\d{1,4}/)?.[0];

  // Start triage session.
  const startSession = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      if (patientId === undefined) throw new Error("No patient profile");
      const res = await actor.startTriageSession({
        patientId,
        language: triageLang,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok as TriageSession;
    },
    onSuccess: (session) => {
      store.startSession(session);
      store.setLanguage(locale);
      // After the backend creates the session (with disclaimerAcknowledged=
      // false), flip it to true via the dedicated actor call. Without this,
      // submitTriageStep and generateDiagnosis both return #err(#
      // forbidden) and the AI never responds. Fire-and-forget here; the
      // dedicated acknowledgeDisclaimer mutation tracks pending/error state
      // for the UI.
      acknowledgeDisclaimer.mutate(session.id);
    },
    onError: () => toast.error("Could not start triage session. Please retry."),
  });

  // Account-state diagnostics — declared here (after startSession) because
  // they reference startSession.isPending. See the comment block above for
  // the three failure modes these vars distinguish.
  const accountReady = isAuthenticated && !!actor && !isInitializing;
  const accountLoadFailed =
    accountReady &&
    !store.sessionId &&
    !startSession.isPending &&
    (roleQuery.isError || patientQuery.isError);
  const noPatientAccount =
    accountReady &&
    !store.sessionId &&
    !startSession.isPending &&
    !accountLoadFailed &&
    !roleQuery.isFetching &&
    !patientQuery.isFetching &&
    roleQuery.isSuccess &&
    patientQuery.isSuccess &&
    patientId === undefined;
  // Identity-hydration window: the II identity is still resolving OR the
  // authenticated actor has not been built from it yet. During this window
  // the session-start effect cannot fire (it gates on `actor`), so
  // store.sessionId stays empty and ChatInput would otherwise be a dead,
  // silently-disabled input. Surface a visible "Preparing your session..."
  // status bubble instead so the user is never stuck without explanation.
  // This is the gap that previously caused the deadlock: accountReady-based
  // recovery blocks (accountLoadFailed / noPatientAccount) only render once
  // the actor exists, so during hydration NONE of them showed — leaving a
  // dead input. identityHydrating covers that gap and is NOT gated on
  // accountReady. Declared AFTER accountLoadFailed/noPatientAccount because
  // it references them (TS used-before-declaration guard).
  const identityHydrating =
    !store.sessionId &&
    !startSession.isPending &&
    !startSession.isError &&
    (isInitializing || (isAuthenticated && !actor)) &&
    !accountLoadFailed &&
    !noPatientAccount;
  const handleRetryAccountLoad = () => {
    void roleQuery.refetch();
    void patientQuery.refetch();
  };

  // Acknowledge the triage disclaimer on the backend. This is the ONLY way
  // to flip the session's disclaimerAcknowledged flag to true, which
  // submitTriageStep and generateDiagnosis both require. ChatInput
  // stays disabled until this resolves successfully.
  const acknowledgeDisclaimer = useMutation({
    mutationFn: async (sessionId: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.acknowledgeTriageDisclaimer(sessionId);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok as TriageSession;
    },
    onSuccess: () => {
      // Keep local store state in sync with the backend's flipped flag.
      store.acknowledgeDisclaimer();
    },
    onError: () =>
      toast.error(
        isSw
          ? "Imeshindwa kuthibitisha onyo. Tafadhali jaribu tena."
          : "Could not acknowledge the disclaimer. Please retry.",
      ),
  });

  // Submit a triage step. Single-turn triage: TriageStepInput is now
  // { stepId, answer, sessionId } — no question field, since the AI no longer
  // asks follow-up questions.
  const submitStep = useMutation({
    mutationFn: async (s: TriageStepAnswer) => {
      if (!actor || !store.sessionId) throw new Error("No session");
      const res = await actor.submitTriageStep({
        sessionId: store.sessionId,
        stepId: s.stepId,
        answer: s.answer,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onError: () => toast.error("Could not save your answer. Please retry."),
  });

  // Generate the preliminary diagnosis from the patient's symptom description
  // and any follow-up messages. Multi-turn triage: each submit triggers a new
  // diagnosis that appends to the transcript as a fresh AI bubble.
  const generateDiagnosis = useMutation({
    mutationFn: async () => {
      if (!actor || !store.sessionId) throw new Error("No session");
      // Capture the narrowed sessionId into a local const so the narrowing
      // survives the wrapWithToast arrow closure (TS cannot narrow object
      // property accesses across closure boundaries).
      const sessionId = store.sessionId;
      // Wrap the external OpenAI triage call with the retry+toast queue.
      // wrapWithToast delegates to withRetry (exponential backoff) and
      // surfaces a non-blocking "Retrying…" toast via sonner on first failure,
      // dismissing it on success or replacing it with toast.error on final
      // failure. OpenAI key handling is untouched — only the call site is
      // wrapped.
      const res = await wrapWithToast(() =>
        actor.generateDiagnosis({
          sessionId,
          language: triageLang,
          steps: store.steps.map((s) => ({
            stepId: BigInt(s.stepId),
            answer: s.answer,
          })),
          phonePrefix,
        }),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok.diagnosis;
    },
    onError: () =>
      toast.error(
        isSw
          ? "Imeshindwa kutoa utambuzi. Tafadhali jaribu tena."
          : "Could not generate diagnosis. Please retry.",
      ),
  });

  // Start the backend session once on mount when the patient is registered
  // AND the authenticated actor is ready. The chat is the entry point — no
  // separate disclaimer/language step.
  //
  // GUARDS (in order):
  //   1. actor must be present — useAuthenticatedBackend() returns null
  //      while the II identity is absent or initializing. Firing
  //      startTriageSession with a null actor would throw inside the
  //      mutationFn ("Backend not ready") and surface a spurious error.
  //   2. !isInitializing — there is a hydration window where II is still
  //      resolving the identity. Wait for it to settle before firing so we
  //      don't race the actor into existence.
  //   3. isAuthenticated — if the user is not signed in (and not
  //      initializing), do NOT auto-fire. The authRequired sign-in prompt
  //      (wired in ChatTranscript via onSignIn/onRegister) surfaces instead,
  //      so the user is never silently stuck on "Preparing your session...".
  //   4. patientId !== undefined — the patient profile must be loaded.
  //   5. !store.sessionId && !startSession.isPending — fire exactly once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally run once on mount; startSession is a stable mutation object
  useEffect(() => {
    if (
      actor &&
      !isInitializing &&
      isAuthenticated &&
      patientId !== undefined &&
      !store.sessionId &&
      !startSession.isPending
    ) {
      startSession.mutate();
    }
  }, [actor, isInitializing, isAuthenticated, patientId, store.sessionId]);

  /**
   * Handle the patient's message: persist it locally + to the backend, then
   * ask the AI for a preliminary diagnosis. Multi-turn triage: the diagnosis
   * renders inline as a new AI chat bubble in the transcript, and the
   * conversation stays open — the input remains enabled so the patient can
   * send follow-up messages. If diagnosis generation fails, surface an error
   * bubble with a retry affordance instead of silently ending.
   */
  const handleSend = async (answer: string) => {
    if (!store.sessionId) return;
    // Cancel any in-flight speech when a new message is sent so the agent
    // does not keep talking over the patient's next turn.
    stop();
    // Clear any prior diagnosis error — the patient is sending a fresh
    // message.
    setDiagnosisError(null);
    // Show the thinking indicator immediately — the patient's input has been
    // captured (typed submit or voice end) and the agent is preparing the
    // diagnosis. Set synchronously so the bubble appears before any await.
    setIsThinking(true);
    const stepId = BigInt(store.steps.length + 1);
    const stepRecord: TriageStepAnswer = {
      stepId,
      answer,
    };
    store.addStep(stepRecord);
    // Persist the step to the backend BEFORE generating the diagnosis so the
    // AI assesses the full conversation history. Awaiting the mutation closes
    // the race that could cause the diagnosis to be computed against an empty
    // history.
    await submitStep.mutateAsync(stepRecord);

    try {
      const result = await generateDiagnosis.mutateAsync();
      // The diagnosis replaces the thinking indicator as a new AI bubble.
      setIsThinking(false);
      setDiagnosis(result);
      // Multi-turn: append to the transcript history (keyed by step count)
      // and keep the conversation open. Do NOT finalize the session — the
      // patient may send follow-up messages.
      store.setDiagnosis(result);
      // Auto-speak the diagnosis ONLY when this turn originated from the
      // microphone. Typed messages stay silent unless the member taps the
      // replay affordance on the AI bubble.
      if (lastInputWasVoice.current && voiceOutputEnabled && supported) {
        const speechText = `${result.recommendation || ""} ${
          result.possibleCauses?.map((c) => c.clusterLabel || "").join(". ") ||
          ""
        }`
          .replace(/\*\*/g, "")
          .trim();
        if (speechText) speak(speechText, { id: `ai-${store.steps.length}` });
      }
    } catch {
      // Do NOT swallow the error to null — that silently ends the
      // conversation with no AI bubble. Surface an error bubble with a retry
      // affordance and keep the conversation open so the patient can retry.
      setIsThinking(false);
      setDiagnosisError(
        isSw
          ? "Samahu, nilikosa kutoa utambuzi. Tafadhali jaribu tena."
          : "Sorry, I had trouble producing a diagnosis. Please try again.",
      );
    }
  };

  /**
   * Retry the last failed diagnosis generation. Reuses the same recorded
   * conversation history so the conversation state stays consistent. Clears
   * the error bubble and re-shows the thinking indicator while the retry is
   * in flight. Multi-turn: keeps the conversation open after success.
   */
  const handleRetryDiagnosis = async () => {
    if (!store.sessionId) return;
    setDiagnosisError(null);
    setIsThinking(true);
    try {
      const result = await generateDiagnosis.mutateAsync();
      setIsThinking(false);
      setDiagnosis(result);
      store.setDiagnosis(result);
    } catch {
      setIsThinking(false);
      setDiagnosisError(
        isSw
          ? "Samahu, nilikosa kutoa utambuzi. Tafadhali jaribu tena."
          : "Sorry, I had trouble producing a diagnosis. Please try again.",
      );
    }
  };

  const handleRestart = () => {
    store.reset();
    setDiagnosis(null);
    setDiagnosisError(null);
    setStep("chat");
    // Re-fire the session start only when the authenticated actor is ready
    // and the user is signed in — mirrors the auto-fire effect guards so a
    // restart never throws "Backend not ready" or fires with an anonymous
    // actor.
    if (
      actor &&
      !isInitializing &&
      isAuthenticated &&
      patientId !== undefined
    ) {
      startSession.mutate();
    }
  };

  const isGeneratingDiagnosis = generateDiagnosis.isPending;
  const isSubmitting = submitStep.isPending;
  const isBusy = isGeneratingDiagnosis || isSubmitting;

  const conversationMarker = useMemo(() => "triage.conversation", []);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="mb-3 flex items-center gap-3">
          <BackButton
            fallback="/member"
            marker="triage.back_button"
            className="shadow-crimson"
          />
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Activity className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t("nav.triage")}
            </h1>
            <p className="text-muted-foreground truncate text-sm">
              {isSw
                ? "Tathmini ya dalili kama mazungumzo ya kawaida."
                : "Symptom assessment as a natural conversation."}
            </p>
          </div>
          {/* Language toggle — kept in the header per requirements. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLocale(isSw ? "english" : "swahili")}
            data-ocid="triage.language.toggle"
            className="shadow-crimson gap-1.5"
            aria-label={t("nav.language")}
          >
            <Languages className="size-4" />
            {isSw ? "English" : "Kiswili"}
          </Button>
          {/* Speaker toggle — beside the language toggle, always visible
              (not icon-only). Persists the mute/unmute preference across
              sessions via useVoiceOutputStore. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleVoiceOutput}
            data-ocid="triage.voice.toggle"
            className="shadow-crimson gap-1.5"
            aria-label={
              voiceOutputEnabled
                ? t("triage.voice.outputToggle.on")
                : t("triage.voice.outputToggle.off")
            }
            title={
              voiceOutputEnabled
                ? t("triage.voice.outputToggle.on")
                : t("triage.voice.outputToggle.off")
            }
          >
            {voiceOutputEnabled ? (
              <Volume2 className="size-4" />
            ) : (
              <VolumeX className="size-4" />
            )}
            {voiceOutputEnabled
              ? t("triage.voice.outputToggle.on")
              : t("triage.voice.outputToggle.off")}
          </Button>
          {noMaleVoice && supported && (
            <p className="text-muted-foreground text-xs">
              {t("triage.voice.noMaleVoice")}
            </p>
          )}
        </div>
      </motion.header>

      {/* STEP: Chat — free-flowing conversational Q&A */}
      {step === "chat" && (
        <motion.div
          key="chat"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {" "}
          <Card className="shadow-crimson flex flex-col overflow-hidden">
            {interfaceFromRole(user?.registrationRole) === "staff" &&
              configuredQuery.data === false && (
                <div className="bg-primary/10 border-primary/30 text-primary flex items-center justify-between gap-3 border-b px-4 py-2 text-sm">
                  <span>
                    {t("aiSettings.triageBanner.text" as TranslationKey)}
                  </span>
                  <Link
                    to="/settings/ai"
                    className="text-primary underline underline-offset-2 hover:opacity-80"
                    data-ocid="triage.ai_banner.link"
                  >
                    {t("aiSettings.triageBanner.link" as TranslationKey)}
                  </Link>
                </div>
              )}
            <CardHeader className="border-border border-b bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Stethoscope className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg">
                    {isSw ? "Mazungumzo na Dr. Love" : "Chat with Dr. Love"}
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    {isSw
                      ? "Eleza dalili zako nami nikusaidie kupunguza chanzo."
                      : "Describe your symptoms and I will help narrow down the cause."}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col gap-0 p-0">
              {/* Chat transcript — single-turn triage: disclaimer as the
                  first AI bubble, the patient's symptom description as a
                  single user bubble, then the AI's preliminary diagnosis as a
                  single AI bubble. While the diagnosis is being generated, a
                  "thinking" indicator stands in for the diagnosis bubble. If
                  generation fails, an AI-side error bubble with a retry
                  affordance is shown instead. No Q&A pairs, no standalone
                  opening question, no follow-up loop. */}
              <ChatTranscript
                disclaimerText={
                  disclaimerQuery.data?.text ?? t("triage.disclaimer")
                }
                disclaimerLoading={disclaimerQuery.isLoading}
                steps={store.steps}
                aiResponses={store.aiResponses}
                diagnosisError={diagnosisError}
                registrationRole={user?.registrationRole}
                onRetryDiagnosis={handleRetryDiagnosis}
                isThinking={isThinking}
                isSw={isSw}
                thinkingLabel={t("triage.thinking")}
                marker={conversationMarker}
                sessionStarting={startSession.isPending && !store.sessionId}
                authRequired={
                  // Surface the sign-in prompt ONLY for the genuinely
                  // unauthenticated case (II is done initializing and the
                  // user is not signed in). The "authenticated but no
                  // patientId" failure modes are now handled by the
                  // dedicated accountLoadFailed / noPatientAccount blocks
                  // below, so they no longer piggyback on authRequired —
                  // otherwise an authenticated user with a missing profile
                  // would see "sign in" instead of the correct recovery
                  // affordance.
                  !isAuthenticated && !isInitializing
                }
                sessionError={
                  startSession.isError && !store.sessionId
                    ? resolveRealError(
                        startSession.error?.message,
                        t("triage.session.transient.body"),
                      )
                    : null
                }
                onRetrySession={() => {
                  // Guard the manual retry the same way handleRestart and the
                  // auto-fire effect do: if the authenticated actor is still
                  // null (hydration window), the user is not signed in, OR
                  // the patient profile is not loaded (patientId undefined),
                  // do NOT call mutate — that would throw "Backend not ready"
                  // or "No patient profile" inside the mutationFn and surface
                  // a spurious error toast, stacking banner 2 on banner 1.
                  // The auto-fire effect above will start the session once
                  // the actor + patientId are both ready (both are in its
                  // dependency array), so the user is never stuck.
                  if (!actor || !isAuthenticated || patientId === undefined)
                    return;
                  startSession.mutate();
                }}
                onSignIn={() =>
                  navigate({ to: "/signin", search: { returnTo: "/triage" } })
                }
                onRegister={() =>
                  navigate({ to: "/register", search: { returnTo: "/triage" } })
                }
                accountLoadFailed={accountLoadFailed}
                noPatientAccount={noPatientAccount}
                onRetryAccountLoad={handleRetryAccountLoad}
                identityHydrating={identityHydrating}
                ackPending={
                  !!store.sessionId &&
                  !store.disclaimerAcknowledged &&
                  !acknowledgeDisclaimer.isError
                }
                ackError={
                  acknowledgeDisclaimer.isError && !store.disclaimerAcknowledged
                    ? resolveRealError(
                        acknowledgeDisclaimer.error?.message,
                        t("triage.session.ackError.body"),
                      )
                    : null
                }
                onRetryAck={() => {
                  if (store.sessionId) {
                    acknowledgeDisclaimer.mutate(store.sessionId);
                  }
                }}
                speak={speak}
                speakingId={speakingId}
                supported={supported}
              />

              {/* Input row — ChatInput (sends on Enter) + voice input button.
                  Always visible at the bottom per requirements. Disabled once
                  the conversation is done OR until the backend session is
                  ready (store.sessionId must exist before any submit). */}
              <div className="border-border bg-card sticky bottom-0 flex items-end gap-2 border-t px-3 py-3">
                <VoiceInputButton
                  lang={speechLang}
                  onTranscript={(text) => {
                    // Voice transcripts are injected as a user message via the
                    // same handleSend path so the conversation stays linear.
                    if (
                      text.trim() &&
                      !isBusy &&
                      !!store.sessionId &&
                      store.disclaimerAcknowledged
                    ) {
                      // Voice-initiated turn: mark it so the diagnosis
                      // auto-speaks (typed turns stay silent unless replayed).
                      lastInputWasVoice.current = true;
                      handleSend(text.trim());
                    }
                  }}
                  marker="triage.voice_button"
                  className="shrink-0"
                />
                <ChatInput
                  onSend={(text: string) => {
                    // Typed turn: stays silent unless the member taps replay.
                    lastInputWasVoice.current = false;
                    handleSend(text);
                  }}
                  disabled={
                    isBusy || !store.sessionId || !store.disclaimerAcknowledged
                  }
                  sending={isBusy}
                  placeholder={
                    !store.sessionId
                      ? isSw
                        ? "Tunatayarisha kikao chako..."
                        : "Preparing your session..."
                      : !store.disclaimerAcknowledged
                        ? isSw
                          ? "Tunathibitisha onyo..."
                          : "Acknowledging disclaimer..."
                        : t("triage.describe.feel")
                  }
                  marker="triage.chat"
                  className="flex-1 border-0 bg-transparent p-0 shadow-none"
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Diagnosis results — rendered below the chat transcript once the
          AI returns a usable diagnosis (no actionable AI error). Multi-turn
          triage: the conversation stays open, so this panel renders as soon
          as the latest diagnosis is available rather than waiting for a
          terminal "done" flag. Contains the doctor-selection flow that must
          stay accessible. Kept as a sibling of the chat card so the
          transcript remains visible above it. */}
      {diagnosis && !diagnosis.aiError && store.sessionId && (
        <motion.div
          key="results"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-6"
        >
          <DiagnosisResultsView
            sessionId={store.sessionId}
            patientId={patientId}
            isSw={isSw}
            phonePrefix={phonePrefix}
            onRestart={handleRestart}
            registrationRole={user?.registrationRole}
          />
        </motion.div>
      )}
    </div>
  );
}

/**
 * ChatTranscript — renders the full triage chat as a scrollable transcript of
 * ChatMessage bubbles: the legal disclaimer (first AI message), the current
 * opening question (AI), then each answered step (AI question + user answer),
 * and finally a "conversation complete" notice when the conversation is done.
 * The conversation auto-transitions to results when the backend signals
 * moreNeeded=false, so no manual "continue" action is rendered here.
 *
 * Kept as a local component so TriagePage stays under the line budget while
 * the chat surface remains a single cohesive unit.
 */
function ChatTranscript({
  disclaimerText,
  disclaimerLoading,
  steps,
  aiResponses,
  diagnosisError,
  onRetryDiagnosis,
  isThinking,
  isSw,
  thinkingLabel,
  marker,
  sessionStarting,
  authRequired,
  sessionError,
  onRetrySession,
  onSignIn,
  onRegister,
  accountLoadFailed,
  noPatientAccount,
  onRetryAccountLoad,
  identityHydrating,
  ackPending,
  ackError,
  onRetryAck,
  registrationRole,
  speak,
  speakingId,
}: {
  disclaimerText: string;
  disclaimerLoading: boolean;
  steps: TriageStepAnswer[];
  aiResponses: AiResponse[];
  diagnosisError: string | null;
  onRetryDiagnosis: () => void;
  isThinking: boolean;
  isSw: boolean;
  thinkingLabel: string;
  marker: string;
  sessionStarting: boolean;
  authRequired: boolean;
  sessionError: string | null;
  onRetrySession: () => void;
  onSignIn: () => void;
  onRegister: () => void;
  /**
   * True when the authenticated user's account data failed to load
   * (roleQuery or patientQuery errored). Surfaces a "couldn't load your
   * account" block with a Retry affordance instead of hanging on
   * "Preparing your session...".
   */
  accountLoadFailed: boolean;
  /**
   * True when the authenticated user has no patient profile on file
   * (roleQuery + patientQuery both succeeded, patientId undefined).
   * Surfaces a "you need a member account" block with a Register
   * affordance instead of hanging on "Preparing your session...".
   */
  noPatientAccount: boolean;
  /** Re-fetch roleQuery + patientQuery to recover from accountLoadFailed. */
  onRetryAccountLoad: () => void;
  /**
   * True during the II identity-hydration window — when the user is
   * authenticated (or II is still initializing) but the authenticated
   * actor has not been built from the identity yet. During this window
   * the session-start effect cannot fire (it gates on `actor`), so the
   * input would otherwise be a dead, silently-disabled element with no
   * visible error. Surfaces a visible "Preparing your session..." status
   * bubble so the user is never stuck without explanation. NOT gated on
   * accountReady — this is precisely the gap accountReady-based recovery
   * blocks miss.
   */
  identityHydrating: boolean;
  ackPending: boolean;
  ackError: string | null;
  onRetryAck: () => void;
  registrationRole: RegistrationRole | undefined;
  speak?: (text: string, opts?: { force?: boolean; id?: string }) => void;
  speakingId?: string | null;
  supported?: boolean;
}) {
  const t = useT();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom whenever the transcript grows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: props drive re-render in the parent; scroll on every transcript change
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [steps, aiResponses, diagnosisError, isThinking, ackPending, ackError]);

  // Rotate the clinical-reasoning hint while the agent is "thinking" so the
  // deliberation feels transparent — like ChatGPT's reasoning display. The
  // hint advances through the OLDCARTS-derived THINKING_HINT_KEYS every ~2s,
  // seeded by how many answers the patient has already given so each turn
  // starts at a different stage of the reasoning framework. Resets and stops
  // when isThinking flips false (the real reply replaces the bubble).
  const [hintIndex, setHintIndex] = useState(0);
  useEffect(() => {
    if (!isThinking) return;
    setHintIndex(steps.length % THINKING_HINT_KEYS.length);
    const id = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % THINKING_HINT_KEYS.length);
    }, 2000);
    return () => window.clearInterval(id);
  }, [isThinking, steps.length]);
  const thinkingHint = t(
    THINKING_HINT_KEYS[hintIndex] ?? THINKING_HINT_KEYS[0],
  );

  // Build the flat list of chat bubbles: disclaimer, then each step's user
  // answer, then the AI's preliminary diagnosis as a single AI bubble (or a
  // thinking indicator while it generates, or an error bubble with retry).
  // Deduplicate aiResponses by stepCount (keep the latest entry per step) so
  // re-mounts or older persisted state cannot accumulate duplicate error
  // replies in the transcript.
  const dedupedAiResponses = useMemo(() => {
    const byStep = new Map<number, AiResponse>();
    for (const r of aiResponses) byStep.set(r.stepCount, r);
    return Array.from(byStep.values());
  }, [aiResponses]);
  let bubbleIndex = -1;

  return (
    <div
      ref={scrollRef}
      className="flex h-[52vh] flex-col gap-4 overflow-y-auto p-4"
      data-ocid={`${marker}.list`}
    >
      {/* Legal disclaimer — first AI message in the chat. */}
      <ChatMessage
        sender="ai"
        content={
          disclaimerLoading ? (
            <span className="text-muted-foreground flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              {isSw ? "Inapakia onyo..." : "Loading disclaimer..."}
            </span>
          ) : (
            <span>
              <span className="text-warning font-semibold">
                {isSw ? "Onyo la Kisheria: " : "Legal disclaimer: "}
              </span>
              {disclaimerText}
            </span>
          )
        }
        senderName={t("triage.conversation.ai")}
        marker={marker}
        index={++bubbleIndex}
      />

      {/* Session-starting state — shown while startSession is pending and
          no sessionId exists yet. Replaces the opening question so the user
          sees the session is being prepared instead of an unresponsive
          input. SUPPRESSED when the account load has failed or there is no
          patient account — those states render their own recovery blocks
          below so the user is never stuck on "Preparing your session..."
          while the auto-fire effect waits for a patientId that will never
          arrive. */}
      {sessionStarting && !accountLoadFailed && !noPatientAccount && (
        <div
          className="bg-muted/40 text-muted-foreground flex items-center gap-3 self-start rounded-lg px-4 py-3 text-sm"
          data-ocid={`${marker}.loading_state`}
        >
          <Loader2 className="text-primary size-4 animate-spin" />
          {isSw ? "Tunatayarisha kikao chako..." : "Preparing your session..."}
        </div>
      )}

      {/* Identity-hydration state — covers the window AFTER
          isAuthenticated flips true but BEFORE the II identity object is
          present, so useAuthenticatedBackend still returns a null actor and
          the auto-fire session-start effect cannot run yet. Without this
          block the input would be silently disabled (no sessionId, no
          pending mutation) and the patient would see an unresponsive chat.
          Mirrors the sessionStarting block's styling but uses the dedicated
          i18n keys (title + body) so the message can explain the connection
          is being secured. SUPPRESSED when the account load has failed or
          there is no patient account — those recovery blocks render below. */}
      {identityHydrating && !accountLoadFailed && !noPatientAccount && (
        <div
          className="bg-muted/40 text-muted-foreground flex flex-col gap-1 self-start rounded-lg px-4 py-3 text-sm"
          data-ocid={`${marker}.identity_hydrating_state`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Loader2 className="text-primary size-4 animate-spin" />
            {t("triage.session.preparing.title")}
          </span>
          <span className="text-muted-foreground/90">
            {t("triage.session.preparing.body")}
          </span>
        </div>
      )}

      {/* Auth-required state — the patient is not registered (no patientId),
          so startSession cannot run. Show an inline message with Sign in and
          Register affordances instead of leaving the input enabled-but-broken.
          Mirrors the sessionError block styling (bg-destructive/10
          text-destructive for the message, shadow-crimson w-fit for buttons). */}
      {authRequired && (
        <div
          className="flex flex-col gap-2 self-start"
          data-ocid={`${marker}.auth_required_state`}
        >
          <div className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              {t("triage.session.authRequired.title")}{" "}
              {t("triage.session.authRequired.body")}
            </span>
          </div>
          <div className="flex w-fit gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onSignIn}
              disabled={false}
              className="shadow-crimson w-fit"
              data-ocid="triage.signin_button"
            >
              <LogIn className="size-4" />
              {t("triage.session.authRequired.signIn")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onRegister}
              disabled={false}
              className="shadow-crimson w-fit"
              data-ocid="triage.register_button"
            >
              <UserPlus className="size-4" />
              {t("triage.session.authRequired.register")}
            </Button>
          </div>
        </div>
      )}

      {/* Account-load-failed state — the authenticated user's role/profile
          lookup errored (roleQuery or patientQuery), so the auto-fire
          effect cannot proceed (it gates on patientId !== undefined).
          Surface a "couldn't load your account" block with a Retry
          affordance instead of hanging on "Preparing your session...".
          Mirrors the sessionError block styling (bg-destructive/10
          text-destructive for the message, shadow-crimson w-fit for the
          button). */}
      {accountLoadFailed && (
        <div
          className="flex flex-col gap-2 self-start"
          data-ocid="triage.account_load_failed_state"
        >
          <div className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              {t("triage.session.accountLoadFailed.title")}{" "}
              {t("triage.session.accountLoadFailed.body")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetryAccountLoad}
            disabled={false}
            className="shadow-crimson w-fit"
            data-ocid="triage.account_load_failed.retry_button"
          >
            <RotateCcw className="size-4" />
            {t("triage.session.retry")}
          </Button>
        </div>
      )}

      {/* No-patient-account state — the authenticated user has no patient
          profile on file (roleQuery + patientQuery both succeeded,
          patientId undefined). Surface a "you need a member account" block
          with a Register affordance instead of hanging on "Preparing your
          session...". Mirrors the authRequired block styling
          (bg-destructive/10 text-destructive for the message,
          shadow-crimson w-fit for the button). */}
      {noPatientAccount && (
        <div
          className="flex flex-col gap-2 self-start"
          data-ocid="triage.no_account_state"
        >
          <div className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              {t("triage.session.noAccount.title")}{" "}
              {t("triage.session.noAccount.body")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRegister}
            disabled={false}
            className="shadow-crimson w-fit"
            data-ocid="triage.no_account.register_button"
          >
            <UserPlus className="size-4" />
            {t("triage.session.authRequired.register")}
          </Button>
        </div>
      )}

      {/* Session-error state — startSession failed (transient/backend error).
          Show an inline error with a retry control instead of leaving the
          input enabled-but-broken. Uses the new i18n keys
          triage.session.transient.title/body and triage.session.retry. */}
      {sessionError && (
        <div
          className="flex flex-col gap-2 self-start"
          data-ocid={`${marker}.error_state`}
        >
          <div className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              {t("triage.session.transient.title")}{" "}
              {t("triage.session.transient.body")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetrySession}
            disabled={false}
            className="shadow-crimson w-fit"
            data-ocid={`${marker}.retry_button`}
          >
            <RotateCcw className="size-4" />
            {t("triage.session.retry")}
          </Button>
        </div>
      )}

      {/* Disclaimer-acknowledgement pending state — the session exists but
          the backend hasn't flipped disclaimerAcknowledged to true yet. The
          AI cannot accept answers until this resolves, so we show a loading
          bubble instead of the opening question. */}
      {ackPending && (
        <div
          className="bg-muted/40 text-muted-foreground flex items-center gap-3 self-start rounded-lg px-4 py-3 text-sm"
          data-ocid={`${marker}.loading_state`}
        >
          <Loader2 className="text-primary size-4 animate-spin" />
          {isSw ? "Tunathibitisha onyo..." : "Acknowledging disclaimer..."}
        </div>
      )}

      {/* Disclaimer-acknowledgement error state — the actor call failed. Show
          an inline error with a retry control so the user can re-trigger the
          acknowledgement without restarting the whole session. Uses the new
          i18n keys triage.session.ackError.title/body and
          triage.session.retry. */}
      {ackError && (
        <div
          className="flex flex-col gap-2 self-start"
          data-ocid={`${marker}.error_state`}
        >
          <div className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              {t("triage.session.ackError.title")}{" "}
              {t("triage.session.ackError.body")}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetryAck}
            disabled={false}
            className="shadow-crimson w-fit"
            data-ocid={`${marker}.retry_button`}
          >
            <RotateCcw className="size-4" />
            {t("triage.session.retry")}
          </Button>
        </div>
      )}

      {/* Multi-turn transcript — interleave each user bubble (step) with the
          matching AI reply (if any) from aiResponses, keyed by stepCount.
          For each step at index i (0-based), the user bubble renders first,
          then any aiResponse whose stepCount === i + 1 renders as the AI's
          reply to that user message. The thinking indicator and error bubble
          only render after the LAST step — i.e. when isThinking is true and
          there is no matching aiResponse yet for the latest step, or when
          diagnosisError is set. This produces a ChatGPT-style conversational
          bubble stream that stays open across turns. */}
      {steps.map((s, i) => {
        const stepCount = i + 1;
        const matchingAi = dedupedAiResponses.filter(
          (r) => r.stepCount === stepCount,
        );
        const isLastStep = i === steps.length - 1;
        // The thinking indicator and error bubble belong to the latest step:
        // only render them after the last user bubble, and only when there
        // is no matching AI reply yet for that step.
        const showThinkingForLast =
          isLastStep && isThinking && matchingAi.length === 0;
        const showErrorForLast =
          isLastStep &&
          diagnosisError &&
          matchingAi.length === 0 &&
          !isThinking;
        return (
          <Fragment key={s.stepId.toString()}>
            <ChatMessage
              sender="user"
              content={s.answer}
              senderName={t("triage.conversation.you")}
              marker={marker}
              index={++bubbleIndex}
            />
            {matchingAi.map((r) => (
              <ChatMessage
                key={`ai-${r.stepCount}`}
                sender="ai"
                senderName={t("triage.conversation.ai")}
                content={buildAgentReply(
                  // Role-gated AI error bubble: staff see the actionable
                  // "configure a key in Settings" prompt; non-admin users see
                  // a clean maintenance notice that never mentions API keys,
                  // Settings, or any admin-only action. The frontend enforces
                  // this gate regardless of what diagnosis.aiError contains so
                  // a backend message leak can never surface the key prompt to
                  // a non-admin.
                  r.diagnosis.aiError
                    ? interfaceFromRole(registrationRole) === "staff"
                      ? isSw
                        ? "Nahitaji ufunguo wa OpenAI API ili kukusaidia. Tafadhali sanidi moja kwenye Mipangilio."
                        : "I need an OpenAI API key to help you. Please configure one in Settings."
                      : t("triage.aiError.maintenanceNotice" as TranslationKey)
                    : r.diagnosis.recommendation || "",
                )}
                marker={marker}
                index={++bubbleIndex}
                showReplay={true}
                onReplay={() => {
                  const txt =
                    `${r.diagnosis?.recommendation || ""} ${r.diagnosis?.possibleCauses?.map((c) => c.clusterLabel || "").join(". ") || ""}`
                      .replace(/\*\*/g, "")
                      .trim();
                  if (txt)
                    speak?.(txt, { force: true, id: `ai-${r.stepCount}` });
                }}
                isSpeaking={speakingId === `ai-${r.stepCount}`}
              />
            ))}
            {showThinkingForLast && (
              <ChatMessage
                sender="ai"
                senderName={t("triage.conversation.ai")}
                content={
                  <div
                    className="bg-thinking border-thinking shadow-thinking thinking-bubble-enter flex w-full flex-col gap-2 rounded-2xl rounded-tl-sm border px-3.5 py-3"
                    data-ocid={`${marker}.loading_state`}
                  >
                    <span
                      className="flex items-center gap-2"
                      aria-hidden="true"
                    >
                      <span className="flex items-center gap-1">
                        <span className="thinking-dot" />
                        <span className="thinking-dot" />
                        <span className="thinking-dot" />
                      </span>
                      <span className="text-thinking-accent text-sm font-semibold">
                        {thinkingLabel}
                      </span>
                    </span>
                    <span
                      key={hintIndex}
                      className="thinking-hint-text text-thinking-hint flex items-center gap-1.5 text-xs font-medium italic"
                    >
                      <Stethoscope className="size-3.5 shrink-0" />
                      {thinkingHint}
                    </span>
                  </div>
                }
                marker={marker}
                index={++bubbleIndex}
              />
            )}
            {showErrorForLast && (
              <div
                className="flex flex-col gap-2 self-start"
                data-ocid={`${marker}.error_state`}
              >
                <ChatMessage
                  sender="ai"
                  content={
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="text-destructive size-4 shrink-0" />
                      {diagnosisError}
                    </span>
                  }
                  marker={marker}
                  index={++bubbleIndex}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRetryDiagnosis}
                  disabled={false}
                  className="shadow-crimson w-fit"
                  data-ocid={`${marker}.retry_button`}
                >
                  <RotateCcw className="size-4" />
                  {isSw ? "Jaribu Tena" : "Retry"}
                </Button>
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

/**
 * buildAgentReply — compose the agent's reply bubble for an answered step.
 * The agent gives a straight-to-the-point follow-up question with no
 * conversational filler, mirroring the user's preference for direct,
 * structured responses. The follow-up is the question the backend generated
 * for the NEXT step (stored on the step as `question` since each step records
 * the question that was asked to elicit its answer).
 */
function buildAgentReply(content: string): ReactNode {
  return renderMarkdown(content);
}

/**
 * renderMarkdown — dependency-free Gemini-style markdown renderer. Parses a
 * string into styled React nodes (no dangerouslySetInnerHTML) so arbitrary
 * backend text cannot inject HTML. Supports:
 *   - ## and ### headings (rendered as styled <h3>/<h4>)
 *   - unordered bullets starting with `-` or `*`
 *   - blockquotes starting with `>` (rendered as a destructive-accented
 *     <blockquote>, used for red-flag escalation notices)
 *   - inline **bold** spans (rendered as <strong>)
 *   - blank lines as paragraph breaks
 *   - plain paragraphs otherwise
 *
 * < and > are escaped first to prevent raw HTML injection. Used for AI
 * follow-up replies and all diagnosis result text sections (recommendation,
 * possibleCauses, homeRemedies, whenToSeeDoctor) so the agent's responses
 * render with the same Gemini-style formatting the user prefers. User chat
 * messages stay plain text — only AI replies go through this renderer.
 */
function renderMarkdown(text: string): ReactNode {
  if (!text) return null;
  // Escape < and > first so any raw HTML in the backend text is rendered
  // as visible text rather than interpreted as markup.
  const escaped = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = escaped.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  // Monotonic counter for stable, unique React keys across all block types
  // emitted by this renderer. Avoids array-index keys (biome rule) while
  // guaranteeing no key collisions between <ul>, <h3>, <h4>, and <p> blocks.
  let keySeq = 0;
  const nextKey = (prefix: string) => `${prefix}-${keySeq++}`;

  const flushList = () => {
    if (listItems.length === 0) return;
    const ulKey = nextKey("ul");
    let liSeq = 0;
    blocks.push(
      <ul
        key={ulKey}
        className="text-foreground my-1.5 flex flex-col gap-1 pl-1"
      >
        {listItems.map((item) => (
          <li
            key={`li-${ulKey}-${liSeq++}`}
            className="flex items-start gap-2 leading-relaxed"
          >
            <span
              aria-hidden="true"
              className="text-primary mt-1.5 size-1.5 shrink-0 rounded-full bg-current"
            />
            <span className="min-w-0 flex-1">{renderInlineBold(item)}</span>
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      flushList();
      continue;
    }
    if (line.startsWith("### ")) {
      flushList();
      blocks.push(
        <h4
          key={nextKey("h4")}
          className="text-foreground mt-3 mb-1 text-sm font-semibold leading-snug"
        >
          {renderInlineBold(line.slice(4))}
        </h4>,
      );
      continue;
    }
    if (line.startsWith("## ")) {
      flushList();
      blocks.push(
        <h3
          key={nextKey("h3")}
          className="text-foreground mt-3 mb-1 text-base font-semibold leading-snug"
        >
          {renderInlineBold(line.slice(3))}
        </h3>,
      );
      continue;
    }
    // Blockquote — used for red-flag escalation notices. The backend prompt
    // asks the AI to begin red-flag recommendations with "> **Emergency: tap
    // the floating Emergency Ambulance button...**". Because < and > are
    // escaped to &lt;/&gt; above, we match the escaped "&gt;" prefix here.
    // Handle both "&gt; " (with space) and "&gt;" (without space) for
    // robustness, then strip the prefix before rendering inline bold so the
    // bold escalation content inside renders correctly.
    if (line.startsWith("&gt; ") || line.startsWith("&gt;")) {
      flushList();
      const quoteText = line.replace(/^&gt;\s?/, "");
      blocks.push(
        <blockquote
          key={nextKey("blockquote")}
          className="border-destructive bg-destructive/10 text-foreground my-2 rounded-r border-l-4 pl-3 py-2 text-sm leading-relaxed break-words"
        >
          {renderInlineBold(quoteText)}
        </blockquote>,
      );
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }
    flushList();
    blocks.push(
      <p
        key={nextKey("p")}
        className="text-foreground my-1 text-sm leading-relaxed break-words"
      >
        {renderInlineBold(line)}
      </p>,
    );
  }
  flushList();
  return <div className="flex flex-col">{blocks}</div>;
}

/**
 * renderInlineBold — split a single line on **bold** spans and return React
 * nodes with <strong> for each bolded phrase. Non-bold segments render as
 * plain text. Used by renderMarkdown for inline emphasis within headings,
 * bullets, and paragraphs.
 */
function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  let seq = 0;
  return parts.map((part) => {
    const key = `inl-${seq++}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="text-foreground font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function DiagnosisResultsView({
  sessionId,
  patientId,
  isSw,
  phonePrefix,
  onRestart,
  registrationRole,
}: {
  sessionId: bigint;
  patientId: bigint | undefined;
  isSw: boolean;
  phonePrefix?: string;
  onRestart: () => void;
  registrationRole: RegistrationRole | undefined;
}) {
  const t = useT();
  // Use the authenticated actor here too: allocateDoctor and
  // startTelemedicineCall are caller-gated (they take patientId and the
  // backend checks the caller principal). generateDiagnosis likewise
  // requires an authenticated session. Using useBackend() (anonymous) here
  // would reject these calls with #err(#forbidden).
  const { actor } = useAuthenticatedBackend();
  const store = useTriageStore();
  const navigate = useNavigate();

  // Generate the preliminary diagnosis from the recorded triage steps.
  const generateDiagnosis = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.generateDiagnosis({
        sessionId,
        language: isSw ? Language.swahili : Language.english,
        steps: store.steps.map((s) => ({
          stepId: BigInt(s.stepId),
          answer: s.answer,
        })),
        phonePrefix,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok.diagnosis;
    },
    onSuccess: (diagnosis) => {
      store.setDiagnosis(diagnosis);
    },
    onError: () =>
      toast.error(
        isSw
          ? "Imeshindwa kutoa utambuzi. Tafadhali jaribu tena."
          : "Could not generate diagnosis. Please retry.",
      ),
  });

  // Fetch ranked doctor candidates. The backend ranks by specialization
  // match, availability, and hospital/branch fit — never revenue. Returns
  // 2-3 candidates the patient confirms before a call is started.
  const allocateDoctor = useMutation({
    mutationFn: async (input: {
      diagnosisSummary: string;
      reason: string;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      if (patientId === undefined) throw new Error("No patient profile");
      const res = await actor.allocateDoctor({
        triageSessionId: sessionId,
        patientId,
        diagnosisSummary: input.diagnosisSummary,
        preferredSpecialization: undefined,
        reason: input.reason,
        triageConditions: store.diagnosis?.conditions.map(
          (c) => c.conditionLabel,
        ),
      });
      return res as RankedCandidate[];
    },
    onSuccess: (candidates) => {
      store.setRankedCandidates(candidates);
      if (candidates.length === 0) {
        toast.error(
          isSw
            ? "Hakuna daktari anayepatikana kwa sasa. Tafadhali jaribu tena baadaye."
            : "No doctor available right now. Please try again later.",
        );
      }
    },
    onError: () =>
      toast.error(
        isSw
          ? "Imeshindwa kupata madaktari. Tafadhali jaribu tena."
          : "Could not fetch doctor options. Please retry.",
      ),
  });

  // Start the actual telemedicine call once the patient confirms a doctor.
  const startCall = useMutation({
    mutationFn: async (doctorId: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      if (patientId === undefined) throw new Error("No patient profile");
      const res = await actor.startTelemedicineCall(
        patientId,
        doctorId,
        sessionId,
        CallModality.video,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onError: () =>
      toast.error(
        isSw
          ? "Imeshindwa kuanza simu. Tafadhali jaribu tena."
          : "Could not start the call. Please retry.",
      ),
  });

  // Trigger diagnosis generation once on mount — but ONLY when no diagnosis
  // already exists in the store (including the aiError case, which still sets
  // store.diagnosis via setDiagnosis) AND the latest recorded step does not
  // already have a matching aiResponse. Without the aiResponse guard, a
  // re-mount would re-call generateDiagnosis and append a duplicate AiResponse
  // to the transcript (the store's setDiagnosis appends unconditionally).
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally run once on mount; generateDiagnosis is a stable mutation object
  useEffect(() => {
    if (generateDiagnosis.isPending || store.diagnosis) return;
    const lastStepCount = store.steps.length;
    const alreadyHasReplyForLastStep = store.aiResponses.some(
      (r) => r.stepCount === lastStepCount,
    );
    if (alreadyHasReplyForLastStep) return;
    generateDiagnosis.mutate();
  }, []);

  const diagnosis = store.diagnosis;
  const badge = diagnosis ? severityBadge(diagnosis.severity) : null;
  const Icon = badge?.icon ?? AlertTriangle;
  const isSevere = diagnosis?.severity === SeverityTier.red;

  const [speakDecision, setSpeakDecision] = useState<"yes" | "no" | null>(null);
  // The doctor the patient has tapped to confirm. Selection is required to
  // proceed to telemedicine.
  const [confirmedDoctorId, setConfirmedDoctorId] = useState<bigint | null>(
    null,
  );

  const handleSpeakYes = () => {
    setSpeakDecision("yes");
    if (!diagnosis) return;
    const summary = diagnosis.conditions
      .map((c) => c.conditionLabel)
      .join(", ");
    allocateDoctor.mutate({
      diagnosisSummary: summary,
      reason: isSw
        ? "Mgonjwa ameomba kuzungumza na daktari baada ya tathmini."
        : "Patient requested to speak with a doctor after triage.",
    });
  };

  const handleSpeakNo = () => {
    setSpeakDecision("no");
  };

  // Back to triage results from the doctor-selection step. Clears any
  // confirmed selection so re-entering the step starts clean.
  const handleBackToResults = () => {
    setSpeakDecision(null);
    setConfirmedDoctorId(null);
    store.setRankedCandidates([]);
  };

  // Confirm the chosen doctor: persist to the store, open the call, then
  // navigate to telemedicine. Selection is required to reach this handler.
  const handleConfirmDoctor = async (candidate: RankedCandidate) => {
    store.setSelectedCandidate(candidate);
    setConfirmedDoctorId(candidate.doctor.id);
    const call = await startCall
      .mutateAsync(candidate.doctor.id)
      .catch(() => null);
    if (!call) {
      setConfirmedDoctorId(null);
      return;
    }
    toast.success(
      isSw
        ? "Daktari amechaguliwa. Kipindi cha simu kinawasha sasa."
        : "Doctor confirmed. Your call session is starting now.",
    );
    navigate({ to: "/telemedicine" });
  };

  // Error state — diagnosis generation failed, offer retry. MUST be checked
  // before the loading/null branch: once a mutation errors, data is null and
  // isPending is false, so the loading branch would otherwise shadow the
  // error forever.
  if (generateDiagnosis.isError) {
    return (
      <Card className="shadow-crimson border-destructive/40">
        <CardContent className="flex flex-col items-center justify-center gap-4 py-16">
          <div className="bg-destructive/10 text-destructive flex size-14 items-center justify-center rounded-2xl">
            <AlertTriangle className="size-7" />
          </div>
          <p className="text-foreground text-center text-sm">
            {isSw
              ? "Imeshindwa kutoa utambuzi. Tafadhali jaribu tena."
              : "Could not generate a diagnosis. Please try again."}
          </p>
          <Button
            onClick={() => generateDiagnosis.mutate()}
            className="shadow-crimson"
            data-ocid="triage.diagnosis.retry_button"
          >
            <RotateCcw className="size-4" />
            {isSw ? "Jaribu Tena" : "Retry"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Loading state — diagnosis still being generated.
  if (generateDiagnosis.isPending || !diagnosis || !badge) {
    return (
      <Card className="shadow-crimson">
        <CardContent className="flex flex-col items-center justify-center gap-4 py-16">
          <Loader2 className="text-primary size-10 animate-spin" />
          <p className="text-muted-foreground text-sm">
            {isSw
              ? "Inatengeneza utambuzi wa awali..."
              : "Generating preliminary diagnosis..."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <BackButton
        fallback="/member"
        marker="triage.diagnosis.back_button"
        className="shadow-crimson self-start"
      />
      <Card
        className={`shadow-crimson-lg ${isSevere ? "border-destructive/40" : "border-primary/30"}`}
      >
        <CardHeader>
          <div
            className={`flex size-14 items-center justify-center rounded-2xl ${badge.className}`}
          >
            <Icon className="size-7" />
          </div>
          <CardTitle className="mt-3 text-2xl">
            {t("triage.diagnosis.title")}
          </CardTitle>
          <CardDescription>{t("triage.diagnosis.preliminary")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Badge
              className={`${badge.className} px-3 py-1 text-sm`}
              data-ocid="triage.severity.badge"
            >
              <Icon className="size-3.5" />
              {badge.label}
            </Badge>
          </div>
          {diagnosis.aiError && (
            <div
              className="border-destructive/40 bg-destructive/10 flex flex-col gap-3 rounded-2xl border-l-4 px-4 py-4"
              data-ocid="triage.diagnosis.ai_error"
              role="alert"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="text-destructive mt-0.5 size-5 shrink-0" />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-destructive text-sm font-semibold">
                    {interfaceFromRole(registrationRole) === "staff"
                      ? t("triage.aiError.title")
                      : t("triage.aiError.maintenanceTitle" as TranslationKey)}
                  </p>
                  <p className="text-foreground text-sm leading-relaxed break-words">
                    {interfaceFromRole(registrationRole) === "staff"
                      ? t("triage.aiError.configureKey")
                      : t("triage.aiError.maintenanceNotice" as TranslationKey)}
                  </p>
                </div>
              </div>
              {interfaceFromRole(registrationRole) === "staff" && (
                <Button
                  asChild
                  size="sm"
                  className="shadow-crimson w-fit"
                  data-ocid="triage.diagnosis.open_settings_button"
                >
                  <Link to="/settings/ai">
                    <Settings className="size-4" />
                    {t("triage.aiError.openSettings")}
                  </Link>
                </Button>
              )}
            </div>
          )}

          {/* Direct answer — the backend's recommendation field, rendered with
              full Gemini-style markdown (##/### headings, bullets, **bold**)
              in the Google Search AI overview style: direct, concise, bold key
              phrases. This is the lead answer the patient reads first.
              Suppressed entirely when an actionable AI error is present. */}
          {!diagnosis.aiError && diagnosis.recommendation && (
            <div
              className="text-foreground text-base leading-relaxed"
              data-ocid="triage.diagnosis.recommendation.section"
            >
              {renderMarkdown(diagnosis.recommendation)}
            </div>
          )}

          {/* Possible Causes — ranked list of up to 3 conditions. The backend
              ships clusterLabel and rationale with full Gemini-style markdown;
              rendered via renderMarkdown so headings, bullets, and **bold**
              spans become styled React nodes (no dangerouslySetInnerHTML).
              Suppressed entirely when an actionable AI error is present. */}
          {!diagnosis.aiError &&
            (diagnosis.possibleCauses?.length ?? 0) > 0 && (
              <div>
                <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                  {t("triage.diagnosis.possibleCauses")}
                </p>
                <div className="flex flex-col gap-2">
                  {diagnosis.possibleCauses.slice(0, 3).map((c, i) => (
                    <div
                      key={`cause-${i}-${c.clusterLabel}`}
                      className="bg-muted/40 flex items-start gap-3 rounded-lg p-3"
                      data-ocid={`triage.diagnosis.cause.item.${i + 1}`}
                    >
                      <div className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                        {i + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-foreground font-medium break-words">
                          {renderMarkdown(c.clusterLabel)}
                        </div>
                        <div className="text-muted-foreground mt-0.5 text-xs break-words leading-relaxed">
                          {renderMarkdown(isSw ? c.rationaleSW : c.rationaleEN)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Home Remedies — 3-4 self-care steps. HIDDEN entirely for RED
              severity (emergencies have no home remedies) and when an
              actionable AI error is present. */}
          {!diagnosis.aiError &&
            !isSevere &&
            (diagnosis.homeRemedies?.length ?? 0) > 0 && (
              <div>
                <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                  {t("triage.diagnosis.homeRemedies")}
                </p>
                <div className="flex flex-col gap-1.5">
                  {diagnosis.homeRemedies.slice(0, 4).map((r, i) => (
                    <div
                      key={`remedy-${isSw ? r.stepSW : r.stepEN}`}
                      className="bg-muted/40 flex items-start gap-2 rounded-md px-3 py-2 text-sm"
                      data-ocid={`triage.diagnosis.remedy.item.${i + 1}`}
                    >
                      <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" />
                      <div className="text-foreground leading-relaxed min-w-0 flex-1">
                        {renderMarkdown(isSw ? r.stepSW : r.stepEN)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* When to See a Doctor — warning signs, urgent ones highlighted.
              Suppressed entirely when an actionable AI error is present. */}
          {!diagnosis.aiError &&
            (diagnosis.whenToSeeDoctor?.length ?? 0) > 0 && (
              <div>
                <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                  {t("triage.diagnosis.whenToSeeDoctor")}
                </p>
                <div className="flex flex-col gap-1.5">
                  {diagnosis.whenToSeeDoctor.map((w, i) => (
                    <div
                      key={`sign-${isSw ? w.signSW : w.signEN}`}
                      className={`flex items-start gap-2 rounded-md px-3 py-2 text-sm ${
                        w.isUrgent
                          ? "bg-destructive/10 text-destructive"
                          : "bg-muted/40 text-foreground"
                      }`}
                      data-ocid={`triage.diagnosis.sign.item.${i + 1}`}
                    >
                      {w.isUrgent ? (
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      ) : (
                        <ShieldAlert className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                      )}
                      <div className="leading-relaxed min-w-0 flex-1">
                        {renderMarkdown(isSw ? w.signSW : w.signEN)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Medical disclaimer — intentionally NOT rendered here. The
              disclaimer is shown ONCE per session as the opening chat bubble
              (see ChatTranscript above). Rendering it again in the diagnosis
              results card duplicated it on every diagnosis. The backend's
              `disclaimer` field is preserved in the payload for any other
              consumers, but the results panel no longer renders it. */}

          {!diagnosis.aiError && (
            <>
              <Separator />

              {/* Speak with a doctor? — yes leads into the ranked-doctor selection
                  step; no shows the reassurance panel. */}
              {speakDecision === null ? (
                <div className="flex flex-col gap-3">
                  <p className="text-foreground text-sm font-medium">
                    {isSw
                      ? "Ungependa kuzungumza na daktari sasa?"
                      : "Would you like to speak with a doctor now?"}
                  </p>
                  <div className="flex gap-3">
                    <Button
                      onClick={handleSpeakYes}
                      disabled={allocateDoctor.isPending}
                      className="shadow-crimson"
                      data-ocid="triage.diagnosis.speak_yes_button"
                    >
                      {allocateDoctor.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Stethoscope className="size-4" />
                      )}
                      {isSw ? "Ndiyo, nizungumzishe" : "Yes, connect me"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSpeakNo}
                      disabled={allocateDoctor.isPending}
                      data-ocid="triage.diagnosis.speak_no_button"
                    >
                      {isSw ? "Hapana" : "No"}
                    </Button>
                  </div>
                </div>
              ) : speakDecision === "yes" ? (
                <DoctorSelectionView
                  isSw={isSw}
                  t={t}
                  candidates={store.rankedCandidates}
                  isLoading={allocateDoctor.isPending}
                  isError={allocateDoctor.isError}
                  confirmedDoctorId={confirmedDoctorId}
                  isStartingCall={startCall.isPending}
                  onConfirm={handleConfirmDoctor}
                  onBackToResults={handleBackToResults}
                />
              ) : (
                <div
                  className="bg-muted/40 rounded-lg p-4"
                  data-ocid="triage.diagnosis.no_speak.panel"
                >
                  <p className="text-foreground text-sm leading-relaxed">
                    {isSw
                      ? "Sawa. Pumzika na fuata dalili zako. Rudi kwenye triage wakati wowote ikiwa hali yako inazidi."
                      : "That's okay. Rest and monitor your symptoms. You can return to triage anytime if your condition changes."}
                  </p>
                </div>
              )}
            </>
          )}

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              onClick={onRestart}
              data-ocid="triage.restart_button"
            >
              <RotateCcw className="size-4" />
              {isSw ? "Anza Tathmini Mpya" : "Start New Assessment"}
            </Button>
            <Button asChild variant="outline" data-ocid="triage.dashboard_link">
              <Link to="/dashboard">
                {isSw ? "Rudi Dashibodi" : "Back to Dashboard"}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * DoctorSelectionView — the ranked-doctor confirmation step inserted after the
 * patient says "yes, connect me". Renders 2-3 ranked candidate cards (name,
 * specialization, hospital/branch, availability, match rationale). The
 * patient must select one card to confirm; a back option returns to the triage
 * results without connecting. On confirm, the parent stores the chosen
 * candidate, starts the telemedicine call, and navigates to /telemedicine.
 */
function DoctorSelectionView({
  isSw,
  t,
  candidates,
  isLoading,
  isError,
  confirmedDoctorId,
  isStartingCall,
  onConfirm,
  onBackToResults,
}: {
  isSw: boolean;
  t: (key: import("@/lib/i18n").TranslationKey) => string;
  candidates: RankedCandidate[];
  isLoading: boolean;
  isError: boolean;
  confirmedDoctorId: bigint | null;
  isStartingCall: boolean;
  onConfirm: (candidate: RankedCandidate) => void;
  onBackToResults: () => void;
}) {
  // Loading state — ranked candidates are being fetched.
  if (isLoading) {
    return (
      <div
        className="bg-muted/40 flex items-center gap-3 rounded-lg p-4"
        data-ocid="triage.doctorSelect.loading_state"
      >
        <Loader2 className="text-primary size-5 animate-spin" />
        <p className="text-muted-foreground text-sm">
          {isSw
            ? "Inatafuta madaktari wanaofaa zaidi..."
            : "Finding the best-matching doctors..."}
        </p>
      </div>
    );
  }

  // Error state — allocation failed, offer a back-to-results recovery path.
  if (isError) {
    return (
      <div className="flex flex-col gap-3">
        <div
          className="bg-destructive/10 text-destructive flex items-center gap-3 rounded-lg p-4 text-sm"
          data-ocid="triage.doctorSelect.error_state"
        >
          <AlertTriangle className="size-5 shrink-0" />
          {isSw
            ? "Imeshindwa kupata madaktari. Tafadhali jaribu tena."
            : "Could not fetch doctor options. Please retry."}
        </div>
        <Button
          variant="outline"
          onClick={onBackToResults}
          className="shadow-crimson w-fit"
          data-ocid="triage.doctorSelect.back_button"
        >
          {t("triage.doctorSelect.backToResults")}
        </Button>
      </div>
    );
  }

  // Empty state — no candidates available.
  if (candidates.length === 0) {
    return (
      <div
        className="bg-muted/40 flex flex-col items-center gap-3 rounded-lg p-6 text-center"
        data-ocid="triage.doctorSelect.empty_state"
      >
        <Stethoscope className="text-muted-foreground size-8" />
        <p className="text-muted-foreground text-sm">
          {t("triage.doctorSelect.noCandidates")}
        </p>
        <Button
          variant="outline"
          onClick={onBackToResults}
          className="shadow-crimson"
          data-ocid="triage.doctorSelect.back_button"
        >
          {t("triage.doctorSelect.backToResults")}
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-4"
      data-ocid="triage.doctorSelect.section"
    >
      <div className="flex flex-col gap-1">
        <p className="text-foreground text-base font-semibold">
          {t("triage.doctorSelect.title")}
        </p>
        <p className="text-muted-foreground text-sm">
          {t("triage.doctorSelect.subtitle")}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {candidates.map((candidate, i) => (
          <RankedDoctorCard
            key={candidate.doctor.id.toString()}
            candidate={candidate}
            index={i}
            t={t}
            isConfirmed={confirmedDoctorId === candidate.doctor.id}
            isStartingCall={isStartingCall}
            onConfirm={() => onConfirm(candidate)}
          />
        ))}
      </div>

      <Button
        variant="outline"
        onClick={onBackToResults}
        className="shadow-crimson w-fit"
        data-ocid="triage.doctorSelect.back_button"
      >
        {t("triage.doctorSelect.backToResults")}
      </Button>
    </div>
  );
}

/**
 * RankedDoctorCard — a single ranked doctor option. Mirrors the DoctorCard
 * rendering pattern from DoctorDirectoryPage (name, specialization, hospital,
 * branch, verification badge) and adds the rank badge, availability status,
 * match rationale, and a confirm/select control. Selection is required to
 * proceed; the card is the clickable surface that confirms the choice.
 */
function RankedDoctorCard({
  candidate,
  index,
  t,
  isConfirmed,
  isStartingCall,
  onConfirm,
}: {
  candidate: RankedCandidate;
  index: number;
  t: (key: import("@/lib/i18n").TranslationKey) => string;
  isConfirmed: boolean;
  isStartingCall: boolean;
  onConfirm: () => void;
}) {
  const doctor: Doctor = candidate.doctor;
  const rank = Number(candidate.rank);
  const availability = doctor.availability;
  const isOnline = availability?.isOnline ?? false;
  const callCount = Number(availability?.currentCallCount ?? BigInt(0));
  const isBusy = isOnline && callCount > 0;

  const availabilityKey = !isOnline
    ? "triage.doctorSelect.availability.offline"
    : isBusy
      ? "triage.doctorSelect.availability.busy"
      : "triage.doctorSelect.availability.online";
  const availabilityTone = !isOnline
    ? "bg-muted text-muted-foreground"
    : isBusy
      ? "bg-warning/15 text-warning"
      : "bg-success/15 text-success";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
    >
      <Card
        className={`transition-smooth cursor-pointer focus-visible:border-primary focus-visible:ring-primary focus-visible:ring-2 ${
          isConfirmed
            ? "border-primary shadow-crimson-lg ring-2 ring-primary/30"
            : "border-border/60 hover:shadow-crimson"
        }`}
        onClick={onConfirm}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onConfirm();
          }
        }}
        tabIndex={0}
        data-ocid={`triage.doctorSelect.item.${index + 1}`}
        aria-label={`${t("triage.doctorSelect.select")} ${doctor.name}`}
      >
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {/* Rank badge — crimson circle with the match position. */}
              <div className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                {rank}
              </div>
              <div className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                <Stethoscope className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-foreground truncate font-semibold">
                    {doctor.name}
                  </p>
                  <BadgeCheck className="text-success size-4 shrink-0" />
                </div>
                <p className="text-muted-foreground truncate text-sm">
                  {doctor.specialization}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={availabilityTone}
              data-ocid={`triage.doctorSelect.availability.badge.${index + 1}`}
            >
              {t(availabilityKey)}
            </Badge>
          </div>

          <div className="text-muted-foreground flex flex-col gap-1.5 text-xs">
            <span className="flex items-center gap-1.5">
              <Building2 className="size-3" />
              <span className="font-medium text-foreground/70">
                {t("triage.doctorSelect.hospital")}:
              </span>{" "}
              {doctor.branchName ?? t("triage.doctorSelect.branch")}
            </span>
            {doctor.branchName && (
              <span className="flex items-center gap-1.5">
                <Building2 className="size-3" />
                <span className="font-medium text-foreground/70">
                  {t("triage.doctorSelect.branch")}:
                </span>{" "}
                {doctor.branchName}
              </span>
            )}
          </div>

          {/* Match rationale — why this doctor was ranked for this case. */}
          <div
            className="bg-muted/40 rounded-md p-2.5"
            data-ocid={`triage.doctorSelect.rationale.item.${index + 1}`}
          >
            <p className="text-muted-foreground mb-0.5 text-[0.7rem] font-semibold tracking-wider uppercase">
              {t("triage.doctorSelect.matchRationale")}
            </p>
            <p className="text-foreground/80 text-xs leading-relaxed">
              {candidate.matchRationale}
            </p>
          </div>

          {/* Confirm / selected control. The whole card is clickable; this
              button is the explicit affordance and the visible state. */}
          <Button
            type="button"
            variant={isConfirmed ? "default" : "outline"}
            size="sm"
            disabled={isStartingCall}
            onClick={(e) => {
              e.stopPropagation();
              onConfirm();
            }}
            className={`w-fit ${isConfirmed ? "shadow-crimson" : ""}`}
            data-ocid={`triage.doctorSelect.confirm_button.${index + 1}`}
            aria-pressed={isConfirmed}
          >
            {isConfirmed && isStartingCall ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isConfirmed ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <Stethoscope className="size-4" />
            )}
            {isConfirmed
              ? t("triage.doctorSelect.selected")
              : t("triage.doctorSelect.select")}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
