// src/frontend/src/components/crowdfund/CrowdfundingBanner.tsx
import { useT } from "@/hooks/use-t";
import { DeficitAlertPanel } from "./DeficitAlertPanel";
import { StartCrowdfundingButton } from "./StartCrowdfundingButton";
import { StripeDonationCard } from "./StripeDonationCard";

interface CrowdfundingBannerProps {
  hospitalizationId: bigint;
  deficit: bigint;
  campaign?: any;
}

export function CrowdfundingBanner({
  hospitalizationId,
  deficit,
  campaign,
}: CrowdfundingBannerProps) {
  const t = useT();
  const hasActiveCampaign = !!campaign && !!campaign.stripePaymentLink;

  return (
    <section className="space-y-4 rounded-lg border bg-card p-4">
      <header className="space-y-1">
        <h3 className="text-base font-semibold">
          {t("crowdfund.banner.title")}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("crowdfund.banner.description")}
        </p>
      </header>

      {deficit > 0n && <DeficitAlertPanel deficit={deficit} />}

      <div className="flex flex-wrap items-center gap-3">
        <StartCrowdfundingButton hospitalizationId={hospitalizationId} />
      </div>

      {hasActiveCampaign && <StripeDonationCard campaign={campaign} />}
    </section>
  );
}
