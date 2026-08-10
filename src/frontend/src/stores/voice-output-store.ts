import { create } from "zustand";
import { persist } from "zustand/middleware";

interface VoiceOutputState {
  /** Whether Dr. Love's voice output is on. Default true so voice-in -> voice-out works out of the box. */
  voiceOutputEnabled: boolean;
  setVoiceOutputEnabled: (value: boolean) => void;
  toggleVoiceOutput: () => void;
}

/**
 * useVoiceOutputStore — persisted mute/unmute preference for Dr. Love's
 * voice output. Follows the same defensive persist() pattern as
 * useI18nStore, stored under the established `phelp-tts` key. Transient
 * speaking state is NOT stored here — it lives in useSpeechSynthesis.
 */
export const useVoiceOutputStore = create<VoiceOutputState>()(
  persist(
    (set) => ({
      voiceOutputEnabled: true,
      setVoiceOutputEnabled: (value) => set({ voiceOutputEnabled: value }),
      toggleVoiceOutput: () =>
        set((state) => ({ voiceOutputEnabled: !state.voiceOutputEnabled })),
    }),
    { name: "phelp-tts" },
  ),
);
