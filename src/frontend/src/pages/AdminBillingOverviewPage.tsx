import { BackButton } from "@/components/BackButton";
/**
 * AdminBillingOverviewPage — the admin's cross-ambulance billing overview.
 * Shows all evacuation billings across all ambulances with filters by
 * ambulance, date range, and payment status. Admins can mark billed bills as
 * paid. Each row links to the itemized bill view.
 *
 * Red-and-white Clinical Crimson theme. Uses the shared BillingStatusPill and
 * EvacuationCodeText components.
 */
import { BillingStatusPill } from "@/components/billing/BillingStatusPill";
import { EvacuationCodeText } from "@/components/billing/EvacuationCode";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { useEvacuationBills, useMarkBillPaid } from "@/hooks/use-billing";
import type { EvacuationBill, PaymentStatus } from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronRight,
  Filter,
  LayoutDashboard,
  Loader2,
  Search,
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

export function AdminBillingOverviewPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [ambulanceFilter, setAmbulanceFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const billsQuery = useEvacuationBills(
    statusFilter === "all" ? {} : { status: statusFilter },
  );
  const markPaid = useMarkBillPaid();

  const allBills = useMemo(() => billsQuery.data ?? [], [billsQuery.data]);

  // Unique ambulances for the ambulance filter dropdown
  const ambulances = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of allBills) {
      map.set(b.ambulanceId.toString(), b.unitId);
    }
    return Array.from(map.entries()).map(([id, unitId]) => ({ id, unitId }));
  }, [allBills]);

  // Apply client-side filters: ambulance, date range, search
  const filteredBills = useMemo(() => {
    let result = allBills;
    if (ambulanceFilter !== "all") {
      result = result.filter(
        (b) => b.ambulanceId.toString() === ambulanceFilter,
      );
    }
    if (fromDate) {
      const from = new Date(fromDate).getTime() * 1e6;
      result = result.filter((b) => Number(b.createdAt) >= from);
    }
    if (toDate) {
      const to = new Date(toDate).getTime() * 1e6 + 86_400_000 * 1e6;
      result = result.filter((b) => Number(b.createdAt) <= to);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (b) =>
          b.evacuationCode.toLowerCase().includes(q) ||
          b.patientName.toLowerCase().includes(q) ||
          b.driverName.toLowerCase().includes(q) ||
          b.unitId.toLowerCase().includes(q),
      );
    }
    return result;
  }, [allBills, ambulanceFilter, fromDate, toDate, search]);

  // Summary stats across the filtered set
  const stats = useMemo(() => {
    let total = 0n;
    let paid = 0n;
    let outstanding = 0n;
    const counts = { unbilled: 0, billed: 0, paid: 0 } as Record<
      PaymentStatus,
      number
    >;
    for (const b of filteredBills) {
      total += b.totalKES;
      counts[b.paymentStatus] += 1;
      if (b.paymentStatus === "paid") paid += b.totalKES;
      else outstanding += b.totalKES;
    }
    return { total, paid, outstanding, counts };
  }, [filteredBills]);

  const handleMarkPaid = (code: string) => {
    markPaid.mutate(
      { evacuationCode: code },
      {
        onSuccess: () => toast.success(`Bill ${code} marked as paid`),
        onError: (err: Error) =>
          toast.error(`Could not mark bill paid: ${err.message}`),
      },
    );
  };

  const openBill = (code: string) => {
    navigate({
      to: "/billing/bill/$evacuationCode",
      params: { evacuationCode: code },
    });
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setAmbulanceFilter("all");
    setFromDate("");
    setToDate("");
    setSearch("");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <LayoutDashboard className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Billing Overview
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              All evacuation billings across all ambulances. Filter by
              ambulance, date range, or payment status.
            </p>
          </div>
        </div>
      </motion.header>

      {/* Summary strip */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total bills"
          value={filteredBills.length.toString()}
          icon={<Wallet className="size-4" />}
          tone="primary"
          marker="admin.billing.stat.total"
        />
        <StatCard
          label="Total billed"
          value={`KES ${Number(stats.total).toLocaleString("en-KE")}`}
          icon={<Wallet className="size-4" />}
          tone="info"
          marker="admin.billing.stat.total_amount"
        />
        <StatCard
          label="Collected"
          value={`KES ${Number(stats.paid).toLocaleString("en-KE")}`}
          icon={<CheckCircle2 className="size-4" />}
          tone="success"
          marker="admin.billing.stat.collected"
        />
        <StatCard
          label="Outstanding"
          value={`KES ${Number(stats.outstanding).toLocaleString("en-KE")}`}
          icon={<Wallet className="size-4" />}
          tone="warning"
          marker="admin.billing.stat.outstanding"
        />
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mb-6"
        data-ocid="admin.billing.filters.section"
      >
        <Card>
          <CardContent className="flex flex-col gap-4 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Filter className="text-primary size-4" />
              Filters
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {/* Search */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Search</span>
                <div className="relative">
                  <Search className="text-muted-foreground absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Code, patient, driver…"
                    className="pl-8"
                    data-ocid="admin.billing.search.input"
                  />
                </div>
              </div>
              {/* Status */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Status</span>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as FilterStatus)}
                >
                  <SelectTrigger data-ocid="admin.billing.status.select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        data-ocid={`admin.billing.status.option.${opt.value}`}
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Ambulance */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Ambulance</span>
                <Select
                  value={ambulanceFilter}
                  onValueChange={setAmbulanceFilter}
                >
                  <SelectTrigger data-ocid="admin.billing.ambulance.select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value="all"
                      data-ocid="admin.billing.ambulance.option.all"
                    >
                      All ambulances
                    </SelectItem>
                    {ambulances.map((a) => (
                      <SelectItem
                        key={a.id}
                        value={a.id}
                        data-ocid={`admin.billing.ambulance.option.${a.id}`}
                      >
                        Unit {a.unitId}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* From date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">From date</span>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  data-ocid="admin.billing.from_date.input"
                />
              </div>
              {/* To date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">To date</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  data-ocid="admin.billing.to_date.input"
                />
              </div>
            </div>
            {(statusFilter !== "all" ||
              ambulanceFilter !== "all" ||
              fromDate ||
              toDate ||
              search) && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  data-ocid="admin.billing.clear_filters_button"
                >
                  Clear filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Table */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="admin.billing.table.section"
      >
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Evacuation bills{" "}
              <span className="text-muted-foreground text-sm font-normal">
                ({filteredBills.length})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {billsQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="admin.billing.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : filteredBills.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="admin.billing.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <Wallet className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  No bills match your filters
                </p>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Try adjusting the filters above, or clear them to see all
                  evacuation billings across the fleet.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6">Tracking code</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Ambulance</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBills.map((bill, i) => (
                    <AdminBillRow
                      key={bill.evacuationCode}
                      bill={bill}
                      index={i}
                      onOpen={() => openBill(bill.evacuationCode)}
                      onMarkPaid={() => handleMarkPaid(bill.evacuationCode)}
                      marking={markPaid.isPending}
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

function AdminBillRow({
  bill,
  index,
  onOpen,
  onMarkPaid,
  marking,
}: {
  bill: EvacuationBill;
  index: number;
  onOpen: () => void;
  onMarkPaid: () => void;
  marking: boolean;
}) {
  const date = new Date(Number(bill.createdAt) / 1e6);
  return (
    <TableRow
      className="cursor-pointer transition-smooth hover:bg-muted/40"
      onClick={onOpen}
      data-ocid={`admin.billing.item.${index + 1}`}
    >
      <TableCell className="pl-6">
        <EvacuationCodeText
          code={bill.evacuationCode}
          marker={`admin.billing.code.${index + 1}`}
        />
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {date.toLocaleDateString("en-KE", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })}
      </TableCell>
      <TableCell className="text-sm font-medium">{bill.patientName}</TableCell>
      <TableCell className="text-sm">
        <span className="text-foreground font-medium">{bill.unitId}</span>
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {bill.driverName}
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        KES {Number(bill.totalKES).toLocaleString("en-KE")}
      </TableCell>
      <TableCell>
        <BillingStatusPill
          status={bill.paymentStatus}
          marker={`admin.billing.status.${index + 1}`}
        />
      </TableCell>
      <TableCell className="pr-6 text-right">
        <div className="flex items-center justify-end gap-2">
          {bill.paymentStatus === "billed" && (
            <Button
              variant="outline"
              size="sm"
              disabled={marking}
              onClick={(e) => {
                e.stopPropagation();
                onMarkPaid();
              }}
              data-ocid={`admin.billing.mark_paid_button.${index + 1}`}
            >
              {marking ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-3.5" />
              )}
              Mark paid
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            data-ocid={`admin.billing.view_button.${index + 1}`}
            aria-label="View bill"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
  marker,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "primary" | "info" | "success" | "warning";
  marker: string;
}) {
  const toneCls =
    tone === "primary"
      ? "bg-primary/10 text-primary"
      : tone === "info"
        ? "bg-billing-billed text-billing-billed-foreground"
        : tone === "success"
          ? "bg-billing-paid text-billing-paid-foreground"
          : "bg-billing-unbilled text-billing-unbilled-foreground";
  return (
    <Card data-ocid={marker}>
      <CardContent className="flex items-center gap-3 py-4">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${toneCls}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-foreground font-display text-lg font-bold tabular-nums truncate">
            {value}
          </p>
          <p className="text-muted-foreground text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
