import { Sparkles } from "lucide-react";

/**
 * MasterBadge — a small gold-edged gradient pill that marks the master
 * credential / test-mode session. Uses the `masterBadge` utility (gold-edged
 * crimson gradient) and the `master-shimmer` animation so the badge reads as
 * "all-access" at a glance. Render it next to the user's name in the header
 * or anywhere the master status needs to be surfaced.
 */
export interface MasterBadgeProps {
  /** Optional label override. Defaults to "MASTER". */
  label?: string;
  /** Hide the leading sparkles icon. */
  hideIcon?: boolean;
  /** Extra className for sizing/spacing. */
  className?: string;
}

export function MasterBadge({
  label = "MASTER",
  hideIcon = false,
  className = "",
}: MasterBadgeProps) {
  return (
    <span
      className={`master-badge master-shimmer inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${className}`}
      data-ocid="master.badge"
      title="Master credential — all role views enabled"
    >
      {!hideIcon && <Sparkles className="size-3" aria-hidden="true" />}
      {label}
    </span>
  );
}
