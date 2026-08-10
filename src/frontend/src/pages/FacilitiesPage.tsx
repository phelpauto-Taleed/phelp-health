import type {
  Hospital,
  HospitalMatch,
  Pharmacy,
  PharmacyMatch,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import MapPicker from "@/components/MapPicker";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useFacilityCounts,
  useHospitalsDirectory,
  useNearbyHospitals,
  useNearbyPharmacies,
  usePharmaciesDirectory,
} from "@/hooks/use-facilities";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useLookupFacilityRegistry } from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import {
  VerificationStatus,
  type VerificationStatusValue,
  isVerified,
  statusTag,
} from "@/lib/verification-status";
import { interfaceFromRole, useAuth } from "@/stores/auth-store";
/**
 * FacilitiesPage — the unified Facilities page at /pharmacy (Hospitals +
 * Pharmacies tabs). Replaces the old PharmacyPage.
 *
 * Layout:
 *   - BackButton (fallback to member home)
 *   - Page title + description
 *   - Three animated counter stat cards (Total / Hospitals / Pharmacies) using
 *     the facilities-count-up animation and bg-facilities-stat tokens
 *   - Tab switcher (Hospitals / Pharmacies) reading + writing the ?tab= URL
 *     search param so the active tab persists on refresh and share
 *   - Per-tab content:
 *       * SearchByFacilityCode (SHA registry lookup, gated to provider/staff)
 *       * FacilitiesLocationControls (Use my location + manual fallback)
 *       * RegionFilter dropdown
 *       * Directory grid (hospitals or pharmacies) filtered by region
 *       * Pharmacies tab adds a Hours toggle (Open now / 24 hours / Late night)
 *       * Nearest-suggestions (sorted by distance, DistanceBadge, verify action
 *         on nearest hospital cards for provider/staff)
 *
 * Red-and-white Clinical Crimson theme, shadow-crimson elevated cards,
 * OKLCH tokens — modern card-based look matching HieConfigPage polish.
 * Hardcoded English strings (no i18n keys), matching HospitalizationPage +
 * HieConfigPage.
 */
import type {
  FacilityRegistryResult,
  HieEnvironment,
} from "@/types/new-features";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  Moon,
  Phone,
  Pill,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

type FacilitiesTab = "hospitals" | "pharmacies";

const TAB_VALUES: FacilitiesTab[] = ["hospitals", "pharmacies"];

const TAB_LABELS: Record<FacilitiesTab, string> = {
  hospitals: "Hospitals",
  pharmacies: "Pharmacies",
};

const FACILITY_ENVIRONMENTS: { value: HieEnvironment; label: string }[] = [
  { value: "sandbox", label: "Sandbox" },
  { value: "uat", label: "UAT" },
  { value: "production", label: "Production" },
];

const MEMBER_LOOKUP_TOOLTIP =
  "Members cannot trigger live SHA lookups — ask a provider or staff member.";

const DEFAULT_MAX_NEARBY = 5n;

type HoursFilter = "open-now" | "open-24" | "late-night";

const HOURS_FILTERS: {
  value: HoursFilter;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    value: "open-now",
    label: "Open now",
    icon: <Clock className="size-3.5" />,
  },
  {
    value: "open-24",
    label: "Open 24 hours",
    icon: <Clock className="size-3.5" />,
  },
  {
    value: "late-night",
    label: "Late night",
    icon: <Moon className="size-3.5" />,
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Resolve whether the current user can trigger live SHA lookups. */
function useCanTriggerLookup(): boolean {
  const { user } = useAuth();
  const iface = interfaceFromRole(user?.registrationRole);
  return iface === "provider" || iface === "staff";
}

/** A facility is considered verified when verifiedAt is present and non-zero. */
function isFacilityVerified(verifiedAt: bigint): boolean {
  return verifiedAt !== undefined && verifiedAt > 0n;
}

/** Convert a bigint distance in meters to a km string (1 decimal). */
function distanceKm(distanceMeters: bigint): string {
  return (Number(distanceMeters) / 1000).toFixed(1);
}

/** Parse the ?tab= search param into a valid FacilitiesTab (defaults to hospitals). */
function parseTab(raw: unknown): FacilitiesTab {
  if (raw === "pharmacies") return "pharmacies";
  return "hospitals";
}

/** Render a verification status pill with the right tone per status. */
function verificationPill(status: VerificationStatusValue, marker: string) {
  switch (statusTag(status)) {
    case VerificationStatus.verified:
      return (
        <Badge
          className="bg-compliance-ok text-compliance-ok-foreground gap-1"
          data-ocid={marker}
        >
          <CheckCircle2 className="size-3" />
          Verified
        </Badge>
      );
    case VerificationStatus.pending:
      return (
        <Badge
          className="bg-compliance-warn-soft text-compliance-warn gap-1"
          data-ocid={marker}
        >
          <AlertTriangle className="size-3" />
          Pending
        </Badge>
      );
    case VerificationStatus.rejected:
      return (
        <Badge
          className="bg-compliance-fail-soft text-compliance-fail gap-1"
          data-ocid={marker}
        >
          <XCircle className="size-3" />
          Rejected
        </Badge>
      );
    case VerificationStatus.suspended:
      return (
        <Badge
          className="bg-compliance-fail-soft text-compliance-fail gap-1"
          data-ocid={marker}
        >
          <XCircle className="size-3" />
          Suspended
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" data-ocid={marker}>
          {String(status)}
        </Badge>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function FacilitiesPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    tab?: string;
    region?: string;
  };
  const tab = parseTab(search.tab);
  const region = typeof search.region === "string" ? search.region : "all";

  const countsQuery = useFacilityCounts();
  const hospitalsQuery = useHospitalsDirectory();
  const pharmaciesQuery = usePharmaciesDirectory();

  const setRegion = useCallback(
    (next: string) => {
      void navigate({
        to: "/pharmacy",
        search: { tab, region: next },
        replace: true,
      });
    },
    [navigate, tab],
  );

  const setTab = (next: FacilitiesTab) => {
    void navigate({
      to: "/pharmacy",
      search: { tab: next, region },
      replace: true,
    });
  };

  // Derive counts from the directory responses as a fallback when the counts
  // query is still loading.
  const hospitalsCount = countsQuery.data
    ? Number(countsQuery.data.hospitals)
    : (hospitalsQuery.data?.length ?? 0);
  const pharmaciesCount = countsQuery.data
    ? Number(countsQuery.data.pharmacies)
    : (pharmaciesQuery.data?.length ?? 0);
  const totalCount = hospitalsCount + pharmaciesCount;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/member" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Building2 className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Facilities
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Browse registered hospitals and pharmacies, verify a facility
              against the SHA registry, and find the nearest care near you.
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Live counter stat cards ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mb-8"
        data-ocid="facilities.stats.section"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total facilities"
            value={totalCount}
            icon={<Building2 className="size-5" />}
            index={0}
            marker="facilities.stat.total"
            loading={countsQuery.isLoading || hospitalsQuery.isLoading}
          />
          <StatCard
            label="Hospitals"
            value={hospitalsCount}
            icon={<HeartPulse className="size-5" />}
            index={1}
            marker="facilities.stat.hospitals"
            loading={countsQuery.isLoading || hospitalsQuery.isLoading}
          />
          <StatCard
            label="Pharmacies"
            value={pharmaciesCount}
            icon={<Pill className="size-5" />}
            index={2}
            marker="facilities.stat.pharmacies"
            loading={countsQuery.isLoading || pharmaciesQuery.isLoading}
          />
        </div>
      </motion.section>

      {/* ---------------- Tab switcher (URL-persisted) ---------------- */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="mb-6"
        data-ocid="facilities.tabs.section"
      >
        <Tabs value={tab} onValueChange={(v) => setTab(v as FacilitiesTab)}>
          <TabsList className="bg-muted/60">
            {TAB_VALUES.map((t) => (
              <TabsTrigger key={t} value={t} data-ocid={`facilities.tab.${t}`}>
                {t === "hospitals" ? (
                  <HeartPulse className="size-4" />
                ) : (
                  <Pill className="size-4" />
                )}
                {TAB_LABELS[t]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </motion.div>

      {/* ---------------- Tab content ---------------- */}
      {tab === "hospitals" ? (
        <HospitalsTab
          hospitalsQuery={hospitalsQuery}
          region={region}
          onRegionChange={setRegion}
        />
      ) : (
        <PharmaciesTab
          pharmaciesQuery={pharmaciesQuery}
          region={region}
          onRegionChange={setRegion}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Animated counter stat card                                         */
/* ------------------------------------------------------------------ */

function StatCard({
  label,
  value,
  icon,
  index,
  marker,
  loading,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  index: number;
  marker: string;
  loading: boolean;
}) {
  const [display, setDisplay] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (value === display) {
      if (!hasAnimated) setHasAnimated(true);
      return;
    }
    setHasAnimated(false);
    const start = display;
    const end = value;
    const duration = 700;
    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setHasAnimated(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, loading, display, hasAnimated]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
      className="facilities-stat-enter"
    >
      <Card
        className="bg-facilities-stat border-facilities-stat-accent shadow-crimson h-full overflow-hidden"
        data-ocid={marker}
      >
        <CardContent className="flex items-center gap-4 py-5">
          <div className="bg-facilities-stat-soft text-facilities-stat-accent flex size-12 shrink-0 items-center justify-center rounded-xl">
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`text-facilities-stat-accent font-display text-3xl font-bold tabular-nums ${
                hasAnimated ? "facilities-count-up" : ""
              }`}
              data-ocid={`${marker}.value`}
            >
              {loading ? "—" : display.toLocaleString()}
            </p>
            <p
              className="text-muted-foreground text-sm"
              data-ocid={`${marker}.label`}
            >
              {label}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Hospitals tab                                                      */
/* ------------------------------------------------------------------ */

function HospitalsTab({
  hospitalsQuery,
  region,
  onRegionChange,
}: {
  hospitalsQuery: ReturnType<typeof useHospitalsDirectory>;
  region: string;
  onRegionChange: (v: string) => void;
}) {
  const canTrigger = useCanTriggerLookup();
  const geolocation = useGeolocation();
  const nearbyMutation = useNearbyHospitals();
  const [nearbyResults, setNearbyResults] = useState<HospitalMatch[] | null>(
    null,
  );

  const hospitals = hospitalsQuery.data ?? [];
  const regions = useMemo(() => hospitals.map((h) => h.region), [hospitals]);

  const filteredHospitals = useMemo(() => {
    if (region === "all") return hospitals;
    return hospitals.filter((h) => h.region === region);
  }, [hospitals, region]);

  const runNearby = useCallback(async () => {
    if (!geolocation.location) {
      toast.error("Set your location first to find nearby hospitals.");
      return;
    }
    try {
      const results = await nearbyMutation.mutateAsync({
        location: geolocation.location,
        maxResults: DEFAULT_MAX_NEARBY,
      });
      setNearbyResults(results);
      if (results.length === 0) {
        toast.message("No nearby hospitals found for this location.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to find nearby hospitals.",
      );
    }
  }, [geolocation.location, nearbyMutation]);

  // Auto-trigger nearby search once a location resolves.
  useEffect(() => {
    if (geolocation.location && nearbyResults === null) {
      void runNearby();
    }
  }, [geolocation.location, nearbyResults, runNearby]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      data-ocid="facilities.hospitals.tab.section"
      className="flex flex-col gap-8"
    >
      {/* Search + location row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SearchByFacilityCode canTrigger={canTrigger} />
        </div>
        <FacilitiesLocationControls
          geolocation={geolocation}
          onAfterSetLocation={() => setNearbyResults(null)}
        />
      </div>

      {/* Directory + nearest */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">
                Hospitals directory
              </h2>
              <p className="text-muted-foreground text-sm">
                {filteredHospitals.length} registered hospital
                {filteredHospitals.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="sm:w-64">
              <RegionFilter
                regions={regions}
                value={region}
                onChange={onRegionChange}
                marker="facilities.hospitals.region_filter"
              />
            </div>
          </div>
          <HospitalsDirectory
            hospitals={filteredHospitals}
            loading={hospitalsQuery.isLoading}
          />
        </div>

        <NearestHospitals
          location={geolocation.location}
          results={nearbyResults}
          loading={nearbyMutation.isPending}
          onRefresh={() => void runNearby()}
          canTrigger={canTrigger}
        />
      </div>
    </motion.section>
  );
}

function HospitalsDirectory({
  hospitals,
  loading,
}: {
  hospitals: Hospital[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div
        className="bg-muted/40 flex items-center justify-center gap-2 rounded-lg p-10"
        data-ocid="facilities.hospitals.directory.loading_state"
      >
        <Loader2 className="text-primary size-5 animate-spin" />
        <span className="text-muted-foreground text-sm">
          Loading hospitals…
        </span>
      </div>
    );
  }

  if (hospitals.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent
          className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center"
          data-ocid="facilities.hospitals.directory.empty_state"
        >
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <HeartPulse className="size-5" />
          </div>
          <p className="text-foreground font-medium">No hospitals found</p>
          <p className="text-sm">
            Try a different region, or check back after more facilities are
            registered.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      className="grid gap-4 sm:grid-cols-2"
      data-ocid="facilities.hospitals.directory.list"
    >
      {hospitals.map((h, i) => (
        <HospitalDirectoryCard key={h.id.toString()} hospital={h} index={i} />
      ))}
    </div>
  );
}

function HospitalDirectoryCard({
  hospital: h,
  index,
}: {
  hospital: Hospital;
  index: number;
}) {
  const marker = `facilities.hospitals.directory.item.${index + 1}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
    >
      <Card
        className="bg-facilities-stat border-facilities-stat-accent shadow-crimson h-full"
        data-ocid={marker}
      >
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="bg-facilities-stat-soft text-facilities-stat-accent flex size-10 shrink-0 items-center justify-center rounded-lg">
                <HeartPulse className="size-5" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-foreground truncate font-semibold"
                  data-ocid={`${marker}.name`}
                >
                  {h.name}
                </p>
                <p
                  className="text-muted-foreground flex items-center gap-1 text-xs"
                  data-ocid={`${marker}.region`}
                >
                  <MapPin className="size-3" />
                  {h.region || "—"}
                </p>
              </div>
            </div>
            {verificationPill(h.verificationStatus, `${marker}.status_badge`)}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground text-xs">
                Registration no.
              </dt>
              <dd
                className="text-foreground font-mono text-xs break-words"
                data-ocid={`${marker}.registration_number`}
              >
                {h.registrationNumber || "—"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground text-xs">Branches</dt>
              <dd
                className="text-foreground text-xs font-medium"
                data-ocid={`${marker}.branches`}
              >
                {h.branches.length}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function NearestHospitals({
  location,
  results,
  loading,
  onRefresh,
  canTrigger,
}: {
  location: ReturnType<typeof useGeolocation>["location"];
  results: HospitalMatch[] | null;
  loading: boolean;
  onRefresh: () => void;
  canTrigger: boolean;
}) {
  return (
    <Card
      className="border-facilities-nearest-accent bg-facilities-nearest-soft shadow-facilities-nearest h-fit"
      data-ocid="facilities.hospitals.nearest.section"
    >
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-facilities-hours-active text-facilities-hours-active-foreground flex size-11 items-center justify-center rounded-xl">
              <LocateFixed className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-lg">Nearest hospitals</CardTitle>
              <CardDescription>
                Sorted by distance from your location.
              </CardDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading || !location}
            className="gap-1.5"
            data-ocid="facilities.hospitals.nearest.refresh_button"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LocateFixed className="size-4" />
            )}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!location && (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid="facilities.hospitals.nearest.empty_state"
          >
            <MapPin className="size-6 opacity-40" />
            Set your location to see the closest hospitals.
          </div>
        )}
        {location && loading && (
          <div
            className="flex items-center justify-center gap-2 py-8"
            data-ocid="facilities.hospitals.nearest.loading_state"
          >
            <Loader2 className="text-primary size-5 animate-spin" />
            <span className="text-muted-foreground text-sm">
              Finding nearby hospitals…
            </span>
          </div>
        )}
        {location && !loading && results !== null && results.length === 0 && (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid="facilities.hospitals.nearest.no_results"
          >
            <AlertTriangle className="text-compliance-warn size-6" />
            No hospitals found near this location.
          </div>
        )}
        {location &&
          !loading &&
          results !== null &&
          results.length > 0 &&
          results.map((m, i) => (
            <NearestHospitalCard
              key={m.hospitalId.toString()}
              match={m}
              index={i}
              canTrigger={canTrigger}
            />
          ))}
      </CardContent>
    </Card>
  );
}

function NearestHospitalCard({
  match: m,
  index,
  canTrigger,
}: {
  match: HospitalMatch;
  index: number;
  canTrigger: boolean;
}) {
  const marker = `facilities.hospitals.nearest.item.${index + 1}`;
  const lookupMutation = useLookupFacilityRegistry();
  const [status, setStatus] = useState<LookupStatus>({ kind: "idle" });

  const runVerify = async () => {
    setStatus({ kind: "loading" });
    try {
      const facility = await lookupMutation.mutateAsync({
        environment: "sandbox",
        fid: m.hospitalId.toString(),
      });
      if (!facility.facilityName && !facility.region) {
        setStatus({ kind: "not-found" });
      } else {
        setStatus({ kind: "found", facility });
      }
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.08, 0.4) }}
      className="facilities-card-enter"
    >
      <div
        className="border-facilities-nearest-accent bg-facilities-nearest shadow-facilities-nearest flex flex-col gap-3 rounded-lg border p-4"
        data-ocid={marker}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <HeartPulse className="text-facilities-stat-accent size-4 shrink-0" />
            <div className="min-w-0">
              <p
                className="text-foreground truncate text-sm font-semibold"
                data-ocid={`${marker}.name`}
              >
                {m.name}
              </p>
              <p
                className="text-muted-foreground text-xs"
                data-ocid={`${marker}.region`}
              >
                {m.region || "—"}
              </p>
            </div>
          </div>
          <DistanceBadge
            distanceMeters={m.distanceMeters}
            marker={`${marker}.distance`}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void runVerify()}
          disabled={!canTrigger || lookupMutation.isPending}
          className="gap-1.5 w-fit"
          data-ocid={`${marker}.verify_button`}
          title={canTrigger ? undefined : MEMBER_LOOKUP_TOOLTIP}
        >
          {lookupMutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : !canTrigger ? (
            <Lock className="size-4" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
          Verify against SHA registry
        </Button>
        {!canTrigger && (
          <p
            className="text-muted-foreground text-xs"
            data-ocid={`${marker}.member_notice`}
          >
            {MEMBER_LOOKUP_TOOLTIP}
          </p>
        )}

        <NearestVerifyResult status={status} marker={`${marker}.verify`} />
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Pharmacies tab                                                     */
/* ------------------------------------------------------------------ */

function PharmaciesTab({
  pharmaciesQuery,
  region,
  onRegionChange,
}: {
  pharmaciesQuery: ReturnType<typeof usePharmaciesDirectory>;
  region: string;
  onRegionChange: (v: string) => void;
}) {
  const canTrigger = useCanTriggerLookup();
  const geolocation = useGeolocation();
  const nearbyMutation = useNearbyPharmacies();
  const [hours, setHours] = useState<HoursFilter>("open-now");
  const [nearbyResults, setNearbyResults] = useState<PharmacyMatch[] | null>(
    null,
  );

  const pharmacies = pharmaciesQuery.data ?? [];
  const regions = useMemo(() => pharmacies.map((p) => p.region), [pharmacies]);

  const filteredPharmacies = useMemo(() => {
    let list = pharmacies;
    if (region !== "all") list = list.filter((p) => p.region === region);
    if (hours === "open-24") list = list.filter((p) => p.open24Hours);
    if (hours === "late-night") list = list.filter((p) => p.lateNight);
    return list;
  }, [pharmacies, region, hours]);

  const nearbyHoursParams = useMemo(
    () => ({
      open24Hours: hours === "open-24" ? true : null,
      lateNight: hours === "late-night" ? true : null,
    }),
    [hours],
  );

  const runNearby = useCallback(async () => {
    if (!geolocation.location) {
      toast.error("Set your location first to find nearby pharmacies.");
      return;
    }
    try {
      const results = await nearbyMutation.mutateAsync({
        location: geolocation.location,
        maxResults: DEFAULT_MAX_NEARBY,
        open24Hours: nearbyHoursParams.open24Hours,
        lateNight: nearbyHoursParams.lateNight,
      });
      setNearbyResults(results);
      if (results.length === 0) {
        toast.message(
          "No nearby pharmacies found for this location and filter.",
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to find nearby pharmacies.",
      );
    }
  }, [geolocation.location, nearbyMutation, nearbyHoursParams]);

  // Auto-trigger nearby search once a location resolves.
  useEffect(() => {
    if (geolocation.location && nearbyResults === null) {
      void runNearby();
    }
  }, [geolocation.location, nearbyResults, runNearby]);

  // Re-run nearby search when the hours filter changes (if we have a location).
  useEffect(() => {
    if (geolocation.location) {
      void runNearby();
    }
  }, [geolocation.location, runNearby]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      data-ocid="facilities.pharmacies.tab.section"
      className="flex flex-col gap-8"
    >
      {/* Search + location row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SearchByFacilityCode canTrigger={canTrigger} />
        </div>
        <FacilitiesLocationControls
          geolocation={geolocation}
          onAfterSetLocation={() => setNearbyResults(null)}
        />
      </div>

      {/* Hours toggle */}
      <HoursToggle value={hours} onChange={setHours} />

      {/* Directory + nearest */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">
                Pharmacies directory
              </h2>
              <p className="text-muted-foreground text-sm">
                {filteredPharmacies.length} registered pharmac
                {filteredPharmacies.length === 1 ? "y" : "ies"}
              </p>
            </div>
            <div className="sm:w-64">
              <RegionFilter
                regions={regions}
                value={region}
                onChange={onRegionChange}
                marker="facilities.pharmacies.region_filter"
              />
            </div>
          </div>
          <PharmaciesDirectory
            pharmacies={filteredPharmacies}
            loading={pharmaciesQuery.isLoading}
          />
        </div>

        <NearestPharmacies
          location={geolocation.location}
          results={nearbyResults}
          loading={nearbyMutation.isPending}
          onRefresh={() => void runNearby()}
          hours={hours}
        />
      </div>
    </motion.section>
  );
}

function HoursToggle({
  value,
  onChange,
}: {
  value: HoursFilter;
  onChange: (v: HoursFilter) => void;
}) {
  return (
    <fieldset
      className="bg-facilities-hours-track text-facilities-hours-track-foreground inline-flex w-fit gap-1 rounded-full p-1"
      data-ocid="facilities.pharmacies.hours_toggle"
      aria-label="Filter pharmacies by operating hours"
    >
      {HOURS_FILTERS.map((h) => {
        const active = value === h.value;
        return (
          <button
            key={h.value}
            type="button"
            onClick={() => onChange(h.value)}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
              active
                ? "bg-facilities-hours-active text-facilities-hours-active-foreground shadow-sm"
                : "hover:bg-background/60"
            }`}
            data-ocid={`facilities.pharmacies.hours_toggle.${h.value}`}
            aria-pressed={active}
          >
            {h.icon}
            {h.label}
          </button>
        );
      })}
    </fieldset>
  );
}

function PharmaciesDirectory({
  pharmacies,
  loading,
}: {
  pharmacies: Pharmacy[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div
        className="bg-muted/40 flex items-center justify-center gap-2 rounded-lg p-10"
        data-ocid="facilities.pharmacies.directory.loading_state"
      >
        <Loader2 className="text-primary size-5 animate-spin" />
        <span className="text-muted-foreground text-sm">
          Loading pharmacies…
        </span>
      </div>
    );
  }

  if (pharmacies.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent
          className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center"
          data-ocid="facilities.pharmacies.directory.empty_state"
        >
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Pill className="size-5" />
          </div>
          <p className="text-foreground font-medium">No pharmacies found</p>
          <p className="text-sm">
            Try a different region or hours filter, or check back after more
            pharmacies are registered.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      className="grid gap-4 sm:grid-cols-2"
      data-ocid="facilities.pharmacies.directory.list"
    >
      {pharmacies.map((p, i) => (
        <PharmacyDirectoryCard key={p.id.toString()} pharmacy={p} index={i} />
      ))}
    </div>
  );
}

function PharmacyDirectoryCard({
  pharmacy: p,
  index,
}: {
  pharmacy: Pharmacy;
  index: number;
}) {
  const marker = `facilities.pharmacies.directory.item.${index + 1}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
    >
      <Card
        className="bg-facilities-stat border-facilities-stat-accent shadow-crimson h-full"
        data-ocid={marker}
      >
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="bg-facilities-stat-soft text-facilities-stat-accent flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Pill className="size-5" />
              </div>
              <div className="min-w-0">
                <p
                  className="text-foreground truncate font-semibold"
                  data-ocid={`${marker}.name`}
                >
                  {p.name}
                </p>
                <p
                  className="text-muted-foreground flex items-center gap-1 text-xs"
                  data-ocid={`${marker}.region`}
                >
                  <MapPin className="size-3" />
                  {p.region || "—"}
                </p>
              </div>
            </div>
            {verificationPill(p.verificationStatus, `${marker}.status_badge`)}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {p.open24Hours && (
              <Badge
                className="bg-facilities-hours-active text-facilities-hours-active-foreground gap-1"
                data-ocid={`${marker}.open24_badge`}
              >
                <Clock className="size-3" />
                24 hours
              </Badge>
            )}
            {p.lateNight && (
              <Badge
                className="bg-facilities-hours-active text-facilities-hours-active-foreground gap-1"
                data-ocid={`${marker}.late_night_badge`}
              >
                <Moon className="size-3" />
                Late night
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Phone className="text-muted-foreground size-3.5" />
            <span
              className="text-foreground font-mono text-xs break-words"
              data-ocid={`${marker}.phone`}
            >
              {p.phone || "—"}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function NearestPharmacies({
  location,
  results,
  loading,
  onRefresh,
  hours,
}: {
  location: ReturnType<typeof useGeolocation>["location"];
  results: PharmacyMatch[] | null;
  loading: boolean;
  onRefresh: () => void;
  hours: HoursFilter;
}) {
  const hoursLabel =
    hours === "open-24"
      ? "open 24 hours"
      : hours === "late-night"
        ? "open late night"
        : "open now";

  return (
    <Card
      className="border-facilities-nearest-accent bg-facilities-nearest-soft shadow-facilities-nearest h-fit"
      data-ocid="facilities.pharmacies.nearest.section"
    >
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-facilities-hours-active text-facilities-hours-active-foreground flex size-11 items-center justify-center rounded-xl">
              <LocateFixed className="size-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-lg">Nearest pharmacies</CardTitle>
              <CardDescription>
                Sorted by distance · {hoursLabel}.
              </CardDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading || !location}
            className="gap-1.5"
            data-ocid="facilities.pharmacies.nearest.refresh_button"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LocateFixed className="size-4" />
            )}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!location && (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid="facilities.pharmacies.nearest.empty_state"
          >
            <MapPin className="size-6 opacity-40" />
            Set your location to see the closest pharmacies.
          </div>
        )}
        {location && loading && (
          <div
            className="flex items-center justify-center gap-2 py-8"
            data-ocid="facilities.pharmacies.nearest.loading_state"
          >
            <Loader2 className="text-primary size-5 animate-spin" />
            <span className="text-muted-foreground text-sm">
              Finding nearby pharmacies…
            </span>
          </div>
        )}
        {location && !loading && results !== null && results.length === 0 && (
          <div
            className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
            data-ocid="facilities.pharmacies.nearest.no_results"
          >
            <AlertTriangle className="text-compliance-warn size-6" />
            No pharmacies found near this location for the active filter.
          </div>
        )}
        {location &&
          !loading &&
          results !== null &&
          results.length > 0 &&
          results.map((m, i) => (
            <NearestPharmacyCard
              key={m.pharmacyId.toString()}
              match={m}
              index={i}
            />
          ))}
      </CardContent>
    </Card>
  );
}

function NearestPharmacyCard({
  match: m,
  index,
}: {
  match: PharmacyMatch;
  index: number;
}) {
  const marker = `facilities.pharmacies.nearest.item.${index + 1}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.08, 0.4) }}
      className="facilities-card-enter"
    >
      <div
        className="border-facilities-nearest-accent bg-facilities-nearest shadow-facilities-nearest flex flex-col gap-2 rounded-lg border p-4"
        data-ocid={marker}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Pill className="text-facilities-stat-accent size-4 shrink-0" />
            <div className="min-w-0">
              <p
                className="text-foreground truncate text-sm font-semibold"
                data-ocid={`${marker}.name`}
              >
                {m.name}
              </p>
              <p
                className="text-muted-foreground text-xs"
                data-ocid={`${marker}.region`}
              >
                {m.region || "—"}
              </p>
            </div>
          </div>
          <DistanceBadge
            distanceMeters={m.distanceMeters}
            marker={`${marker}.distance`}
          />
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Search by facility code (SHA registry lookup)                      */
/* ------------------------------------------------------------------ */

type LookupStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "not-found" }
  | { kind: "found"; facility: FacilityRegistryResult }
  | { kind: "error"; message: string };

function SearchByFacilityCode({ canTrigger }: { canTrigger: boolean }) {
  const lookupMutation = useLookupFacilityRegistry();
  const [environment, setEnvironment] = useState<HieEnvironment>("sandbox");
  const [fid, setFid] = useState("");
  const [status, setStatus] = useState<LookupStatus>({ kind: "idle" });

  const runLookup = async () => {
    const trimmed = fid.trim();
    if (!trimmed) return;
    setStatus({ kind: "loading" });
    try {
      const facility = await lookupMutation.mutateAsync({
        environment,
        fid: trimmed,
      });
      if (!facility.facilityName && !facility.region) {
        setStatus({ kind: "not-found" });
      } else {
        setStatus({ kind: "found", facility });
      }
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canTrigger) return;
    void runLookup();
  };

  const triggerDisabled =
    !canTrigger || lookupMutation.isPending || !fid.trim();

  return (
    <Card
      className="border-primary/30 shadow-crimson h-full"
      data-ocid="facilities.search_by_code.section"
    >
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Search className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">Search by facility code</CardTitle>
            <CardDescription>
              Verify a facility against the SHA KMHFL registry by its facility
              identifier.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3"
          data-ocid="facilities.search_by_code.form"
        >
          {/* Environment selector — provider/staff only. Members use a fixed
              sandbox default with no visible selector. */}
          {canTrigger && (
            <div className="flex flex-col gap-2">
              <span className="text-foreground text-sm font-medium">
                Environment
              </span>
              <Tabs
                value={environment}
                onValueChange={(v) => setEnvironment(v as HieEnvironment)}
              >
                <TabsList data-ocid="facilities.search_by_code.env.tabs">
                  {FACILITY_ENVIRONMENTS.map((env) => (
                    <TabsTrigger
                      key={env.value}
                      value={env.value}
                      data-ocid={`facilities.search_by_code.env.tab.${env.value}`}
                    >
                      {env.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-2">
              <label
                htmlFor="facilities-fid"
                className="text-foreground text-sm font-medium"
              >
                Facility code
              </label>
              <Input
                id="facilities-fid"
                type="text"
                value={fid}
                onChange={(e) => setFid(e.target.value)}
                placeholder="e.g. KMHFL-12345"
                autoComplete="off"
                disabled={!canTrigger}
                data-ocid="facilities.search_by_code.input"
              />
            </div>
            <Button
              type="submit"
              disabled={triggerDisabled}
              className="gap-1.5 sm:w-fit"
              data-ocid="facilities.search_by_code.button"
              title={canTrigger ? undefined : MEMBER_LOOKUP_TOOLTIP}
            >
              {lookupMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : !canTrigger ? (
                <Lock className="size-4" />
              ) : (
                <Search className="size-4" />
              )}
              Look up
            </Button>
          </div>
          {!canTrigger && (
            <p
              className="text-muted-foreground text-xs"
              data-ocid="facilities.search_by_code.member_notice"
            >
              {MEMBER_LOOKUP_TOOLTIP}
            </p>
          )}
        </form>

        <FacilityLookupResult status={status} />
      </CardContent>
    </Card>
  );
}

function FacilityLookupResult({ status }: { status: LookupStatus }) {
  if (status.kind === "idle") return null;

  if (status.kind === "loading") {
    return (
      <div
        className="bg-muted/40 flex items-center justify-center gap-2 rounded-lg p-4"
        data-ocid="facilities.search_by_code.loading_state"
      >
        <Loader2 className="text-primary size-5 animate-spin" />
        <span className="text-muted-foreground text-sm">
          Looking up facility…
        </span>
      </div>
    );
  }

  if (status.kind === "not-found") {
    return (
      <div
        className="bg-compliance-warn-soft text-compliance-warn flex items-center gap-2 rounded-lg p-4"
        data-ocid="facilities.search_by_code.empty_state"
      >
        <AlertTriangle className="size-5 shrink-0" />
        <p className="text-sm font-medium">
          No facility found for that code. Check the code and try again.
        </p>
      </div>
    );
  }

  if (status.kind === "error") {
    return (
      <div
        className="bg-compliance-fail-soft text-compliance-fail flex items-center gap-2 rounded-lg p-4"
        data-ocid="facilities.search_by_code.error_state"
      >
        <XCircle className="size-5 shrink-0" />
        <p className="text-sm font-medium break-words">
          Lookup failed: {status.message}
        </p>
      </div>
    );
  }

  return <FacilityCard facility={status.facility} />;
}

/** Inline verify result rendered inside a nearest-hospital card. */
function NearestVerifyResult({
  status,
  marker,
}: {
  status: LookupStatus;
  marker: string;
}) {
  if (status.kind === "idle") return null;

  if (status.kind === "loading") {
    return (
      <div
        className="bg-muted/40 mt-1 flex items-center gap-2 rounded-md p-2"
        data-ocid={`${marker}.loading_state`}
      >
        <Loader2 className="text-primary size-4 animate-spin" />
        <span className="text-muted-foreground text-xs">
          Verifying facility…
        </span>
      </div>
    );
  }

  if (status.kind === "not-found") {
    return (
      <div
        className="bg-compliance-warn-soft text-compliance-warn mt-1 flex items-center gap-2 rounded-md p-2"
        data-ocid={`${marker}.empty_state`}
      >
        <AlertTriangle className="size-4 shrink-0" />
        <p className="text-xs font-medium">
          No facility found for this hospital code.
        </p>
      </div>
    );
  }

  if (status.kind === "error") {
    return (
      <div
        className="bg-compliance-fail-soft text-compliance-fail mt-1 flex items-center gap-2 rounded-md p-2"
        data-ocid={`${marker}.error_state`}
      >
        <XCircle className="size-4 shrink-0" />
        <p className="text-xs font-medium break-words">
          Verification failed: {status.message}
        </p>
      </div>
    );
  }

  const facility = status.facility;
  const verified = isFacilityVerified(facility.verifiedAt);
  return (
    <div
      className="border-primary/30 bg-primary/5 mt-1 flex flex-col gap-2 rounded-md border p-3"
      data-ocid={marker}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-foreground truncate text-sm font-medium"
          data-ocid={`${marker}.name`}
        >
          {facility.facilityName || "Unnamed facility"}
        </span>
        {verified ? (
          <Badge
            className="bg-compliance-ok text-compliance-ok-foreground gap-1 text-xs"
            data-ocid={`${marker}.verified_badge`}
          >
            <CheckCircle2 className="size-3" />
            Verified
          </Badge>
        ) : (
          <Badge
            className="bg-compliance-warn-soft text-compliance-warn gap-1 text-xs"
            data-ocid={`${marker}.unverified_badge`}
          >
            <AlertTriangle className="size-3" />
            Unverified
          </Badge>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">KEPH level</dt>
          <dd
            className="text-foreground font-medium"
            data-ocid={`${marker}.keph_level`}
          >
            {facility.kephLevel || "—"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Facility level</dt>
          <dd
            className="text-foreground font-medium"
            data-ocid={`${marker}.facility_level`}
          >
            {facility.facilityLevel || "—"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Facility card (shared by lookup result)                            */
/* ------------------------------------------------------------------ */

function FacilityCard({
  facility,
  marker = "facilities.search_by_code.result",
}: {
  facility: FacilityRegistryResult;
  marker?: string;
}) {
  const verified = isFacilityVerified(facility.verifiedAt);
  return (
    <div
      className="border-primary/30 bg-primary/5 shadow-crimson flex flex-col gap-3 rounded-lg border p-4"
      data-ocid={marker}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-foreground truncate font-semibold">
              {facility.facilityName || "Unnamed facility"}
            </p>
            <p className="text-muted-foreground font-mono text-xs">
              FID: {facility.fid}
            </p>
          </div>
        </div>
        {verified ? (
          <Badge
            className="bg-compliance-ok text-compliance-ok-foreground gap-1"
            data-ocid={`${marker}.verified_badge`}
          >
            <CheckCircle2 className="size-3" />
            Verified
          </Badge>
        ) : (
          <Badge
            className="bg-compliance-warn-soft text-compliance-warn gap-1"
            data-ocid={`${marker}.unverified_badge`}
          >
            <AlertTriangle className="size-3" />
            Unverified
          </Badge>
        )}
      </div>
      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <DetailRow
          label="Region"
          value={facility.region || "—"}
          marker={`${marker}.region`}
        />
        <DetailRow
          label="Facility level"
          value={facility.facilityLevel || "—"}
          marker={`${marker}.facility_level`}
        />
        <DetailRow
          label="KEPH level"
          value={facility.kephLevel || "—"}
          marker={`${marker}.keph_level`}
        />
      </dl>
    </div>
  );
}

function DetailRow({
  label,
  value,
  marker,
}: {
  label: string;
  value: string;
  marker: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className="text-foreground text-right text-sm font-medium break-words"
        data-ocid={marker}
      >
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Region filter dropdown                                             */
/* ------------------------------------------------------------------ */

function RegionFilter({
  regions,
  value,
  onChange,
  marker = "facilities.region_filter",
}: {
  regions: string[];
  value: string;
  onChange: (v: string) => void;
  marker?: string;
}) {
  const options = useMemo(() => {
    const unique = Array.from(new Set(regions.filter((r) => r.trim() !== "")));
    unique.sort((a, b) => a.localeCompare(b));
    return unique;
  }, [regions]);

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={`${marker}.select`}
        className="text-foreground text-sm font-medium"
      >
        Region / county
      </label>
      <select
        id={`${marker}.select`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-input bg-background text-foreground flex h-10 w-full rounded-md border px-3 py-2 text-sm shadow-sm transition-colors focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50"
        data-ocid={`${marker}.select`}
      >
        <option value="all" data-ocid={`${marker}.option.all`}>
          All regions
        </option>
        {options.map((r) => (
          <option key={r} value={r} data-ocid={`${marker}.option.${r}`}>
            {r}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Use my location + manual fallback                                  */
/* ------------------------------------------------------------------ */

function FacilitiesLocationControls({
  geolocation,
  onAfterSetLocation,
}: {
  geolocation: ReturnType<typeof useGeolocation>;
  onAfterSetLocation?: () => void;
}) {
  const t = useT();
  const { location, loading, error, requestLocation } = geolocation;
  const [manualArea, setManualArea] = useState("");
  const [pinSet, setPinSet] = useState(false);

  const handleMapChange = useCallback(
    (result: { lat: number; lng: number; region: string; address: string }) => {
      setPinSet(true);
      requestLocation(result.lat, result.lng);
      onAfterSetLocation?.();
      const label = manualArea || result.address || result.region;
      if (label) {
        toast.success(
          t("facilities.location.areaSet").replace("{area}", label),
        );
      }
    },
    [manualArea, onAfterSetLocation, requestLocation, t],
  );

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinSet) return;
    const label = manualArea.trim();
    if (label) {
      toast.success(t("facilities.location.areaSet").replace("{area}", label));
    }
  };

  return (
    <Card
      className="border-border/60 shadow-crimson h-full"
      data-ocid="facilities.location.section"
    >
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <LocateFixed className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">
              {t("facilities.location.title")}
            </CardTitle>
            <CardDescription>
              {t("facilities.location.description")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <MapPicker
          onChange={handleMapChange}
          className="h-72 w-full overflow-hidden rounded-lg border border-border/60"
        />

        {location && (
          <div
            className="bg-facilities-distance-soft text-facilities-distance flex items-center gap-2 rounded-lg p-3 text-sm"
            data-ocid="facilities.location.resolved"
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-medium">
              {t("facilities.location.locationSet")} ·{" "}
              {(Number(location.latE7) / 1e7).toFixed(4)},{" "}
              {(Number(location.lngE7) / 1e7).toFixed(4)}
            </span>
          </div>
        )}

        {error && (
          <div
            className="bg-compliance-warn-soft text-compliance-warn flex items-start gap-2 rounded-lg p-3 text-sm"
            data-ocid="facilities.location.error_state"
          >
            <AlertTriangle className="size-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
        )}

        {/* Manual area/region input alongside the map picker */}
        <form
          onSubmit={handleManualSubmit}
          className="flex flex-col gap-3"
          data-ocid="facilities.location.manual_form"
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="facilities-area"
              className="text-foreground text-sm font-medium"
            >
              {t("facilities.location.areaLabel")}
            </label>
            <Input
              id="facilities-area"
              type="text"
              value={manualArea}
              onChange={(e) => setManualArea(e.target.value)}
              placeholder={t("facilities.location.areaPlaceholder")}
              autoComplete="off"
              data-ocid="facilities.location.area.input"
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={!pinSet}
            className="gap-1.5 w-fit"
            data-ocid="facilities.location.manual_submit_button"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MapPin className="size-4" />
            )}
            {t("facilities.location.setManually")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Distance badge                                                     */
/* ------------------------------------------------------------------ */

export function DistanceBadge({
  distanceMeters,
  marker = "facilities.distance_badge",
}: {
  distanceMeters: bigint;
  marker?: string;
}) {
  return (
    <Badge
      className="bg-facilities-distance text-facilities-distance-foreground gap-1"
      data-ocid={marker}
    >
      <MapPin className="size-3" />
      {distanceKm(distanceMeters)} km
    </Badge>
  );
}
