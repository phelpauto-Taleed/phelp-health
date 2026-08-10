import { useBackend } from "@/hooks/use-backend";
import {
  type BillingFilter,
  type EvacuationBill,
  type EvacuationCode,
  type RateCard,
  type RateCardInput,
  asNewFeatures,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const RATE_CARDS_KEY = ["billing", "rate-cards"] as const;
const billsKey = (filter: BillingFilter) =>
  ["billing", "bills", filter] as const;
const billKey = (code: EvacuationCode) => ["billing", "bill", code] as const;

/**
 * useRateCards — lists all evacuation rate cards (admin/finance view).
 */
export function useRateCards() {
  const { actor } = useBackend();
  return useQuery<RateCard[]>({
    queryKey: RATE_CARDS_KEY,
    queryFn: async () => {
      if (!actor) return [];
      return asNewFeatures(actor).getRateCards();
    },
    enabled: !!actor,
  });
}

/**
 * useUpsertRateCard — creates or updates a rate card.
 */
export function useUpsertRateCard() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<RateCard, Error, RateCardInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).upsertRateCard(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: RATE_CARDS_KEY });
    },
  });
}

/**
 * useEvacuationBills — lists evacuation bills, optionally filtered by payment
 * status, driver, or date range. Drivers see their own; admins see all.
 */
export function useEvacuationBills(filter: BillingFilter = {}) {
  const { actor } = useBackend();
  return useQuery<EvacuationBill[]>({
    queryKey: billsKey(filter),
    queryFn: async () => {
      if (!actor) return [];
      return asNewFeatures(actor).listEvacuationBills(filter);
    },
    enabled: !!actor,
  });
}

/**
 * useEvacuationBill — loads a single bill by its unique evacuation code.
 */
export function useEvacuationBill(code: EvacuationCode | null) {
  const { actor } = useBackend();
  return useQuery<EvacuationBill | null>({
    queryKey: code ? billKey(code) : ["billing", "bill", "none"],
    queryFn: async () => {
      if (!actor || !code) return null;
      return asNewFeatures(actor).getEvacuationBill(code);
    },
    enabled: !!actor && code !== null,
  });
}

/**
 * useGenerateBill — generates a bill for a completed dispatch (driver/admin).
 */
export function useGenerateBill() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<EvacuationBill, Error, { dispatchId: bigint }>({
    mutationFn: async ({ dispatchId }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).generateBill(dispatchId);
    },
    onSuccess: (bill) => {
      void qc.invalidateQueries({ queryKey: ["billing", "bills"] });
      void qc.invalidateQueries({ queryKey: billKey(bill.evacuationCode) });
    },
  });
}

/**
 * useMarkBillBilled — transitions a bill from unbilled → billed.
 */
export function useMarkBillBilled() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<EvacuationBill, Error, { evacuationCode: EvacuationCode }>(
    {
      mutationFn: async ({ evacuationCode }) => {
        if (!actor) throw new Error("Backend not ready");
        return asNewFeatures(actor).markBillBilled(evacuationCode);
      },
      onSuccess: (bill) => {
        void qc.invalidateQueries({ queryKey: ["billing", "bills"] });
        void qc.invalidateQueries({ queryKey: billKey(bill.evacuationCode) });
      },
    },
  );
}

/**
 * useMarkBillPaid — transitions a bill from billed → paid.
 *
 * NOTE: This marks the bill as paid in the canister ledger. It does NOT trigger
 * M-Pesa settlement — automated mobile-money integration is out of scope for
 * this build.
 */
export function useMarkBillPaid() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<EvacuationBill, Error, { evacuationCode: EvacuationCode }>(
    {
      mutationFn: async ({ evacuationCode }) => {
        if (!actor) throw new Error("Backend not ready");
        return asNewFeatures(actor).markBillPaid(evacuationCode);
      },
      onSuccess: (bill) => {
        void qc.invalidateQueries({ queryKey: ["billing", "bills"] });
        void qc.invalidateQueries({ queryKey: billKey(bill.evacuationCode) });
      },
    },
  );
}
