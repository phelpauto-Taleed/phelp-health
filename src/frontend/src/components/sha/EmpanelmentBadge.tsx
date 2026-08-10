import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CheckCircle2, Clock, FileText, PauseCircle } from "lucide-react";

type EmpanelmentStatus = "empanelled" | "pending" | "contracted" | "suspended";

interface EmpanelmentBadgeProps {
  status: EmpanelmentStatus;
  facilityName?: string;
  size?: "sm" | "md";
  className?: string;
  "data-ocid"?: string;
}

const config: Record<
  EmpanelmentStatus,
  {
    token: string;
    icon: typeof CheckCircle2;
    pulse?: boolean;
    labelKey: TranslationKey;
  }
> = {
  empanelled: {
    token: "bg-[var(--sha-empanel-empanelled)] text-white",
    icon: CheckCircle2,
    labelKey: "sha.empanelment.empanelled",
  },
  pending: {
    token: "bg-[var(--sha-empanel-pending)] text-white",
    icon: Clock,
    pulse: true,
    labelKey: "sha.empanelment.pending",
  },
  contracted: {
    token: "bg-[var(--sha-empanel-contracted)] text-white",
    icon: FileText,
    labelKey: "sha.empanelment.contracted",
  },
  suspended: {
    token: "bg-[var(--sha-empanel-suspended)] text-white",
    icon: PauseCircle,
    labelKey: "sha.empanelment.suspended",
  },
};

export function EmpanelmentBadge({
  status,
  facilityName,
  size = "sm",
  className,
  "data-ocid": dataOcid,
}: EmpanelmentBadgeProps) {
  const t = useT();
  const c = config[status];
  const Icon = c.icon;

  return (
    <span
      data-ocid={dataOcid}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        c.token,
        c.pulse && "animate-[sha-empanel-pulse_2s_ease-in-out_infinite]",
        className,
      )}
      title={
        facilityName ? `${facilityName} — ${t(c.labelKey)}` : t(c.labelKey)
      }
    >
      <Icon
        className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      <span>{t(c.labelKey)}</span>
    </span>
  );
}

export default EmpanelmentBadge;
