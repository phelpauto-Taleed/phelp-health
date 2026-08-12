import type { Case, Employee, Patient, Subscription } from "@/backend";
import { BackButton } from "@/components/BackButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Briefcase,
  Calculator,
  ClipboardList,
  Megaphone,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PATIENT_GROWTH = [
  { month: "Jan", patients: 120 },
  { month: "Feb", patients: 180 },
  { month: "Mar", patients: 240 },
  { month: "Apr", patients: 310 },
  { month: "May", patients: 420 },
  { month: "Jun", patients: 540 },
];

const REVENUE_TREND = [
  { week: "W1", kes: 18200 },
  { week: "W2", kes: 22400 },
  { week: "W3", kes: 19800 },
  { week: "W4", kes: 27300 },
  { week: "W5", kes: 31200 },
  { week: "W6", kes: 28900 },
];

const CASE_DISTRIBUTION = [
  { name: "Open", value: 18, color: "oklch(0.55 0.22 25)" },
  { name: "In progress", value: 12, color: "oklch(0.6 0.14 145)" },
  { name: "Escalated", value: 4, color: "oklch(0.75 0.16 70)" },
  { name: "Discharged", value: 26, color: "oklch(0.6 0.12 230)" },
];

const MODULES = [
  {
    label: "Case Handlers",
    icon: ClipboardList,
    path: "/cases",
    desc: "Patient journey monitoring",
  },
  {
    label: "HR",
    icon: Briefcase,
    path: "/hr",
    desc: "Employees, payroll, benefits",
  },
  {
    label: "Accountant",
    icon: Calculator,
    path: "/accountant",
    desc: "Ledgers, budgets, KRA",
  },
  {
    label: "Marketing",
    icon: Megaphone,
    path: "/marketing",
    desc: "Campaigns, pipeline, targets",
  },
  {
    label: "Sales",
    icon: TrendingUp,
    path: "/sales",
    desc: "Clients, quotas, field",
  },
  { label: "Admin", icon: UserCog, path: "/admin", desc: "Roles & USSD flow" },
];

export function CEODashboardPage() {
  const { actor } = useBackend();
  const navigate = useNavigate();

  const patientsQuery = useQuery<Patient[]>({
    queryKey: ["patients"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPatients();
    },
    enabled: !!actor,
  });

  const casesQuery = useQuery<Case[]>({
    queryKey: ["cases-ceo"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listCases();
    },
    enabled: !!actor,
  });

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-ceo"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listEmployees();
    },
    enabled: !!actor,
  });

  const _subscriptionQuery = useQuery<Subscription | null>({
    queryKey: ["subscription-ceo"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getSubscriptionForPatient(1n);
    },
    enabled: !!actor,
  });

  const patients = patientsQuery.data ?? [];
  const cases = casesQuery.data ?? [];
  const employees = employeesQuery.data ?? [];
  const weeklyRevenue = 182 * (patients.length || 1);

  const overview = [
    { label: "Total Patients", value: patients.length, icon: Users },
    { label: "Active Cases", value: cases.length, icon: Activity },
    {
      label: "Weekly Revenue",
      value: weeklyRevenue,
      icon: Wallet,
      prefix: "KES ",
    },
    { label: "Staff Count", value: employees.length, icon: Briefcase },
  ];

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
          <Activity className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          CEO Strategic Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Organization-wide performance and module access.
        </p>
      </motion.header>

      {/* Overview cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {overview.map((o, i) => (
          <motion.div
            key={o.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card className="border-border/60 shadow-crimson">
              <CardContent className="flex flex-col gap-2 py-5">
                <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                  <o.icon className="size-5" />
                </div>
                <p className="text-foreground text-2xl font-bold">
                  {o.prefix ?? ""}
                  {o.value.toLocaleString()}
                </p>
                <p className="text-muted-foreground text-xs">{o.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">Patient growth</CardTitle>
              <CardDescription>
                Cumulative patient onboarding over 6 months.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={PATIENT_GROWTH}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(0.92 0.015 25)"
                  />
                  <XAxis
                    dataKey="month"
                    stroke="oklch(0.5 0.02 25)"
                    fontSize={12}
                  />
                  <YAxis stroke="oklch(0.5 0.02 25)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid oklch(0.92 0.015 25)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="patients"
                    stroke="oklch(0.55 0.22 25)"
                    strokeWidth={2.5}
                    dot={{ fill: "oklch(0.55 0.22 25)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">Weekly revenue trend</CardTitle>
              <CardDescription>
                Subscription revenue (KES) per week.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={REVENUE_TREND}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(0.92 0.015 25)"
                  />
                  <XAxis
                    dataKey="week"
                    stroke="oklch(0.5 0.02 25)"
                    fontSize={12}
                  />
                  <YAxis stroke="oklch(0.5 0.02 25)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid oklch(0.92 0.015 25)",
                    }}
                  />
                  <Bar
                    dataKey="kes"
                    fill="oklch(0.55 0.22 25)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="lg:col-span-2"
        >
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">Case distribution</CardTitle>
              <CardDescription>Current case status breakdown.</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={CASE_DISTRIBUTION}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {CASE_DISTRIBUTION.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid oklch(0.92 0.015 25)",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Module access grid */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">
          Module access
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Card
                className="border-border/60 hover:border-primary/40 hover:shadow-crimson transition-smooth cursor-pointer"
                onClick={() => navigate({ to: m.path })}
                data-ocid={`ceo.module.card.${i + 1}`}
              >
                <CardContent className="flex items-center justify-between py-5">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                      <m.icon className="size-5" />
                    </div>
                    <div>
                      <p className="text-foreground font-semibold">{m.label}</p>
                      <p className="text-muted-foreground text-xs">{m.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="text-muted-foreground size-4" />
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
