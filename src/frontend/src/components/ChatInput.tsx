import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface ChatInputProps {
  /** Called with the trimmed message when the user sends (Enter or button). */
  onSend: (message: string) => void;
  /** Disable input + button while a request is in flight. */
  disabled?: boolean;
  /** Show a sending spinner instead of the send icon. */
  sending?: boolean;
  /** Placeholder text for the input. */
  placeholder?: string;
  /** Optional marker id prefix for deterministic testing. */
  marker?: string;
  /** Extra className on the wrapping container. */
  className?: string;
}

/**
 * ChatInput — a text field that sends on Enter (without shift) plus a send
 * icon button. Always visible at the bottom of the chat. There is no separate
 * submit-answer step: pressing Enter or clicking the send icon dispatches the
 * message immediately, matching the natural-chat triage UX requirement.
 *
 * Shift+Enter inserts a newline so users can compose multi-line messages.
 */
export function ChatInput({
  onSend,
  disabled = false,
  sending = false,
  placeholder = "Type your message…",
  marker = "chat.input",
  className,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-grow the textarea up to a max height, then scroll internally.
  // `value` is intentionally a dependency: the textarea must resize whenever
  // the user types or the input is cleared after sending.
  // biome-ignore lint/correctness/useExhaustiveDependencies: value drives the resize
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !disabled && !sending;

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || sending) return;
    onSend(trimmed);
    setValue("");
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter inserts a newline for multi-line messages.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={cn(
        "border-border bg-card sticky bottom-0 border-t px-3 py-3",
        className,
      )}
      data-ocid={`${marker}.panel`}
    >
      <div className="bg-background flex items-end gap-2 rounded-2xl border border-input px-3 py-2 shadow-sm focus-within:border-primary focus-within:ring-primary/20 focus-within:ring-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          aria-label={placeholder}
          data-ocid={`${marker}.textarea`}
          className="max-h-40 min-h-6 flex-1 resize-none bg-transparent text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Button
          type="button"
          size="icon"
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
          data-ocid={`${marker}.send_button`}
          className="shadow-crimson size-9 shrink-0 rounded-full"
        >
          {sending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
