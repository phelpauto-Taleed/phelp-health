import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRecordSystemHealthRepair } from "@/hooks/use-system-health";
import { useT } from "@/hooks/use-t";
import { RotateCcw } from "lucide-react";

/**
 * RollbackControl — Super Admin control to rollback to a prior stable build
 * checkpoint. The action is gated behind a confirmation dialog and, on
 * confirm, records a `denied` outcome with a "rollback" description into the
 * V148 auditLog via useRecordSystemHealthRepair().
 *
 * No new stable types are introduced — the rollback is recorded as a repair
 * audit entry, mirroring the existing audit-log pattern.
 */
export function RollbackControl() {
  const t = useT();
  const recordRepair = useRecordSystemHealthRepair();
  const [open, setOpen] = useState(false);

  const handleConfirm = () => {
    recordRepair.mutate({
      outcome: "denied",
      repairDescription:
        "system-health: rollback to prior stable build checkpoint",
    });
    setOpen(false);
  };

  return (
    <Card
      data-ocid="system-health.rollback.card"
      className="border-border bg-card shadow-subtle"
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-foreground">
          <RotateCcw className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("systemHealth.rollback.title")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              data-ocid="system-health.rollback.open_button"
              variant="outline"
              disabled={recordRepair.isPending}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("systemHealth.rollback.title")}
            </Button>
          </DialogTrigger>
          <DialogContent
            data-ocid="system-health.rollback.confirm_dialog"
            className="max-w-md bg-card"
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-display text-foreground">
                <RotateCcw
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                {t("systemHealth.rollback.title")}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                {t("systemHealth.rollback.confirm")}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                data-ocid="system-health.rollback.cancel_button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={recordRepair.isPending}
              >
                {t("systemHealth.rollback.cancel")}
              </Button>
              <Button
                data-ocid="system-health.rollback.confirm_button"
                variant="destructive"
                onClick={handleConfirm}
                disabled={recordRepair.isPending}
              >
                {t("systemHealth.rollback.confirmBtn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

export default RollbackControl;
