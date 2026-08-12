import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRequestDeposit } from "@/hooks/use-crowdfund-deficit";
import { useT } from "@/hooks/use-t";
import { DEPOSIT_CATEGORIES } from "@/types/crowdfund-deficit";
// src/frontend/src/components/crowdfund/DepositRequestModal.tsx
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface DepositRequestModalProps {
  hospitalizationId: bigint;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

interface LineItemState {
  description: string;
  estimatedCostKES: string;
}

const EMPTY_ROWS: LineItemState[] = DEPOSIT_CATEGORIES.map(() => ({
  description: "",
  estimatedCostKES: "",
}));

export function DepositRequestModal({
  hospitalizationId,
  open,
  onOpenChange,
}: DepositRequestModalProps) {
  const t = useT();
  const requestDeposit = useRequestDeposit();
  const [rows, setRows] = useState<LineItemState[]>(EMPTY_ROWS);

  const totalKES = useMemo(() => {
    return rows.reduce((sum, r) => {
      const n = Number(r.estimatedCostKES);
      return sum + (Number.isFinite(n) && n > 0 ? n : 0);
    }, 0);
  }, [rows]);

  const updateRow = (idx: number, patch: Partial<LineItemState>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleSubmit = async () => {
    const lineItems = rows
      .map((r, i) => ({
        category: DEPOSIT_CATEGORIES[i].key,
        description: r.description,
        estimatedCostKES: BigInt(Number(r.estimatedCostKES) || 0),
      }))
      .filter((li) => li.estimatedCostKES > 0n);

    if (lineItems.length === 0) {
      toast.error("Please enter at least one line item with a cost.");
      return;
    }

    try {
      await requestDeposit.mutateAsync({
        hospitalizationId: BigInt(hospitalizationId),
        lineItems,
      });
      toast.success(t("crowdfund.depositRequest.submit"));
      onOpenChange(false);
      setRows(EMPTY_ROWS);
    } catch (err) {
      toast.error(String(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("crowdfund.depositRequest.title")}</DialogTitle>
          <DialogDescription>
            {t("crowdfund.depositRequest.button")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {DEPOSIT_CATEGORIES.map((cat, idx) => (
            <div
              key={cat.key}
              className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px] sm:items-end"
            >
              <div className="space-y-1">
                <Label htmlFor={`desc-${cat.key}`}>{t(cat.labelKey)}</Label>
                <Input
                  id={`desc-${cat.key}`}
                  value={rows[idx].description}
                  onChange={(e) =>
                    updateRow(idx, { description: e.target.value })
                  }
                  placeholder={t(cat.labelKey)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`cost-${cat.key}`}>KES</Label>
                <Input
                  id={`cost-${cat.key}`}
                  type="number"
                  min={0}
                  value={rows[idx].estimatedCostKES}
                  onChange={(e) =>
                    updateRow(idx, { estimatedCostKES: e.target.value })
                  }
                  placeholder="0"
                />
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-sm font-medium">
              {t("crowdfund.depositRequest.total")}
            </span>
            <span className="text-lg font-bold">
              KES {totalKES.toLocaleString("en-KE")}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={requestDeposit.isPending}
          >
            {t("crowdfund.depositRequest.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={requestDeposit.isPending}>
            {requestDeposit.isPending
              ? "..."
              : t("crowdfund.depositRequest.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
