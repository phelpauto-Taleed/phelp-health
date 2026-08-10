import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import type { InterventionCode } from "@/types/new-features";
import { AlertCircle, Coins, ShieldAlert } from "lucide-react";

interface TariffMappingDisplayProps {
  intervention: InterventionCode | null | undefined;
  quantity?: number;
  className?: string;
  "data-ocid"?: string;
}

function formatKES(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function TariffMappingDisplay({
  intervention,
  quantity = 1,
  className,
  "data-ocid": dataOcid,
}: TariffMappingDisplayProps) {
  const t = useT();

  if (!intervention) {
    return (
      <div
        data-ocid={dataOcid}
        className={cn(
          "flex items-center gap-2 rounded-md border border-dashed border-muted bg-muted/30 px-3 py-2 text-sm text-muted-foreground",
          className,
        )}
      >
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
        <span>{t("sha.tariff.not_mapped")}</span>
      </div>
    );
  }

  const total = Number(intervention.tariffKES ?? 0n) * Math.max(1, quantity);
  const inactive = intervention.active === false;
  const preauthRequired = intervention.preauthRequired === true;

  return (
    <div
      data-ocid={dataOcid}
      className={cn(
        "flex flex-col gap-1.5 rounded-md border bg-card px-3 py-2.5 shadow-sm",
        inactive && "opacity-60",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--sha-tariff-code)]">
              {intervention.code}
            </span>
            {intervention.category && (
              <span className="rounded bg-[var(--sha-tariff-category)] px-1.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-white">
                {intervention.category}
              </span>
            )}
            {preauthRequired && (
              <span
                className="inline-flex items-center gap-1 rounded bg-sha-mandatory-soft px-1.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-sha-mandatory"
                data-ocid={`${dataOcid ?? "tariff"}.preauth_badge`}
                title={t("sha.tariff.preauth_required")}
              >
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                {t("sha.tariff.preauth_required")}
              </span>
            )}
          </div>
          <span className="text-sm text-foreground line-clamp-2">
            {intervention.description}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-right">
          <Coins
            className="h-4 w-4 text-[var(--sha-tariff-amount)]"
            aria-hidden="true"
          />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-[var(--sha-tariff-amount)]">
              {formatKES(Number(intervention.tariffKES ?? 0n))}
            </span>
            {quantity > 1 && (
              <span className="text-[0.625rem] text-muted-foreground">
                × {quantity} = {formatKES(total)}
              </span>
            )}
          </div>
        </div>
      </div>
      {inactive && (
        <span className="text-[0.625rem] font-medium uppercase tracking-wide text-destructive">
          {t("sha.tariff.inactive")}
        </span>
      )}
    </div>
  );
}

export default TariffMappingDisplay;
