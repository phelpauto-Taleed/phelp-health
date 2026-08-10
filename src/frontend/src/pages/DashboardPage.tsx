import { type Case, CaseStatus, type TriageSession } from "@/backend";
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
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { useAuth } from "@/stores/auth-store";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Ambulance,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  Pill,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";

interface QuickAction {
  to: string;
  icon: typeof Activity;
  label: string;
  desc: string;
  marker: string;
}

const actions: QuickAction[] = [
  {
    to: "/triage",
    icon: Activity,
    label: "Start Triage",
    desc: "Assess your symptoms",
    marker: "dashboard.action.card.1",
  },
  {
    to: "/pharmacy",
    icon: Pill,
    label: "Find Pharmacy",
    desc: "Order medications",
    marker: "dashboard.action.card.2",
  },
  {
    to: "/telemedicine",
    icon: Stethoscope,
    label: "See a Doctor",
    desc: "Video consultation",
    marker: "dashboard.action.card.3",
  },
  {
    to: "/hospitalization",
    icon: HeartPulse,
    label: "My Cases",
    desc: "Admissions & records",
    marker: "dashboard.action.card.4",
  },
];

export function DashboardPage() {
  const { actor } = useBackend();
  const { user } = useAuth();
  const t = useT();
  const patientId = user?.patientId;

  const triageQuery = useQuery<TriageSession[]>({
    queryKey: ["triage-sessions-dashboard", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listTriageSessionsForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  const casesQuery = useQuery<Case[]>({
    queryKey: ["cases-dashboard", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listCasesForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  const subQuery = useQuery({
    queryKey: ["subscription-dashboard", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return null;
      return actor.getSubscriptionForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <BackButton fallback="/" className="mb-6" />
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to access triage, telemedicine, and
              your dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="dashboard.complete_profile.button"
            >
              <Link to="/profile">Complete registration</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const recentSessions = triageQuery.data?.slice(0, 4) ?? [];
  const activeCases =
    casesQuery.data?.filter((c) => c.status !== CaseStatus.discharged) ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/" className="mb-6" />
      {/* Welcome */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="border-primary/30 bg-primary/5 shadow-crimson mb-8">
          <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-muted-foreground text-sm">
                {t("greeting.welcomeBack")}
              </p>
              <h1 className="font-display text-2xl font-bold text-foreground">
                {user?.name ?? t("greeting.welcomeBack")}
              </h1>
            </div>
            <Badge
              variant={
                subQuery.data?.status === "active" ? "default" : "secondary"
              }
              className="px-3 py-1"
              data-ocid="dashboard.subscription.badge"
            >
              {subQuery.data?.status === "active"
                ? "Subscription active"
                : "No active subscription"}
            </Badge>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick actions */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((a, i) => {
          const Icon = a.icon;
          return (
            <motion.div
              key={a.to}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Link to={a.to} data-ocid={a.marker}>
                <Card className="border-border/60 hover:border-primary/40 hover:shadow-crimson h-full transition-smooth">
                  <CardHeader>
                    <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                      <Icon className="size-5" />
                    </div>
                    <CardTitle className="mt-2 text-base">{a.label}</CardTitle>
                    <CardDescription>{a.desc}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent triage sessions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="text-primary size-5" />
                <CardTitle className="text-lg">
                  Recent triage sessions
                </CardTitle>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                data-ocid="dashboard.triage.link"
              >
                <Link to="/triage">
                  View all <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {triageQuery.isLoading ? (
              <div className="flex items-center gap-2 py-6">
                <Loader2 className="text-primary size-4 animate-spin" />
                <span className="text-muted-foreground text-sm">
                  Loading...
                </span>
              </div>
            ) : recentSessions.length === 0 ? (
              <div
                className="text-muted-foreground flex flex-col items-center gap-3 py-8 text-center"
                data-ocid="dashboard.triage.empty_state"
              >
                <Activity className="size-8 opacity-40" />
                <p className="text-sm">No triage sessions yet.</p>
                <Button
                  asChild
                  size="sm"
                  className="shadow-crimson"
                  data-ocid="dashboard.triage.start_button"
                >
                  <Link to="/triage">Start your first triage</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {recentSessions.map((s, i) => (
                  <div
                    key={s.id.toString()}
                    data-ocid={`dashboard.triage.item.${i + 1}`}
                    className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                        <Activity className="size-4" />
                      </div>
                      <div>
                        <p className="text-foreground text-sm font-medium">
                          Session #{s.id.toString()}
                        </p>
                        <p className="text-muted-foreground flex items-center gap-1 text-xs">
                          <Clock className="size-3" />
                          {new Date(
                            Number(s.startedAt) / 1e6,
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    {s.severity && (
                      <Badge
                        variant="outline"
                        className={
                          s.severity === "severe"
                            ? "border-destructive/30 text-destructive"
                            : s.severity === "moderate"
                              ? "border-warning/30 text-warning"
                              : "border-success/30 text-success"
                        }
                      >
                        {s.severity}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active cases + subscription */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Briefcase className="text-primary size-5" />
                <CardTitle className="text-lg">Active cases</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {activeCases.length === 0 ? (
                <p
                  className="text-muted-foreground text-sm"
                  data-ocid="dashboard.cases.empty_state"
                >
                  No active cases.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {activeCases.slice(0, 3).map((c, i) => (
                    <div
                      key={c.id.toString()}
                      data-ocid={`dashboard.case.item.${i + 1}`}
                      className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                    >
                      <p className="text-foreground truncate text-sm font-medium">
                        {c.summary}
                      </p>
                      <Badge variant="outline" className="ml-2 shrink-0">
                        {c.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Wallet className="text-primary size-5" />
                <CardTitle className="text-lg">Subscription</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">Plan</span>
                <span className="text-foreground font-semibold">
                  182 KES/week
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">Status</span>
                {subQuery.data ? (
                  <Badge variant="default" className="gap-1">
                    <CheckCircle2 className="size-3" />
                    {subQuery.data.status}
                  </Badge>
                ) : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="mt-2"
                data-ocid="dashboard.subscription.link"
              >
                <Link to="/subscription">Manage plan</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Emergency banner */}
      <Card className="border-primary/30 bg-primary/5 mt-8">
        <CardContent className="flex items-center gap-4 py-5">
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Ambulance className="size-5" />
          </div>
          <div className="flex-1">
            <p className="text-foreground font-semibold">
              Emergency? Tap the red button.
            </p>
            <p className="text-muted-foreground text-sm">
              The floating ambulance button dispatches the nearest unit to your
              location.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
