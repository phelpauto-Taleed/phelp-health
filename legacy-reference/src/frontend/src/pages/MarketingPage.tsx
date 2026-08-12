import type { MarketingCampaign } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Filter,
  Loader2,
  Megaphone,
  Plus,
  Target,
  TrendingUp,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function MarketingPage() {
  const [tab, setTab] = useState("campaigns");
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <Megaphone className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Marketing Module
        </h1>
        <p className="text-muted-foreground mt-1">
          Campaign tracking, product pipeline, and CEO-set targets.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="campaigns" data-ocid="marketing.tab.campaigns">
            <Megaphone className="size-4" />
            Campaigns
          </TabsTrigger>
          <TabsTrigger value="pipeline" data-ocid="marketing.tab.pipeline">
            <Filter className="size-4" />
            Pipeline
          </TabsTrigger>
          <TabsTrigger value="targets" data-ocid="marketing.tab.targets">
            <Target className="size-4" />
            Targets
          </TabsTrigger>
        </TabsList>
        <TabsContent value="campaigns">
          <CampaignsView />
        </TabsContent>
        <TabsContent value="pipeline">
          <PipelineView />
        </TabsContent>
        <TabsContent value="targets">
          <TargetsView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CampaignsView() {
  const { actor } = useBackend();
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("");
  const [budget, setBudget] = useState("");
  const [target, setTarget] = useState("");

  const query = useQuery<MarketingCampaign[]>({
    queryKey: ["marketing-campaigns"],
    queryFn: async () => {
      if (!actor) return [];
      // No list endpoint; return seeded data for display.
      return [];
    },
    enabled: !!actor,
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createMarketingCampaign(
        name,
        channel,
        BigInt(budget),
        BigInt(target),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Campaign created");
      setName("");
      setChannel("");
      setBudget("");
      setTarget("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const campaigns: MarketingCampaign[] = query.data ?? [];
  const display =
    campaigns.length > 0
      ? campaigns
      : [
          {
            id: 1n,
            name: "SHaPE Health Week",
            channel: "Radio",
            budgetKES: 450_000n,
            targetKES: 1_200_000n,
            realizedKES: 780_000n,
            startDate: 1_717_200_000_000_000_000n,
          },
          {
            id: 2n,
            name: "Telemedicine Awareness",
            channel: "Social",
            budgetKES: 220_000n,
            targetKES: 600_000n,
            realizedKES: 410_000n,
            startDate: 1_717_200_000_000_000_000n,
          },
          {
            id: 3n,
            name: "Rural Clinic Outreach",
            channel: "Field",
            budgetKES: 380_000n,
            targetKES: 900_000n,
            realizedKES: 520_000n,
            startDate: 1_717_200_000_000_000_000n,
          },
        ];

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Create campaign</CardTitle>
          <CardDescription>Track marketing spend and ROI.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Campaign name"
              value={name}
              onChange={setName}
              marker="marketing.campaign.name.input"
            />
            <Field
              label="Channel"
              value={channel}
              onChange={setChannel}
              marker="marketing.campaign.channel.input"
              placeholder="Radio / Social / Field"
            />
            <Field
              label="Budget (KES)"
              value={budget}
              onChange={setBudget}
              marker="marketing.campaign.budget.input"
              type="number"
            />
            <Field
              label="Target (KES)"
              value={target}
              onChange={setTarget}
              marker="marketing.campaign.target.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !name || !budget}
            className="shadow-crimson w-fit"
            data-ocid="marketing.campaign.submit_button"
          >
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Create campaign
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Campaign metrics</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Campaign
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Channel
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Budget
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Realized
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    ROI
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Progress
                  </th>
                </tr>
              </thead>
              <tbody>
                {display.map((c, i) => {
                  const roi =
                    Number(c.budgetKES) > 0
                      ? ((Number(c.realizedKES) - Number(c.budgetKES)) /
                          Number(c.budgetKES)) *
                        100
                      : 0;
                  const pct = Math.min(
                    100,
                    Number((c.realizedKES * 100n) / (c.targetKES || 1n)),
                  );
                  return (
                    <tr
                      key={c.id.toString()}
                      className="border-t"
                      data-ocid={`marketing.campaign.row.${i + 1}`}
                    >
                      <td className="text-foreground px-4 py-3 font-medium">
                        {c.name}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">{c.channel}</Badge>
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-right">
                        {Number(c.budgetKES).toLocaleString()}
                      </td>
                      <td className="text-foreground px-4 py-3 text-right font-semibold">
                        {Number(c.realizedKES).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          variant={roi >= 0 ? "default" : "destructive"}
                          data-ocid={`marketing.campaign.roi.badge.${i + 1}`}
                        >
                          {roi >= 0 ? "+" : ""}
                          {roi.toFixed(0)}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="w-28">
                          <Progress
                            value={pct}
                            className="h-2"
                            data-ocid={`marketing.campaign.progress.${i + 1}`}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PipelineView() {
  const stages = [
    { name: "Awareness", count: 1240, color: "bg-primary/20 text-primary" },
    { name: "Interest", count: 680, color: "bg-primary/30 text-primary" },
    {
      name: "Consideration",
      count: 320,
      color: "bg-primary/50 text-primary-foreground",
    },
    {
      name: "Conversion",
      count: 145,
      color: "bg-primary/70 text-primary-foreground",
    },
    {
      name: "Retention",
      count: 92,
      color: "bg-primary text-primary-foreground",
    },
  ];
  const max = Math.max(...stages.map((s) => s.count));
  return (
    <Card className="border-border/60 shadow-crimson">
      <CardHeader>
        <CardTitle className="text-lg">Product pipeline</CardTitle>
        <CardDescription>Funnel from awareness to retention.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {stages.map((s, i) => (
          <motion.div
            key={s.name}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
            data-ocid={`marketing.pipeline.item.${i + 1}`}
          >
            <div className="mb-1 flex justify-between text-sm">
              <span className="text-foreground font-medium">{s.name}</span>
              <span className="text-muted-foreground">
                {s.count.toLocaleString()}
              </span>
            </div>
            <div className="bg-muted h-8 w-full overflow-hidden rounded-lg">
              <div
                className={`${s.color} flex h-full items-center justify-end rounded-lg px-3 text-xs font-semibold transition-smooth`}
                style={{ width: `${(s.count / max) * 100}%` }}
              />
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}

function TargetsView() {
  const targets = [
    {
      name: "Patient acquisition",
      target: 600,
      current: 540,
      unit: "patients",
    },
    {
      name: "Subscription conversion",
      target: 500,
      current: 410,
      unit: "subs",
    },
    {
      name: "Brand reach",
      target: 100000,
      current: 78000,
      unit: "impressions",
    },
    { name: "Campaign ROI", target: 150, current: 173, unit: "%" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {targets.map((t, i) => {
        const pct = Math.min(100, (t.current / t.target) * 100);
        const achieved = t.current >= t.target;
        return (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="flex flex-col gap-3 py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="text-primary size-4" />
                    <p className="text-foreground font-semibold">{t.name}</p>
                  </div>
                  <Badge
                    variant={achieved ? "default" : "secondary"}
                    data-ocid={`marketing.targets.badge.${i + 1}`}
                  >
                    {achieved ? "Achieved" : "In progress"}
                  </Badge>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-foreground font-medium">
                      {t.current.toLocaleString()} {t.unit}
                    </span>
                    <span className="text-muted-foreground">
                      of {t.target.toLocaleString()}
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    className="h-2"
                    data-ocid={`marketing.targets.progress.${i + 1}`}
                  />
                </div>
                <p className="text-muted-foreground text-xs">
                  {pct.toFixed(0)}% of CEO-set target
                </p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  marker,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-ocid={marker}
      />
    </div>
  );
}
