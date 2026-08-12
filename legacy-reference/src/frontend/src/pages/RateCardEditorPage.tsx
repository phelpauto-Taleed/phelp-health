/**
 * RateCardEditorPage — where ambulance drivers/owners set their evacuation
 * pricing. Drivers set a base fare, a per-kilometer rate, and optional
 * surcharges (night, emergency, waiting). The page lists existing rate cards
 * and lets the driver create a new one or update an existing one.
 *
 * Red-and-white Clinical Crimson theme: red primary actions, white card
 * surfaces, red-accent header. Surcharges are modeled as additional line-item
 * descriptions on the rate card (the backend RateCard stores base + per-km;
 * surcharges are captured in the description field as a structured note so the
 * bill generator can apply them).
 */
import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useRateCards, useUpsertRateCard } from "@/hooks/use-billing";
import type { RateCard, RateCardInput } from "@/types/new-features";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Moon,
  Plus,
  Receipt,
  Siren,
  Timer,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/** Surcharge toggles captured alongside the base + per-km rates. */
interface SurchargeState {
  night: boolean;
  emergency: boolean;
  waiting: boolean;
}

const EMPTY_FORM: FormState = {
  code: "",
  description: "",
  baseRateKES: "",
  perKmRateKES: "",
  active: true,
  surcharges: { night: false, emergency: false, waiting: false },
};

interface FormState {
  code: string;
  description: string;
  baseRateKES: string;
  perKmRateKES: string;
  active: boolean;
  surcharges: SurchargeState;
}

/** Build the description string from the base description + active surcharges. */
function buildDescription(base: string, surcharges: SurchargeState): string {
  const parts: string[] = [];
  if (base.trim()) parts.push(base.trim());
  if (surcharges.night) parts.push("Night surcharge applies");
  if (surcharges.emergency) parts.push("Emergency surcharge applies");
  if (surcharges.waiting) parts.push("Waiting-time surcharge applies");
  return parts.join(" · ");
}

export function RateCardEditorPage() {
  const { data: rateCards, isLoading } = useRateCards();
  const upsert = useUpsertRateCard();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<bigint | null>(null);

  // When a rate card is selected for editing, hydrate the form from it.
  useEffect(() => {
    if (editingId === null) return;
    const card = (rateCards ?? []).find((c) => c.id === editingId);
    if (!card) return;
    setForm({
      code: card.code,
      description: card.description,
      baseRateKES: card.baseRateKES.toString(),
      perKmRateKES: card.perKmRateKES.toString(),
      active: card.active,
      surcharges: {
        night: card.description.includes("Night surcharge"),
        emergency: card.description.includes("Emergency surcharge"),
        waiting: card.description.includes("Waiting-time surcharge"),
      },
    });
  }, [editingId, rateCards]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const baseRate = BigInt(Math.round(Number(form.baseRateKES || "0")));
    const perKm = BigInt(Math.round(Number(form.perKmRateKES || "0")));
    if (baseRate <= 0n) {
      toast.error("Base fare must be greater than zero");
      return;
    }
    if (perKm <= 0n) {
      toast.error("Per-kilometer rate must be greater than zero");
      return;
    }
    if (!form.code.trim()) {
      toast.error("Rate card code is required");
      return;
    }
    const input: RateCardInput = {
      code: form.code.trim().toUpperCase(),
      description: buildDescription(form.description, form.surcharges),
      baseRateKES: baseRate,
      perKmRateKES: perKm,
      active: form.active,
    };
    upsert.mutate(input, {
      onSuccess: (card: RateCard) => {
        toast.success(`Rate card ${card.code} saved`);
        setForm(EMPTY_FORM);
        setEditingId(null);
      },
      onError: (err: Error) =>
        toast.error(`Could not save rate card: ${err.message}`),
    });
  };

  const startEdit = (card: RateCard) => {
    setEditingId(card.id);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Wallet className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Rate Card Editor
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Set your base fare, per-kilometer rate, and optional surcharges
              for emergency evacuations.
            </p>
          </div>
        </div>
      </motion.header>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Editor form — left column (wider) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-3"
          data-ocid="rate_card.editor.section"
        >
          <Card className="border-primary/20 shadow-crimson">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="text-primary size-5" />
                {editingId !== null ? "Update rate card" : "New rate card"}
              </CardTitle>
              <CardDescription>
                {editingId !== null
                  ? "Edit the selected rate card and save your changes."
                  : "Define the pricing for your ambulance evacuations."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Rate card code" htmlFor="rc-code">
                    <Input
                      id="rc-code"
                      value={form.code}
                      onChange={(e) =>
                        setForm({ ...form, code: e.target.value })
                      }
                      placeholder="e.g. STANDARD"
                      data-ocid="rate_card.code.input"
                    />
                  </Field>
                  <Field label="Description" htmlFor="rc-desc">
                    <Input
                      id="rc-desc"
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="e.g. Standard urban evacuation"
                      data-ocid="rate_card.description.input"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Base fare (KES)" htmlFor="rc-base">
                    <Input
                      id="rc-base"
                      type="number"
                      min={0}
                      value={form.baseRateKES}
                      onChange={(e) =>
                        setForm({ ...form, baseRateKES: e.target.value })
                      }
                      placeholder="2500"
                      data-ocid="rate_card.base_fare.input"
                    />
                  </Field>
                  <Field label="Per-kilometer rate (KES)" htmlFor="rc-perkm">
                    <Input
                      id="rc-perkm"
                      type="number"
                      min={0}
                      step={0.5}
                      value={form.perKmRateKES}
                      onChange={(e) =>
                        setForm({ ...form, perKmRateKES: e.target.value })
                      }
                      placeholder="120"
                      data-ocid="rate_card.per_km.input"
                    />
                  </Field>
                </div>

                {/* Surcharges — optional toggles */}
                <div>
                  <p className="text-foreground mb-2 text-sm font-medium">
                    Optional surcharges
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <SurchargeToggle
                      icon={<Moon className="size-4" />}
                      label="Night"
                      description="22:00–06:00"
                      checked={form.surcharges.night}
                      onToggle={(v) =>
                        setForm({
                          ...form,
                          surcharges: { ...form.surcharges, night: v },
                        })
                      }
                      marker="rate_card.surcharge.night.switch"
                    />
                    <SurchargeToggle
                      icon={<Siren className="size-4" />}
                      label="Emergency"
                      description="Critical dispatch"
                      checked={form.surcharges.emergency}
                      onToggle={(v) =>
                        setForm({
                          ...form,
                          surcharges: { ...form.surcharges, emergency: v },
                        })
                      }
                      marker="rate_card.surcharge.emergency.switch"
                    />
                    <SurchargeToggle
                      icon={<Timer className="size-4" />}
                      label="Waiting"
                      description="Per-hour idle"
                      checked={form.surcharges.waiting}
                      onToggle={(v) =>
                        setForm({
                          ...form,
                          surcharges: { ...form.surcharges, waiting: v },
                        })
                      }
                      marker="rate_card.surcharge.waiting.switch"
                    />
                  </div>
                </div>

                {/* Active toggle */}
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-3">
                  <div>
                    <p className="text-foreground text-sm font-medium">
                      Active rate card
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Inactive cards are kept for history but not used for new
                      bills.
                    </p>
                  </div>
                  <Switch
                    checked={form.active}
                    onCheckedChange={(v) => setForm({ ...form, active: v })}
                    data-ocid="rate_card.active.switch"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <Button
                    type="submit"
                    disabled={upsert.isPending}
                    data-ocid="rate_card.save_button"
                  >
                    {upsert.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" />
                        {editingId !== null
                          ? "Update rate card"
                          : "Save rate card"}
                      </>
                    )}
                  </Button>
                  {editingId !== null && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelEdit}
                      data-ocid="rate_card.cancel_button"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.section>

        {/* Existing rate cards — right column */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="lg:col-span-2"
          data-ocid="rate_card.list.section"
        >
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            Existing rate cards
          </h2>
          {isLoading ? (
            <div
              className="flex items-center justify-center py-12"
              data-ocid="rate_card.loading_state"
            >
              <Loader2 className="text-primary size-6 animate-spin" />
            </div>
          ) : (rateCards ?? []).length === 0 ? (
            <Card data-ocid="rate_card.empty_state">
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <Plus className="size-6" />
                </div>
                <p className="text-foreground font-medium">No rate cards yet</p>
                <p className="text-muted-foreground text-sm max-w-xs">
                  Create your first rate card using the form on the left to
                  start billing for evacuations.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {(rateCards ?? []).map((card, i) => (
                <RateCardRow
                  key={card.id.toString()}
                  card={card}
                  index={i}
                  isEditing={editingId === card.id}
                  onEdit={() => startEdit(card)}
                />
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </Label>
      {children}
    </div>
  );
}

function SurchargeToggle({
  icon,
  label,
  description,
  checked,
  onToggle,
  marker,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: (v: boolean) => void;
  marker: string;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition-smooth ${
        checked ? "border-primary/40 bg-primary/5" : "border-border bg-card"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex size-8 items-center justify-center rounded-md ${
            checked
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {icon}
        </span>
        <div>
          <p className="text-foreground text-sm font-medium">{label}</p>
          <p className="text-muted-foreground text-xs">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onToggle} data-ocid={marker} />
    </div>
  );
}

function RateCardRow({
  card,
  index,
  isEditing,
  onEdit,
}: {
  card: RateCard;
  index: number;
  isEditing: boolean;
  onEdit: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
    >
      <Card
        className={`transition-smooth ${
          isEditing
            ? "border-primary/50 shadow-crimson"
            : "border-border/60 hover:border-primary/30"
        }`}
        data-ocid={`rate_card.item.${index + 1}`}
      >
        <CardContent className="flex flex-col gap-3 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-foreground">
                  {card.code}
                </span>
                {card.active ? (
                  <span className="bg-success/10 text-success rounded-full px-2 py-0.5 text-xs font-medium">
                    Active
                  </span>
                ) : (
                  <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                    Inactive
                  </span>
                )}
              </div>
              <p className="text-muted-foreground mt-1 text-xs line-clamp-2">
                {card.description}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Base</p>
                <p className="text-foreground font-medium tabular-nums">
                  KES {Number(card.baseRateKES).toLocaleString("en-KE")}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Per km</p>
                <p className="text-foreground font-medium tabular-nums">
                  KES {Number(card.perKmRateKES).toLocaleString("en-KE")}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              data-ocid={`rate_card.edit_button.${index + 1}`}
            >
              Edit
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
