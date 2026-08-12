import { ChatMessage } from "@/components/ChatMessage";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useT } from "@/hooks/use-t";
import type { TriageStepAnswer } from "@/stores/triage-store";
import { Bot } from "lucide-react";
import { useEffect, useRef } from "react";

export interface ConversationThreadProps {
  /** Ordered list of patient description steps to render. Each step carries
   *  the patient's submitted symptom description as `answer` (the AI diagnosis
   *  is rendered separately by the consuming pages, not from these steps). */
  steps: TriageStepAnswer[];
  /**
   * Optional variant: "patient" (default) renders the patient's description
   * as a right-aligned user ChatMessage bubble — the conversational bubble
   * pattern. "doctor" renders the same descriptions in a denser, review-
   * oriented layout (labeled rows) for clinical review on TelemedicinePage,
   * ProviderTelemedicinePage, and CaseHandlerDashboardPage.
   */
  variant?: "patient" | "doctor";
  /** Optional max height for the scroll area (e.g. "h-[60vh]"). */
  className?: string;
  /** Optional marker id prefix for deterministic testing. */
  marker?: string;
}

/**
 * ConversationThread — renders the patient's submitted symptom description(s)
 * as a readable transcript. Single-turn triage: the patient describes
 * symptoms once and the AI produces a preliminary diagnosis directly, so each
 * TriageStepAnswer carries only the patient's free-text description (the
 * `answer` field). The AI diagnosis is rendered separately by the consuming
 * pages, NOT from these steps. The patient variant uses ChatMessage bubbles
 * (ChatGPT/Claude conversational pattern); the doctor variant uses denser
 * labeled rows for clinical review. Respects the red-and-white theme.
 */
export function ConversationThread({
  steps,
  variant = "patient",
  className,
  marker = "triage.conversation",
}: ConversationThreadProps) {
  const t = useT();
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest message whenever a new step arrives.
  // biome-ignore lint/correctness/useExhaustiveDependencies: steps.length is intentionally used as a change trigger for auto-scroll; the value itself is not read in the body.
  useEffect(() => {
    if (variant === "patient") {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [steps.length, variant]);

  if (steps.length === 0) {
    return (
      <div
        className="text-muted-foreground flex flex-col items-center justify-center gap-2 py-10 text-center text-sm"
        data-ocid={`${marker}.empty_state`}
      >
        <Bot className="size-8 opacity-40" />
        <p>{t("triage.conversation.empty")}</p>
      </div>
    );
  }

  if (variant === "doctor") {
    return (
      <ScrollArea className={className ?? "h-[50vh] w-full"}>
        <ol className="flex flex-col gap-3" data-ocid={`${marker}.list`}>
          {steps.map((step, i) => (
            <li
              key={step.stepId.toString()}
              data-ocid={`${marker}.item.${i + 1}`}
              className="border-border bg-card rounded-lg border p-3"
            >
              <div className="flex items-start gap-3">
                <Avatar className="bg-primary/10 size-8 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <Bot className="size-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    {t("triage.conversation.you")}
                  </p>
                  <p className="text-foreground mt-1 text-sm font-medium break-words">
                    {step.answer}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </ScrollArea>
    );
  }

  // Patient (chat-style) variant — renders each step as a single user
  // ChatMessage bubble (the patient's submitted description). The index
  // passed to ChatMessage is the global bubble index so entrance-animation
  // stagger stays smooth. The AI diagnosis is rendered separately by the
  // consuming page, not from these steps.
  let bubbleIndex = -1;
  return (
    <ScrollArea className={className ?? "h-[50vh] w-full"}>
      <ol className="flex flex-col gap-4" data-ocid={`${marker}.list`}>
        {steps.map((step) => {
          const userIndex = ++bubbleIndex;
          return (
            <ChatMessage
              key={step.stepId.toString()}
              sender="user"
              content={step.answer}
              senderName={t("triage.conversation.you")}
              marker={marker}
              index={userIndex}
            />
          );
        })}
        <div ref={bottomRef} />
      </ol>
    </ScrollArea>
  );
}
