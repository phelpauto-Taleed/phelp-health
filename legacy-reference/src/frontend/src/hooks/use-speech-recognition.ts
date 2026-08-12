import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Minimal type description for the browser SpeechRecognition API.
 * The W3C SpeechRecognition interface is not part of the standard lib.dom
 * typings, so we declare the subset we use here.
 */
interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

export type SpeechLang = "en" | "sw";

export interface UseSpeechRecognitionOptions {
  /** BCP-47 language tag for recognition. */
  lang: SpeechLang;
  /** Whether to keep recognizing after a pause (default true). */
  continuous?: boolean;
  /** Whether to emit interim (non-final) results (default true). */
  interimResults?: boolean;
  /**
   * End-of-speech (silence) detection duration in milliseconds. When the
   * user stops talking for this long after the last detected word, the mic
   * is automatically stopped via the same path as a manual stop. The timer
   * resets on every interim OR final result so mid-sentence pauses do not
   * trigger a premature send. Defaults to 1500ms. Set to 0 to disable.
   */
  silenceDurationMs?: number;
  /**
   * Called once when silence is detected and the mic is about to auto-stop.
   * The consumer can use this to surface a "thinking" indicator immediately.
   * The accumulated transcript is delivered through the existing `transcript`
   * state (same path as a manual stop), not through this callback.
   */
  onSilenceDetected?: () => void;
}

export interface UseSpeechRecognitionResult {
  /** Whether the Web Speech API is available in this browser. */
  supported: boolean;
  /** Whether recognition is currently active. */
  listening: boolean;
  /** The full transcript accumulated so far (interim + final). */
  transcript: string;
  /** The most recent interim (not-yet-final) fragment. */
  interimTranscript: string;
  /** A human-readable error message, or null when no error. */
  error: string | null;
  /** Start listening. No-op if unsupported or already listening. */
  start: () => void;
  /** Stop listening. No-op if not listening. */
  stop: () => void;
  /** Clear the accumulated transcript and any error. */
  reset: () => void;
}

const BCP47: Record<SpeechLang, string> = {
  en: "en-US",
  sw: "sw-KE",
};

/**
 * useSpeechRecognition — wraps the browser Web Speech API
 * (SpeechRecognition / webkitSpeechRecognition). Exposes start/stop controls,
 * live transcript with continuous interim results, listening state, and
 * graceful handling of unsupported browsers.
 */
export function useSpeechRecognition({
  lang,
  continuous = true,
  interimResults = true,
  silenceDurationMs = 1500,
  onSilenceDetected,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Tracks whether stop() was intentionally called by the consumer so that
  // the onend handler does not auto-restart.
  const manualStopRef = useRef(false);
  // Tracks the desired listening state across re-renders.
  const listeningRef = useRef(false);
  // Silence-detection timer id. Resets on every interim/final result and
  // fires after `silenceDurationMs` of no new speech to auto-stop the mic.
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True while a silence-triggered auto-stop is in flight so the consumer's
  // manual-stop path and the auto-stop path share the same flush logic but
  // the onend handler still knows whether to auto-restart.
  const silenceStopRef = useRef(false);
  // Keep the latest silence callback in a ref so the recognition instance
  // (built once) always calls the freshest closure without rebuilding.
  const onSilenceDetectedRef = useRef(onSilenceDetected);
  onSilenceDetectedRef.current = onSilenceDetected;

  // Detect support once on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as SpeechRecognitionWindow;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    setSupported(!!Ctor);
  }, []);

  // Reconfigure language when `lang` changes while listening.
  useEffect(() => {
    const rec = recognitionRef.current;
    if (rec) rec.lang = BCP47[lang];
  }, [lang]);

  // Reset the silence timer. Called on every interim/final result so natural
  // mid-sentence pauses do not trigger a premature auto-stop.
  const resetSilenceTimer = useCallback(() => {
    if (silenceDurationMs <= 0) return;
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
    }
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      // Only auto-stop if we are still actively listening (the user may have
      // manually stopped in the meantime).
      if (!listeningRef.current) return;
      silenceStopRef.current = true;
      onSilenceDetectedRef.current?.();
      // Trigger the same stop path the consumer uses so the accumulated
      // transcript flushes through the existing `transcript` state and the
      // onend handler does not auto-restart.
      manualStopRef.current = true;
      listeningRef.current = false;
      setListening(false);
      setInterimTranscript("");
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
    }, silenceDurationMs);
  }, [silenceDurationMs]);

  // Cancel any pending silence timer. Called on manual stop, on error, and
  // on unmount so a manual tap always wins over a pending auto-stop.
  const cancelSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const buildRecognition = useCallback((): SpeechRecognitionLike | null => {
    if (typeof window === "undefined") return null;
    const w = window as SpeechRecognitionWindow;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.lang = BCP47[lang];
    rec.continuous = continuous;
    rec.interimResults = interimResults;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      listeningRef.current = true;
      setListening(true);
      setError(null);
    };

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alt = result.item(0);
        if (result.isFinal) {
          finalChunk += alt.transcript;
        } else {
          interim += alt.transcript;
        }
      }
      // Any speech activity (interim or final) resets the silence timer so
      // natural mid-sentence pauses do not trigger a premature auto-stop.
      resetSilenceTimer();
      if (finalChunk) {
        setTranscript((prev) => {
          const joined = prev ? `${prev} ${finalChunk}`.trim() : finalChunk;
          return joined;
        });
        setInterimTranscript("");
      } else {
        setInterimTranscript(interim);
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
      // "no-speech" and "aborted" are recoverable; don't surface them.
      if (event.error === "no-speech" || event.error === "aborted") return;
      cancelSilenceTimer();
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setError(
          "Microphone permission denied. Please allow microphone access and try again.",
        );
      } else {
        setError(event.message || event.error || "Speech recognition error");
      }
      listeningRef.current = false;
      setListening(false);
    };

    rec.onend = () => {
      listeningRef.current = false;
      setListening(false);
      setInterimTranscript("");
      // Cancel any pending silence timer — the session has ended.
      cancelSilenceTimer();
      // Auto-restart if we still want to be listening and it wasn't a manual
      // stop or a silence-triggered auto-stop (the API ends sessions
      // periodically on its own).
      const wasManualOrSilence =
        manualStopRef.current || silenceStopRef.current;
      if (!wasManualOrSilence && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          listeningRef.current = true;
          setListening(true);
        } catch {
          // start() throws if already started — ignore.
        }
      }
      // Reset the silence-stop flag once the session has fully ended so a
      // subsequent manual start() begins with a clean slate.
      silenceStopRef.current = false;
    };

    return rec;
  }, [lang, continuous, interimResults, resetSilenceTimer, cancelSilenceTimer]);

  const start = useCallback(() => {
    if (!supported) return;
    if (listeningRef.current) return;
    manualStopRef.current = false;
    silenceStopRef.current = false;
    setError(null);
    if (!recognitionRef.current) {
      recognitionRef.current = buildRecognition();
    }
    const rec = recognitionRef.current;
    if (!rec) return;
    try {
      rec.start();
    } catch {
      // start() throws if already started — ignore.
    }
    // Begin the silence timer once listening starts. It will reset on every
    // result event and fire after `silenceDurationMs` of no new speech.
    resetSilenceTimer();
  }, [supported, buildRecognition, resetSilenceTimer]);

  const stop = useCallback(() => {
    // Manual tap always wins: cancel any pending silence-triggered auto-stop
    // so the user's explicit action controls the send.
    cancelSilenceTimer();
    manualStopRef.current = true;
    listeningRef.current = false;
    setListening(false);
    setInterimTranscript("");
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  }, [cancelSilenceTimer]);

  const reset = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
  }, []);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      cancelSilenceTimer();
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, [cancelSilenceTimer]);

  return {
    supported,
    listening,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    reset,
  };
}
