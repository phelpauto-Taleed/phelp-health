import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useChatInbox,
  useConversation,
  useSendStaffMessage,
} from "@/hooks/use-chat";
import type {
  ChatCategory,
  ConversationView,
  InboxRow,
} from "@/types/new-features";
import { Inbox, MessageSquare, Search, Send, User } from "lucide-react";
import { motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const CATEGORY_LABELS: Record<ChatCategory, string> = {
  general: "General",
  billing: "Billing",
  dispatch: "Dispatch",
  clinical: "Clinical",
  technical: "Technical",
  emergency: "Emergency",
};

const CATEGORY_VARIANTS: Record<ChatCategory, string> = {
  general: "bg-muted text-foreground border-border",
  billing: "bg-accent/20 text-accent-foreground border-accent/40",
  dispatch: "bg-primary/15 text-primary border-primary/40",
  clinical: "bg-primary/10 text-primary border-primary/30",
  technical: "bg-muted text-foreground border-border",
  emergency: "bg-accent text-white border-accent",
};

function timeAgo(ts: bigint): string {
  const seconds = Number(ts) / 1_000_000_000;
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - seconds));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function InboxRowItem({
  row,
  index,
  active,
  onSelect,
}: {
  row: InboxRow;
  index: number;
  active: boolean;
  onSelect: (id: bigint) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(row.id)}
      data-ocid={`chat.inbox.item.${index + 1}`}
      className={`flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors duration-200 hover:bg-muted/40 ${
        active ? "bg-muted/60 border-l-2 border-l-primary" : ""
      }`}
    >
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <User className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium text-foreground">
            {row.customerName}
          </p>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {timeAgo(row.lastMessageAt)}
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">{row.subject}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <Badge
            variant="outline"
            className={`px-1.5 py-0 text-[10px] font-medium ${CATEGORY_VARIANTS[row.category]}`}
          >
            {CATEGORY_LABELS[row.category]}
          </Badge>
          {Number(row.unreadCount) > 0 && (
            <span className="chat-badge-pop flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
              {Number(row.unreadCount)}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function MessageBubble({ msg }: { msg: ConversationView["messages"][number] }) {
  const isCustomer = msg.author === "customer";
  const isSystem = msg.author === "system";
  if (isSystem) {
    return (
      <div className="flex justify-center">
        <span className="rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
          {msg.body}
        </span>
      </div>
    );
  }
  return (
    <div className={`flex ${isCustomer ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
          isCustomer
            ? "bg-chat-incoming text-foreground rounded-bl-sm"
            : "bg-chat-outgoing text-white rounded-br-sm"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{msg.body}</p>
        <span
          className={`mt-1 block text-[10px] ${
            isCustomer ? "text-muted-foreground" : "text-white/70"
          }`}
        >
          {timeAgo(msg.sentAt)}
        </span>
      </div>
    </div>
  );
}

export function ChatDashboardPage() {
  const [selectedId, setSelectedId] = useState<bigint | null>(null);
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");
  const [replyCategory, setReplyCategory] = useState<ChatCategory>("general");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: inbox = [], isLoading } = useChatInbox();
  const { data: conversation } = useConversation(selectedId);
  const sendStaff = useSendStaffMessage();

  const filtered = inbox.filter(
    (r) =>
      r.customerName.toLowerCase().includes(query.toLowerCase()) ||
      r.subject.toLowerCase().includes(query.toLowerCase()),
  );

  const messages = conversation?.messages ?? [];

  useEffect(() => {
    // Scroll to bottom whenever the active conversation or its messages change.
    void conversation;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation]);

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!reply.trim() || selectedId === null) return;
    try {
      await sendStaff.mutateAsync({
        conversationId: selectedId,
        body: reply.trim(),
        category: replyCategory,
      });
      setReply("");
      toast.success("Reply sent.");
    } catch {
      toast.error("Reply could not be sent.");
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-background lg:flex-row">
      {/* Left: Inbox */}
      <aside className="flex w-full flex-col border-r border-border bg-card lg:w-96">
        <div className="border-b border-border px-4 py-3">
          <div className="mb-2 flex items-center gap-2">
            <Inbox className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              Shared Inbox
            </h2>
            <Badge variant="secondary" className="ml-auto text-[10px]">
              {inbox.length}
            </Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations..."
              className="h-8 pl-8 text-xs"
              data-ocid="chat.search_input"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto" data-ocid="chat.inbox.list">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-lg bg-muted/40"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center"
              data-ocid="chat.inbox.empty_state"
            >
              <MessageSquare className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {query ? "No matching conversations." : "Inbox is empty."}
              </p>
            </div>
          ) : (
            filtered.map((row, i) => (
              <InboxRowItem
                key={row.id.toString()}
                row={row}
                index={i}
                active={selectedId === row.id}
                onSelect={setSelectedId}
              />
            ))
          )}
        </div>
      </aside>

      {/* Right: Conversation */}
      <section className="flex flex-1 flex-col bg-background">
        {selectedId === null || !conversation ? (
          <div
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
            data-ocid="chat.conversation.empty_state"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <MessageSquare className="h-7 w-7 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Select a conversation
              </p>
              <p className="text-xs text-muted-foreground">
                Choose a thread from the inbox to view and reply.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation header */}
            <div className="flex items-center justify-between border-b border-border bg-card px-5 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {conversation.conversation.customerName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {conversation.conversation.subject}
                </p>
              </div>
              <Badge
                variant="outline"
                className={`shrink-0 text-[10px] ${CATEGORY_VARIANTS[conversation.conversation.category]}`}
              >
                {CATEGORY_LABELS[conversation.conversation.category]}
              </Badge>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-5"
              data-ocid="chat.conversation.thread"
            >
              {messages.map((m) => (
                <MessageBubble key={m.id.toString()} msg={m} />
              ))}
            </div>

            {/* Reply composer */}
            <form
              onSubmit={handleReply}
              className="space-y-2 border-t border-border bg-card p-4"
              data-ocid="chat.reply_form"
            >
              <div className="flex items-end gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="reply" className="sr-only">
                    Reply
                  </Label>
                  <Textarea
                    id="reply"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type your reply..."
                    rows={2}
                    className="resize-none text-sm"
                    data-ocid="chat.reply_input"
                  />
                </div>
                <div className="w-40">
                  <Select
                    value={replyCategory}
                    onValueChange={(v) => setReplyCategory(v as ChatCategory)}
                  >
                    <SelectTrigger
                      className="h-9"
                      data-ocid="chat.reply_category_select"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(CATEGORY_LABELS) as ChatCategory[]).map(
                        (c) => (
                          <SelectItem key={c} value={c}>
                            {CATEGORY_LABELS[c]}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  size="icon"
                  className="h-9 w-9"
                  disabled={sendStaff.isPending || !reply.trim()}
                  aria-label="Send reply"
                  data-ocid="chat.reply_send_button"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default ChatDashboardPage;
