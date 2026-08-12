/**
 * SettlementDashboardPage — staff read-only view of the single settlement
 * interface that sits in front of all value movement.
 *
 * ICRC-2-aware: models value and payments against the ICRC-2 token standard,
 * with native custody/signing (canister / II — no Web2 key-broker in the
 * value path) and settlements triggered by auditable domain events rather
 * than manual admin button clicks.
 *
 * Surfaces, in order:
 *  1. Pool Balance Hero Card — current pool balance + asset indicator + ICRC-2 readiness pills
 *  2. Three Summary Cards — Inflow / Outflow / Top-ups
 *  3. Settlement Transaction Audit Table — recent value movements
 *  4. Allowance Status Grid — per-member ICRC-2 allowances
 *  5. ICRC-2 Settlement Readiness Checklist — horizontal plug-in criteria
 *  6. Settlement Asset Status Card — placeholder vs stablecoin backing
 *
 * Strictly read-only — no buttons, forms, or manual operation triggers.
 * Follows the ComplianceDashboardPage.tsx pattern for layout, card styling,
 * and theme usage. Uses the settlement design tokens throughout.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAllowanceStatus,
  usePoolBalance,
  useSettlementAssetStatus,
  useSettlementReadinessChecklist,
  useSettlementTransactions,
} from "@/hooks/use-settlement";
import type {
  AllowanceRecord,
  AllowanceSchedule,
  AllowanceStatus,
  OperationType,
  SettlementAssetStatus,
  SettlementOutcome,
  SettlementReadinessChecklist,
  SettlementReadinessItem,
  SettlementTransaction,
} from "@/types/new-features";
import { Principal } from "@icp-sdk/core/principal";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CheckCircle2,
  Coins,
  Inbox,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

const TX_LIMIT = BigInt(20);

const OPERATION_META: Record<
  OperationType,
  { label: string; pill: string; dot: string }
> = {
  deposit: {
    label: "Deposit",
    pill: "bg-settlement-inflow-soft text-settlement-inflow",
    dot: "bg-settlement-inflow",
  },
  pull: {
    label: "Pull",
    pill: "bg-settlement-outflow-soft text-settlement-outflow",
    dot: "bg-settlement-outflow",
  },
  payOut: {
    label: "Pay out",
    pill: "bg-settlement-outflow-soft text-settlement-outflow",
    dot: "bg-settlement-outflow",
  },
  topUp: {
    label: "Top-up",
    pill: "bg-settlement-topup-soft text-settlement-topup",
    dot: "bg-settlement-topup",
  },
  allowanceGrant: {
    label: "Allowance grant",
    pill: "bg-settlement-allowance-active-soft text-settlement-allowance-active",
    dot: "bg-settlement-allowance-active",
  },
  allowanceRevoke: {
    label: "Allowance revoke",
    pill: "bg-settlement-allowance-revoked-soft text-settlement-allowance-revoked",
    dot: "bg-settlement-allowance-revoked",
  },
};

const OUTCOME_META: Record<SettlementOutcome, { label: string; pill: string }> =
  {
    success: {
      label: "Success",
      pill: "bg-settlement-readiness-ok-soft text-settlement-readiness-ok",
    },
    pending: {
      label: "Pending",
      pill: "bg-settlement-readiness-warn-soft text-settlement-readiness-warn",
    },
    failed: {
      label: "Failed",
      pill: "bg-settlement-readiness-fail-soft text-settlement-readiness-fail",
    },
  };

const SCHEDULE_LABELS: Record<AllowanceSchedule, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  oneTime: "One-time",
};

const ALLOWANCE_STATUS_META: Record<
  AllowanceStatus,
  { label: string; pill: string; dot: string }
> = {
  active: {
    label: "Active",
    pill: "bg-settlement-allowance-active-soft text-settlement-allowance-active",
    dot: "bg-settlement-allowance-active",
  },
  revoked: {
    label: "Revoked",
    pill: "bg-settlement-allowance-revoked-soft text-settlement-allowance-revoked",
    dot: "bg-settlement-allowance-revoked",
  },
  lapsed: {
    label: "Lapsed",
    pill: "bg-settlement-allowance-lapsed-soft text-settlement-allowance-lapsed",
    dot: "bg-settlement-allowance-lapsed",
  },
};

const READINESS_KEY_LABELS: Record<string, string> = {
  singleInterface: "Single settlement interface",
  icrc2Flows: "ICRC-2 approve / transfer_from flows",
  icrc2Accounts: "ICRC-2 accounts (owner + subaccount)",
  identityOnChain: "On-chain identity (canister / II)",
  poolAuditable: "Auditable pool reserve",
  noWeb2KeyBroker: "No Web2 key-broker in value path",
};

const READINESS_KEY_DESCRIPTIONS: Record<string, string> = {
  singleInterface:
    "One seam in front of all value movement — the swap target for the stablecoin.",
  icrc2Flows:
    "Approve + transfer_from wired end-to-end against the ICRC-2 ledger.",
  icrc2Accounts:
    "Owner principal + optional subaccount addressing for all settlement accounts.",
  identityOnChain:
    "Internet Identity for custody and signing — no Web2 key-broker in the value path.",
  poolAuditable:
    "Immutable settlement transaction log triggered by auditable domain events.",
  noWeb2KeyBroker:
    "Custody and signing native to the canister / II — no off-chain key custodian.",
};

function formatKES(amount: bigint | undefined): string {
  if (amount === undefined) return "—";
  return Number(amount).toLocaleString("en-KE");
}

function formatDateTime(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function truncatePrincipal(text: string, head = 8, tail = 5): string {
  if (!text) return "—";
  if (text.length <= head + tail + 1) return text;
  return `${text.slice(0, head)}…${text.slice(-tail)}`;
}

function readinessTone(level: SettlementReadinessItem["level"]): {
  icon: React.ReactNode;
  text: string;
  pill: string;
} {
  if (level === "ok") {
    return {
      icon: (
        <CheckCircle2 className="size-4 shrink-0 text-settlement-readiness-ok" />
      ),
      text: "text-settlement-readiness-ok",
      pill: "bg-settlement-readiness-ok-soft text-settlement-readiness-ok",
    };
  }
  if (level === "warn") {
    return {
      icon: (
        <AlertTriangle className="size-4 shrink-0 text-settlement-readiness-warn" />
      ),
      text: "text-settlement-readiness-warn",
      pill: "bg-settlement-readiness-warn-soft text-settlement-readiness-warn",
    };
  }
  return {
    icon: (
      <XCircle className="size-4 shrink-0 text-settlement-readiness-fail" />
    ),
    text: "text-settlement-readiness-fail",
    pill: "bg-settlement-readiness-fail-soft text-settlement-readiness-fail",
  };
}

/**
 * Derive the readiness items array, overall percent, and overall level
 * from the backend's flat `SettlementReadinessChecklist` record. The
 * backend returns six booleans (singleInterface, icrc2Flows,
 * icrc2Accounts, identityOnChain, poolAuditable, noWeb2KeyBroker); the
 * dashboard renders them as a checklist with an aggregate badge.
 */
function deriveReadiness(readiness: SettlementReadinessChecklist): {
  items: SettlementReadinessItem[];
  overallPercent: number;
  overallLevel: "ok" | "warn" | "fail";
} {
  const entries: Array<{ key: string; ok: boolean }> = [
    { key: "singleInterface", ok: readiness.singleInterface },
    { key: "icrc2Flows", ok: readiness.icrc2Flows },
    { key: "icrc2Accounts", ok: readiness.icrc2Accounts },
    { key: "identityOnChain", ok: readiness.identityOnChain },
    { key: "poolAuditable", ok: readiness.poolAuditable },
    { key: "noWeb2KeyBroker", ok: readiness.noWeb2KeyBroker },
  ];
  const items: SettlementReadinessItem[] = entries.map((e) => ({
    key: e.key,
    label: READINESS_KEY_LABELS[e.key] ?? e.key,
    description: READINESS_KEY_DESCRIPTIONS[e.key] ?? "",
    completionPercent: e.ok ? 100 : 0,
    level: e.ok ? "ok" : "warn",
  }));
  const passed = items.filter((i) => i.level === "ok").length;
  const overallPercent = Math.round((passed / items.length) * 100);
  const overallLevel: "ok" | "warn" | "fail" =
    passed === items.length ? "ok" : passed === 0 ? "fail" : "warn";
  return { items, overallPercent, overallLevel };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function SettlementDashboardPage() {
  const poolQuery = usePoolBalance();
  const txQuery = useSettlementTransactions(TX_LIMIT);
  const assetQuery = useSettlementAssetStatus();
  const readinessQuery = useSettlementReadinessChecklist();

  const pool = poolQuery.data;
  const transactions = txQuery.data ?? [];
  const asset = assetQuery.data;
  const readiness = readinessQuery.data;

  // Derive a unique set of owner principals from recent transactions so the
  // allowance grid can show per-member ICRC-2 allowances without a manual
  // owner picker (read-only dashboard — no input controls).
  const ownerTexts = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      set.add(tx.fromAccount.owner.toText());
      set.add(tx.toAccount.owner.toText());
    }
    return Array.from(set).slice(0, 12);
  }, [transactions]);

  const isLoading =
    poolQuery.isLoading ||
    txQuery.isLoading ||
    assetQuery.isLoading ||
    readinessQuery.isLoading;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/staff" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
        data-ocid="settlement.dashboard.page"
      >
        <div className="flex items-center gap-3">
          <div className="bg-settlement-pool-soft text-settlement-pool-accent flex size-12 items-center justify-center rounded-xl">
            <Wallet className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Settlement Dashboard
              </h1>
              <Badge
                variant="secondary"
                className="bg-settlement-readiness-ok-soft text-settlement-readiness-ok"
                data-ocid="settlement.dashboard.read_only_badge"
              >
                <Lock className="mr-1 size-3" />
                Read-only
              </Badge>
            </div>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Single settlement interface in front of all value movement.
              ICRC-2-aware — settlements are triggered by auditable domain
              events, not manual admin actions.
            </p>
          </div>
        </div>
      </motion.header>

      {isLoading ? (
        <div
          className="flex flex-col gap-6"
          data-ocid="settlement.dashboard.loading_state"
        >
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* 1. Pool Balance Hero Card */}
          <PoolBalanceHero pool={pool} asset={asset} readiness={readiness} />

          {/* 2. Three Summary Cards */}
          <section
            className="grid gap-4 sm:grid-cols-3"
            data-ocid="settlement.dashboard.summary.section"
          >
            <SummaryCard
              icon={<ArrowDownToLine className="size-5" />}
              label="Total inflow (contributions)"
              value={`KES ${formatKES(pool?.totalContributedKES)}`}
              toneClass="text-settlement-inflow"
              softClass="bg-settlement-inflow-soft"
              marker="settlement.dashboard.summary.inflow"
            />
            <SummaryCard
              icon={<ArrowUpFromLine className="size-5" />}
              label="Total outflow (payouts)"
              value={`KES ${formatKES(pool?.totalPaidOutKES)}`}
              toneClass="text-settlement-outflow"
              softClass="bg-settlement-outflow-soft"
              marker="settlement.dashboard.summary.outflow"
            />
            <SummaryCard
              icon={<ArrowLeftRight className="size-5" />}
              label="Total top-ups"
              value={`KES ${formatKES(pool?.totalToppedUpKES)}`}
              toneClass="text-settlement-topup"
              softClass="bg-settlement-topup-soft"
              marker="settlement.dashboard.summary.topup"
            />
          </section>

          {/* 3. Settlement Transaction Audit Table */}
          <section data-ocid="settlement.dashboard.transactions.section">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Layers className="text-settlement-pool-accent size-5" />
                  Settlement Transaction Audit
                </CardTitle>
                <CardDescription>
                  Recent value movements through the single settlement interface
                  — triggered by auditable domain events. Showing the latest{" "}
                  {transactions.length} of {TX_LIMIT.toString()} requested.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                {transactions.length === 0 ? (
                  <EmptyState
                    icon={<Inbox className="size-6" />}
                    title="No settlement transactions yet"
                    description="Value movements will appear here once auditable domain events trigger settlements through the pool."
                    marker="settlement.dashboard.transactions.empty_state"
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="pl-6">Time</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Operation</TableHead>
                        <TableHead>From → To</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Care event</TableHead>
                        <TableHead className="pr-6">Outcome</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((tx, i) => (
                        <TransactionRow
                          key={tx.id.toString()}
                          tx={tx}
                          index={i}
                        />
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 4. Allowance Status Grid */}
          <section data-ocid="settlement.dashboard.allowances.section">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShieldCheck className="text-settlement-pool-accent size-5" />
                  ICRC-2 Allowance Status
                </CardTitle>
                <CardDescription>
                  Per-member ICRC-2 allowances (approve / transfer_from). Owners
                  are derived from recent settlement activity — no manual
                  selection on this read-only view.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ownerTexts.length === 0 ? (
                  <EmptyState
                    icon={<Inbox className="size-6" />}
                    title="No allowance owners to display"
                    description="Once settlement transactions flow through the pool, the related member principals will surface here with their ICRC-2 allowance status."
                    marker="settlement.dashboard.allowances.empty_state"
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {ownerTexts.map((ownerText, i) => (
                      <OwnerAllowanceCard
                        key={ownerText}
                        ownerText={ownerText}
                        index={i}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* 5. ICRC-2 Settlement Readiness Checklist + 6. Asset Status Card */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div
              className="lg:col-span-2"
              data-ocid="settlement.dashboard.readiness.section"
            >
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CheckCircle2 className="text-settlement-readiness-ok size-5" />
                    ICRC-2 Settlement Readiness
                  </CardTitle>
                  <CardDescription>
                    Plug-in criteria for the stablecoin swap — single interface,
                    ICRC-2 flows, ICRC-2 accounts, on-chain identity, auditable
                    pool, no Web2 key-broker.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {readiness === undefined ? (
                    <EmptyState
                      icon={<AlertTriangle className="size-6" />}
                      title="Readiness checklist unavailable"
                      description="The ICRC-2 readiness checklist could not be loaded from the settlement domain."
                      marker="settlement.dashboard.readiness.empty_state"
                    />
                  ) : (
                    <ReadinessChecklist readiness={readiness} />
                  )}
                </CardContent>
              </Card>
            </div>

            <div data-ocid="settlement.dashboard.asset_status.section">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Coins className="text-settlement-asset-placeholder size-5" />
                    Settlement Asset
                  </CardTitle>
                  <CardDescription>
                    Current backing for the settlement pool.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AssetStatusCard asset={asset} />
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Pool Balance Hero Card                                           */
/* ------------------------------------------------------------------ */

function PoolBalanceHero({
  pool,
  asset,
  readiness,
}: {
  pool:
    | {
        currentBalanceKES: bigint;
        lastUpdated: bigint;
      }
    | undefined;
  asset: SettlementAssetStatus | undefined;
  readiness: SettlementReadinessChecklist | undefined;
}) {
  const isPlaceholder = asset?.assetType === "placeholder";
  const derived =
    readiness === undefined ? undefined : deriveReadiness(readiness);
  const overallLevel = derived?.overallLevel ?? "ok";
  const overallPercent = derived?.overallPercent ?? 0;
  const overallTone = readinessTone(overallLevel);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      data-ocid="settlement.dashboard.pool_balance.card"
    >
      <Card className="bg-settlement-pool border-settlement-pool-accent overflow-hidden">
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-settlement-pool-foreground/70 text-xs font-medium uppercase tracking-wide">
                Current pool balance
              </p>
              <p className="text-settlement-pool-accent mt-1 font-mono text-4xl font-bold tabular-nums sm:text-5xl">
                KES {formatKES(pool?.currentBalanceKES)}
              </p>
              <p className="text-settlement-pool-foreground/60 mt-2 text-xs">
                Last updated {formatDateTime(pool?.lastUpdated)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={
                  isPlaceholder
                    ? "bg-settlement-asset-placeholder-soft text-settlement-asset-placeholder"
                    : "bg-settlement-asset-stablecoin-soft text-settlement-asset-stablecoin"
                }
                data-ocid="settlement.dashboard.pool_balance.asset_pill"
              >
                <Coins className="mr-1 size-3" />
                {isPlaceholder ? "Placeholder token" : "Stablecoin"}
              </Badge>
              <Badge
                className={
                  asset?.icrc2Enabled
                    ? "bg-settlement-readiness-ok-soft text-settlement-readiness-ok"
                    : "bg-settlement-readiness-warn-soft text-settlement-readiness-warn"
                }
                data-ocid="settlement.dashboard.pool_balance.icrc2_pill"
              >
                <Sparkles className="mr-1 size-3" />
                ICRC-2 {asset?.icrc2Enabled ? "enabled" : "pending"}
              </Badge>
              {derived && (
                <Badge
                  className={overallTone.pill}
                  data-ocid="settlement.dashboard.pool_balance.readiness_pill"
                >
                  {overallTone.icon}
                  <span className="ml-1">{overallPercent}% ready</span>
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Summary Card                                                     */
/* ------------------------------------------------------------------ */

function SummaryCard({
  icon,
  label,
  value,
  toneClass,
  softClass,
  marker,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  toneClass: string;
  softClass: string;
  marker: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card data-ocid={marker}>
        <CardContent className="flex items-center gap-3 py-4">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${softClass} ${toneClass}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <p
              className={`font-mono text-xl font-bold tabular-nums truncate ${toneClass}`}
            >
              {value}
            </p>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">
              {label}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Transaction Row                                                  */
/* ------------------------------------------------------------------ */

function TransactionRow({
  tx,
  index,
}: {
  tx: SettlementTransaction;
  index: number;
}) {
  const op = OPERATION_META[tx.operationType];
  const outcome = OUTCOME_META[tx.outcome];
  const fromText = tx.fromAccount.owner.toText();
  const toText = tx.toAccount.owner.toText();

  return (
    <TableRow
      className="settlement-row-enter transition-smooth hover:bg-settlement-pool-soft"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.6)}s` }}
      data-ocid={`settlement.dashboard.transactions.item.${index + 1}`}
    >
      <TableCell className="text-muted-foreground pl-6 text-xs whitespace-nowrap">
        {formatDateTime(tx.timestamp)}
      </TableCell>
      <TableCell className="font-mono text-xs font-medium">
        {tx.reference}
      </TableCell>
      <TableCell>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${op.pill}`}
          data-ocid={`settlement.dashboard.transactions.operation.${index + 1}`}
        >
          <span className={`inline-block size-1.5 rounded-full ${op.dot}`} />
          {op.label}
        </span>
      </TableCell>
      <TableCell className="text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-mono" title={fromText}>
            {truncatePrincipal(fromText)}
          </span>
          <ArrowLeftRight className="text-muted-foreground size-3 shrink-0" />
          <span className="font-mono" title={toText}>
            {truncatePrincipal(toText)}
          </span>
        </div>
      </TableCell>
      <TableCell className="text-right font-mono text-sm font-medium tabular-nums">
        KES {formatKES(tx.amountKES)}
      </TableCell>
      <TableCell className="text-muted-foreground text-xs max-w-[12rem] truncate">
        {tx.careEventRef ?? "—"}
      </TableCell>
      <TableCell className="pr-6">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${outcome.pill}`}
          data-ocid={`settlement.dashboard.transactions.outcome.${index + 1}`}
        >
          {outcome.label}
        </span>
      </TableCell>
    </TableRow>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Owner Allowance Card                                             */
/* ------------------------------------------------------------------ */

function OwnerAllowanceCard({
  ownerText,
  index,
}: {
  ownerText: string;
  index: number;
}) {
  // useAllowanceStatus requires a Principal; we pass null when the owner
  // text cannot be parsed (defensive — ownerText always comes from
  // tx.fromAccount.owner.toText() so it is always a valid principal text).
  let owner: Principal | null = null;
  try {
    owner = Principal.fromText(ownerText);
  } catch {
    owner = null;
  }

  const { data, isLoading } = useAllowanceStatus(owner);
  const allowances: AllowanceRecord[] = data ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
      data-ocid={`settlement.dashboard.allowances.item.${index + 1}`}
    >
      <Card className="h-full">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-mono text-xs font-medium text-foreground"
              title={ownerText}
            >
              {truncatePrincipal(ownerText, 10, 6)}
            </span>
            <Badge
              variant="secondary"
              className="text-xs"
              data-ocid={`settlement.dashboard.allowances.count.${index + 1}`}
            >
              {isLoading
                ? "…"
                : `${allowances.length} allowance${allowances.length === 1 ? "" : "s"}`}
            </Badge>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Loading allowances…
            </div>
          ) : allowances.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No ICRC-2 allowances authorized by this member.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {allowances.map((a, ai) => (
                <AllowanceRow
                  key={a.id.toString()}
                  allowance={a}
                  index={ai}
                  ownerIndex={index}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AllowanceRow({
  allowance,
  index,
  ownerIndex,
}: {
  allowance: AllowanceRecord;
  index: number;
  ownerIndex: number;
}) {
  const status = ALLOWANCE_STATUS_META[allowance.status];
  const isActive = allowance.status === "active";
  return (
    <div
      className={`bg-muted/30 flex flex-col gap-2 rounded-lg p-3 ${isActive ? "allowance-pulse" : ""}`}
      data-ocid={`settlement.dashboard.allowances.allowance.${ownerIndex + 1}.${index + 1}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
          KES {formatKES(allowance.amountKES)}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${status.pill}`}
          data-ocid={`settlement.dashboard.allowances.status.${ownerIndex + 1}.${index + 1}`}
        >
          <span
            className={`inline-block size-1.5 rounded-full ${status.dot}`}
          />
          {status.label}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>
          Schedule:{" "}
          <span className="font-medium text-foreground">
            {SCHEDULE_LABELS[allowance.schedule]}
          </span>
        </span>
        <span>
          Spender:{" "}
          <span
            className="font-mono text-foreground"
            title={allowance.spender.toText()}
          >
            {truncatePrincipal(allowance.spender.toText(), 6, 4)}
          </span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>Created {formatDate(allowance.createdAt)}</span>
        {allowance.nextPullAt !== undefined && (
          <span>
            Next pull{" "}
            <span className="font-medium text-foreground">
              {formatDate(allowance.nextPullAt)}
            </span>
          </span>
        )}
        {allowance.revokedAt !== undefined && (
          <span>Revoked {formatDate(allowance.revokedAt)}</span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Readiness Checklist                                              */
/* ------------------------------------------------------------------ */

function ReadinessChecklist({
  readiness,
}: {
  readiness: SettlementReadinessChecklist;
}) {
  const { items, overallPercent, overallLevel } = deriveReadiness(readiness);
  const overallTone = readinessTone(overallLevel);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">
          Overall readiness
        </span>
        <Badge
          className={overallTone.pill}
          data-ocid="settlement.dashboard.readiness.overall"
        >
          {overallTone.icon}
          <span className="ml-1">
            {overallPercent}% · {overallLevel}
          </span>
        </Badge>
      </div>

      <div
        className="grid gap-3 sm:grid-cols-2"
        data-ocid="settlement.dashboard.readiness.list"
      >
        {items.map((item, i) => (
          <ReadinessItem key={item.key} item={item} index={i} />
        ))}
      </div>
    </div>
  );
}

function ReadinessItem({
  item,
  index,
}: {
  item: SettlementReadinessItem;
  index: number;
}) {
  const tone = readinessTone(item.level);
  const isReady = item.completionPercent >= 100;
  const label = READINESS_KEY_LABELS[item.key] ?? item.label;
  return (
    <div
      className="bg-muted/30 flex flex-col gap-1.5 rounded-lg p-3"
      data-ocid={`settlement.dashboard.readiness.item.${index + 1}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          {tone.icon}
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{label}</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {item.description}
            </p>
          </div>
        </div>
        <Badge
          className={`shrink-0 ${tone.pill}`}
          data-ocid={`settlement.dashboard.readiness.status.${index + 1}`}
        >
          {isReady ? "Ready" : `${item.completionPercent}%`}
        </Badge>
      </div>
      {item.lastVerifiedAt !== undefined && (
        <p className="text-xs text-muted-foreground">
          Last verified {formatDateTime(item.lastVerifiedAt)}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Asset Status Card                                                */
/* ------------------------------------------------------------------ */

function AssetStatusCard({
  asset,
}: { asset: SettlementAssetStatus | undefined }) {
  if (asset === undefined) {
    return (
      <EmptyState
        icon={<AlertTriangle className="size-6" />}
        title="Asset status unavailable"
        description="The current settlement asset backing could not be loaded."
        marker="settlement.dashboard.asset_status.empty_state"
      />
    );
  }

  const isPlaceholder = asset.assetType === "placeholder";
  return (
    <div
      className="flex flex-col gap-4"
      data-ocid="settlement.dashboard.asset_status.card"
    >
      <div
        className={`flex items-center gap-3 rounded-lg p-4 ${
          isPlaceholder
            ? "bg-settlement-asset-placeholder-soft"
            : "bg-settlement-asset-stablecoin-soft"
        }`}
      >
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
            isPlaceholder
              ? "bg-settlement-asset-placeholder text-settlement-asset-placeholder-foreground"
              : "bg-settlement-asset-stablecoin text-settlement-asset-stablecoin-foreground"
          }`}
        >
          <Coins className="size-5" />
        </div>
        <div className="min-w-0">
          <p
            className={`text-sm font-semibold capitalize ${
              isPlaceholder
                ? "text-settlement-asset-placeholder"
                : "text-settlement-asset-stablecoin"
            }`}
          >
            {isPlaceholder ? "Placeholder token" : "Stablecoin"}
          </p>
          <p className="text-xs text-muted-foreground">
            {isPlaceholder
              ? "Interim backing until the ICRC-2 ledger is plugged in."
              : "Live ICRC-2 stablecoin backing."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">ICRC-2 enabled</span>
          <span
            className={`font-medium ${
              asset.icrc2Enabled
                ? "text-settlement-readiness-ok"
                : "text-settlement-readiness-warn"
            }`}
            data-ocid="settlement.dashboard.asset_status.icrc2_enabled"
          >
            {asset.icrc2Enabled ? "Yes" : "Not yet"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Aggregate ready</span>
          <span
            className={`font-medium ${
              asset.ready
                ? "text-settlement-readiness-ok"
                : "text-settlement-readiness-warn"
            }`}
            data-ocid="settlement.dashboard.asset_status.ready"
          >
            {asset.ready ? "Yes" : "Pending"}
          </span>
        </div>
        {asset.ledgerCanisterId !== undefined && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Ledger canister</span>
            <span
              className="font-mono text-foreground truncate"
              title={asset.ledgerCanisterId}
            >
              {truncatePrincipal(asset.ledgerCanisterId, 8, 6)}
            </span>
          </div>
        )}
      </div>

      {isPlaceholder && (
        <p className="rounded-md bg-settlement-asset-placeholder-soft p-3 text-xs text-settlement-asset-placeholder">
          Ready for stablecoin SDK swap — the placeholder is the interim backing
          until the ICRC-2 ledger is plugged in. No manual action required on
          this read-only view.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

function EmptyState({
  icon,
  title,
  description,
  marker,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  marker: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 py-12 text-center"
      data-ocid={marker}
    >
      <div className="text-muted-foreground flex size-10 items-center justify-center rounded-full bg-muted/40">
        {icon}
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-muted-foreground max-w-sm text-xs">{description}</p>
    </div>
  );
}
