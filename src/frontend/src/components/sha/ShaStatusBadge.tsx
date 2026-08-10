import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ClaimStatus, EligibilityBadgeStatus } from "@/types/new-features";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  PauseCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";

type ShaStatusKind =
  | "claim"
  | "eligibility"
  | "preauth"
  | "empanelment"
  | "facility";

interface ShaStatusBadgeProps {
  kind: ShaStatusKind;
  status: ClaimStatus | EligibilityBadgeStatus | string;
  label?: string;
  size?: "sm" | "md";
  className?: string;
  "data-ocid"?: string;
}

type ShaStatusConfig = {
  token: string;
  icon: typeof CheckCircle2;
  pulse?: boolean;
};

const claimStatusConfig: Record<ClaimStatus, ShaStatusConfig> = {
  draft: { token: "bg-muted text-muted-foreground", icon: FileText },
  active: {
    token: "bg-[var(--sha-preauth-inreview)] text-white",
    icon: Clock,
    pulse: true,
  },
  submitted: {
    token: "bg-[var(--sha-preauth-submitted)] text-white",
    icon: FileText,
  },
  accepted: {
    token: "bg-[var(--sha-preauth-approved)] text-white",
    icon: CheckCircle2,
  },
  rejected: {
    token: "bg-[var(--sha-preauth-query)] text-white",
    icon: HelpCircle,
    pulse: true,
  },
  paid: {
    token: "bg-[var(--sha-preauth-approved)] text-white",
    icon: CheckCircle2,
  },
  partial: {
    token: "bg-[var(--sha-preauth-partial)] text-white",
    icon: AlertTriangle,
  },
  "entered-in-error": { token: "bg-destructive text-white", icon: XCircle },
  sentForPaymentProcessing: {
    token: "bg-[var(--sha-preauth-submitted)] text-white",
    icon: RefreshCw,
    pulse: true,
  },
  sentForSurveillance: {
    token: "bg-[var(--sha-preauth-inreview)] text-white",
    icon: Clock,
    pulse: true,
  },
};

const eligibilityConfig: Record<EligibilityBadgeStatus, ShaStatusConfig> = {
  verified: {
    token: "bg-[var(--sha-elig-verified)] text-white",
    icon: CheckCircle2,
  },
  inactive: {
    token: "bg-[var(--sha-elig-inactive)] text-white",
    icon: PauseCircle,
  },
  pending: { token: "bg-[var(--sha-elig-pending)] text-white", icon: Clock },
  expired: { token: "bg-[var(--sha-elig-expired)] text-white", icon: XCircle },
};

const preauthConfig: Record<string, ShaStatusConfig> = {
  submitted: {
    token: "bg-[var(--sha-preauth-submitted)] text-white",
    icon: FileText,
  },
  in_review: {
    token: "bg-[var(--sha-preauth-inreview)] text-white",
    icon: Clock,
    pulse: true,
  },
  query_raised: {
    token: "bg-[var(--sha-preauth-query)] text-white",
    icon: HelpCircle,
    pulse: true,
  },
  query_resolved: {
    token: "bg-[var(--sha-preauth-query-resolved)] text-white",
    icon: CheckCircle2,
  },
  approved: {
    token: "bg-[var(--sha-preauth-approved)] text-white",
    icon: CheckCircle2,
  },
  declined: {
    token: "bg-[var(--sha-preauth-declined)] text-white",
    icon: XCircle,
  },
  expired: {
    token: "bg-[var(--sha-preauth-expired)] text-white",
    icon: XCircle,
  },
};

const empanelmentConfig: Record<string, ShaStatusConfig> = {
  empanelled: {
    token: "bg-[var(--sha-empanel-empanelled)] text-white",
    icon: CheckCircle2,
  },
  pending: {
    token: "bg-[var(--sha-empanel-pending)] text-white",
    icon: Clock,
    pulse: true,
  },
  contracted: {
    token: "bg-[var(--sha-empanel-contracted)] text-white",
    icon: FileText,
  },
  suspended: {
    token: "bg-[var(--sha-empanel-suspended)] text-white",
    icon: PauseCircle,
  },
};

const facilityConfig: Record<string, ShaStatusConfig> = {
  level2: { token: "bg-[var(--sha-level-2)] text-white", icon: RefreshCw },
  level3: { token: "bg-[var(--sha-level-3)] text-white", icon: RefreshCw },
  level4: { token: "bg-[var(--sha-level-4)] text-white", icon: RefreshCw },
  level5: { token: "bg-[var(--sha-level-5)] text-white", icon: RefreshCw },
  level6: { token: "bg-[var(--sha-level-6)] text-white", icon: RefreshCw },
};

function resolveConfig(
  kind: ShaStatusKind,
  status: string,
): ShaStatusConfig | undefined {
  if (kind === "claim") return claimStatusConfig[status as ClaimStatus];
  if (kind === "eligibility")
    return eligibilityConfig[status as EligibilityBadgeStatus];
  if (kind === "preauth") return preauthConfig[status];
  if (kind === "empanelment") return empanelmentConfig[status];
  if (kind === "facility") return facilityConfig[status];
  return undefined;
}

export function ShaStatusBadge({
  kind,
  status,
  label,
  size = "sm",
  className,
  "data-ocid": dataOcid,
}: ShaStatusBadgeProps) {
  const config = resolveConfig(kind, status);
  const Icon = config?.icon ?? HelpCircle;
  const token = config?.token ?? "bg-muted text-muted-foreground";
  const pulse = config?.pulse;

  return (
    <Badge
      data-ocid={dataOcid}
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 font-medium border-transparent",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        token,
        pulse && "animate-[sha-query-pulse_1.8s_ease-in-out_infinite]",
        className,
      )}
    >
      <Icon
        className={cn(size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5")}
        aria-hidden="true"
      />
      <span>{label ?? status.replace(/_/g, " ")}</span>
    </Badge>
  );
}

export default ShaStatusBadge;
