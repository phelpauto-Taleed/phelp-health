import {
  type Case,
  CaseStatus,
  type Subscription,
  type TriageSession,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { SubscriptionStatusBadge } from "@/components/SubscriptionStatusBadge";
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
  Ambulance as AmbulanceIcon,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  Pill,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";

interface QuickAction {
  to: string;
  icon: typeof Activity;
  labelKey:
    | "triage"
    | "telemedicine"
    | "pharmacy"
    | "hospitalization"
    | "dependents";
  marker: string;
}

const actions: QuickAction[] = [
  {
    to: "/triage",
    icon: Activity,
    labelKey: "triage",
    marker: "member.action.card.1",
  },
  {
    to: "/telemedicine",
    icon: Stethoscope,
    labelKey: "telemedicine",
    marker: "member.action.card.2",
  },
  {
    to: "/pharmacy",
    icon: Pill,
    labelKey: "pharmacy",
    marker: "member.action.card.3",
  },
  {
    to: "/hospitalization",
    icon: AmbulanceIcon,
    labelKey: "hospitalization",
    marker: "member.action.card.4",
  },
  {
    to: "/profile/dependents",
    icon: Users,
    labelKey: "dependents",
    marker: "member.action.card.5",
  },
];

export function MemberHomePage() {
  const { actor } = useBackend();
  const { user } = useAuth();
  const t = useT();
  const patientId = user?.patientId;

  const triageQuery = useQuery<TriageSession[]>({
    queryKey: ["triage-sessions-member", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listTriageSessionsForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  const casesQuery = useQuery<Case[]>({
    queryKey: ["cases-member", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listCasesForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  const subQuery = useQuery<Subscription | null>({
    queryKey: ["subscription-member", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return null;
      return actor.getSubscriptionForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  // No patientId — prompt to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <BackButton fallback="/" className="mb-6" />
        <Card className="border-member/30 bg-member-soft shadow-crimson">
          <CardHeader>
            <div className="bg-member text-member-foreground flex size-12 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-3 text-2xl">
              Complete your registration
            </CardTitle>
            <CardDescription className="leading-relaxed">
              You're signed in as a member, but we still need a few details to
              unlock triage, telemedicine, and ambulance dispatch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="member.complete_registration.button"
            >
              <Link to="/profile">
                Complete registration
                <ArrowRight className="size-4" />
              </Link>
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
        <Card className="border-member/30 bg-member-soft shadow-crimson mb-8">
          <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-member text-member-foreground flex size-14 items-center justify-center rounded-2xl">
                <HeartPulse className="size-7" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">
                  {user?.name ? t("greeting.welcomeBack") : ""}
                </p>
                <h1 className="font-display text-2xl font-bold text-foreground">
                  {user?.name
                    ? t("greeting.welcomeBackName").replace("{name}", user.name)
                    : t("greeting.welcomeBack")}
                </h1>
              </div>
            </div>
            <SubscriptionStatusBadge
              patientId={patientId}
              className="px-3 py-1"
            />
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
                <Card className="border-border/60 hover:border-member/40 hover:shadow-crimson h-full transition-smooth">
                  <CardHeader>
                    <div className="bg-member-soft text-member flex size-11 items-center justify-center rounded-xl">
                      <Icon className="size-5" />
                    </div>
                    <CardTitle className="mt-2 text-base">
                      {t(`member.action.${a.labelKey}.label`)}
                    </CardTitle>
                    <CardDescription>
                      {t(`member.action.${a.labelKey}.desc`)}
                    </CardDescription>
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
                <Activity className="text-member size-5" />
                <CardTitle className="text-lg">
                  Recent triage sessions
                </CardTitle>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                data-ocid="member.triage.link"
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
                <Loader2 className="text-member size-4 animate-spin" />
                <span className="text-muted-foreground text-sm">
                  Loading...
                </span>
              </div>
            ) : recentSessions.length === 0 ? (
              <div
                className="text-muted-foreground flex flex-col items-center gap-3 py-8 text-center"
                data-ocid="member.triage.empty_state"
              >
                <Activity className="size-8 opacity-40" />
                <p className="text-sm">No triage sessions yet.</p>
                <Button
                  asChild
                  size="sm"
                  className="shadow-crimson"
                  data-ocid="member.triage.start_button"
                >
                  <Link to="/triage">Start your first triage</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {recentSessions.map((s, i) => (
                  <div
                    key={s.id.toString()}
                    data-ocid={`member.triage.item.${i + 1}`}
                    className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-member-soft text-member flex size-9 items-center justify-center rounded-lg">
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
                <Briefcase className="text-member size-5" />
                <CardTitle className="text-lg">Active cases</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {activeCases.length === 0 ? (
                <p
                  className="text-muted-foreground text-sm"
                  data-ocid="member.cases.empty_state"
                >
                  No active cases.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {activeCases.slice(0, 3).map((c, i) => (
                    <div
                      key={c.id.toString()}
                      data-ocid={`member.case.item.${i + 1}`}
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

          <Card className="border-member/30 bg-member-soft">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Wallet className="text-member size-5" />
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
                {subQuery.data?.status ? (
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
                data-ocid="member.subscription.link"
              >
                <Link to="/subscription">Manage plan</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
