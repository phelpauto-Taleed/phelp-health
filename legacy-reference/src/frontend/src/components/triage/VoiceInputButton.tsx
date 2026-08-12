import { Button } from "@/components/ui/button";
import {
  type SpeechLang,
  useSpeechRecognition,
} from "@/hooks/use-speech-recognition";
import { useT } from "@/hooks/use-t";
import { AlertCircle, Loader2, Mic, MicOff, Square } from "lucide-react";
import { useEffect, useState } from "react";

export interface VoiceInputButtonProps {
  /** Recognition language: "en" or "sw". */
  lang: SpeechLang;
  /**
   * Called whenever a new final transcript chunk is produced. The parent
   * typically appends this to a textarea value.
   */
  onTranscript: (text: string) => void;
  /** Optional className override for the button. */
  className?: string;
  /** Accessible label for the button (defaults to localized "Voice input"). */
  ariaLabel?: string;
  /** Optional marker id for deterministic testing. */
  marker?: string;
}

/**
 * VoiceInputButton — a microphone toggle that uses the browser Web Speech API
 * via useSpeechRecognition. Shows clear visual states for idle, listening
 * (animated red indicator), processing (silence detected, sending), and
 * error/unsupported. Calls back with the transcribed text so a parent
 * textarea can be populated.
 *
 * Silence detection: when the user stops talking for ~1.5s, the hook
 * auto-stops the mic via the same path as a manual tap, so the accumulated
 * transcript is delivered through `onTranscript` identically. A brief
 * "processing" indicator is shown the moment silence is detected.
 *
 * Respects prefers-reduced-motion: the pulsing indicator is disabled when the
 * user has requested reduced motion.
 */
export function VoiceInputButton({
  lang,
  onTranscript,
  className,
  ariaLabel,
  marker = "triage.voice_button",
}: VoiceInputButtonProps) {
  const t = useT();
  const [silenceDetected, setSilenceDetected] = useState(false);
  const {
    supported,
    listening,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    reset,
  } = useSpeechRecognition({
    lang,
    continuous: true,
    interimResults: true,
    silenceDurationMs: 1500,
    onSilenceDetected: () => {
      // Surface a thinking indicator immediately when speech ends, per the
      // user preference. Cleared once the transcript is forwarded below.
      setSilenceDetected(true);
    },
  });

  // Forward finalized transcript chunks to the parent. This is the single
  // send path used by BOTH manual stop and silence auto-stop, so the parent
  // (TriagePage) receives and processes them identically.
  useEffect(() => {
    if (transcript) {
      onTranscript(transcript);
      reset();
      setSilenceDetected(false);
    }
  }, [transcript, onTranscript, reset]);

  const handleClick = () => {
    if (!supported) return;
    setSilenceDetected(false);
    if (listening) {
      stop();
    } else {
      start();
    }
  };

  // Unsupported state — disabled button with a clear hint.
  if (!supported) {
    return (
      <div className="flex flex-col gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled
          aria-label={ariaLabel ?? t("triage.voice.unsupported")}
          title={t("triage.voice.unsupported")}
          data-ocid={marker}
          className={className}
        >
          <MicOff className="text-muted-foreground size-4" />
        </Button>
        <span className="text-muted-foreground max-w-[10rem] text-[0.65rem] leading-tight">
          {t("triage.voice.unsupported")}
        </span>
      </div>
    );
  }

  // Processing state — silence detected, transcript is being sent. Shown
  // briefly between the silence auto-stop and the transcript flush.
  const isProcessing = silenceDetected && !listening;

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant={
          isProcessing ? "outline" : listening ? "destructive" : "outline"
        }
        size="icon"
        onClick={handleClick}
        disabled={isProcessing}
        aria-label={
          ariaLabel ??
          (isProcessing
            ? "Processing"
            : listening
              ? t("triage.voice.listening")
              : "Voice input")
        }
        aria-pressed={listening}
        data-ocid={marker}
        className={`relative transition-smooth ${className ?? ""}`}
      >
        {isProcessing ? (
          <Loader2 className="text-primary size-4 animate-spin" />
        ) : listening ? (
          <>
            {/* Animated red indicator — respects reduced motion via the
                motion-reduce: variant which disables the pulse animation. */}
            <span
              aria-hidden="true"
              className="bg-primary motion-reduce:animate-none absolute inset-0 animate-ping rounded-md opacity-20"
            />
            <span
              aria-hidden="true"
              className="bg-primary/20 absolute inset-0 rounded-md"
            />
            <Square className="text-destructive-foreground relative size-4" />
          </>
        ) : (
          <Mic className="text-primary size-4" />
        )}
      </Button>
      <span
        className={`text-[0.65rem] leading-tight ${
          isProcessing
            ? "text-primary font-medium"
            : listening
              ? "text-primary font-medium"
              : error
                ? "text-destructive"
                : "text-muted-foreground"
        }`}
      >
        {isProcessing
          ? "Processing..."
          : listening
            ? t("triage.voice.listening")
            : error
              ? t("triage.voice.error")
              : ""}
      </span>
      {interimTranscript && listening && (
        <span className="text-muted-foreground/70 max-w-[12rem] truncate text-[0.65rem] italic">
          {interimTranscript}
        </span>
      )}
      {error && !listening && !isProcessing && (
        <span
          className="text-destructive flex items-center gap-1 text-[0.65rem]"
          data-ocid={`${marker}.error_state`}
        >
          <AlertCircle className="size-3 shrink-0" />
          <span className="sr-only">{error}</span>
        </span>
      )}
    </div>
  );
}
