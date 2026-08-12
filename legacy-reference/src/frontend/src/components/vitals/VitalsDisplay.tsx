import type { Vitals } from "@/backend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Thermometer } from "lucide-react";

/**
 * VitalsDisplay — read-only summary of a patient's vitals recorded during a
 * telemedicine consultation. Renders an empty state when no vitals are present.
 *
 * Used by the member telemedicine page, provider telemedicine page, and the
 * provider patient records page.
 */
export function VitalsDisplay({
  vitals,
  marker = "vitals",
  title = "Recorded vitals",
  compact = false,
}: {
  vitals: Vitals | null | undefined;
  marker?: string;
  title?: string;
  compact?: boolean;
}) {
  const hasAny =
    vitals != null &&
    (vitals.temperatureC != null ||
      vitals.heartRateBpm != null ||
      vitals.heightCm != null ||
      vitals.weightKg != null ||
      vitals.systolicMmHg != null ||
      vitals.diastolicMmHg != null);

  if (!hasAny) {
    return (
      <div
        className="text-muted-foreground flex flex-col items-center gap-2 py-6 text-center text-sm"
        data-ocid={`${marker}.empty_state`}
      >
        <Thermometer className="size-7 opacity-40" />
        No vitals recorded yet.
      </div>
    );
  }

  const rows: { label: string; value: string; unit: string }[] = [];
  if (vitals?.temperatureC != null)
    rows.push({
      label: "Temperature",
      value: vitals.temperatureC.toFixed(1),
      unit: "°C",
    });
  if (vitals?.heartRateBpm != null)
    rows.push({
      label: "Heart rate",
      value: vitals.heartRateBpm.toString(),
      unit: "bpm",
    });
  if (vitals?.heightCm != null)
    rows.push({
      label: "Height",
      value: vitals.heightCm.toFixed(1),
      unit: "cm",
    });
  if (vitals?.weightKg != null)
    rows.push({
      label: "Weight",
      value: vitals.weightKg.toFixed(1),
      unit: "kg",
    });
  if (vitals?.systolicMmHg != null && vitals?.diastolicMmHg != null) {
    rows.push({
      label: "Blood pressure",
      value: `${vitals.systolicMmHg.toString()}/${vitals.diastolicMmHg.toString()}`,
      unit: "mmHg",
    });
  } else {
    if (vitals?.systolicMmHg != null)
      rows.push({
        label: "BP systolic",
        value: vitals.systolicMmHg.toString(),
        unit: "mmHg",
      });
    if (vitals?.diastolicMmHg != null)
      rows.push({
        label: "BP diastolic",
        value: vitals.diastolicMmHg.toString(),
        unit: "mmHg",
      });
  }

  if (compact) {
    return (
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        data-ocid={`${marker}.list`}
      >
        {rows.map((r, i) => (
          <div
            key={r.label}
            data-ocid={`${marker}.item.${i + 1}`}
            className="bg-muted/40 rounded-lg p-3"
          >
            <p className="text-muted-foreground text-xs">{r.label}</p>
            <p className="text-foreground text-sm font-semibold">
              {r.value}{" "}
              <span className="text-muted-foreground text-xs font-normal">
                {r.unit}
              </span>
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <Activity className="size-5" />
          </div>
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          data-ocid={`${marker}.list`}
        >
          {rows.map((r, i) => (
            <div
              key={r.label}
              data-ocid={`${marker}.item.${i + 1}`}
              className="bg-muted/40 rounded-lg p-3"
            >
              <p className="text-muted-foreground text-xs">{r.label}</p>
              <p className="text-foreground text-lg font-semibold">
                {r.value}{" "}
                <span className="text-muted-foreground text-xs font-normal">
                  {r.unit}
                </span>
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
