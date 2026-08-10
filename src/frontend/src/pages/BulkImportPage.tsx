import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { Upload } from "lucide-react";

export default function BulkImportPage() {
  const t = useT();

  return (
    <div className="bg-background min-h-screen" data-ocid="bulk.import.page">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Upload className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.admin.facilityImport") ?? "Bulk Facility Import"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <p className="text-muted-foreground text-sm">
              Upload a CSV or Excel file of facilities for bulk accreditation
              import. Per-row validation feedback and a progress bar will appear
              here.
            </p>
            <Button
              type="button"
              variant="outline"
              className="border-primary text-primary"
              data-ocid="bulk.import.upload.button"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Choose file
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
