/**
 * React Query hooks for the settlement domain — the single interface in
 * front of all value movement. ICRC-2-aware: models value and payments
 * against the ICRC-2 token standard, with native custody/signing
 * (canister / II — no Web2 key-broker in the value path) and settlements
 * triggered by auditable domain events rather than manual admin clicks.
 *
 * Pattern mirrors `hooks/use-billing.ts` and `hooks/use-sha-hie.ts`:
 * queryKey arrays, `useQuery` for reads, and `asNewFeatures(actor)` casts
 * on the live/mock actor until `pnpm bindgen` regenerates `backend.d.ts`.
 *
 * Read-only by design — no mutations. Settlements are triggered by
 * auditable domain events on the backend, not by frontend admin buttons.
 */

import { useBackend } from "@/hooks/use-backend";
import {
  type AllowanceRecord,
  type PoolReserveSummary,
  type SettlementAccount,
  type SettlementAssetStatus,
  type SettlementReadinessChecklist,
  type SettlementTransaction,
  asNewFeatures,
} from "@/types/new-features";
import type { Principal } from "@icp-sdk/core/principal";
import { useQuery } from "@tanstack/react-query";

/* ----------------------------- Query keys ----------------------------- */
const SETTLEMENT = "settlement";
const poolBalanceKey = [SETTLEMENT, "pool-balance"] as const;
const settlementTransactionsKey = (limit: bigint) =>
  [SETTLEMENT, "transactions", limit.toString()] as const;
const settlementHistoryKey = (account: SettlementAccount) =>
  [
    SETTLEMENT,
    "history",
    account.owner.toText(),
    account.subaccount ? "has-sub" : "default",
  ] as const;
const allowanceStatusKey = (owner: Principal) =>
  [SETTLEMENT, "allowances", owner.toText()] as const;
const settlementAssetKey = [SETTLEMENT, "asset-status"] as const;
const settlementReadinessKey = [SETTLEMENT, "readiness"] as const;

/* ------------------------------- Pool -------------------------------- */

/**
 * usePoolBalance — the single settlement pool's reserve summary
 * (contributions, payouts, top-ups, current balance).
 */
export function usePoolBalance() {
  const { actor } = useBackend();
  return useQuery<PoolReserveSummary>({
    queryKey: poolBalanceKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).poolBalance();
    },
    enabled: !!actor,
  });
}

/* --------------------------- Transactions ---------------------------- */

/**
 * useSettlementTransactions — the most recent settlement transactions
 * across the whole pool (admin/finance view). `limit` caps the result.
 */
export function useSettlementTransactions(limit: bigint = BigInt(50)) {
  const { actor } = useBackend();
  return useQuery<SettlementTransaction[]>({
    queryKey: settlementTransactionsKey(limit),
    queryFn: async () => {
      if (!actor) return [];
      return asNewFeatures(actor).listAllSettlementTransactions(limit);
    },
    enabled: !!actor,
  });
}

/**
 * useSettlementTransactionHistory — per-account settlement transaction
 * history (member / provider view of their own value movements).
 */
export function useSettlementTransactionHistory(
  account: SettlementAccount | null,
) {
  const { actor } = useBackend();
  return useQuery<SettlementTransaction[]>({
    queryKey: account
      ? settlementHistoryKey(account)
      : [SETTLEMENT, "history", "none"],
    queryFn: async () => {
      if (!actor || !account) return [];
      return asNewFeatures(actor).settlementTransactionHistory(account);
    },
    enabled: !!actor && account !== null,
  });
}

/* ----------------------------- Allowances --------------------------- */

/**
 * useAllowanceStatus — ICRC-2 allowance records for an owner principal
 * (active / revoked / lapsed), with schedule and next-pull metadata.
 */
export function useAllowanceStatus(owner: Principal | null) {
  const { actor } = useBackend();
  return useQuery<AllowanceRecord[]>({
    queryKey: owner
      ? allowanceStatusKey(owner)
      : [SETTLEMENT, "allowances", "none"],
    queryFn: async () => {
      if (!actor || !owner) return [];
      return asNewFeatures(actor).getAllowanceStatus(owner);
    },
    enabled: !!actor && owner !== null,
  });
}

/* --------------------------- Asset status --------------------------- */

/**
 * useSettlementAssetStatus — current backing (placeholder token) and
 * ICRC-2 readiness state. The stablecoin is the swap target; the
 * placeholder is the interim backing until the ICRC-2 ledger is plugged.
 */
export function useSettlementAssetStatus() {
  const { actor } = useBackend();
  return useQuery<SettlementAssetStatus>({
    queryKey: settlementAssetKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).getSettlementAssetStatus();
    },
    enabled: !!actor,
  });
}

/* --------------------------- Readiness ------------------------------ */

/**
 * useSettlementReadinessChecklist — ICRC-2 settlement readiness
 * checklist reflecting the brief's plug-in criteria: single interface,
 * ICRC-2 flows, ICRC-2 accounts, on-chain identity, auditable pool,
 * no Web2 key-broker.
 */
export function useSettlementReadinessChecklist() {
  const { actor } = useBackend();
  return useQuery<SettlementReadinessChecklist>({
    queryKey: settlementReadinessKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).getSettlementReadinessChecklist();
    },
    enabled: !!actor,
  });
}
