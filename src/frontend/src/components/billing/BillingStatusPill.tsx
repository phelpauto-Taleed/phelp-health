/**
 * BillingStatusPill — the shared status pill for evacuation billing.
 *
 * Uses the design-system billing tokens (billing-unbilled / billed / paid) so
 * every billing surface — driver history, admin overview, patient bill view —
 * shows the same color-coded status. Rendered as a Badge with the matching
 * billing utility class so the pill background + foreground come from the
 * OKLCH tokens defined in index.css.
 */
import { Badge } from "@/components/ui/badge";
import type { PaymentStatus } from "@/types/new-features";
import { CheckCircle2, Clock, FileText } from "lucide-react";

const STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  unbilled: {
    label: "Unbilled",
    className: "bg-billing-unbilled",
    icon: <Clock className="size-3" />,
  },
  billed: {
    label: "Billed",
    className: "bg-billing-billed",
    icon: <FileText className="size-3" />,
  },
  paid: {
    label: "Paid",
    className: "bg-billing-paid",
    icon: <CheckCircle2 className="size-3" />,
  },
};

export function BillingStatusPill({
  status,
  marker,
}: {
  status: PaymentStatus;
  marker?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <Badge
      variant="outline"
      className={`${meta.className} gap-1.5 border-transparent font-medium`}
      data-ocid={marker}
    >
      {meta.icon}
      {meta.label}
    </Badge>
  );
}

/** Map a PaymentStatus to its standalone text-color utility (for inline use). */
export function billingStatusTextClass(status: PaymentStatus): string {
  if (status === "unbilled") return "text-billing-unbilled";
  if (status === "billed") return "text-billing-billed";
  return "text-billing-paid";
}
