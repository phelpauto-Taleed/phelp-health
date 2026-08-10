import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  Activity,
  Baby,
  HeartPulse,
  HelpCircle,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

interface BenefitPackageIndicatorProps {
  /** Fund name displayed visually (e.g. PHCF, SHIF, ECCIF). Decoupled from the canonical ShaScheme union. */
  fund: string;
  active?: boolean;
  size?: "sm" | "md";
  className?: string;
  "data-ocid"?: string;
}

const fundConfig: Record<
  string,
  { token: string; icon: typeof ShieldCheck; labelKey: TranslationKey }
> = {
  PHCF: {
    token: "bg-[var(--sha-fund-phcf)] text-white",
    icon: HeartPulse,
    labelKey: "sha.scheme.phcf",
  },
  SHIF: {
    token: "bg-[var(--sha-fund-shif)] text-white",
    icon: ShieldCheck,
    labelKey: "sha.scheme.shif",
  },
  ECCIF: {
    token: "bg-[var(--sha-fund-eccif)] text-white",
    icon: Baby,
    labelKey: "sha.scheme.eccif",
  },
  POMF: {
    token: "bg-[var(--sha-fund-pomf)] text-white",
    icon: Stethoscope,
    labelKey: "sha.scheme.pomf",
  },
  ECDF: {
    token: "bg-[var(--sha-fund-ecdf)] text-white",
    icon: Activity,
    labelKey: "sha.scheme.ecdf",
  },
};

export function BenefitPackageIndicator({
  fund,
  active = true,
  size = "sm",
  className,
  "data-ocid": dataOcid,
}: BenefitPackageIndicatorProps) {
  const t = useT();
  const config = fundConfig[fund] ?? {
    token: "bg-muted text-muted-foreground",
    icon: HelpCircle,
    labelKey: "sha.scheme.unknown" as TranslationKey,
  };
  const Icon = config.icon;

  return (
    <span
      data-ocid={dataOcid}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        config.token,
        !active && "opacity-50 grayscale",
        className,
      )}
      title={t(config.labelKey)}
    >
      <Icon
        className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      <span>{t(config.labelKey)}</span>
      {!active && (
        <span className="ml-1 text-[0.625rem] uppercase tracking-wide opacity-80">
          {t("sha.scheme.inactive")}
        </span>
      )}
    </span>
  );
}

export default BenefitPackageIndicator;
