import { useT } from "@/hooks/use-t";
// src/frontend/src/components/crowdfund/DeficitAlertPanel.tsx
import { AlertTriangle } from "lucide-react";

interface DeficitAlertPanelProps {
  deficit: bigint;
}

function formatKES(amount: bigint): string {
  return `KES ${Number(amount).toLocaleString("en-KE")}`;
}

export function DeficitAlertPanel({ deficit }: DeficitAlertPanelProps) {
  const t = useT();
  if (deficit <= 0n) return null;

  return (
    <div
      className="bg-crowdfund-deficit-alert crowdfund-deficit-pulse rounded-lg border border-amber-500/40 p-4 flex items-start gap-3"
      role="alert"
      aria-live="assertive"
    >
      <AlertTriangle
        className="h-6 w-6 text-amber-600 flex-shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
          {t("crowdfund.deficitAlert.title")}
        </p>
        <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">
          {t("crowdfund.deficitAlert.amount")}
        </p>
        <p className="mt-1 text-2xl font-bold text-amber-900 dark:text-amber-50">
          {formatKES(deficit)}
        </p>
      </div>
    </div>
  );
}
