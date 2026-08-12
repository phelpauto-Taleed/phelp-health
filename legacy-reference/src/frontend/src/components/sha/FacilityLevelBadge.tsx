import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Building2 } from "lucide-react";

type FacilityLevel = "level2" | "level3" | "level4" | "level5" | "level6";

interface FacilityLevelBadgeProps {
  level: FacilityLevel | string;
  kephLevel?: string;
  region?: string;
  size?: "sm" | "md";
  className?: string;
  "data-ocid"?: string;
}

const levelToken: Record<string, string> = {
  level2: "bg-[var(--sha-level-2)] text-white",
  level3: "bg-[var(--sha-level-3)] text-white",
  level4: "bg-[var(--sha-level-4)] text-white",
  level5: "bg-[var(--sha-level-5)] text-white",
  level6: "bg-[var(--sha-level-6)] text-white",
};

const levelLabelKey: Record<string, TranslationKey> = {
  level2: "sha.facility.level2",
  level3: "sha.facility.level3",
  level4: "sha.facility.level4",
  level5: "sha.facility.level5",
  level6: "sha.facility.level6",
};

export function FacilityLevelBadge({
  level,
  kephLevel,
  region,
  size = "sm",
  className,
  "data-ocid": dataOcid,
}: FacilityLevelBadgeProps) {
  const t = useT();
  const normalized = String(level).toLowerCase().includes("level")
    ? String(level).toLowerCase().replace(/\s+/g, "")
    : `level${level}`;
  const token = levelToken[normalized] ?? "bg-muted text-muted-foreground";
  const labelKey: TranslationKey =
    levelLabelKey[normalized] ?? "sha.facility.level_unknown";

  return (
    <span
      data-ocid={dataOcid}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        token,
        className,
      )}
      title={
        region
          ? `${region}${kephLevel ? ` · KEPH ${kephLevel}` : ""}`
          : undefined
      }
    >
      <Building2
        className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      <span>{t(labelKey)}</span>
      {kephLevel && (
        <span className="ml-1 rounded bg-black/20 px-1 text-[0.625rem] font-semibold uppercase">
          KEPH {kephLevel}
        </span>
      )}
    </span>
  );
}

export default FacilityLevelBadge;
