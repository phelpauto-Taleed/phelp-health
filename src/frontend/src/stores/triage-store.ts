import {
  Language,
  type PreliminaryDiagnosis,
  type RankedCandidate,
  type SeverityTier,
  type TriageSession,
} from "@/backend";
import type { Locale } from "@/lib/i18n";
import { toLanguageEnum } from "@/lib/i18n";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface TriageStepAnswer {
  stepId: bigint;
  answer: string;
}

/**
 * AiResponse — a single AI reply in the multi-turn triage conversation. Each
 * user message (step) triggers one AI diagnosis; this entry records which step
 * count the reply corresponds to so ChatTranscript can interleave user bubbles
 * with their matching AI bubbles. Persisted so the full transcript survives
 * reloads. Transient pending/error states live in TriagePage local state.
 */
export interface AiResponse {
  /** Number of steps recorded when this AI reply was generated (1-based). */
  stepCount: number;
  diagnosis: PreliminaryDiagnosis;
}

interface TriageState {
  sessionId: bigint | null;
  language: Locale;
  disclaimerAcknowledged: boolean;
  steps: TriageStepAnswer[];
  severity: SeverityTier | null;
  escalated: boolean;
  diagnosis: PreliminaryDiagnosis | null;
  /** All completed AI replies in the multi-turn conversation, in order. The
   * latest entry mirrors `diagnosis` so DiagnosisResultsView can render the
   * most recent diagnosis without scanning the array. */
  aiResponses: AiResponse[];
  /** Ranked doctor candidates returned by allocateDoctor. The patient
   * confirms one of these before a telemedicine call is started. */
  rankedCandidates: RankedCandidate[];
  /** The candidate the patient selected from rankedCandidates. TelemedicinePage
   * hydrates the active call from this once startTelemedicineCall resolves. */
  selectedCandidate: RankedCandidate | null;
  setLanguage: (locale: Locale) => void;
  startSession: (session: TriageSession) => void;
  acknowledgeDisclaimer: () => void;
  addStep: (step: TriageStepAnswer) => void;
  setSeverity: (severity: SeverityTier) => void;
  setEscalated: (escalated: boolean) => void;
  setDiagnosis: (diagnosis: PreliminaryDiagnosis) => void;
  setRankedCandidates: (candidates: RankedCandidate[]) => void;
  setSelectedCandidate: (candidate: RankedCandidate | null) => void;
  /**
   * Clear only the persisted sessionId (leaving the transcript, disclaimer,
   * and diagnosis state intact). Used by TriagePage when a persisted session
   * is rejected by the backend on reload (expired/invalid): clearing
   * sessionId lets the auto-fire startTriageSession effect re-fire and
   * start a fresh session, so the user is never left stuck. The transcript
   * is preserved so any visible history remains until the new session's
   * first AI reply replaces it.
   */
  clearSessionId: () => void;
  reset: () => void;
}

export const useTriageStore = create<TriageState>()(
  persist(
    (set) => ({
      sessionId: null,
      language: "english",
      disclaimerAcknowledged: false,
      steps: [],
      severity: null,
      escalated: false,
      diagnosis: null,
      aiResponses: [],
      rankedCandidates: [],
      selectedCandidate: null,
      setLanguage: (locale) => set({ language: locale }),
      startSession: (session) =>
        set({
          sessionId: session.id,
          language:
            session.language === Language.swahili ? "swahili" : "english",
          disclaimerAcknowledged: session.disclaimerAcknowledged,
          steps: session.steps.map((s) => ({
            stepId: s.stepId,
            answer: s.answer,
          })),
          // Severity is no longer carried on the session — the backend
          // PreliminaryDiagnosis (with SeverityTier) is the single source of
          // truth. Reset the local field on every new session start.
          severity: null,
          escalated: session.escalated,
        }),
      acknowledgeDisclaimer: () => set({ disclaimerAcknowledged: true }),
      addStep: (step) => set((state) => ({ steps: [...state.steps, step] })),
      setSeverity: (severity) => set({ severity }),
      setEscalated: (escalated) => set({ escalated }),
      setDiagnosis: (diagnosis) =>
        set((state) => ({
          diagnosis,
          // Multi-turn: append the new AI reply to the transcript history,
          // keyed by the current step count so ChatTranscript can interleave
          // it with the matching user bubble. The latest diagnosis is also
          // kept as the single `diagnosis` field for DiagnosisResultsView.
          aiResponses: [
            ...state.aiResponses,
            { stepCount: state.steps.length, diagnosis },
          ],
        })),
      setRankedCandidates: (rankedCandidates) => {
        // Replacing the candidate list invalidates any prior selection.
        set({ rankedCandidates, selectedCandidate: null });
      },
      setSelectedCandidate: (selectedCandidate) => set({ selectedCandidate }),
      clearSessionId: () => set({ sessionId: null }),
      reset: () =>
        set({
          sessionId: null,
          disclaimerAcknowledged: false,
          steps: [],
          severity: null,
          escalated: false,
          diagnosis: null,
          aiResponses: [],
          rankedCandidates: [],
          selectedCandidate: null,
        }),
    }),
    {
      name: "phelp-triage",
      partialize: (state) => ({
        // sessionId is persisted so a page reload or in-app navigation reuses
        // the live backend session instead of re-firing startTriageSession
        // (which would force the user back through "Preparing your
        // session..."). The auto-fire effect in TriagePage gates on
        // !store.sessionId, so a persisted non-null sessionId naturally
        // suppresses the re-fire. If the backend later rejects the persisted
        // session (expired/invalid), TriagePage clears it via reset() or
        // set({ sessionId: null }) and the auto-fire effect starts a fresh
        // one.
        sessionId: state.sessionId,
        language: state.language,
        disclaimerAcknowledged: state.disclaimerAcknowledged,
        steps: state.steps,
        severity: state.severity,
        escalated: state.escalated,
        diagnosis: state.diagnosis,
        aiResponses: state.aiResponses,
        rankedCandidates: state.rankedCandidates,
        selectedCandidate: state.selectedCandidate,
      }),
      // Migrate persisted state across versions:
      //   v3 → v4: sessionId is now persisted. Older v3 blobs never carried
      //   it, so ensure the field is null (not undefined) so the store
      //   invariant (bigint | null) holds and the auto-fire effect treats
      //   it as "no session". Also keep dropping the legacy removed fields
      //   (allocationResult, vitals) from prior versions.
      migrate: (persisted: any) => {
        if (persisted && typeof persisted === "object") {
          persisted.allocationResult = undefined;
          persisted.vitals = undefined;
          // sessionId may be absent (v3) or a serialized bigint (v4+).
          // Normalize to null when missing so the auto-fire effect re-fires
          // startTriageSession cleanly on the first load after migration.
          if (persisted.sessionId === undefined) {
            persisted.sessionId = null;
          }
        }
        return persisted;
      },
      version: 4,
    },
  ),
);

/** Helper to get the current triage language as the backend Language enum. */
export function useTriageLanguage(): Language {
  const language = useTriageStore((s) => s.language);
  return toLanguageEnum(language);
}
