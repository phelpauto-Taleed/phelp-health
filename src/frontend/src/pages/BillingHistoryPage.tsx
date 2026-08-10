import { BackButton } from "@/components/BackButton";
/**
 * BillingHistoryPage — the ambulance driver's billing history. Shows all the
 * driver's evacuations with their tracking code (EVAC-YYYY-NNNN in monospace),
 * date, amount, and payment status pill. Drivers can click a row to open the
 * itemized bill view, and can mark unbilled bills as billed.
 *
 * Red-and-white Clinical Crimson theme. Uses the shared BillingStatusPill and
 * EvacuationCodeText components for consistent status + code rendering.
 */
import { BillingStatusPill } from "@/components/billing/BillingStatusPill";
import { EvacuationCodeText } from "@/components/billing/EvacuationCode";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEvacuationBills, useMarkBillBilled } from "@/hooks/use-billing";
import type { EvacuationBill, PaymentStatus } from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  ChevronRight,
  FileText,
  History,
  Loader2,
  Receipt,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type FilterStatus = "all" | PaymentStatus;

const STATUS_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "unbilled", label: "Unbilled" },
  { value: "billed", label: "Billed" },
  { value: "paid", label: "Paid" },
];

export function BillingHistoryPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterStatus>("all");
  const billsQuery = useEvacuationBills(
    filter === "all" ? {} : { status: filter },
  );
  const markBilled = useMarkBillBilled();

  const bills = useMemo(() => billsQuery.data ?? [], [billsQuery.data]);

  // Summary counts for the status strip
  const counts = useMemo(() => {
    const c = { unbilled: 0, billed: 0, paid: 0 } as Record<
      PaymentStatus,
      number
    >;
    for (const b of bills) c[b.paymentStatus] += 1;
    return c;
  }, [bills]);

  const totalKES = useMemo(
    () => bills.reduce((sum, b) => sum + b.totalKES, 0n),
    [bills],
  );

  const handleMarkBilled = (code: string) => {
    markBilled.mutate(
      { evacuationCode: code },
      {
        onSuccess: () => toast.success(`Bill ${code} marked as billed`),
        onError: (err: Error) =>
          toast.error(`Could not mark bill: ${err.message}`),
      },
    );
  };

  const openBill = (code: string) => {
    navigate({
      to: "/billing/bill/$evacuationCode",
      params: { evacuationCode: code },
    });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <History className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Billing History
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              All your evacuation bills with tracking codes, dates, amounts, and
              payment status.
            </p>
          </div>
        </div>
      </motion.header>

      {/* Status strip */}
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <SummaryCard
          label="Total bills"
          value={bills.length}
          icon={<Receipt className="size-4" />}
          tone="primary"
          marker="billing.history.stat.total"
        />
        <SummaryCard
          label="Unbilled"
          value={counts.unbilled}
          icon={<FileText className="size-4" />}
          tone="warning"
          marker="billing.history.stat.unbilled"
        />
        <SummaryCard
          label="Billed"
          value={counts.billed}
          icon={<FileText className="size-4" />}
          tone="info"
          marker="billing.history.stat.billed"
        />
        <SummaryCard
          label="Total billed amount"
          value={`KES ${Number(totalKES).toLocaleString("en-KE")}`}
          icon={<Wallet className="size-4" />}
          tone="success"
          marker="billing.history.stat.total_amount"
          isText
        />
      </div>

      {/* Filter + table */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        data-ocid="billing.history.section"
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg">Evacuation bills</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground hidden text-xs sm:inline">
                Filter by
              </span>
              <Select
                value={filter}
                onValueChange={(v) => setFilter(v as FilterStatus)}
              >
                <SelectTrigger
                  className="w-[160px]"
                  data-ocid="billing.history.filter.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      data-ocid={`billing.history.filter.option.${opt.value}`}
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {billsQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="billing.history.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : bills.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="billing.history.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <Receipt className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  No evacuation bills yet
                </p>
                <p className="text-muted-foreground text-sm max-w-sm">
                  When you complete an evacuation dispatch, the bill will appear
                  here with its tracking code and payment status.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6">Tracking code</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bills.map((bill, i) => (
                    <BillRow
                      key={bill.evacuationCode}
                      bill={bill}
                      index={i}
                      onOpen={() => openBill(bill.evacuationCode)}
                      onMarkBilled={() => handleMarkBilled(bill.evacuationCode)}
                      marking={markBilled.isPending}
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}

function BillRow({
  bill,
  index,
  onOpen,
  onMarkBilled,
  marking,
}: {
  bill: EvacuationBill;
  index: number;
  onOpen: () => void;
  onMarkBilled: () => void;
  marking: boolean;
}) {
  const date = new Date(Number(bill.createdAt) / 1e6);
  return (
    <TableRow
      className="cursor-pointer transition-smooth hover:bg-muted/40"
      onClick={onOpen}
      data-ocid={`billing.history.item.${index + 1}`}
    >
      <TableCell className="pl-6">
        <EvacuationCodeText
          code={bill.evacuationCode}
          marker={`billing.history.code.${index + 1}`}
        />
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {date.toLocaleDateString("en-KE", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })}
      </TableCell>
      <TableCell className="text-sm">
        <span className="text-foreground font-medium">{bill.patientName}</span>
        <span className="text-muted-foreground block text-xs">
          Unit {bill.unitId}
        </span>
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        KES {Number(bill.totalKES).toLocaleString("en-KE")}
      </TableCell>
      <TableCell>
        <BillingStatusPill
          status={bill.paymentStatus}
          marker={`billing.history.status.${index + 1}`}
        />
      </TableCell>
      <TableCell className="pr-6 text-right">
        <div className="flex items-center justify-end gap-2">
          {bill.paymentStatus === "unbilled" && (
            <Button
              variant="outline"
              size="sm"
              disabled={marking}
              onClick={(e) => {
                e.stopPropagation();
                onMarkBilled();
              }}
              data-ocid={`billing.history.mark_billed_button.${index + 1}`}
            >
              {marking ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileText className="size-3.5" />
              )}
              Mark billed
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            data-ocid={`billing.history.view_button.${index + 1}`}
            aria-label="View bill"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
  marker,
  isText,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone: "primary" | "warning" | "info" | "success";
  marker: string;
  isText?: boolean;
}) {
  const toneCls =
    tone === "primary"
      ? "bg-primary/10 text-primary"
      : tone === "warning"
        ? "bg-billing-unbilled text-billing-unbilled-foreground"
        : tone === "info"
          ? "bg-billing-billed text-billing-billed-foreground"
          : "bg-billing-paid text-billing-paid-foreground";
  return (
    <Card data-ocid={marker}>
      <CardContent className="flex items-center gap-3 py-4">
        <div
          className={`flex size-10 items-center justify-center rounded-lg ${toneCls}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-foreground font-display text-xl font-bold tabular-nums truncate">
            {isText ? value : value}
          </p>
          <p className="text-muted-foreground text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
