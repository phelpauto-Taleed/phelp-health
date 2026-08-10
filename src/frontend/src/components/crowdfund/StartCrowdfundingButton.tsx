import { Button } from "@/components/ui/button";
import { useCreateCampaignFromDeficit } from "@/hooks/use-crowdfund-deficit";
import { useT } from "@/hooks/use-t";
// src/frontend/src/components/crowdfund/StartCrowdfundingButton.tsx
import { useState } from "react";
import { toast } from "sonner";

interface StartCrowdfundingButtonProps {
  hospitalizationId: bigint;
  onCreated?: (c: any) => void;
}

export function StartCrowdfundingButton({
  hospitalizationId,
  onCreated,
}: StartCrowdfundingButtonProps) {
  const t = useT();
  const [submitting, setSubmitting] = useState(false);
  const mutate = useCreateCampaignFromDeficit();

  const handleClick = async () => {
    setSubmitting(true);
    try {
      const result = await mutate.mutateAsync(BigInt(hospitalizationId));
      toast.success(t("crowdfund.startCampaign.success"));
      onCreated?.(result);
    } catch (err) {
      toast.error(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={handleClick}
      disabled={submitting || mutate.isPending}
      className="bg-crowdfund-cta"
    >
      {submitting || mutate.isPending
        ? t("crowdfund.startCampaign.loading")
        : t("crowdfund.startCampaign.button")}
    </Button>
  );
}
