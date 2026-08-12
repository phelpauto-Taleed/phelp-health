import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";

/**
 * ManualOverride — Super Admin control to mark an issue as acknowledged or
 * wont-fix. Acknowledged issue IDs are stored in local component state only
 * (no backend persistence per the dispatch contract); when an issue is
 * acknowledged the "Acknowledged" label is shown and repeated auto-repair
 * prompts for that issue are suppressed within this component's scope.
 *
 * The component accepts an optional `issueId` so it can be embedded per-issue
 * on the System Health page; when omitted it acts as a standalone override
 * panel for the currently-selected issue.
 */
interface ManualOverrideProps {
  issueId?: string;
  className?: string;
}

export function ManualOverride({
  issueId = "default",
  className,
}: ManualOverrideProps) {
  const t = useT();
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());
  const [wontFix, setWontFix] = useState<Set<string>>(new Set());

  const isAcknowledged = acknowledged.has(issueId);
  const isWontFix = wontFix.has(issueId);
  const isResolved = isAcknowledged || isWontFix;

  const handleAcknowledge = () => {
    setAcknowledged((prev) => {
      const next = new Set(prev);
      next.add(issueId);
      return next;
    });
    // Remove from wont-fix if previously marked
    setWontFix((prev) => {
      const next = new Set(prev);
      next.delete(issueId);
      return next;
    });
  };

  const handleWontFix = () => {
    setWontFix((prev) => {
      const next = new Set(prev);
      next.add(issueId);
      return next;
    });
    // Remove from acknowledged if previously marked
    setAcknowledged((prev) => {
      const next = new Set(prev);
      next.delete(issueId);
      return next;
    });
  };

  return (
    <Card
      data-ocid="system-health.override.card"
      className={cn("border-border bg-card shadow-subtle", className)}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-foreground">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("systemHealth.override.acknowledge")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        {isResolved ? (
          <div
            data-ocid="system-health.override.resolved_state"
            className="flex items-center gap-2"
          >
            {isAcknowledged ? (
              <Badge
                variant="outline"
                className="inline-flex items-center gap-1.5 border-transparent bg-[var(--health-step-complete)] px-2.5 py-1 text-xs font-medium text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("systemHealth.override.acknowledged")}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="inline-flex items-center gap-1.5 border-transparent bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {t("systemHealth.override.wontFix")}
              </Badge>
            )}
            <Button
              data-ocid="system-health.override.reset_button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAcknowledged((prev) => {
                  const next = new Set(prev);
                  next.delete(issueId);
                  return next;
                });
                setWontFix((prev) => {
                  const next = new Set(prev);
                  next.delete(issueId);
                  return next;
                });
              }}
            >
              {t("systemHealth.override.acknowledge")}
            </Button>
          </div>
        ) : (
          <div
            data-ocid="system-health.override.actions"
            className="flex flex-wrap items-center gap-2"
          >
            <Button
              data-ocid="system-health.override.acknowledge_button"
              variant="outline"
              size="sm"
              onClick={handleAcknowledge}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("systemHealth.override.acknowledge")}
            </Button>
            <Button
              data-ocid="system-health.override.wont_fix_button"
              variant="ghost"
              size="sm"
              onClick={handleWontFix}
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t("systemHealth.override.wontFix")}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ManualOverride;
