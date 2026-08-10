import {
  SubscriptionDisplayStatus,
  type SubscriptionStatusView,
} from "@/backend";
import { useBackend } from "@/hooks/use-backend";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, Wallet } from "lucide-react";

const WEEKLY_PRICE_KES = 182;

interface SubscriptionStatusBadgeProps {
  patientId: bigint;
  className?: string;
}

/**
 * SubscriptionStatusBadge — fetches the subscription status for a patient and
 * renders a "182 KES/week" badge with visual escalation:
 *  - #active  → green badge
 *  - #unpaid (day 0-1) → amber badge
 *  - #lapsed (day 2+) → red pulsing badge
 *  - #trialing → green badge
 *  - #canceled / #incomplete → muted outline badge
 *
 * The daysPastDue count is shown when unpaid or lapsed. Reusable across
 * ProfilePage, MemberHomePage, SubscriptionPage, and hospital views.
 */
export function SubscriptionStatusBadge({
  patientId,
  className,
}: SubscriptionStatusBadgeProps) {
  const { actor } = useBackend();

  const query = useQuery<SubscriptionStatusView | null>({
    queryKey: ["subscription-status", patientId.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getSubscriptionStatusForPatient(patientId);
    },
    enabled: !!actor,
  });

  if (query.isLoading) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground",
          className,
        )}
        data-ocid="subscription.status.loading_state"
      >
        <Loader2 className="size-3 animate-spin" />
        Checking…
      </span>
    );
  }

  if (query.isError || !query.data) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground",
          className,
        )}
        data-ocid="subscription.status.empty_state"
      >
        <Wallet className="size-3" />
        {WEEKLY_PRICE_KES} KES/week
      </span>
    );
  }

  const { displayStatus, daysPastDue } = query.data;
  const days = Number(daysPastDue);

  const variant = resolveVariant(displayStatus, days);
  const label = resolveLabel(displayStatus, days);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-smooth",
        variant.className,
        className,
      )}
      data-ocid="subscription.status.badge"
      data-status={displayStatus}
    >
      {variant.icon}
      <span>{WEEKLY_PRICE_KES} KES/week</span>
      <span className="opacity-70">·</span>
      <span>{label}</span>
    </span>
  );
}

interface BadgeVariant {
  className: string;
  icon: React.ReactNode;
}

function resolveVariant(
  status: SubscriptionDisplayStatus,
  days: number,
): BadgeVariant {
  switch (status) {
    case SubscriptionDisplayStatus.active:
    case SubscriptionDisplayStatus.trialing:
      return {
        className: "border-transparent bg-success/15 text-success",
        icon: <CheckCircle2 className="size-3" />,
      };
    case SubscriptionDisplayStatus.unpaid:
      // Day 0-1 → amber. Day 2+ escalates to lapsed (handled below), but if
      // the backend reports unpaid with days >= 2 we still escalate visually.
      if (days >= 2) {
        return {
          className:
            "border-destructive/40 bg-destructive/10 text-destructive animate-pulse",
          icon: <AlertTriangle className="size-3" />,
        };
      }
      return {
        className: "border-warning/40 bg-warning/15 text-warning",
        icon: <AlertTriangle className="size-3" />,
      };
    case SubscriptionDisplayStatus.lapsed:
      // Day 2+ → red pulsing badge (escalated).
      return {
        className:
          "border-destructive/40 bg-destructive/10 text-destructive animate-pulse",
        icon: <AlertTriangle className="size-3" />,
      };
    case SubscriptionDisplayStatus.canceled:
    case SubscriptionDisplayStatus.incomplete:
      return {
        className: "border-border bg-muted text-muted-foreground",
        icon: <Wallet className="size-3" />,
      };
  }
}

function resolveLabel(status: SubscriptionDisplayStatus, days: number): string {
  switch (status) {
    case SubscriptionDisplayStatus.active:
      return "Active";
    case SubscriptionDisplayStatus.trialing:
      return "Trialing";
    case SubscriptionDisplayStatus.unpaid:
    case SubscriptionDisplayStatus.lapsed:
      return days > 0 ? `${days}d overdue` : "Overdue";
    case SubscriptionDisplayStatus.canceled:
      return "Canceled";
    case SubscriptionDisplayStatus.incomplete:
      return "Incomplete";
    default:
      return "Inactive";
  }
}
