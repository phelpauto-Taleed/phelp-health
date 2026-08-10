import type { Vitals } from "@/backend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Activity, Loader2, Thermometer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * VitalsForm — shared form for entering patient vitals during a telemedicine
 * consultation. All fields are optional. Saves via the backend
 * `updateCallVitals(callId, vitals)` endpoint and invalidates the call query so
 * the paired VitalsDisplay refreshes.
 *
 * Used by both the member and provider telemedicine pages.
 */
export function VitalsForm({
  callId,
  initial,
  marker = "vitals",
}: {
  callId: bigint;
  initial?: Vitals;
  marker?: string;
}) {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const [temperatureC, setTemperatureC] = useState(
    initial?.temperatureC?.toString() ?? "",
  );
  const [heartRateBpm, setHeartRateBpm] = useState(
    initial?.heartRateBpm?.toString() ?? "",
  );
  const [heightCm, setHeightCm] = useState(initial?.heightCm?.toString() ?? "");
  const [weightKg, setWeightKg] = useState(initial?.weightKg?.toString() ?? "");
  const [systolicMmHg, setSystolicMmHg] = useState(
    initial?.systolicMmHg?.toString() ?? "",
  );
  const [diastolicMmHg, setDiastolicMmHg] = useState(
    initial?.diastolicMmHg?.toString() ?? "",
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const vitals: Vitals = {
        temperatureC: temperatureC ? Number(temperatureC) : undefined,
        heartRateBpm: heartRateBpm ? BigInt(heartRateBpm) : undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        weightKg: weightKg ? Number(weightKg) : undefined,
        systolicMmHg: systolicMmHg ? Number(systolicMmHg) : undefined,
        diastolicMmHg: diastolicMmHg ? Number(diastolicMmHg) : undefined,
      };
      const res = await actor.updateCallVitals(callId, vitals);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Vitals saved");
      void queryClient.invalidateQueries({
        queryKey: ["telemedicine-call", callId.toString()],
      });
    },
    onError: (e) => toast.error(`Failed to save vitals: ${e.message}`),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <VitalsField
          label="Temperature"
          unit="°C"
          value={temperatureC}
          onChange={setTemperatureC}
          marker={`${marker}.temperature.input`}
          placeholder="36.7"
          step="0.1"
        />
        <VitalsField
          label="Heart rate"
          unit="bpm"
          value={heartRateBpm}
          onChange={setHeartRateBpm}
          marker={`${marker}.heart_rate.input`}
          placeholder="72"
          step="1"
        />
        <VitalsField
          label="Height"
          unit="cm"
          value={heightCm}
          onChange={setHeightCm}
          marker={`${marker}.height.input`}
          placeholder="170"
          step="0.1"
        />
        <VitalsField
          label="Weight"
          unit="kg"
          value={weightKg}
          onChange={setWeightKg}
          marker={`${marker}.weight.input`}
          placeholder="65"
          step="0.1"
        />
        <VitalsField
          label="Blood pressure (systolic)"
          unit="mmHg"
          value={systolicMmHg}
          onChange={setSystolicMmHg}
          marker={`${marker}.systolic.input`}
          placeholder="120"
          step="1"
        />
        <VitalsField
          label="Blood pressure (diastolic)"
          unit="mmHg"
          value={diastolicMmHg}
          onChange={setDiastolicMmHg}
          marker={`${marker}.diastolic.input`}
          placeholder="80"
          step="1"
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-xs">
          All fields are optional — enter what you have.
        </p>
        <Button
          type="submit"
          disabled={save.isPending}
          className="shadow-crimson w-fit"
          data-ocid={`${marker}.save_button`}
        >
          {save.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Activity className="size-4" />
          )}
          Save vitals
        </Button>
      </div>
    </form>
  );
}

function VitalsField({
  label,
  unit,
  value,
  onChange,
  marker,
  placeholder,
  step,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
  placeholder: string;
  step: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 flex items-center justify-between text-sm font-medium">
        <span>{label}</span>
        <span className="text-muted-foreground text-xs font-normal">
          {unit}
        </span>
      </Label>
      <Input
        type="number"
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-ocid={marker}
      />
    </div>
  );
}

/** Re-export icon for page headers that pair the form with a display. */
export const VitalsIcon = Thermometer;
