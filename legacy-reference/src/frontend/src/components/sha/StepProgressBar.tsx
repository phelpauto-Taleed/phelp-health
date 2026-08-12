import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Check, Dot } from "lucide-react";

export interface StepProgressStep {
  key: string;
  labelKey: TranslationKey;
  status: "complete" | "current" | "upcoming";
  optional?: boolean;
}

interface StepProgressBarProps {
  steps: StepProgressStep[];
  className?: string;
  "data-ocid"?: string;
}

export function StepProgressBar({
  steps,
  className,
  "data-ocid": dataOcid,
}: StepProgressBarProps) {
  const t = useT();
  const total = steps.length;

  return (
    <ol
      data-ocid={dataOcid}
      className={cn("flex w-full items-center", className)}
      aria-label={t("sha.progress.aria_label")}
    >
      {steps.map((step, idx) => {
        const isLast = idx === total - 1;
        const isComplete = step.status === "complete";
        const isCurrent = step.status === "current";

        return (
          <li
            key={step.key}
            className={cn("flex flex-1 items-center", !isLast && "flex-1")}
            aria-current={isCurrent ? "step" : undefined}
          >
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center w-full">
                {/* connector before */}
                {idx > 0 && (
                  <span
                    className={cn(
                      "h-0.5 flex-1 transition-colors",
                      isComplete || isCurrent
                        ? "bg-[var(--sha-progress-fill)]"
                        : "bg-muted",
                    )}
                  />
                )}
                {/* node */}
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all",
                    isComplete &&
                      "border-[var(--sha-progress-fill)] bg-[var(--sha-progress-fill)] text-white",
                    isCurrent &&
                      "border-[var(--sha-progress-fill)] bg-background text-[var(--sha-progress-fill)] animate-[sha-progress-step-pulse_1.6s_ease-in-out_infinite]",
                    step.status === "upcoming" &&
                      "border-muted bg-background text-muted-foreground",
                  )}
                >
                  {isComplete ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : step.optional ? (
                    <Dot className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </span>
                {/* connector after */}
                {!isLast && (
                  <span
                    className={cn(
                      "h-0.5 flex-1 transition-colors",
                      isComplete ? "bg-[var(--sha-progress-fill)]" : "bg-muted",
                    )}
                  />
                )}
              </div>
              <span
                className={cn(
                  "max-w-[8rem] text-center text-xs leading-tight",
                  isCurrent
                    ? "font-semibold text-foreground"
                    : isComplete
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                )}
              >
                {t(step.labelKey)}
                {step.optional && (
                  <span className="ml-1 text-[0.625rem] text-muted-foreground">
                    ({t("sha.progress.optional")})
                  </span>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default StepProgressBar;
