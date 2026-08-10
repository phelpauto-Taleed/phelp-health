import { useBackend } from "@/hooks/use-backend";
import {
  type ChatCategory,
  type ChatConversation,
  type ChatMessage,
  type ConversationView,
  type HelpResult,
  type InboxRow,
  asNewFeatures,
} from "@/types/new-features";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const INBOX_KEY = ["chat", "inbox"] as const;
const conversationKey = (id: bigint) =>
  ["chat", "conversation", id.toString()] as const;

/**
 * useChatInbox — lists all helpdesk conversations in the shared inbox. All
 * staff see all customer messages; the inbox is not partitioned by agent.
 */
export function useChatInbox() {
  const { actor } = useBackend();
  return useQuery<InboxRow[]>({
    queryKey: INBOX_KEY,
    queryFn: async () => {
      if (!actor) return [];
      return asNewFeatures(actor).listInbox();
    },
    enabled: !!actor,
    refetchInterval: 10_000,
  });
}

/**
 * useConversation — loads a single conversation thread (messages + meta).
 */
export function useConversation(conversationId: bigint | null) {
  const { actor } = useBackend();
  return useQuery<ConversationView | null>({
    queryKey: conversationId
      ? conversationKey(conversationId)
      : ["chat", "conversation", "none"],
    queryFn: async () => {
      if (!actor || conversationId === null) return null;
      return asNewFeatures(actor).getConversation(conversationId);
    },
    enabled: !!actor && conversationId !== null,
    refetchInterval: 5_000,
  });
}

/**
 * useSendStaffMessage — posts a staff reply in a conversation. Invalidates the
 * inbox + conversation so the shared inbox reflects the new last-message.
 */
export function useSendStaffMessage() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ChatMessage,
    Error,
    { conversationId: bigint; body: string; category: ChatCategory }
  >({
    mutationFn: async ({ conversationId, body, category }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).sendStaffMessage(
        conversationId,
        body,
        category,
      );
    },
    onSuccess: (_msg, vars) => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
      void qc.invalidateQueries({
        queryKey: conversationKey(vars.conversationId),
      });
    },
  });
}

/**
 * useSendCustomerMessage — posts a customer-side message (used by the member
 * chat widget). Invalidates the inbox + conversation.
 */
export function useSendCustomerMessage() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ChatMessage,
    Error,
    { conversationId: bigint; body: string }
  >({
    mutationFn: async ({ conversationId, body }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).sendCustomerMessage(conversationId, body);
    },
    onSuccess: (_msg, vars) => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
      void qc.invalidateQueries({
        queryKey: conversationKey(vars.conversationId),
      });
    },
  });
}

/**
 * useStartConversation — opens a new helpdesk conversation (customer side).
 */
export function useStartConversation() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ChatConversation,
    Error,
    {
      customerName: string;
      customerPhone: string;
      subject: string;
      category: ChatCategory;
      body: string;
    }
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).startConversation(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
    },
  });
}

/**
 * useAssignConversation — assigns a conversation to a staff agent.
 */
export function useAssignConversation() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ChatConversation,
    Error,
    { conversationId: bigint; agent: Principal }
  >({
    mutationFn: async ({ conversationId, agent }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).assignConversation(conversationId, agent);
    },
    onSuccess: (_conv, vars) => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
      void qc.invalidateQueries({
        queryKey: conversationKey(vars.conversationId),
      });
    },
  });
}

/**
 * useAskHelpAssistant — asks the AI help assistant a Phelp Health app/help
 * question. Returns the assistant's reply text on success, or a friendly
 * error string when the backend returns the #err variant (or throws). The
 * assistant answers app/help questions only — never general medical advice.
 * Callable by any caller including anonymous, so the chat widget can offer
 * help to signed-out visitors before they escalate to a human rep.
 */
export function useAskHelpAssistant() {
  const { actor } = useBackend();
  return useMutation<string, Error, { message: string }>({
    mutationFn: async ({ message }) => {
      if (!actor) throw new Error("Backend not ready");
      const result: HelpResult =
        await asNewFeatures(actor).askHelpAssistant(message);
      if (result.__kind__ === "ok") return result.ok;
      // #err variant — surface the backend's friendly error string.
      throw new Error(result.err);
    },
  });
}
