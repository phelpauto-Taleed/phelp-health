import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/use-t";
import { Check, Copy, ExternalLink } from "lucide-react";
// src/frontend/src/components/crowdfund/StripeDonationCard.tsx
import { useState } from "react";
import { toast } from "sonner";

interface StripeDonationCardProps {
  campaign: any;
}

function formatKES(amount: bigint | number): string {
  const n = typeof amount === "bigint" ? Number(amount) : Number(amount);
  return `KES ${Number.isFinite(n) ? n.toLocaleString("en-KE") : "0"}`;
}

export function StripeDonationCard({ campaign }: StripeDonationCardProps) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const link: string = campaign?.stripePaymentLink ?? "";
  const raisedKES = Number(campaign?.raisedKES ?? 0n);
  const goalKES = Number(campaign?.goalKES ?? 0n);
  const pct =
    goalKES > 0 ? Math.min(100, Math.round((raisedKES / goalKES) * 100)) : 0;
  const needsConfig = link.startsWith("/crowdfund/") || !link;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success(t("crowdfund.stripe.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">
          {t("crowdfund.stripe.donationLink")}
        </p>
        <div className="flex items-center gap-2">
          <code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
            {link || "—"}
          </code>
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            disabled={!link}
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span className="ml-1">
              {copied
                ? t("crowdfund.stripe.copied")
                : t("crowdfund.stripe.copyLink")}
            </span>
          </Button>
          {link && !needsConfig && (
            <a href={link} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>

      {needsConfig && (
        <p className="text-xs text-amber-700 dark:text-amber-300 border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 rounded p-2">
          {t("crowdfund.stripe.configureNotice")}
        </p>
      )}

      <div className="space-y-2">
        <div className="flex justify-between text-xs">
          <span>
            {t("crowdfund.stripe.raised")}: {formatKES(raisedKES)}
          </span>
          <span>
            {t("crowdfund.stripe.goal")}: {formatKES(goalKES)}
          </span>
        </div>
        <div className="crowdfund-progress-bar h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="crowdfund-progress-bar-fill h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
            role="progressbar"
            tabIndex={0}
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>
    </div>
  );
}
