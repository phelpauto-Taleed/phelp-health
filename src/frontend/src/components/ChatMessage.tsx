import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useT } from "@/hooks/use-t";
import { Bot, User, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export type ChatRole = "ai" | "user";

export interface ChatMessageProps {
  /** Who sent the message — AI is left-aligned, user is right-aligned. */
  sender: ChatRole;
  /** Message content. Plain text or rich React nodes (e.g. links, lists). */
  content: ReactNode;
  /** Optional timestamp label rendered under the bubble (e.g. "now", "12:04"). */
  timestamp?: string;
  /** Optional sender display name shown above the bubble. */
  senderName?: string;
  /** Optional marker id prefix for deterministic testing. */
  marker?: string;
  /** Stagger index for entrance animation delay. */
  index?: number;
  /**
   * Optional callback invoked when the member taps the replay button on an AI
   * bubble. The parent (TriagePage) wires this to re-speak the bubble's text,
   * bypassing the mute preference. Only rendered when `showReplay` is true.
   */
  onReplay?: () => void;
  /**
   * True when this bubble is the one currently being spoken by the TTS engine.
   * Renders a small "Speaking..." indicator and a stronger crimson border on
   * the bubble. Defaults to false so non-triage callers are unaffected.
   */
  isSpeaking?: boolean;
  /**
   * True for AI bubbles that have speakable text and should expose a replay
   * button. Defaults to false so user bubbles and non-triage contexts (e.g.
   * ConversationThread) never render the button.
   */
  showReplay?: boolean;
}

/**
 * ChatMessage — a reusable chat bubble for the Phelp Health AI triage chat.
 * AI messages render left-aligned with a white card surface; user messages
 * render right-aligned with the crimson primary surface. Matches the
 * red-and-white theme tokens used in ConversationThread.
 *
 * The optional `onReplay` / `isSpeaking` / `showReplay` props add an inline
 * replay button and a speaking indicator to AI bubbles. All three default to
 * undefined/false, so callers that do not pass them (e.g. ConversationThread)
 * render exactly as before.
 */
export function ChatMessage({
  sender,
  content,
  timestamp,
  senderName,
  marker = "chat.message",
  index = 0,
  onReplay,
  isSpeaking = false,
  showReplay = false,
}: ChatMessageProps) {
  const t = useT();
  const isUser = sender === "user";
  const itemMarker = `${marker}.item.${index + 1}`;
  const showReplayButton = showReplay && !isUser;

  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.3) }}
      data-ocid={itemMarker}
      className={`flex items-start gap-2.5 ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      <Avatar
        className={`size-8 shrink-0 ${isUser ? "bg-primary" : "bg-primary/10"}`}
      >
        <AvatarFallback
          className={
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-primary/10 text-primary"
          }
        >
          {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
        </AvatarFallback>
      </Avatar>

      <div
        className={`flex min-w-0 max-w-[80%] flex-col ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {senderName && (
          <span
            className={`text-muted-foreground mb-1 px-1 text-xs font-semibold tracking-wide uppercase ${
              isUser ? "text-right" : "text-left"
            }`}
          >
            {senderName}
          </span>
        )}
        <div
          className={
            isUser
              ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-crimson"
              : isSpeaking
                ? "bg-card border-primary rounded-2xl rounded-tl-sm border-2 px-3.5 py-2.5 shadow-crimson"
                : "bg-card border-border rounded-2xl rounded-tl-sm border px-3.5 py-2.5 shadow-xs"
          }
        >
          <div className="text-sm leading-relaxed break-words">{content}</div>

          {showReplayButton && (
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onReplay?.()}
                data-ocid={`${itemMarker}.replay_button`}
                aria-label={t("triage.voice.replay")}
                title={t("triage.voice.replay")}
                className="bg-primary text-primary-foreground shadow-crimson inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-smooth hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <Volume2 className="size-3.5" aria-hidden="true" />
                {t("triage.voice.replay")}
              </button>

              {isSpeaking && (
                <span
                  data-ocid={`${itemMarker}.speaking_indicator`}
                  className="text-primary inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  <motion.span
                    aria-hidden="true"
                    className="bg-primary size-1.5 rounded-full"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{
                      duration: 1.1,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "easeInOut",
                    }}
                  />
                  {t("triage.voice.speaking")}
                </span>
              )}
            </div>
          )}
        </div>
        {timestamp && (
          <span
            className={`text-muted-foreground mt-1 px-1 text-xs ${
              isUser ? "text-right" : "text-left"
            }`}
          >
            {timestamp}
          </span>
        )}
      </div>
    </motion.li>
  );
}
