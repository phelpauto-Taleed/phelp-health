import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { Building2 } from "lucide-react";

export default function BranchManagementPage() {
  const t = useT();

  return (
    <div
      className="bg-background min-h-screen"
      data-ocid="branch.management.page"
    >
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Building2 className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.admin.branchManagement") ?? "Branch Management"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <p className="text-muted-foreground text-sm">
              Hospital branch list with drag-handle reorder, main-branch marker,
              and drop indicator will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
