import { BackButton } from "@/components/BackButton";
/**
 * EvacuationBillViewPage — the patient-facing itemized bill view linked to a
 * tracking code. Shows the evacuation code (monospace), the line items, the
 * base + per-km breakdown, the total, and the payment status pill. Patients
 * arrive here from a tracking code (e.g. via SMS or a receipt).
 *
 * Red-and-white Clinical Crimson theme. Uses the shared BillingStatusPill and
 * EvacuationCodeText components.
 */
import { BillingStatusPill } from "@/components/billing/BillingStatusPill";
import { EvacuationCodeText } from "@/components/billing/EvacuationCode";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEvacuationBill } from "@/hooks/use-billing";
import type { BillLineItem } from "@/types/new-features";
import { useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  Ambulance as AmbulanceIcon,
  Calendar,
  FileText,
  Loader2,
  MapPin,
  Receipt,
  User,
} from "lucide-react";
import { motion } from "motion/react";

export function EvacuationBillViewPage() {
  const { evacuationCode } = useParams({
    from: "/billing/bill/$evacuationCode",
  });
  const billQuery = useEvacuationBill(evacuationCode);

  if (billQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <BackButton className="mb-6" />
        <div
          className="flex items-center justify-center py-24"
          data-ocid="evacuation_bill.loading_state"
        >
          <Loader2 className="text-primary size-6 animate-spin" />
        </div>
      </div>
    );
  }

  if (!billQuery.data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <BackButton className="mb-6" />
        <Card data-ocid="evacuation_bill.not_found_state">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
              <AlertCircle className="size-7" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-foreground font-display text-lg font-semibold">
                Bill not found
              </p>
              <p className="text-muted-foreground text-sm max-w-md">
                We could not find an evacuation bill for code{" "}
                <span className="font-mono font-medium">{evacuationCode}</span>.
                Please check the tracking code and try again.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const bill = billQuery.data;
  const date = new Date(Number(bill.createdAt) / 1e6);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Receipt className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Evacuation Bill
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Itemized bill linked to your evacuation tracking code.
            </p>
          </div>
        </div>
      </motion.header>

      {/* Tracking code hero card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card className="border-primary/20 shadow-crimson mb-6">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardDescription className="text-xs uppercase tracking-wide">
                  Tracking code
                </CardDescription>
                <CardTitle className="mt-1">
                  <EvacuationCodeText
                    code={bill.evacuationCode}
                    className="text-xl"
                    marker="evacuation_bill.code"
                  />
                </CardTitle>
              </div>
              <BillingStatusPill
                status={bill.paymentStatus}
                marker="evacuation_bill.status"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailRow
                icon={<User className="size-4" />}
                label="Patient"
                value={bill.patientName}
              />
              <DetailRow
                icon={<Calendar className="size-4" />}
                label="Date"
                value={date.toLocaleDateString("en-KE", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              />
              <DetailRow
                icon={<AmbulanceIcon className="size-4" />}
                label="Ambulance unit"
                value={`${bill.unitId} · ${bill.driverName}`}
              />
              <DetailRow
                icon={<MapPin className="size-4" />}
                label="Destination"
                value={bill.destinationHospitalName ?? "—"}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Line items */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="evacuation_bill.line_items.section"
      >
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="text-primary size-5" />
              Itemized charges
            </CardTitle>
            <CardDescription>
              Distance traveled: {bill.distanceKm.toFixed(1)} km
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bill.lineItems.map((item, i) => (
                  <LineItemRow key={item.id.toString()} item={item} index={i} />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>

      {/* Rate breakdown + total */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Rate breakdown</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 text-sm">
              <BreakdownRow
                label="Base fare"
                value={`KES ${Number(bill.baseRateKES).toLocaleString("en-KE")}`}
              />
              <BreakdownRow
                label={`Per-kilometer (${bill.distanceKm.toFixed(1)} km)`}
                value={`KES ${Number(bill.perKmRateKES).toLocaleString("en-KE")} / km`}
              />
            </div>
            <div className="border-border border-t pt-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground font-display text-base font-semibold">
                  Total
                </span>
                <span className="text-primary font-display text-2xl font-bold tabular-nums">
                  KES {Number(bill.totalKES).toLocaleString("en-KE")}
                </span>
              </div>
            </div>
            {bill.paymentStatus === "paid" && bill.paidAt && (
              <div className="bg-billing-paid/10 text-billing-paid-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
                <Receipt className="size-4" />
                Paid on{" "}
                {new Date(Number(bill.paidAt) / 1e6).toLocaleDateString(
                  "en-KE",
                  { year: "numeric", month: "long", day: "numeric" },
                )}
              </div>
            )}
            {bill.paymentStatus === "billed" && bill.billedAt && (
              <div className="bg-billing-billed/10 text-billing-billed-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
                <FileText className="size-4" />
                Billed on{" "}
                {new Date(Number(bill.billedAt) / 1e6).toLocaleDateString(
                  "en-KE",
                  { year: "numeric", month: "long", day: "numeric" },
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground flex items-center gap-2 text-xs">
        <span className="text-primary/70">{icon}</span>
        {label}
      </span>
      <span className="text-foreground text-sm font-medium break-words text-right">
        {value}
      </span>
    </div>
  );
}

function LineItemRow({ item, index }: { item: BillLineItem; index: number }) {
  return (
    <TableRow data-ocid={`evacuation_bill.line_item.${index + 1}`}>
      <TableCell className="pl-6">
        <span className="text-foreground text-sm font-medium">
          {item.description}
        </span>
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">
        KES {Number(item.amountKES).toLocaleString("en-KE")}
      </TableCell>
    </TableRow>
  );
}

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground font-medium tabular-nums">{value}</span>
    </div>
  );
}
