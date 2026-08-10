import { BackButton } from "@/components/BackButton";
import { EmpanelmentBadge } from "@/components/sha/EmpanelmentBadge";
import { FacilityLevelBadge } from "@/components/sha/FacilityLevelBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetFacilityOnboarding,
  useListMyFacilities,
} from "@/hooks/use-facility-onboarding";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { AdapterMode, ConnectionStatus } from "@/types/facility-onboarding";
import type { FacilityOnboardingSummary } from "@/types/facility-onboarding";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Building2,
  Cable,
  ChevronRight,
  CircleAlert,
  PlugZap,
  Plus,
  ServerCog,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";

/* --------------------------- Status helpers ---------------------------- */

interface StatusMeta {
  labelKey: string;
  dotClass: string;
  badgeClass: string;
  Icon: LucideIcon;
}

const STATUS_META: Record<ConnectionStatus, StatusMeta> = {
  [ConnectionStatus.connected]: {
    labelKey: "facility.onboarding.status.connected",
    dotClass: "bg-success",
    badgeClass:
      "border-success/30 bg-success/10 text-success [&>svg]:text-success",
    Icon: ShieldCheck,
  },
  [ConnectionStatus.disconnected]: {
    labelKey: "facility.onboarding.status.disconnected",
    dotClass: "bg-destructive",
    badgeClass:
      "border-destructive/30 bg-destructive/10 text-destructive [&>svg]:text-destructive",
    Icon: Unplug,
  },
  [ConnectionStatus.unverified]: {
    labelKey: "facility.onboarding.status.unverified",
    dotClass: "bg-muted-foreground",
    badgeClass:
      "border-border bg-muted text-muted-foreground [&>svg]:text-muted-foreground",
    Icon: CircleAlert,
  },
};

interface AdapterMeta {
  label: string;
  Icon: LucideIcon;
}

const ADAPTER_META: Record<AdapterMode, AdapterMeta> = {
  [AdapterMode.directFhir]: { label: "Direct FHIR", Icon: Cable },
  [AdapterMode.portalMode]: { label: "Portal Mode", Icon: ServerCog },
  [AdapterMode.prebuiltConnector]: {
    label: "Prebuilt Connector",
    Icon: PlugZap,
  },
};

/* ------------------------------ Card ----------------------------------- */

function FacilityCard({
  facility,
  index,
}: {
  facility: FacilityOnboardingSummary;
  index: number;
}) {
  const t = useT();
  const navigate = useNavigate();
  const _status = STATUS_META[facility.status];
  const adapter = ADAPTER_META[facility.adapterMode];
  const AdapterIcon = adapter.Icon;
  const detailPath = `/facilities/${facility.id}`;

  // Fetch the full onboarding record to read registryLookup.region. The summary
  // list does not include the resolved region, so we hydrate it per-card.
  const onboardingQuery = useGetFacilityOnboarding(String(facility.id));
  const region = onboardingQuery.data?.registryLookup?.region;

  // Derive empanelment status from connection status + registry lookup:
  //   connected + registryLookup present -> "empanelled"
  //   unverified                       -> "pending"
  //   disconnected                     -> "contracted"
  const empanelmentStatus =
    facility.status === ConnectionStatus.connected &&
    onboardingQuery.data?.registryLookup
      ? "empanelled"
      : facility.status === ConnectionStatus.unverified
        ? "pending"
        : "contracted";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: "easeOut" }}
    >
      <Card
        className="group h-full gap-0 overflow-hidden py-0 transition-smooth hover:border-primary/40 hover:shadow-md"
        data-ocid={`facilities.item.${index + 1}`}
      >
        {/* Crimson accent strip */}
        <div className="h-1 w-full bg-gradient-primary" aria-hidden="true" />
        <CardHeader className="gap-3 px-5 pt-5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate font-display text-base font-semibold text-foreground">
                  {facility.facilityName}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                  MFL {facility.mflCode}
                </p>
              </div>
            </div>
            <EmpanelmentBadge
              status={empanelmentStatus}
              data-ocid={`facilities.empanelment_badge.${index + 1}`}
            />
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="space-y-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("facility.onboarding.dashboard.card.level")}
              </dt>
              <dd className="font-medium text-foreground">
                {facility.facilityLevel ? (
                  <FacilityLevelBadge level={facility.facilityLevel} />
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("facility.onboarding.dashboard.card.region")}
              </dt>
              <dd className="font-medium text-foreground">{region ?? "—"}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("facility.onboarding.dashboard.card.empanelment")}
              </dt>
              <dd className="font-medium text-foreground">
                <EmpanelmentBadge status={empanelmentStatus} />
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("facility.onboarding.dashboard.card.adapter")}
              </dt>
              <dd className="flex items-center gap-1.5 font-medium text-foreground">
                <AdapterIcon className="size-3.5 text-primary" />
                {adapter.label}
              </dd>
            </div>
          </dl>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity className="size-3.5" />
            <span>
              {facility.lastHandshakeAt
                ? new Date(Number(facility.lastHandshakeAt)).toLocaleString()
                : t("facility.onboarding.status.unverified")}
            </span>
          </div>
        </CardContent>

        <CardFooter className="justify-end border-t bg-muted/30 px-5 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1 text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => navigate({ to: detailPath })}
            data-ocid={`facilities.view_button.${index + 1}`}
            aria-label={`${t("facility.onboarding.dashboard.card.view")} — ${facility.facilityName}`}
          >
            {t("facility.onboarding.dashboard.card.view")}
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

/* --------------------------- Loading card ------------------------------ */

function FacilityCardSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="h-1 w-full bg-muted" aria-hidden="true" />
      <CardHeader className="gap-3 px-5 pt-5 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
      </CardHeader>
      <CardContent className="px-5 pb-4">
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
        <Skeleton className="mt-3 h-3 w-40" />
      </CardContent>
      <CardFooter className="justify-end border-t bg-muted/30 px-5 py-3">
        <Skeleton className="h-7 w-28" />
      </CardFooter>
    </Card>
  );
}

/* ----------------------------- Page ------------------------------------ */

export function FacilityOnboardingDashboardPage() {
  const t = useT();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useListMyFacilities();
  const facilities = data ?? [];
  const isEmpty = !isLoading && !isError && facilities.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <BackButton fallback="/provider" marker="facilities.back_button" />

        {/* Header */}
        <header
          className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          data-ocid="facilities.page"
        >
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              {t("facility.onboarding.dashboard.title")}
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              {t("facility.onboarding.dashboard.subtitle")}
            </p>
          </div>
          <Button
            type="button"
            className="gap-1.5 self-start sm:self-auto"
            onClick={() => navigate({ to: "/facilities/onboard" })}
            data-ocid="facilities.onboard_button"
          >
            <Plus className="size-4" />
            {t("facility.onboarding.wizard.title")}
          </Button>
        </header>

        {/* Content */}
        <main className="mt-8">
          {isLoading ? (
            <div
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              data-ocid="facilities.loading_state"
            >
              {["skeleton-a", "skeleton-b", "skeleton-c"].map((key) => (
                <FacilityCardSkeleton key={key} />
              ))}
            </div>
          ) : isError ? (
            <div
              className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-16 text-center"
              data-ocid="facilities.error_state"
            >
              <CircleAlert className="size-10 text-destructive" />
              <p className="mt-4 font-display text-lg font-semibold text-foreground">
                {t("facility.onboarding.dashboard.empty.title")}
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {t("facility.onboarding.dashboard.subtitle")}
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-6 gap-1.5"
                onClick={() => window.location.reload()}
                data-ocid="facilities.retry_button"
              >
                {t("facility.onboarding.dashboard.card.test")}
              </Button>
            </div>
          ) : isEmpty ? (
            <div
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-20 text-center"
              data-ocid="facilities.empty_state"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Building2 className="size-8" />
              </span>
              <h2 className="mt-6 font-display text-xl font-semibold text-foreground">
                {t("facility.onboarding.dashboard.empty.title")}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                {t("facility.onboarding.dashboard.subtitle")}
              </p>
              <Button
                type="button"
                className="mt-6 gap-1.5"
                onClick={() => navigate({ to: "/facilities/onboard" })}
                data-ocid="facilities.empty_cta_button"
              >
                <Plus className="size-4" />
                {t("facility.onboarding.dashboard.empty.cta")}
              </Button>
            </div>
          ) : (
            <div
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              data-ocid="facilities.list"
            >
              {facilities.map((f, i) => (
                <FacilityCard key={f.id} facility={f} index={i} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
