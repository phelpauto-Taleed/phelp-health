import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdatePrivateInsuranceCover } from "@/hooks/use-crowdfund-deficit";
import { useT } from "@/hooks/use-t";
// src/frontend/src/components/crowdfund/PrivateInsuranceInput.tsx
import { useState } from "react";
import { toast } from "sonner";

interface PrivateInsuranceInputProps {
  hospitalizationId: bigint;
  currentAmount: bigint;
  onUpdated?: (h: any) => void;
}

export function PrivateInsuranceInput({
  hospitalizationId,
  currentAmount,
  onUpdated,
}: PrivateInsuranceInputProps) {
  const t = useT();
  const update = useUpdatePrivateInsuranceCover();
  const [value, setValue] = useState<string>(
    currentAmount ? Number(currentAmount).toString() : "",
  );

  const handleSave = async () => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) {
      toast.error("Enter a valid amount");
      return;
    }
    try {
      const result = await update.mutateAsync({
        hospitalizationId: BigInt(hospitalizationId),
        approvedAmountKES: BigInt(Math.floor(n)),
      });
      toast.success(t("crowdfund.privateInsurance.save"));
      onUpdated?.(result);
    } catch (err) {
      toast.error(String(err));
    }
  };

  return (
    <div className="bg-crowdfund-insurance-input rounded-lg border p-4 space-y-3">
      <Label htmlFor="private-insurance-amount">
        {t("crowdfund.privateInsurance.label")}
      </Label>
      <div className="flex gap-2">
        <Input
          id="private-insurance-amount"
          type="number"
          min={0}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="0"
        />
        <Button onClick={handleSave} disabled={update.isPending}>
          {update.isPending ? "..." : t("crowdfund.privateInsurance.save")}
        </Button>
      </div>
    </div>
  );
}
