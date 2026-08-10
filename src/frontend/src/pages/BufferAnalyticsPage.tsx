import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { BarChart3 } from "lucide-react";

const METRICS = [
  { label: "Impressions", value: "—" },
  { label: "Clicks", value: "—" },
  { label: "Engagement", value: "—" },
  { label: "Posts", value: "—" },
];

export default function BufferAnalyticsPage() {
  const t = useT();

  return (
    <div
      className="bg-background min-h-screen"
      data-ocid="buffer.analytics.page"
    >
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <BarChart3 className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.admin.analytics") ?? "Analytics"}
            </CardTitle>
          </CardHeader>
          <CardContent className="py-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {METRICS.map((m) => (
                <div
                  key={m.label}
                  className="bg-card border-border rounded-md border p-4"
                  data-ocid={`buffer.analytics.card.${m.label.toLowerCase()}`}
                >
                  <div className="text-muted-foreground text-xs">{m.label}</div>
                  <div className="font-mono text-foreground mt-1 text-2xl">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
