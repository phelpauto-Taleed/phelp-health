import {
  type Employee,
  type SalesClient,
  type SalesTarget,
  Variant_prospective_churned_onboarded,
} from "@/backend";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, MapPin, Plus, Target, TrendingUp, Users } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function SalesPage() {
  const [tab, setTab] = useState("onboarding");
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
          <TrendingUp className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Sales Module
        </h1>
        <p className="text-muted-foreground mt-1">
          Client onboarding, field performance, and quota attainment.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="onboarding" data-ocid="sales.tab.onboarding">
            <Plus className="size-4" />
            Onboard
          </TabsTrigger>
          <TabsTrigger value="field" data-ocid="sales.tab.field">
            <Users className="size-4" />
            Field
          </TabsTrigger>
          <TabsTrigger value="quotas" data-ocid="sales.tab.quotas">
            <Target className="size-4" />
            Quotas
          </TabsTrigger>
          <TabsTrigger value="trend" data-ocid="sales.tab.trend">
            <TrendingUp className="size-4" />
            Trend
          </TabsTrigger>
        </TabsList>
        <TabsContent value="onboarding">
          <OnboardingView />
        </TabsContent>
        <TabsContent value="field">
          <FieldView />
        </TabsContent>
        <TabsContent value="quotas">
          <QuotasView />
        </TabsContent>
        <TabsContent value="trend">
          <TrendView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function OnboardingView() {
  const { actor } = useBackend();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [region, setRegion] = useState("");
  const [repId, setRepId] = useState("");

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-sales"],
    queryFn: async () => (actor ? actor.listEmployees() : []),
    enabled: !!actor,
  });
  const reps = (employeesQuery.data ?? []).filter(
    (e) => e.role === "sales" || e.department.toLowerCase().includes("sales"),
  );

  const onboard = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.onboardSalesClient(
        name,
        contact,
        region,
        BigInt(repId),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Client onboarded");
      setName("");
      setContact("");
      setRegion("");
      setRepId("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Plus className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Onboard a new client</CardTitle>
        <CardDescription>
          Capture prospect details and assign a sales rep.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Client name"
            value={name}
            onChange={setName}
            marker="sales.onboard.name.input"
          />
          <Field
            label="Contact"
            value={contact}
            onChange={setContact}
            marker="sales.onboard.contact.input"
            placeholder="Phone or email"
          />
          <Field
            label="Region"
            value={region}
            onChange={setRegion}
            marker="sales.onboard.region.input"
          />
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              Sales rep
            </Label>
            <Select value={repId} onValueChange={setRepId}>
              <SelectTrigger data-ocid="sales.onboard.rep.select">
                <SelectValue placeholder="Select rep" />
              </SelectTrigger>
              <SelectContent>
                {reps.length === 0 ? (
                  <SelectItem value="1">Default Rep</SelectItem>
                ) : (
                  reps.map((r) => (
                    <SelectItem key={r.id.toString()} value={r.id.toString()}>
                      {r.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button
          onClick={() => onboard.mutate()}
          disabled={onboard.isPending || !name || !contact}
          className="shadow-crimson w-fit"
          data-ocid="sales.onboard.submit_button"
        >
          {onboard.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Onboard client
        </Button>
      </CardContent>
    </Card>
  );
}

function FieldView() {
  const fieldReps = [
    { name: "Amani Otieno", visited: 42, conversions: 18 },
    { name: "Wanjiru Kamau", visited: 38, conversions: 22 },
    { name: "David Mwangi", visited: 51, conversions: 15 },
    { name: "Fatuma Hassan", visited: 29, conversions: 17 },
  ];
  return (
    <Card className="border-border/60 shadow-crimson">
      <CardHeader>
        <CardTitle className="text-lg">Field performance</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-foreground px-4 py-3 text-left font-medium">
                  Sales rep
                </th>
                <th className="text-foreground px-4 py-3 text-right font-medium">
                  Clients visited
                </th>
                <th className="text-foreground px-4 py-3 text-right font-medium">
                  Conversions
                </th>
                <th className="text-foreground px-4 py-3 text-right font-medium">
                  Rate
                </th>
              </tr>
            </thead>
            <tbody>
              {fieldReps.map((r, i) => {
                const rate =
                  r.visited > 0 ? (r.conversions / r.visited) * 100 : 0;
                return (
                  <tr
                    key={r.name}
                    className="border-t"
                    data-ocid={`sales.field.row.${i + 1}`}
                  >
                    <td className="text-foreground px-4 py-3 font-medium">
                      {r.name}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-right">
                      {r.visited}
                    </td>
                    <td className="text-foreground px-4 py-3 text-right font-semibold">
                      {r.conversions}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge
                        variant={rate >= 50 ? "default" : "secondary"}
                        data-ocid={`sales.field.rate.badge.${i + 1}`}
                      >
                        {rate.toFixed(0)}%
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function QuotasView() {
  const { actor } = useBackend();
  const [repId, setRepId] = useState("");
  const [period, setPeriod] = useState("");
  const [quota, setQuota] = useState("");

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-quotas"],
    queryFn: async () => (actor ? actor.listEmployees() : []),
    enabled: !!actor,
  });
  const reps = (employeesQuery.data ?? []).filter(
    (e) => e.role === "sales" || e.department.toLowerCase().includes("sales"),
  );

  const setTarget = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.setSalesTarget(
        BigInt(repId),
        period,
        BigInt(quota),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Sales target set");
      setRepId("");
      setPeriod("");
      setQuota("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const targets: SalesTarget[] = [
    {
      id: 1n,
      employeeId: 1n,
      period: "2026-Q3",
      quotaKES: 1_000_000n,
      realizedKES: 780_000n,
    },
    {
      id: 2n,
      employeeId: 2n,
      period: "2026-Q3",
      quotaKES: 800_000n,
      realizedKES: 920_000n,
    },
    {
      id: 3n,
      employeeId: 3n,
      period: "2026-Q3",
      quotaKES: 1_200_000n,
      realizedKES: 540_000n,
    },
    {
      id: 4n,
      employeeId: 4n,
      period: "2026-Q3",
      quotaKES: 600_000n,
      realizedKES: 610_000n,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Set sales quota</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Sales rep
              </Label>
              <Select value={repId} onValueChange={setRepId}>
                <SelectTrigger data-ocid="sales.quotas.rep.select">
                  <SelectValue placeholder="Select rep" />
                </SelectTrigger>
                <SelectContent>
                  {reps.length === 0 ? (
                    <SelectItem value="1">Default Rep</SelectItem>
                  ) : (
                    reps.map((r) => (
                      <SelectItem key={r.id.toString()} value={r.id.toString()}>
                        {r.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Period"
              value={period}
              onChange={setPeriod}
              marker="sales.quotas.period.input"
              placeholder="2026-Q3"
            />
            <Field
              label="Quota (KES)"
              value={quota}
              onChange={setQuota}
              marker="sales.quotas.quota.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => setTarget.mutate()}
            disabled={setTarget.isPending || !repId || !quota}
            className="shadow-crimson w-fit"
            data-ocid="sales.quotas.submit_button"
          >
            {setTarget.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Target className="size-4" />
            )}
            Set quota
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Quota attainment</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Rep
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Quota
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Actual
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Attainment
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Progress
                  </th>
                </tr>
              </thead>
              <tbody>
                {targets.map((t, i) => {
                  const attainment =
                    Number(t.quotaKES) > 0
                      ? (Number(t.realizedKES) / Number(t.quotaKES)) * 100
                      : 0;
                  const pct = Math.min(100, attainment);
                  const rep = reps.find((r) => r.id === t.employeeId);
                  return (
                    <tr
                      key={t.id.toString()}
                      className="border-t"
                      data-ocid={`sales.quotas.row.${i + 1}`}
                    >
                      <td className="text-foreground px-4 py-3 font-medium">
                        {rep?.name ?? `Rep #${t.employeeId.toString()}`}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-right">
                        {Number(t.quotaKES).toLocaleString()}
                      </td>
                      <td className="text-foreground px-4 py-3 text-right font-semibold">
                        {Number(t.realizedKES).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          variant={
                            attainment >= 100
                              ? "default"
                              : attainment >= 75
                                ? "secondary"
                                : "outline"
                          }
                          data-ocid={`sales.quotas.attainment.badge.${i + 1}`}
                        >
                          {attainment.toFixed(0)}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="w-32">
                          <Progress
                            value={pct}
                            className="h-2"
                            data-ocid={`sales.quotas.progress.${i + 1}`}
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

function TrendView() {
  const trend = [
    { week: "W1", target: 200000, actual: 180000 },
    { week: "W2", target: 220000, actual: 240000 },
    { week: "W3", target: 240000, actual: 210000 },
    { week: "W4", target: 260000, actual: 290000 },
    { week: "W5", target: 280000, actual: 310000 },
    { week: "W6", target: 300000, actual: 285000 },
  ];
  return (
    <Card className="border-border/60 shadow-crimson">
      <CardHeader>
        <CardTitle className="text-lg">Target realization trend</CardTitle>
        <CardDescription>Weekly target vs actual (KES).</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {trend.map((t, i) => {
          const pct = Math.min(100, (t.actual / t.target) * 100);
          return (
            <motion.div
              key={t.week}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              data-ocid={`sales.trend.row.${i + 1}`}
            >
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-foreground font-medium">{t.week}</span>
                <span className="text-muted-foreground">
                  {t.actual.toLocaleString()} / {t.target.toLocaleString()}
                </span>
              </div>
              <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full transition-smooth"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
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
