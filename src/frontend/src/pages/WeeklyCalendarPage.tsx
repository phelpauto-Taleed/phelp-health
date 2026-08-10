import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { Calendar } from "lucide-react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function WeeklyCalendarPage() {
  const t = useT();

  return (
    <div
      className="bg-background min-h-screen"
      data-ocid="weekly.calendar.page"
    >
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Calendar className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.admin.marketingCalendar") ?? "Weekly Calendar"}
            </CardTitle>
          </CardHeader>
          <CardContent className="py-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="bg-muted border-border text-muted-foreground min-h-24 rounded-md border p-3 text-xs"
                  data-ocid={`weekly.calendar.day.${day.toLowerCase()}`}
                >
                  <div className="text-foreground font-medium">{day}</div>
                  <div className="mt-2">—</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
