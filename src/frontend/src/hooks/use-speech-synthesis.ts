import type { SpeechLang } from "@/hooks/use-speech-recognition";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * BCP-47 language tags matching the SpeechLang used by the speech
 * recognition hook so input and output stay in the same language.
 */
const BCP47: Record<SpeechLang, string> = {
  en: "en-US",
  sw: "sw-KE",
};

/**
 * Voice-name substrings that strongly indicate a male voice. Matched
 * case-insensitively against `voice.name` / `voice.voiceURI`.
 */
const MALE_VOICE_HINTS = [
  "male",
  "man",
  "daniel",
  "alex",
  "david",
  "mark",
  "fred",
  "george",
  "tom",
  "onyx",
  "guy",
  "eddy",
  "reed",
  "aaron",
  "microsoft david",
  "google uk english male",
  "google हिन्दी पुरुष",
];

/**
 * Substrings that indicate a deeper / baritone male voice. When multiple
 * male voices are available, the one whose name contains any of these is
 * preferred so Dr. Love sounds deep and calm.
 */
const DEEP_VOICE_HINTS = ["deep", "baritone", "daniel", "david", "onyx"];

export interface UseSpeechSynthesisOptions {
  /** Active speech language — drives the utterance.lang BCP-47 tag. */
  lang: SpeechLang;
  /** Mute/unmute state from the persisted voice-output store. */
  enabled: boolean;
}

export interface SpeakOptions {
  /**
   * Bypass the `enabled` (mute) gate. Replay buttons pass `true` so a
   * member can hear a message even when auto-speak is muted. Auto-speak
   * on a mic-driven reply leaves this `false` so the toggle is honored.
   */
  force?: boolean;
  /**
   * Optional identifier for the bubble being spoken. Surfaces as
   * `speakingId` so the UI can render a speaking indicator on the
   * active message only.
   */
  id?: string;
}

export interface UseSpeechSynthesisResult {
  /** Whether window.speechSynthesis is available in this browser. */
  supported: boolean;
  /** Whether an utterance is currently being spoken. */
  speaking: boolean;
  /** The id of the bubble currently being spoken, or null when idle. */
  speakingId: string | null;
  /**
   * True when no male voice could be found on the device and the
   * default voice is being used at low pitch instead. The UI may show
   * a small non-blocking notice. Output remains fully usable.
   */
  noMaleVoice: boolean;
  /** Speak the given text. Honors the mute gate unless `force` is true. */
  speak: (text: string, opts?: SpeakOptions) => void;
  /** Cancel any in-flight utterance immediately. */
  stop: () => void;
}

/**
 * Score a voice for "deep male" preference. Higher is better. Returns 0
 * when the voice does not look male at all.
 */
function scoreMaleVoice(voice: SpeechSynthesisVoice): number {
  const haystack = `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
  if (!MALE_VOICE_HINTS.some((hint) => haystack.includes(hint))) return 0;
  let score = 1;
  if (DEEP_VOICE_HINTS.some((hint) => haystack.includes(hint))) score += 2;
  return score;
}

/**
 * Pick the best male voice for the target BCP-47 tag. Returns the chosen
 * voice and whether a male voice was found at all. When a male voice
 * whose own lang matches the target tag exists, it is preferred for
 * better accent matching.
 */
function pickMaleVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: string,
): SpeechSynthesisVoice | null {
  const tagged = voices.filter(
    (v) => v.lang?.toLowerCase() === targetLang.toLowerCase(),
  );
  const pools = [tagged, voices];
  for (const pool of pools) {
    let best: SpeechSynthesisVoice | null = null;
    let bestScore = 0;
    for (const v of pool) {
      const score = scoreMaleVoice(v);
      if (score > bestScore) {
        best = v;
        bestScore = score;
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * useSpeechSynthesis — wraps the browser Web Speech API
 * (window.speechSynthesis) for Dr. Love's voice output. Selects the
 * lowest-pitched male voice available, falls back to the default voice
 * at low pitch when no male voice exists, and exposes a mute-gated
 * speak() plus a force-bypassing replay path. No new dependencies.
 */
export function useSpeechSynthesis({
  lang,
  enabled,
}: UseSpeechSynthesisOptions): UseSpeechSynthesisResult {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [noMaleVoice, setNoMaleVoice] = useState(false);

  // Resolved voice for the active language. Null while voices load or
  // when speechSynthesis is unavailable.
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

  // Keep the latest enabled state in a ref so speak() (built once via
  // useCallback) always reads the freshest mute gate.
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const langRef = useRef(lang);
  langRef.current = lang;

  // Track the currently-speaking utterance so stop() and cleanup can
  // cancel it precisely.
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakingIdRef = useRef<string | null>(null);

  /**
   * Resolve and cache the best male voice for the active language.
   * Re-runs whenever the voice list changes (voiceschanged event) or
   * the active language changes.
   */
  const resolveVoice = useCallback((targetLang: SpeechLang) => {
    if (typeof window === "undefined") return;
    if (typeof window.speechSynthesis === "undefined") return;
    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = window.speechSynthesis.getVoices() ?? [];
    } catch {
      voices = [];
    }
    if (voices.length === 0) return;
    const bcp47 = BCP47[targetLang];
    const maleVoice = pickMaleVoice(voices, bcp47);
    if (maleVoice) {
      setVoice(maleVoice);
      setNoMaleVoice(false);
      return;
    }
    // No male voice at all — fall back to the default voice, but keep
    // output enabled. Prefer a voice whose lang matches the target.
    const langMatch = voices.find(
      (v) => v.lang?.toLowerCase() === bcp47.toLowerCase(),
    );
    const fallback =
      langMatch ?? voices.find((v) => v.default) ?? voices[0] ?? null;
    setVoice(fallback);
    setNoMaleVoice(true);
  }, []);

  // Detect support once on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    setSupported(typeof window.speechSynthesis !== "undefined");
  }, []);

  // Load voices and subscribe to voiceschanged (the voice list is
  // async on most browsers). Re-resolve when the language changes.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof window.speechSynthesis === "undefined") return;
    resolveVoice(lang);
    const handleVoicesChanged = () => resolveVoice(langRef.current);
    try {
      window.speechSynthesis.addEventListener(
        "voiceschanged",
        handleVoicesChanged,
      );
    } catch {
      // Some browsers throw if addEventListener is called before a
      // user gesture — ignore; resolveVoice already ran once.
    }
    return () => {
      try {
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          handleVoicesChanged,
        );
      } catch {
        // ignore
      }
    };
  }, [lang, resolveVoice]);

  const stop = useCallback(() => {
    if (typeof window === "undefined") return;
    if (typeof window.speechSynthesis === "undefined") return;
    utteranceRef.current = null;
    speakingIdRef.current = null;
    setSpeaking(false);
    setSpeakingId(null);
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore — some browsers throw if cancel() is called before
      // a user gesture.
    }
  }, []);

  const speak = useCallback(
    (text: string, opts?: SpeakOptions) => {
      if (typeof window === "undefined") return;
      if (typeof window.speechSynthesis === "undefined") return;
      const force = opts?.force === true;
      // Mute gate: auto-speak is suppressed when disabled, but an
      // explicit replay (force) always goes through.
      if (!enabledRef.current && !force) return;
      const trimmed = text?.trim();
      if (!trimmed) return;
      // Cancel any in-flight utterance before starting a new one so
      // back-to-back replies do not queue on top of each other.
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      let utterance: SpeechSynthesisUtterance;
      try {
        utterance = new SpeechSynthesisUtterance(trimmed);
      } catch {
        // SpeechSynthesisUtterance may be undefined in rare browsers.
        return;
      }
      // Fixed low baritone pitch and slightly slower, calm rate.
      // No slider — these values are intentional for Dr. Love.
      utterance.pitch = 0.7;
      utterance.rate = 0.92;
      utterance.lang = BCP47[langRef.current];
      if (voice) {
        utterance.voice = voice;
        // If the chosen voice has its own lang, prefer it for accent
        // matching over the generic BCP-47 tag.
        if (voice.lang) utterance.lang = voice.lang;
      }
      const id = opts?.id ?? null;
      utterance.onstart = () => {
        speakingIdRef.current = id;
        setSpeaking(true);
        setSpeakingId(id);
      };
      const finish = () => {
        // Only clear if this utterance is still the active one — a
        // newer speak() may have already replaced it.
        if (utteranceRef.current === utterance) {
          utteranceRef.current = null;
          speakingIdRef.current = null;
          setSpeaking(false);
          setSpeakingId(null);
        }
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      utteranceRef.current = utterance;
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        // Some browsers throw if speak() is called before a user
        // gesture — clear the active utterance and bail.
        utteranceRef.current = null;
        setSpeaking(false);
        setSpeakingId(null);
      }
    },
    [voice],
  );

  // Cancel any in-flight utterance on unmount and remove the
  // voiceschanged listener (handled in the load effect's cleanup).
  useEffect(() => {
    return () => {
      if (typeof window === "undefined") return;
      if (typeof window.speechSynthesis === "undefined") return;
      utteranceRef.current = null;
      speakingIdRef.current = null;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    };
  }, []);

  return {
    supported,
    speaking,
    speakingId,
    noMaleVoice,
    speak,
    stop,
  };
}
