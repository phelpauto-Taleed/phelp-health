import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { Monitor } from "lucide-react";

export default function SessionManagementPage() {
  const t = useT();

  return (
    <div
      className="bg-background min-h-screen"
      data-ocid="session.management.page"
    >
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Monitor className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.member.sessions") ?? "Active Sessions"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <p className="text-muted-foreground text-sm">
              Active device sessions, last-active timestamps, and revoke
              controls will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
