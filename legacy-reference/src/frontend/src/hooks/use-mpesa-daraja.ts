import type {
  DarajaActor,
  DarajaCredentialsInput,
  DarajaCredentialsView,
  DarajaTransaction,
  StkPushInput,
  StkPushResult,
} from "@/types/marketing";
import type {
  DarajaNewFeaturesActor,
  ReceiptNotification,
  StandingOrder,
  StandingOrderInput,
  StandingOrderResult,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

const DARAJA_CREDS_KEY = ["daraja", "credentials"] as const;
const DARAJA_TX_KEY = ["daraja", "transactions"] as const;
const DARAJA_STANDING_ORDER_KEY = (phone: string) =>
  ["daraja", "standing-order", phone] as const;
const DARAJA_STANDING_ORDERS_KEY = ["daraja", "standing-orders"] as const;
const DARAJA_RECEIPTS_KEY = (phone: string) =>
  ["daraja", "receipts", phone] as const;
const DARAJA_PAYMENT_HISTORY_KEY = (phone: string) =>
  ["daraja", "payment-history", phone] as const;

/**
 * M-Pesa Daraja hooks following the use-seo-content.ts pattern:
 * const { actor } = useBackend();
 * const typedActor = actor as unknown as Partial<DarajaActor>;
 * guard typeof typedActor.method === 'function'
 */

export function useDarajaCredentials() {
  const { actor } = useBackend();
  return useQuery<DarajaCredentialsView>({
    queryKey: DARAJA_CREDS_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<DarajaActor>;
      if (typeof typedActor.getDarajaCredentials !== "function") {
        return {
          consumerKey: "",
          consumerSecret: "",
          shortcode: "",
          passkey: "",
          environment: "sandbox",
          revealConsumerSecret: false,
          revealPasskey: false,
        };
      }
      return typedActor.getDarajaCredentials(false, false);
    },
  });
}

export function useSetDarajaCredentials() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<null, Error, DarajaCredentialsInput>({
    mutationFn: async (creds) => {
      const typedActor = actor as unknown as Partial<DarajaActor>;
      if (typeof typedActor.setDarajaCredentials !== "function") {
        throw new Error("setDarajaCredentials not available on backend");
      }
      const result = await typedActor.setDarajaCredentials(creds);
      if ("err" in result) {
        throw new Error(result.err);
      }
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DARAJA_CREDS_KEY });
    },
  });
}

export function useClearDarajaCredentials() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<null, Error, void>({
    mutationFn: async () => {
      const typedActor = actor as unknown as Partial<DarajaActor>;
      if (typeof typedActor.clearDarajaCredentials !== "function") {
        throw new Error("clearDarajaCredentials not available on backend");
      }
      const result = await typedActor.clearDarajaCredentials();
      if ("err" in result) {
        throw new Error(result.err);
      }
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DARAJA_CREDS_KEY });
    },
  });
}

export function useInitiateStkPush() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<StkPushResult, Error, StkPushInput>({
    mutationFn: async (input) => {
      const typedActor = actor as unknown as Partial<DarajaActor>;
      if (typeof typedActor.initiateStkPush !== "function") {
        throw new Error("initiateStkPush not available on backend");
      }
      const result = await typedActor.initiateStkPush(input);
      if ("err" in result) {
        throw new Error(result.err);
      }
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DARAJA_TX_KEY });
    },
  });
}

export function useListDarajaTransactions() {
  const { actor } = useBackend();
  return useQuery<DarajaTransaction[]>({
    queryKey: DARAJA_TX_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<DarajaActor>;
      if (typeof typedActor.listDarajaTransactions !== "function") {
        return [];
      }
      return typedActor.listDarajaTransactions();
    },
  });
}

/* ------------------------------------------------------------------ */
/* M-Pesa Daraja 2.0 — connection test, standing orders, receipts      */
/* ------------------------------------------------------------------ */

/**
 * Resolve the actor to the Daraja 2.0 interface, or null when the backend
 * does not yet expose the new methods (mock without the new endpoints).
 */
function resolveDarajaNewFeatures(
  actor: unknown,
): DarajaNewFeaturesActor | null {
  const typed = actor as unknown as Partial<DarajaNewFeaturesActor>;
  if (
    typeof typed.testDarajaConnection !== "function" ||
    typeof typed.createStandingOrder !== "function"
  ) {
    return null;
  }
  return typed as DarajaNewFeaturesActor;
}

/**
 * useTestDarajaConnection — super-admin connection test. Fires the OAuth
 * token request against the stored Daraja credentials and returns null on
 * success or an error message on failure.
 */
export function useTestDarajaConnection() {
  const { actor } = useBackend();
  return useMutation<null, Error, void>({
    mutationFn: async () => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        throw new Error("testDarajaConnection not available on backend");
      }
      const result = await daraja.testDarajaConnection();
      if ("err" in result) {
        throw new Error(result.err);
      }
      return null;
    },
  });
}

/**
 * useCreateStandingOrder — member subscribes to the weekly Ratiba plan.
 * Invalidates the active-order and admin-list queries on success.
 */
export function useCreateStandingOrder() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<StandingOrderResult, Error, StandingOrderInput>({
    mutationFn: async (input) => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        throw new Error("createStandingOrder not available on backend");
      }
      return daraja.createStandingOrder(input);
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: DARAJA_STANDING_ORDER_KEY(variables.phone),
      });
      qc.invalidateQueries({ queryKey: DARAJA_STANDING_ORDERS_KEY });
    },
  });
}

/**
 * useCancelStandingOrder — end a weekly subscription (member or admin).
 */
export function useCancelStandingOrder() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<StandingOrderResult, Error, string>({
    mutationFn: async (phone) => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        throw new Error("cancelStandingOrder not available on backend");
      }
      return daraja.cancelStandingOrder(phone);
    },
    onSuccess: (_data, phone) => {
      qc.invalidateQueries({ queryKey: DARAJA_STANDING_ORDER_KEY(phone) });
      qc.invalidateQueries({ queryKey: DARAJA_STANDING_ORDERS_KEY });
    },
  });
}

/**
 * usePauseStandingOrder — pause a weekly subscription (member or admin).
 */
export function usePauseStandingOrder() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<StandingOrderResult, Error, string>({
    mutationFn: async (phone) => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        throw new Error("pauseStandingOrder not available on backend");
      }
      return daraja.pauseStandingOrder(phone);
    },
    onSuccess: (_data, phone) => {
      qc.invalidateQueries({ queryKey: DARAJA_STANDING_ORDER_KEY(phone) });
      qc.invalidateQueries({ queryKey: DARAJA_STANDING_ORDERS_KEY });
    },
  });
}

/**
 * useQueryStandingOrderStatus — the calling member's active subscription
 * state (active / paused / cancelled / null when no order exists).
 */
export function useQueryStandingOrderStatus(phone: string) {
  const { actor } = useBackend();
  return useQuery<StandingOrderResult>({
    queryKey: DARAJA_STANDING_ORDER_KEY(phone),
    queryFn: async () => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        return {
          success: false,
          errorMessage: "Standing orders not available on backend",
          standingOrder: null,
          fallbackStkTriggered: false,
        };
      }
      return daraja.queryStandingOrderStatus(phone);
    },
  });
}

/**
 * useListStandingOrders — super-admin view of every standing order across
 * all members (for the admin dashboard).
 */
export function useListStandingOrders() {
  const { actor } = useBackend();
  return useQuery<StandingOrder[]>({
    queryKey: DARAJA_STANDING_ORDERS_KEY,
    queryFn: async () => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) return [];
      return daraja.listStandingOrders();
    },
  });
}

/**
 * useMyReceipts — the calling member's in-app payment receipts (newest
 * first). Invalidated when a receipt is marked read.
 */
export function useMyReceipts(phone: string) {
  const { actor } = useBackend();
  return useQuery<ReceiptNotification[]>({
    queryKey: DARAJA_RECEIPTS_KEY(phone),
    queryFn: async () => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) return [];
      return daraja.listMyReceipts(phone);
    },
  });
}

/**
 * useMyPaymentHistory — the calling member's real payment history sourced
 * from darajaTransactions.
 */
export function useMyPaymentHistory(phone: string) {
  const { actor } = useBackend();
  return useQuery<DarajaTransaction[]>({
    queryKey: DARAJA_PAYMENT_HISTORY_KEY(phone),
    queryFn: async () => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) return [];
      return daraja.listMyPaymentHistory(phone);
    },
  });
}

/**
 * useMarkReceiptRead — mark one of the calling member's receipts as read.
 * Invalidates the receipts list on success.
 */
export function useMarkReceiptRead() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ReceiptNotification | null,
    Error,
    { receiptId: bigint; phone: string }
  >({
    mutationFn: async ({ receiptId, phone }) => {
      const daraja = resolveDarajaNewFeatures(actor);
      if (!daraja) {
        throw new Error("markMyReceiptRead not available on backend");
      }
      return daraja.markMyReceiptRead(receiptId, phone);
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: DARAJA_RECEIPTS_KEY(variables.phone) });
    },
  });
}
