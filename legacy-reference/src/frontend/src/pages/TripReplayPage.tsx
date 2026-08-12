import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { useParams } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

export default function TripReplayPage() {
  const t = useT();
  const { id } = useParams({ strict: false }) as { id?: string };

  return (
    <div className="bg-background min-h-screen" data-ocid="trip.replay.page">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <MapPin className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.staff.ambulances.link") ?? "Trip Replay"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <p className="text-muted-foreground text-sm">
              Trip ID:{" "}
              <span className="font-mono text-foreground">{id ?? "—"}</span>
            </p>
            <div className="bg-muted border-border text-muted-foreground flex min-h-64 items-center justify-center rounded-md border text-sm">
              Trip map, timeline scrubber, and playback controls will appear
              here.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
