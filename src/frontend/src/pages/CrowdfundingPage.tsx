import {
  CampaignStatus,
  type Contribution,
  type CrowdfundingCampaign,
  type Hospitalization,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { StripeDonationCard } from "@/components/crowdfund/StripeDonationCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBackend } from "@/hooks/use-backend";
import { useCreateCampaignFromDeficit } from "@/hooks/use-crowdfund-deficit";
import { errorToString } from "@/lib/error";
import { useAuth } from "@/stores/auth-store";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CreditCard,
  HeartHandshake,
  Loader2,
  Plus,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function CrowdfundingPage() {
  const { actor } = useBackend();
  const { user } = useAuth();
  const patientId = user?.patientId;

  const campaignsQuery = useQuery<CrowdfundingCampaign[]>({
    queryKey: ["public-campaigns"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPublicCampaigns();
    },
    enabled: !!actor,
  });

  const hospitalizationsQuery = useQuery<Hospitalization[]>({
    queryKey: ["hospitalizations-patient", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listHospitalizationsForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  // Hospitalizations where the patient owes an SHA-excess balance —
  // eligible to launch a new crowdfunding campaign.
  const eligibleHospitalizations = (hospitalizationsQuery.data ?? []).filter(
    (h) => h.patientOwesKES > 0n,
  );

  const [createOpen, setCreateOpen] = useState(false);

  if (campaignsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }

  const campaigns = campaignsQuery.data ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 flex items-start justify-between gap-4"
      >
        <div>
          <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
            <HeartHandshake className="size-6" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Crowdfunding
          </h1>
          <p className="text-muted-foreground mt-1">
            Support patients with SHA-excess bills, or launch a campaign for an
            active hospitalization.
          </p>
        </div>
        <CreateCampaignDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          eligibleHospitalizations={eligibleHospitalizations}
          hasPatientProfile={patientId !== undefined}
          hospitalizationsLoading={hospitalizationsQuery.isLoading}
        />
      </motion.header>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent
            className="text-muted-foreground py-12 text-center"
            data-ocid="crowdfunding.empty_state"
          >
            <HeartHandshake className="mx-auto mb-3 size-10 opacity-40" />
            No public campaigns yet. Launch one for an eligible hospitalization.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {campaigns.map((c, i) => (
            <CampaignCard key={c.id.toString()} campaign={c} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Create campaign                                                    */
/* ------------------------------------------------------------------ */

function CreateCampaignDialog({
  open,
  onOpenChange,
  eligibleHospitalizations,
  hasPatientProfile,
  hospitalizationsLoading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  eligibleHospitalizations: Hospitalization[];
  hasPatientProfile: boolean;
  hospitalizationsLoading: boolean;
}) {
  const { actor } = useBackend();
  const [mode, setMode] = useState<"manual" | "deficit">("manual");
  const [hospitalizationId, setHospitalizationId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goalKES, setGoalKES] = useState("");
  const [consent, setConsent] = useState(false);

  const create = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createCrowdfundingCampaign({
        hospitalizationId: BigInt(hospitalizationId),
        title,
        description,
        goalKES: BigInt(goalKES),
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Campaign launched");
      resetForm();
      onOpenChange(false);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const createFromDeficit = useCreateCampaignFromDeficit();
  const createDeficit = useMutation({
    mutationFn: async () => {
      if (!hospitalizationId) throw new Error("Select a hospitalization");
      // createCampaignFromDeficit auto-populates title, description, goalKES,
      // consent, and generates the Stripe payment link on the backend.
      return createFromDeficit.mutateAsync(BigInt(hospitalizationId));
    },
    onSuccess: () => {
      toast.success("Campaign launched from deficit — Stripe link generated");
      resetForm();
      onOpenChange(false);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  function resetForm() {
    setHospitalizationId("");
    setTitle("");
    setDescription("");
    setGoalKES("");
    setConsent(false);
    setMode("manual");
  }

  const isDeficitMode = mode === "deficit";
  const pending = create.isPending || createDeficit.isPending;

  // In deficit mode, only the hospitalization select is required — the
  // backend auto-populates the rest. In manual mode, all fields are required.
  const canSubmit = isDeficitMode
    ? !!hospitalizationId && !pending
    : !!hospitalizationId &&
      !!title.trim() &&
      !!description.trim() &&
      !!goalKES &&
      consent &&
      !pending;

  const selectedDeficit = eligibleHospitalizations.find(
    (h) => h.id.toString() === hospitalizationId,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          className="shadow-crimson"
          data-ocid="crowdfunding.create.open_modal_button"
        >
          <Plus className="size-4" />
          Create campaign
        </Button>
      </DialogTrigger>
      <DialogContent data-ocid="crowdfunding.create.dialog">
        <DialogHeader>
          <DialogTitle>Launch a crowdfunding campaign</DialogTitle>
          <DialogDescription>
            Tie a campaign to a hospitalization where the patient owes an
            SHA-excess balance.
          </DialogDescription>
        </DialogHeader>

        {!hasPatientProfile ? (
          <p
            className="text-muted-foreground py-4 text-sm"
            data-ocid="crowdfunding.create.error_state"
          >
            Complete your patient profile first to launch a campaign.
          </p>
        ) : hospitalizationsLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="text-primary size-5 animate-spin" />
          </div>
        ) : eligibleHospitalizations.length === 0 ? (
          <p
            className="text-muted-foreground py-4 text-sm"
            data-ocid="crowdfunding.create.empty_state"
          >
            No eligible hospitalizations. A campaign can only be launched when a
            patient owes a balance beyond SHA cover.
          </p>
        ) : (
          <div className="flex flex-col gap-4 py-2">
            {/* Mode toggle — manual entry vs auto-populate from deficit */}
            <div
              className="bg-muted/40 flex gap-1 rounded-lg p-1"
              data-ocid="crowdfunding.create.mode.toggle"
            >
              <button
                type="button"
                onClick={() => setMode("manual")}
                data-ocid="crowdfunding.create.mode.manual"
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-smooth ${
                  !isDeficitMode
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Plus className="size-4" />
                Manual entry
              </button>
              <button
                type="button"
                onClick={() => setMode("deficit")}
                data-ocid="crowdfunding.create.mode.deficit"
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-smooth ${
                  isDeficitMode
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sparkles className="size-4" />
                Start from deficit
              </button>
            </div>

            {isDeficitMode && (
              <div
                className="bg-primary/5 border-primary/20 flex items-start gap-2 rounded-lg border p-3"
                data-ocid="crowdfunding.create.deficit.hint"
              >
                <Sparkles className="text-primary mt-0.5 size-4 shrink-0" />
                <p className="text-muted-foreground text-xs">
                  Select an admission with an outstanding balance. The campaign
                  title, description, goal, patient consent, and a Stripe card
                  payment link will be auto-populated from the hospitalization
                  deficit.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label className="text-sm font-medium">Hospitalization</Label>
              <Select
                value={hospitalizationId}
                onValueChange={setHospitalizationId}
              >
                <SelectTrigger data-ocid="crowdfunding.create.hospitalization.select">
                  <SelectValue placeholder="Select an admission" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleHospitalizations.map((h) => (
                    <SelectItem key={h.id.toString()} value={h.id.toString()}>
                      Admission #{h.id.toString()} · owes KES{" "}
                      {Number(h.patientOwesKES).toLocaleString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isDeficitMode && selectedDeficit && (
                <p
                  className="text-foreground text-xs font-medium"
                  data-ocid="crowdfunding.create.deficit.preview"
                >
                  Auto goal: KES{" "}
                  {Number(selectedDeficit.patientOwesKES).toLocaleString()}
                </p>
              )}
            </div>

            {!isDeficitMode && (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-sm font-medium">Campaign title</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Help Wanjiku clear her surgery bill"
                    data-ocid="crowdfunding.create.title.input"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-sm font-medium">Description</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share the patient's story and why support is needed."
                    rows={3}
                    data-ocid="crowdfunding.create.description.textarea"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-sm font-medium">Goal (KES)</Label>
                  <Input
                    type="number"
                    value={goalKES}
                    onChange={(e) => setGoalKES(e.target.value)}
                    placeholder="e.g. 150000"
                    data-ocid="crowdfunding.create.goal.input"
                  />
                </div>
                <label
                  className="flex items-start gap-3 rounded-lg border border-border/60 p-3 cursor-pointer"
                  data-ocid="crowdfunding.create.consent.toggle"
                  htmlFor="crowdfunding-create-consent-switch"
                >
                  <Switch
                    id="crowdfunding-create-consent-switch"
                    checked={consent}
                    onCheckedChange={setConsent}
                    data-ocid="crowdfunding.create.consent.switch"
                  />
                  <span className="text-muted-foreground text-xs leading-relaxed">
                    I confirm the patient (or their guardian) has consented to
                    this public crowdfunding campaign and to sharing their story
                    for fundraising purposes.
                  </span>
                </label>
              </>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-ocid="crowdfunding.create.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={() =>
              isDeficitMode ? createDeficit.mutate() : create.mutate()
            }
            disabled={!canSubmit}
            data-ocid="crowdfunding.create.submit_button"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isDeficitMode ? (
              <Sparkles className="size-4" />
            ) : (
              <HeartHandshake className="size-4" />
            )}
            {isDeficitMode ? "Auto-launch from deficit" : "Launch campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Campaign card with contribute + contribution history               */
/* ------------------------------------------------------------------ */

function CampaignCard({
  campaign: c,
  index,
}: {
  campaign: CrowdfundingCampaign;
  index: number;
}) {
  const { actor } = useBackend();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const contributionsQuery = useQuery<Contribution[]>({
    queryKey: ["contributions", c.id.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listContributionsForCampaign(c.id);
    },
    enabled: !!actor,
  });

  const contribute = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.contributeToCampaign({
        campaignId: c.id,
        amountKES: BigInt(amount),
        message: message.trim() || undefined,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Contribution received — asante sana!");
      setAmount("");
      setMessage("");
      setOpen(false);
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const pct = Math.min(100, Number((c.raisedKES * 100n) / (c.goalKES || 1n)));
  const statusVariant =
    c.status === CampaignStatus.funded
      ? "default"
      : c.status === CampaignStatus.open
        ? "secondary"
        : "outline";
  const isOpen = c.status === CampaignStatus.open;
  const contributions = contributionsQuery.data ?? [];

  // Stripe payment link — shown prominently when present. A fallback
  // "/crowdfund/..." link signals Stripe is not yet configured for live
  // card payments; surface the configure notice in that case.
  const stripeLink: string = c.stripePaymentLink ?? "";
  const hasStripeLink = !!stripeLink;
  const needsStripeConfig =
    !hasStripeLink || stripeLink.startsWith("/crowdfund/");

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="border-border/60 shadow-crimson transition-smooth hover:shadow-crimson-lg">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="truncate text-base">{c.title}</CardTitle>
              <CardDescription className="mt-1 line-clamp-2">
                {c.description}
              </CardDescription>
            </div>
            <Badge
              variant={statusVariant}
              data-ocid={`crowdfunding.badge.${index + 1}`}
            >
              {c.status}
            </Badge>
          </div>
          {hasStripeLink && (
            <div
              className="bg-primary/5 border-primary/20 mt-3 flex items-center gap-2 rounded-md border px-3 py-2"
              data-ocid={`crowdfunding.stripe_link.${index + 1}`}
            >
              <CreditCard className="text-primary size-4 shrink-0" />
              <code className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                {stripeLink}
              </code>
              {!needsStripeConfig && (
                <a
                  href={stripeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:text-primary/80 text-xs font-medium underline-offset-2 hover:underline"
                  data-ocid={`crowdfunding.stripe_link.open.${index + 1}`}
                >
                  Open
                </a>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-foreground font-medium">
                KES {Number(c.raisedKES).toLocaleString()} raised
              </span>
              <span className="text-muted-foreground">
                of {Number(c.goalKES).toLocaleString()}
              </span>
            </div>
            <Progress
              value={pct}
              className="h-2"
              data-ocid={`crowdfunding.progress.${index + 1}`}
            />
            <p className="text-muted-foreground mt-1.5 text-xs">
              Launched{" "}
              {new Date(Number(c.createdAt / 1_000_000n)).toLocaleDateString()}
            </p>
          </div>

          {/* Stripe donation card — copy-to-clipboard + raised-amount
              progress bar. Renders the configure notice when the link is a
              fallback ("/crowdfund/...") or missing. */}
          <StripeDonationCard campaign={c} />

          {needsStripeConfig && (
            <div
              className="border-warning/40 bg-warning/10 flex items-start gap-2 rounded-lg border p-3"
              data-ocid={`crowdfunding.stripe_configure_notice.${index + 1}`}
            >
              <AlertCircle className="text-warning mt-0.5 size-4 shrink-0" />
              <p className="text-warning-foreground text-xs">
                Configure Stripe for live card payments. The current link is a
                placeholder — donors cannot yet pay by card.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setHistoryOpen((v) => !v)}
              data-ocid={`crowdfunding.history.toggle.${index + 1}`}
            >
              <Users className="size-4" />
              {contributions.length} contributor
              {contributions.length === 1 ? "" : "s"}
            </Button>
            {isOpen && (
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    className="shadow-crimson"
                    data-ocid={`crowdfunding.contribute_button.${index + 1}`}
                  >
                    <HeartHandshake className="size-4" />
                    Contribute
                  </Button>
                </DialogTrigger>
                <DialogContent data-ocid={`crowdfunding.dialog.${index + 1}`}>
                  <DialogHeader>
                    <DialogTitle>Contribute to {c.title}</DialogTitle>
                    <DialogDescription>
                      Every shilling counts. Funds go directly to the hospital
                      bill.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex flex-col gap-4 py-2">
                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm font-medium">
                        Amount (KES)
                      </Label>
                      <Input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 500"
                        data-ocid={`crowdfunding.amount.input.${index + 1}`}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label className="text-sm font-medium">
                        Message (optional)
                      </Label>
                      <Textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="A word of encouragement for the patient."
                        rows={2}
                        data-ocid={`crowdfunding.message.textarea.${index + 1}`}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setOpen(false)}
                      data-ocid={`crowdfunding.cancel_button.${index + 1}`}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => contribute.mutate()}
                      disabled={contribute.isPending || !amount}
                      data-ocid={`crowdfunding.confirm_button.${index + 1}`}
                    >
                      {contribute.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : null}
                      Confirm contribution
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {historyOpen && (
            <ContributionHistory
              campaignId={c.id}
              contributions={contributions}
              isLoading={contributionsQuery.isLoading}
              index={index}
            />
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Contribution history                                               */
/* ------------------------------------------------------------------ */

function ContributionHistory({
  contributions,
  isLoading,
  index,
}: {
  campaignId: bigint;
  contributions: Contribution[];
  isLoading: boolean;
  index: number;
}) {
  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center py-4"
        data-ocid={`crowdfunding.history.loading_state.${index + 1}`}
      >
        <Loader2 className="text-primary size-4 animate-spin" />
      </div>
    );
  }
  if (contributions.length === 0) {
    return (
      <div
        className="text-muted-foreground border-border/60 bg-muted/30 rounded-lg px-3 py-4 text-center text-xs"
        data-ocid={`crowdfunding.history.empty_state.${index + 1}`}
      >
        No contributions yet. Be the first to support this campaign.
      </div>
    );
  }
  return (
    <ul
      className="border-border/60 bg-muted/30 flex flex-col gap-2 rounded-lg border p-3"
      data-ocid={`crowdfunding.history.list.${index + 1}`}
    >
      {contributions.map((con, ci) => (
        <li
          key={con.id.toString()}
          className="flex items-start justify-between gap-3"
          data-ocid={`crowdfunding.history.item.${index + 1}.${ci + 1}`}
        >
          <div className="min-w-0">
            <p className="text-foreground text-sm font-medium">
              KES {Number(con.amountKES).toLocaleString()}
            </p>
            {con.message && (
              <p className="text-muted-foreground truncate text-xs italic">
                “{con.message}”
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              {new Date(Number(con.timestamp / 1_000_000n)).toLocaleString()}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* Re-export the close-campaign control for case handlers / admins.
   Kept minimal — the backend exposes closeCrowdfundingCampaign but the
   member-facing crowdfunding page focuses on contributing. */
export function CloseCampaignButton({
  campaignId,
}: {
  campaignId: bigint;
}) {
  const { actor } = useBackend();
  const close = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.closeCrowdfundingCampaign(campaignId);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => toast.success("Campaign closed"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => close.mutate()}
      disabled={close.isPending}
      data-ocid="crowdfunding.close.button"
    >
      {close.isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <XCircle className="size-4" />
      )}
      Close campaign
    </Button>
  );
}
