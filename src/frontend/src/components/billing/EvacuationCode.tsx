/**
 * EvacuationCode — renders an evacuation tracking code in monospace font.
 *
 * Tracking codes follow the EVAC-YYYY-NNNN format and must always be shown in
 * the Geist Mono font (the --font-mono token) so they read as machine codes,
 * not prose. This tiny wrapper keeps the styling consistent across every
 * billing surface and lets callers pass an optional onClick for clickable rows.
 */
import { cn } from "@/lib/utils";
import type { EvacuationCode } from "@/types/new-features";

export function EvacuationCodeText({
  code,
  className,
  marker,
}: {
  code: EvacuationCode;
  className?: string;
  marker?: string;
}) {
  return (
    <span
      className={cn(
        "font-mono text-sm font-medium tracking-tight text-foreground",
        className,
      )}
      data-ocid={marker}
    >
      {code}
    </span>
  );
}

/** Format a KES amount (stored as bigint satoshi-like cents) for display. */
export function formatKES(amountKES: bigint): string {
  const value = Number(amountKES);
  if (Number.isNaN(value)) return "KES —";
  return `KES ${value.toLocaleString("en-KE")}`;
}
