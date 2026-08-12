import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAskHelpAssistant,
  useConversation,
  useSendCustomerMessage,
  useStartConversation,
} from "@/hooks/use-chat";
import { type TranslationKey, translate } from "@/lib/i18n";
import { useAuthStore } from "@/stores/auth-store";
import { useI18nStore } from "@/stores/i18n-store";
import type { ChatCategory, ConversationView } from "@/types/new-features";
import {
  ChevronDown,
  MessageCircle,
  Send,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

const CATEGORY_KEYS: Record<ChatCategory, TranslationKey> = {
  general: "chat.category.general",
  billing: "chat.category.billing",
  dispatch: "chat.category.dispatch",
  clinical: "chat.category.clinical",
  technical: "chat.category.technical",
  emergency: "chat.category.emergency",
};

const CATEGORY_VALUES: ChatCategory[] = [
  "general",
  "billing",
  "dispatch",
  "clinical",
  "technical",
  "emergency",
];

type AssistantRole = "user" | "assistant" | "system";

interface AssistantMessage {
  id: string;
  role: AssistantRole;
  body: string;
}

let assistantMsgSeq = 0;
function nextAssistantId(): string {
  assistantMsgSeq += 1;
  return `ai-${assistantMsgSeq}`;
}

function timeAgo(ts: bigint): string {
  const seconds = Number(ts) / 1_000_000_000;
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - seconds));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function StaffMessageBubble({
  msg,
}: { msg: ConversationView["messages"][number] }) {
  const isCustomer = msg.author === "customer";
  return (
    <div className={`flex ${isCustomer ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
          isCustomer
            ? "bg-chat-outgoing text-white rounded-br-sm"
            : "bg-chat-incoming text-foreground rounded-bl-sm"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{msg.body}</p>
        <span
          className={`mt-1 block text-[10px] ${
            isCustomer ? "text-white/70" : "text-muted-foreground"
          }`}
        >
          {timeAgo(msg.sentAt)}
        </span>
      </div>
    </div>
  );
}

function AssistantBubble({ msg }: { msg: AssistantMessage }) {
  if (msg.role === "system") {
    return (
      <div className="flex justify-center">
        <div className="max-w-[90%] rounded-full border border-border bg-muted/60 px-3 py-1.5 text-center text-[11px] text-muted-foreground">
          {msg.body}
        </div>
      </div>
    );
  }
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex max-w-[85%] items-end gap-2 ${
          isUser ? "flex-row-reverse" : "flex-row"
        }`}
      >
        {!isUser && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
        )}
        <div
          className={`max-w-full rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
            isUser
              ? "bg-chat-outgoing text-white rounded-br-sm"
              : "bg-chat-incoming text-foreground rounded-bl-sm"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-end gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-chat-incoming px-3.5 py-3 shadow-sm">
          <motion.span
            className="h-1.5 w-1.5 rounded-full bg-muted-foreground"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: 0,
            }}
          />
          <motion.span
            className="h-1.5 w-1.5 rounded-full bg-muted-foreground"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: 0.2,
            }}
          />
          <motion.span
            className="h-1.5 w-1.5 rounded-full bg-muted-foreground"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: 0.4,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function ChatWidget() {
  const { locale } = useI18nStore();
  const tf = useCallback(
    (key: TranslationKey, fallback: string) => {
      try {
        const v = translate(key, locale);
        return v && v !== key ? v : fallback;
      } catch {
        return fallback;
      }
    },
    [locale],
  );

  // Read auth state directly from the Zustand store via selectors instead of
  // useAuth(). useAuth() pulls in the full II + useActor + useQuery chain,
  // which can throw synchronously in live mode (CANISTER_ID_BACKEND not set
  // during the hydration window) and crash the whole AppLayout since this
  // widget is mounted unconditionally on every page. Selectors are
  // synchronous and cannot throw — mirrors EmergencyAmbulanceWidget's pattern.
  const isAuthenticated = useAuthStore((s) => !!s.user);
  const user = useAuthStore((s) => s.user);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"assistant" | "form" | "staff">("assistant");
  const [escalated, setEscalated] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<
    AssistantMessage[]
  >([]);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantThinking, setAssistantThinking] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<ChatCategory>("general");
  const [body, setBody] = useState("");
  const [conversationId, setConversationId] = useState<bigint | null>(null);
  const [unread, setUnread] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const hasGreetedRef = useRef(false);

  const askAssistant = useAskHelpAssistant();
  const startConv = useStartConversation();
  const sendMsg = useSendCustomerMessage();
  const { data: conversation } = useConversation(conversationId);

  const staffMessages = conversation?.messages ?? [];
  const lastStaffMsgCount = useRef(0);

  // Seed the assistant greeting once on first open.
  useEffect(() => {
    if (open && !hasGreetedRef.current) {
      hasGreetedRef.current = true;
      setAssistantMessages([
        {
          id: nextAssistantId(),
          role: "assistant",
          body: tf(
            "chat.assistant.greeting",
            "Hi! I'm the Phelp Health help assistant. Ask me anything about using the Phelp Health app.",
          ),
        },
      ]);
    }
  }, [open, tf]);

  // Auto-scroll on new messages.
  const assistantMsgCount = assistantMessages.length;
  const staffMsgCount = staffMessages.length;
  useEffect(() => {
    // Reference tracked deps so biome's useExhaustiveDependencies accepts them.
    void assistantMsgCount;
    void assistantThinking;
    void staffMsgCount;
    void view;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [assistantMsgCount, assistantThinking, staffMsgCount, view]);

  // Unread tracking for staff messages.
  useEffect(() => {
    if (
      staffMessages.length > lastStaffMsgCount.current &&
      !wasOpenRef.current &&
      escalated
    ) {
      setUnread((u) => u + (staffMessages.length - lastStaffMsgCount.current));
    }
    lastStaffMsgCount.current = staffMessages.length;
  }, [staffMessages.length, escalated]);

  useEffect(() => {
    wasOpenRef.current = open;
    if (open) setUnread(0);
  }, [open]);

  async function handleAskAssistant(e: FormEvent) {
    e.preventDefault();
    const q = assistantInput.trim();
    if (!q || assistantThinking) return;
    const userMsg: AssistantMessage = {
      id: nextAssistantId(),
      role: "user",
      body: q,
    };
    setAssistantMessages((m) => [...m, userMsg]);
    setAssistantInput("");
    setAssistantThinking(true);
    try {
      const reply = await askAssistant.mutateAsync({ message: q });
      setAssistantMessages((m) => [
        ...m,
        { id: nextAssistantId(), role: "assistant", body: reply },
      ]);
    } catch {
      setAssistantMessages((m) => [
        ...m,
        {
          id: nextAssistantId(),
          role: "assistant",
          body: tf(
            "chat.assistant.error",
            "Sorry, I couldn't answer that right now. Please try again or contact a customer care rep.",
          ),
        },
      ]);
    } finally {
      setAssistantThinking(false);
    }
  }

  function handleEscalate() {
    if (escalated) return;
    if (isAuthenticated) {
      // Signed-in: skip the form, auto-fill from auth user, start conversation directly.
      void startConversationDirect();
    } else {
      // Signed-out: show the form to collect details.
      setView("form");
    }
  }

  async function startConversationDirect() {
    try {
      const customerName = user?.name?.trim() || "Phelp Health user";
      const customerPhone = "";
      const conv = await startConv.mutateAsync({
        customerName,
        customerPhone,
        subject: tf("chat.escalate.formTitle", "Customer care request"),
        category: "general",
        body: tf(
          "chat.escalate.confirmation",
          "Transferring to a customer care representative.",
        ),
      });
      setConversationId(conv.id);
      setEscalated(true);
      setView("staff");
      setAssistantMessages((m) => [
        ...m,
        {
          id: nextAssistantId(),
          role: "system",
          body: tf(
            "chat.escalate.confirmation",
            "You've been connected to a customer care representative. A staff member will reply shortly.",
          ),
        },
      ]);
      toast.success(
        tf("chat.escalate.confirmation", "Connected to a customer care rep."),
      );
    } catch {
      toast.error(
        tf(
          "chat.escalate.connectError",
          "Could not connect you to a customer care rep. Please try again.",
        ),
      );
    }
  }

  async function handleStart(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !subject.trim() || !body.trim()) {
      toast.error(
        tf(
          "chat.form.requiredError",
          "Please fill in all fields to start a conversation.",
        ),
      );
      return;
    }
    try {
      const conv = await startConv.mutateAsync({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        subject: subject.trim(),
        category,
        body: body.trim(),
      });
      setConversationId(conv.id);
      setEscalated(true);
      setView("staff");
      setAssistantMessages((m) => [
        ...m,
        {
          id: nextAssistantId(),
          role: "system",
          body: tf(
            "chat.escalate.confirmation",
            "You've been connected to a customer care representative. A staff member will reply shortly.",
          ),
        },
      ]);
      setSubject("");
      setBody("");
      toast.success(
        tf(
          "chat.escalate.confirmation",
          "Conversation started. A staff member will reply shortly.",
        ),
      );
    } catch {
      toast.error(
        tf(
          "chat.form.startError",
          "Could not start conversation. Please try again.",
        ),
      );
    }
  }

  async function handleStaffSend(e: FormEvent) {
    e.preventDefault();
    if (!body.trim() || conversationId === null) return;
    try {
      await sendMsg.mutateAsync({
        conversationId,
        body: body.trim(),
      });
      setBody("");
    } catch {
      toast.error(tf("chat.thread.sendError", "Message could not be sent."));
    }
  }

  const assistantName = tf(
    "chat.assistant.name",
    "Phelp Health help assistant",
  );
  const panelTitle = tf("chat.title", "Help & Support");
  const escalateLabel = tf(
    "chat.escalate.button",
    "Contact a customer care rep",
  );
  const escalateFormTitle = tf(
    "chat.escalate.formTitle",
    "Contact a customer care rep",
  );
  const assistantPlaceholder = tf(
    "chat.assistant.placeholder",
    "Ask about using the Phelp Health app...",
  );
  const thinkingLabel = tf("chat.assistant.thinking", "Assistant is typing...");
  const closeAriaLabel = tf("chat.close.ariaLabel", "Close chat");
  const nameLabel = tf("chat.form.nameLabel", "Your name");
  const namePlaceholder = tf("chat.form.namePlaceholder", "Enter your name");
  const phoneLabel = tf("chat.form.phoneLabel", "Phone number");
  const phonePlaceholder = tf(
    "chat.form.phonePlaceholder",
    "Enter your phone number",
  );
  const subjectLabel = tf("chat.form.subjectLabel", "Subject");
  const subjectPlaceholder = tf(
    "chat.form.subjectPlaceholder",
    "What do you need help with?",
  );
  const categoryLabel = tf("chat.form.categoryLabel", "Category");
  const messageLabel = tf("chat.form.messageLabel", "Message");
  const messagePlaceholder = tf(
    "chat.form.messagePlaceholder",
    "Describe your issue...",
  );
  const startButtonLabel = tf("chat.form.startButton", "Start conversation");
  const startingLabel = tf("chat.form.starting", "Starting...");
  const threadEmptyLabel = tf(
    "chat.thread.empty",
    "No messages yet. Say hello below.",
  );
  const threadInputPlaceholder = tf(
    "chat.thread.inputPlaceholder",
    "Type a message...",
  );
  const threadSendAriaLabel = tf("chat.thread.sendButton", "Send message");
  const threadActiveLabel = tf("chat.thread.active", "Conversation active");
  const threadReplyHintLabel = tf(
    "chat.thread.replyHint",
    "We typically reply in minutes",
  );
  const categoryLabels = CATEGORY_VALUES.reduce(
    (acc, c) => {
      acc[c] = translate(CATEGORY_KEYS[c], locale);
      return acc;
    },
    {} as Record<ChatCategory, string>,
  );

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex h-[32rem] w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-chat-surface shadow-chat"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  {view === "assistant" ? (
                    <Sparkles className="h-4 w-4" />
                  ) : (
                    <MessageCircle className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold leading-tight">
                    {view === "assistant" ? assistantName : panelTitle}
                  </p>
                  <p className="truncate text-[11px] leading-tight text-muted-foreground">
                    {view === "assistant"
                      ? tf(
                          "chat.assistant.greeting",
                          "Here to help with the Phelp Health app",
                        )
                          .split(".")[0]
                          .slice(0, 48)
                      : escalated
                        ? threadActiveLabel
                        : threadReplyHintLabel}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => setOpen(false)}
                aria-label={closeAriaLabel}
                data-ocid="chat.close_button"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Body */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-background p-4"
            >
              {view === "assistant" && (
                <>
                  {assistantMessages.map((m) => (
                    <AssistantBubble key={m.id} msg={m} />
                  ))}
                  {assistantThinking && <TypingBubble />}
                </>
              )}

              {view === "form" && (
                <form
                  onSubmit={handleStart}
                  className="space-y-3"
                  data-ocid="chat.start_form"
                >
                  <p className="text-xs text-muted-foreground">
                    {escalateFormTitle}
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="chat-name" className="text-xs">
                      {nameLabel}
                    </Label>
                    <Input
                      id="chat-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={namePlaceholder}
                      data-ocid="chat.name_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="chat-phone" className="text-xs">
                      {phoneLabel}
                    </Label>
                    <Input
                      id="chat-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={phonePlaceholder}
                      data-ocid="chat.phone_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="chat-subject" className="text-xs">
                      {subjectLabel}
                    </Label>
                    <Input
                      id="chat-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={subjectPlaceholder}
                      data-ocid="chat.subject_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="chat-category" className="text-xs">
                      {categoryLabel}
                    </Label>
                    <Select
                      value={category}
                      onValueChange={(v) => setCategory(v as ChatCategory)}
                    >
                      <SelectTrigger
                        id="chat-category"
                        className="w-full"
                        data-ocid="chat.category_select"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORY_VALUES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {categoryLabels[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="chat-body" className="text-xs">
                      {messageLabel}
                    </Label>
                    <Input
                      id="chat-body"
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder={messagePlaceholder}
                      data-ocid="chat.body_input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={startConv.isPending}
                    data-ocid="chat.start_button"
                  >
                    {startConv.isPending ? startingLabel : startButtonLabel}
                  </Button>
                </form>
              )}

              {view === "staff" &&
                (staffMessages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    {threadEmptyLabel}
                  </p>
                ) : (
                  staffMessages.map((m) => (
                    <StaffMessageBubble key={m.id.toString()} msg={m} />
                  ))
                ))}
            </div>

            {/* Escalate button (pinned above composer, only in assistant view) */}
            {view === "assistant" && !escalated && (
              <div className="border-t border-border bg-card px-3 pt-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2 border-primary/40 text-primary hover:bg-primary/10"
                  onClick={handleEscalate}
                  disabled={startConv.isPending}
                  data-ocid="chat.escalate_button"
                >
                  <UserRound className="h-4 w-4" />
                  {escalateLabel}
                </Button>
              </div>
            )}

            {/* Composer */}
            {view === "assistant" && (
              <form
                onSubmit={handleAskAssistant}
                className="flex items-center gap-2 border-t border-border bg-card p-3"
              >
                <Input
                  value={assistantInput}
                  onChange={(e) => setAssistantInput(e.target.value)}
                  placeholder={assistantPlaceholder}
                  disabled={assistantThinking}
                  aria-label={assistantPlaceholder}
                  data-ocid="chat.assistant_input"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={assistantThinking || !assistantInput.trim()}
                  aria-label={thinkingLabel}
                  data-ocid="chat.assistant_send_button"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}

            {view === "staff" && conversationId !== null && (
              <form
                onSubmit={handleStaffSend}
                className="flex items-center gap-2 border-t border-border bg-card p-3"
              >
                <Input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={threadInputPlaceholder}
                  data-ocid="chat.message_input"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={sendMsg.isPending || !body.trim()}
                  aria-label={threadSendAriaLabel}
                  data-ocid="chat.send_button"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={tf(
          "chat.button.ariaLabel",
          open ? "Close chat" : "Open chat",
        )}
        data-ocid="chat.toggle_button"
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-chat transition-smooth hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <ChevronDown className="h-6 w-6" />
            </motion.span>
          ) : (
            <motion.span
              key="open"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <MessageCircle className="h-6 w-6" />
            </motion.span>
          )}
        </AnimatePresence>
        {unread > 0 && !open && (
          <motion.span
            key={unread}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
            className="chat-badge-pop absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white"
          >
            {unread > 9 ? "9+" : unread}
          </motion.span>
        )}
      </button>
    </div>
  );
}

export default ChatWidget;
