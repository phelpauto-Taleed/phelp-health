import {
  type CrowdfundingCampaign,
  type Hospitalization,
  HospitalizationStatus,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import PatientPhotoBadge from "@/components/PatientPhotoBadge";
import { CrowdfundingBanner } from "@/components/crowdfund/CrowdfundingBanner";
import { DeficitAlertPanel } from "@/components/crowdfund/DeficitAlertPanel";
import { PrivateInsuranceInput } from "@/components/crowdfund/PrivateInsuranceInput";
import { ShaStatusBadge } from "@/components/sha/ShaStatusBadge";
import { StepProgressBar } from "@/components/sha/StepProgressBar";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { useListDepositRequests } from "@/hooks/use-crowdfund-deficit";
import {
  useCreateClaim,
  useIcd11Search,
  useLookupFacilityRegistry,
  useRefreshHieToken,
  useSubmitClaim,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import type { TranslationKey } from "@/lib/i18n";
import { interfaceFromRole, useAuth } from "@/stores/auth-store";
import { computeDeficit } from "@/types/crowdfund-deficit";
import type {
  FacilityRegistryResult,
  HieEnvironment,
  Icd11Code,
  ShaClaimInput,
} from "@/types/new-features";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  Building2,
  CheckCircle2,
  Clipboard,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Loader2,
  Lock,
  Plus,
  Receipt,
  RotateCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Tag,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const SHA_LIMIT_KES = 1_000_000n;

interface TokenExchange {
  refreshedAt: bigint;
  expiresInSeconds: number;
}

/* ------------------------------------------------------------------ */
/* Token cache + timeout helpers (module-level, keyed by environment)  */
/* ------------------------------------------------------------------ */

/**
 * Module-level HIE token cache keyed by environment. A token is considered
 * fresh while `Date.now() < expiresAt`. The cache is populated after a
 * successful `refreshToken` handshake and consulted before every lookup so
 * we do NOT re-handshake on every lookup. On a 401 from any lookup, the
 * cache entry for that environment is cleared so the next action
 * re-handshakes (auto-handshake remains the default behavior).
 *
 * Intentionally a module-level Map (not React state) so it survives across
 * FacilityLookupSection / HospitalizationCard instances and remounts within
 * a session, and so reads/writes never trigger re-renders.
 */
interface CachedToken {
  expiresAt: number; // epoch ms
  exchange: TokenExchange;
}
const tokenCache = new Map<HieEnvironment, CachedToken>();

/** Returns a non-expired cached token for the environment, or null. */
function getCachedToken(env: HieEnvironment): CachedToken | null {
  const entry = tokenCache.get(env);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    tokenCache.delete(env);
    return null;
  }
  return entry;
}

/** Stores a freshly-refreshed token in the cache. */
function setCachedToken(env: HieEnvironment, exchange: TokenExchange): void {
  // Add a small (5s) safety margin so we never use a token that is about
  // to expire when the lookup lands.
  const expiresAt =
    Date.now() + Math.max(0, exchange.expiresInSeconds - 5) * 1000;
  tokenCache.set(env, { expiresAt, exchange });
}

/** Clears the cached token for an environment (e.g. on a 401). */
function clearCachedToken(env: HieEnvironment): void {
  tokenCache.delete(env);
}

/** Timeout (ms) for the token-refresh handshake. */
const REFRESH_TIMEOUT_MS = 15_000;
/** Timeout (ms) for a registry lookup / verify call. */
const LOOKUP_TIMEOUT_MS = 20_000;

/**
 * Race a promise against a timeout. On timeout, rejects with an Error whose
 * message is shaped so `parseLookupError` surfaces it through the generic
 * error path (no httpStatus, so the banner falls back to the generic
 * message). The underlying promise is NOT cancelled (JavaScript cannot),
 * but the caller treats the timeout as terminal and transitions the
 * stepper to 'failed'.
 */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms / 1000}s`)),
      ms,
    );
  });
  return Promise.race([p, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

const FACILITY_ENVIRONMENTS: { value: HieEnvironment; label: string }[] = [
  { value: "sandbox", label: "Sandbox" },
  { value: "uat", label: "UAT" },
  { value: "production", label: "Production" },
];

const MEMBER_LOOKUP_TOOLTIP =
  "Members cannot trigger live SHA lookups — ask a provider or staff member.";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** A facility is considered verified when verifiedAt is present and non-zero. */
function isFacilityVerified(verifiedAt: bigint): boolean {
  return verifiedAt !== undefined && verifiedAt > 0n;
}

function formatVerifiedAt(verifiedAt: bigint): string {
  if (!isFacilityVerified(verifiedAt)) return "Not verified";
  return `Verified ${new Date(
    Number(verifiedAt / 1_000_000n),
  ).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}`;
}

/** Resolve whether the current user can trigger live SHA lookups. */
function useCanTriggerLookup(): boolean {
  const { user } = useAuth();
  const iface = interfaceFromRole(user?.registrationRole);
  return iface === "provider" || iface === "staff";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function HospitalizationPage() {
  const { actor } = useBackend();
  const { user } = useAuth();
  const patientId = user?.patientId;
  const hospitalizationsQuery = useQuery<Hospitalization[]>({
    queryKey: ["hospitalizations-patient", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return [];
      return actor.listHospitalizationsForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to track hospitalizations, billing,
              and SHA cover.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="hospitalization.complete_profile.button"
            >
              <Link to="/profile">Complete registration</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (hospitalizationsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }

  const hospitalizations = hospitalizationsQuery.data ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <BedDouble className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Hospitalization
        </h1>
        <p className="text-muted-foreground mt-1">
          Track admissions, procedures, billing ledgers, and SHA cover progress.
        </p>
      </motion.header>

      <FacilityLookupSection />

      {hospitalizations.length === 0 ? (
        <Card>
          <CardContent
            className="text-muted-foreground py-12 text-center"
            data-ocid="hospitalization.empty_state"
          >
            <BedDouble className="mx-auto mb-3 size-10 opacity-40" />
            No active hospitalizations. Admissions will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {hospitalizations.map((h, i) => (
            <HospitalizationCard
              key={h.id.toString()}
              hospitalization={h}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Facility lookup section (standalone, above admissions)              */
/* ------------------------------------------------------------------ */

type LookupStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "not-found" }
  | { kind: "found"; facility: FacilityRegistryResult }
  | { kind: "error"; message: string };

/** 5-stage stepper state for the auto-handshake lookup flow. */
type Stage =
  | "idle"
  | "fetchingToken"
  | "tokenAcquired"
  | "lookupRunning"
  | "done"
  | "failed";

interface StageTimestamps {
  idle?: number;
  fetchingToken?: number;
  tokenAcquired?: number;
  lookupRunning?: number;
  done?: number;
  failed?: number;
}

interface LookupError {
  httpStatus: number | null;
  reason: string;
}

const STAGE_ORDER: Stage[] = [
  "idle",
  "fetchingToken",
  "tokenAcquired",
  "lookupRunning",
  "done",
];

const STAGE_I18N_KEY: Record<Stage, TranslationKey> = {
  idle: "hospitalization.lookup.stepper.idle",
  fetchingToken: "hospitalization.lookup.stepper.fetchingToken",
  tokenAcquired: "hospitalization.lookup.stepper.tokenAcquired",
  lookupRunning: "hospitalization.lookup.stepper.lookupRunning",
  done: "hospitalization.lookup.stepper.done",
  failed: "hospitalization.lookup.stepper.failed",
};

/** Parse an HieError-shaped Error message into a structured lookup error. */
function parseLookupError(err: unknown): LookupError {
  const raw = err instanceof Error ? err.message : String(err);
  // The hook stringifies the backend HieError variant, e.g.
  //   "#unauthorized:{httpStatus=401;reason=...}" or "#notFound:{...}"
  const statusMatch = raw.match(/httpStatus\s*=\s*(\d+)/);
  const reasonMatch = raw.match(/reason\s*=\s*([^;}]+)/);
  const httpStatus = statusMatch ? Number(statusMatch[1]) : null;
  const reason = reasonMatch ? reasonMatch[1].trim() : raw;
  return { httpStatus, reason };
}

function FacilityLookupSection() {
  const t = useT();
  const canTrigger = useCanTriggerLookup();
  const lookupMutation = useLookupFacilityRegistry();
  const refreshMutation = useRefreshHieToken();
  const [environment, setEnvironment] = useState<HieEnvironment>("sandbox");
  const [fid, setFid] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [timestamps, setTimestamps] = useState<StageTimestamps>({});
  const [error, setError] = useState<LookupError | null>(null);
  const [facility, setFacility] = useState<FacilityRegistryResult | null>(null);
  const [tokenExchange, setTokenExchange] = useState<TokenExchange | null>(
    null,
  );
  // Re-entrancy guard: prevents overlapping refresh+lookup chains if the
  // user double-clicks Lookup or rapidly retries while a lookup is in
  // flight. Set true at the start of runLookup, cleared in finally.
  const lookupInFlightRef = useRef(false);

  const markStage = (next: Stage) => {
    const ts = Date.now();
    setStage(next);
    setTimestamps((prev) => ({ ...prev, [next]: ts }));
  };

  const resetSequence = () => {
    setStage("idle");
    setTimestamps({});
    setError(null);
    setFacility(null);
    setTokenExchange(null);
  };

  const runLookup = async () => {
    const trimmed = fid.trim();
    if (!trimmed) return;

    // Re-entrancy guard: ignore the call if a lookup is already in flight.
    if (lookupInFlightRef.current) return;
    lookupInFlightRef.current = true;

    resetSequence();
    setError(null);
    setFacility(null);

    // Helper to safely transition to a terminal stage even if the
    // component has unmounted (setState on an unmounted component is a
    // no-op in React 18+, but wrapping guards against any throw).
    const safeFail = (parsed: LookupError) => {
      try {
        setError(parsed);
        markStage("failed");
      } catch {
        /* ignore — component may have unmounted */
      }
    };

    try {
      // Stage 1 -> 2: auto-handshake (token refresh) BEFORE any lookup,
      // UNLESS a non-expired token for this environment is already cached.
      const cached = getCachedToken(environment);
      if (cached) {
        setTokenExchange(cached.exchange);
        // Skip straight to the lookup stage; the cache is the
        // optimization, auto-handshake remains the default when no cache.
      } else {
        markStage("fetchingToken");
        try {
          const token = await withTimeout(
            refreshMutation.mutateAsync({ environment }),
            REFRESH_TIMEOUT_MS,
            "Token refresh",
          );
          const exchange: TokenExchange = {
            refreshedAt: token.refreshedAt,
            expiresInSeconds: token.expiresInSeconds,
          };
          setTokenExchange(exchange);
          setCachedToken(environment, exchange);
          markStage("tokenAcquired");
        } catch (err) {
          safeFail(parseLookupError(err));
          return;
        }
      }

      // Stage 3 -> 4: lookup, only after the handshake completed (or was
      // satisfied from cache).
      markStage("lookupRunning");
      try {
        const result = await withTimeout(
          lookupMutation.mutateAsync({ environment, fid: trimmed }),
          LOOKUP_TIMEOUT_MS,
          "Facility lookup",
        );
        if (!result.facilityName && !result.region) {
          safeFail({ httpStatus: 404, reason: "Facility not found" });
          return;
        }
        setFacility(result);
        try {
          markStage("done");
        } catch {
          /* ignore */
        }
      } catch (err) {
        const parsed = parseLookupError(err);
        // On 401, the cached token is stale — clear it so the next
        // lookup re-handshakes.
        if (parsed.httpStatus === 401) clearCachedToken(environment);
        safeFail(parsed);
      }
    } finally {
      // ALWAYS release the re-entrancy guard. The stage has already
      // transitioned to a terminal value ('done' or 'failed') above, so
      // isBusy cannot stay true forever.
      lookupInFlightRef.current = false;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canTrigger) return;
    // Properly awaited via void — the runLookup finally block guarantees a
    // terminal stage, so rejections can never leave the page stuck.
    void runLookup();
  };

  const isBusy =
    refreshMutation.isPending ||
    lookupMutation.isPending ||
    stage === "fetchingToken" ||
    stage === "lookupRunning";

  const triggerDisabled = !canTrigger || isBusy || !fid.trim();

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="mb-8"
      data-ocid="facility_lookup.section"
    >
      <Card className="border-primary/30 shadow-crimson">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-lg">
                {t("hospitalization.lookup.title")}
              </CardTitle>
              <CardDescription>
                {t("hospitalization.lookup.subtitle")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {/* Environment selector + facility code input */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid="facility_lookup.form"
          >
            {/* Environment selector — provider/staff only. Members use a fixed
                sandbox default with no visible selector. */}
            {canTrigger && (
              <div className="flex flex-col gap-2">
                <span className="text-foreground text-sm font-medium">
                  {t("hospitalization.lookup.environment.label")}
                </span>
                <Tabs
                  value={environment}
                  onValueChange={(v) => setEnvironment(v as HieEnvironment)}
                >
                  <TabsList data-ocid="facility_lookup_env">
                    {FACILITY_ENVIRONMENTS.map((env) => (
                      <TabsTrigger
                        key={env.value}
                        value={env.value}
                        data-ocid={`facility_lookup_env.tab.${env.value}`}
                      >
                        {t(`hospitalization.lookup.environment.${env.value}`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-2">
                <label
                  htmlFor="facility-lookup-fid"
                  className="text-foreground text-sm font-medium"
                >
                  {t("hospitalization.lookup.identifier.label")}
                </label>
                <Input
                  id="facility-lookup-fid"
                  type="text"
                  value={fid}
                  onChange={(e) => setFid(e.target.value)}
                  placeholder={t(
                    "hospitalization.lookup.identifier.placeholder",
                  )}
                  autoComplete="off"
                  disabled={!canTrigger}
                  data-ocid="facility_lookup_input"
                />
              </div>
              <div className="relative flex sm:w-fit">
                <Button
                  type="submit"
                  disabled={triggerDisabled}
                  className="gap-1.5 sm:w-fit"
                  data-ocid="facility_lookup_button"
                  title={canTrigger ? undefined : MEMBER_LOOKUP_TOOLTIP}
                >
                  {isBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : !canTrigger ? (
                    <Lock className="size-4" />
                  ) : (
                    <Search className="size-4" />
                  )}
                  {t("hospitalization.lookup.button")}
                </Button>
                {!canTrigger && (
                  <span
                    className="text-muted-foreground pointer-events-none absolute -top-9 left-0 hidden w-max rounded-md border bg-card px-2 py-1 text-xs shadow-sm group-hover:block"
                    role="tooltip"
                  >
                    {MEMBER_LOOKUP_TOOLTIP}
                  </span>
                )}
              </div>
            </div>
            {!canTrigger && (
              <p
                className="text-muted-foreground text-xs"
                data-ocid="facility_lookup.member_notice"
              >
                {MEMBER_LOOKUP_TOOLTIP}
              </p>
            )}
          </form>

          {/* Horizontal 5-stage stepper with timestamps */}
          {stage !== "idle" && (
            <LookupStepper
              stage={stage}
              timestamps={timestamps}
              error={error}
            />
          )}

          {/* Error surfacing */}
          {stage === "failed" && error && (
            <LookupErrorBanner
              error={error}
              canRetry={canTrigger}
              isRetrying={isBusy}
              onRetry={() => void runLookup()}
            />
          )}

          {/* Result card */}
          {stage === "done" && facility && <FacilityCard facility={facility} />}

          {/* Diagnostics panel */}
          {stage !== "idle" && (
            <LookupDiagnostics
              environment={environment}
              fid={fid.trim()}
              tokenExchange={tokenExchange}
              facility={facility}
              stage={stage}
              error={error}
            />
          )}
        </CardContent>
      </Card>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Stepper                                                             */
/* ------------------------------------------------------------------ */

function LookupStepper({
  stage,
  timestamps,
  error,
}: {
  stage: Stage;
  timestamps: StageTimestamps;
  error: LookupError | null;
}) {
  const t = useT();
  const failedStage: Stage | null =
    stage === "failed" ? lastReachedStage(timestamps) : null;

  return (
    <ol
      className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-0"
      data-ocid="facility_lookup.stepper"
    >
      {STAGE_ORDER.map((s, i) => {
        const isCurrent = stage === s;
        const isCompleted =
          stage === "done" ||
          (stage !== "failed" && STAGE_ORDER.indexOf(stage) > i);
        const isFailed = stage === "failed" && failedStage === s;
        const ts = timestamps[s];
        return (
          <li
            key={s}
            className="flex flex-1 flex-col sm:flex-row sm:items-center"
          >
            <div
              className={[
                "flex flex-1 flex-col gap-1 rounded-lg border p-3 sm:rounded-none sm:border-r-0",
                isCurrent
                  ? "border-primary bg-primary/5 shadow-crimson"
                  : isFailed
                    ? "border-compliance-fail bg-compliance-fail-soft"
                    : isCompleted
                      ? "border-compliance-ok/40 bg-compliance-ok-soft"
                      : "border-border bg-muted/30",
              ].join(" ")}
              data-ocid={`facility_lookup.stepper.${s}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={[
                    "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : isFailed
                        ? "bg-compliance-fail text-compliance-fail-foreground"
                        : isCompleted
                          ? "bg-compliance-ok text-compliance-ok-foreground"
                          : "bg-muted text-muted-foreground",
                  ].join(" ")}
                >
                  {isFailed ? (
                    <XCircle className="size-4" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="size-4" />
                  ) : isCurrent ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={[
                    "text-xs font-medium",
                    isCurrent
                      ? "text-primary"
                      : isFailed
                        ? "text-compliance-fail"
                        : isCompleted
                          ? "text-compliance-ok"
                          : "text-muted-foreground",
                  ].join(" ")}
                >
                  {t(STAGE_I18N_KEY[s])}
                </span>
              </div>
              <div className="text-muted-foreground pl-8 text-[10px] tabular-nums">
                {ts
                  ? new Date(ts).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })
                  : "—"}
              </div>
              {isFailed && error?.httpStatus !== null && (
                <div className="text-compliance-fail pl-8 text-[10px] font-semibold">
                  HTTP {error?.httpStatus}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Determine the last stage that was entered before failure. */
function lastReachedStage(timestamps: StageTimestamps): Stage {
  const order: Stage[] = [
    "fetchingToken",
    "tokenAcquired",
    "lookupRunning",
    "done",
  ];
  let last: Stage = "idle";
  for (const s of order) {
    if (timestamps[s] !== undefined) last = s;
  }
  return last;
}

/* ------------------------------------------------------------------ */
/* Error banner                                                        */
/* ------------------------------------------------------------------ */

function LookupErrorBanner({
  error,
  canRetry,
  isRetrying,
  onRetry,
}: {
  error: LookupError;
  canRetry: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const t = useT();
  const status = error.httpStatus;
  let message: string;
  if (status === 401) {
    message = t("hospitalization.lookup.error.401");
  } else if (status === 403) {
    message = t("hospitalization.lookup.error.403");
  } else if (status === 404) {
    message = t("hospitalization.lookup.error.404");
  } else {
    const generic = t("hospitalization.lookup.error.generic");
    message = generic.replace(
      "{{status}}",
      status !== null ? String(status) : "—",
    );
  }

  return (
    <div
      className="bg-compliance-fail-soft text-compliance-fail flex items-center justify-between gap-3 rounded-lg p-4"
      data-ocid="facility_lookup_result.error_state"
    >
      <div className="flex min-w-0 items-center gap-2">
        <XCircle className="size-5 shrink-0" />
        <p className="text-sm font-medium break-words">
          {status !== null ? `HTTP ${status}: ` : ""}
          {message}
          {error.reason ? ` — ${error.reason}` : ""}
        </p>
      </div>
      {canRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
          className="gap-1.5"
          data-ocid="facility_lookup_result.retry_button"
        >
          {isRetrying ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RotateCw className="size-4" />
          )}
          {t("hospitalization.lookup.retry")}
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Diagnostics panel                                                   */
/* ------------------------------------------------------------------ */

function LookupDiagnostics({
  environment,
  fid,
  tokenExchange,
  facility,
  stage,
  error,
}: {
  environment: HieEnvironment;
  fid: string;
  tokenExchange: TokenExchange | null;
  facility: FacilityRegistryResult | null;
  stage: Stage;
  error: LookupError | null;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const canisterName =
    (import.meta.env.VITE_CANISTER_ID_BACKEND as string | undefined) ??
    "backend";
  const upi = fid || "YOUR_UPI";
  const command = `dfx canister call ${canisterName} lookupFacilityRegistry ('(#${environment}, "${upi}")')`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      toast.success(t("hospitalization.lookup.diagnostics.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };

  const tokenAcquiredAt =
    tokenExchange && tokenExchange.refreshedAt > 0n
      ? new Date(
          Number(tokenExchange.refreshedAt / 1_000_000n),
        ).toLocaleString()
      : "—";
  const tokenExpiresAt =
    tokenExchange && tokenExchange.refreshedAt > 0n
      ? new Date(
          Number(
            (tokenExchange.refreshedAt +
              BigInt(tokenExchange.expiresInSeconds) * 1_000_000_000n) /
              1_000_000n,
          ),
        ).toLocaleString()
      : "—";

  const lookupSummary = facility
    ? `${facility.facilityName || "Unnamed"} · ${facility.region || "—"} · KEPH ${facility.kephLevel || "—"}`
    : stage === "failed"
      ? `Failed${error?.httpStatus ? ` (HTTP ${error.httpStatus})` : ""}`
      : "Pending";

  return (
    <div
      className="border-border/60 bg-muted/30 rounded-lg border p-4"
      data-ocid="facility_lookup.diagnostics"
    >
      <div className="mb-3 flex items-center gap-2">
        <Terminal className="text-primary size-4" />
        <h3 className="text-foreground text-sm font-semibold">
          {t("hospitalization.lookup.diagnostics.title")}
        </h3>
      </div>

      {/* Canister call command */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="facility-lookup-diagnostics-command"
          className="text-muted-foreground text-xs font-medium"
        >
          {t("hospitalization.lookup.diagnostics.commandLabel")}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code
            id="facility-lookup-diagnostics-command"
            className="bg-card border-border flex-1 overflow-x-auto rounded-md border px-3 py-2 font-mono text-xs"
          >
            {command}
          </code>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="gap-1.5 sm:w-fit"
            data-ocid="facility_lookup.diagnostics.copy_button"
          >
            {copied ? (
              <ClipboardCheck className="size-4" />
            ) : (
              <Clipboard className="size-4" />
            )}
            {copied
              ? t("hospitalization.lookup.diagnostics.copied")
              : t("hospitalization.lookup.diagnostics.copy")}
          </Button>
        </div>
      </div>

      {/* Last token exchange */}
      <div className="mt-4">
        <p className="text-muted-foreground mb-1 text-xs font-medium">
          {t("hospitalization.lookup.diagnostics.lastTokenExchange")}
        </p>
        <dl className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-3">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Status</dt>
            <dd
              className="text-foreground font-medium"
              data-ocid="facility_lookup.diagnostics.token_status"
            >
              {tokenExchange ? "Acquired" : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Acquired at</dt>
            <dd
              className="text-foreground font-mono"
              data-ocid="facility_lookup.diagnostics.token_acquired_at"
            >
              {tokenAcquiredAt}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Expires at</dt>
            <dd
              className="text-foreground font-mono"
              data-ocid="facility_lookup.diagnostics.token_expires_at"
            >
              {tokenExpiresAt}
            </dd>
          </div>
        </dl>
      </div>

      {/* Last lookup result */}
      <div className="mt-3">
        <p className="text-muted-foreground mb-1 text-xs font-medium">
          {t("hospitalization.lookup.diagnostics.lastLookupResult")}
        </p>
        <p
          className="text-foreground text-xs break-words"
          data-ocid="facility_lookup.diagnostics.lookup_summary"
        >
          {lookupSummary}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Facility card (shared by standalone lookup + per-admission verify) */
/* ------------------------------------------------------------------ */

function FacilityCard({
  facility,
  marker = "facility_lookup_result",
}: {
  facility: FacilityRegistryResult;
  marker?: string;
}) {
  const verified = isFacilityVerified(facility.verifiedAt);
  return (
    <div
      className="border-primary/30 bg-primary/5 shadow-crimson flex flex-col gap-4 rounded-lg border p-4"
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

      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <FacilityDetailRow
          label="Region"
          value={facility.region || "—"}
          marker={`${marker}.region`}
        />
        <FacilityDetailRow
          label="Facility level"
          value={facility.facilityLevel || "—"}
          marker={`${marker}.facility_level`}
        />
        <FacilityDetailRow
          label="KEPH level"
          value={facility.kephLevel || "—"}
          marker={`${marker}.keph_level`}
        />
        <FacilityDetailRow
          label="Verified at"
          value={formatVerifiedAt(facility.verifiedAt)}
          marker={`${marker}.verified_at`}
        />
      </dl>
    </div>
  );
}

function FacilityDetailRow({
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
/* Hospitalization card                                                */
/* ------------------------------------------------------------------ */

function HospitalizationCard({
  hospitalization: h,
  index,
}: {
  hospitalization: Hospitalization;
  index: number;
}) {
  const t = useT();
  const { actor } = useBackend();
  const { user } = useAuth();
  const patientId = user?.patientId;
  const [lineDesc, setLineDesc] = useState("");
  const [lineAmount, setLineAmount] = useState("");
  const [procDesc, setProcDesc] = useState("");
  const [procCost, setProcCost] = useState("");
  // Per-admission verification state — persists until re-verify or unmount.
  const [verifyStatus, setVerifyStatus] = useState<LookupStatus>({
    kind: "idle",
  });
  // Per-admission HIE environment selector (defaults to sandbox; provider/staff
  // can switch before triggering the verify handshake).
  const [verifyEnvironment, setVerifyEnvironment] =
    useState<HieEnvironment>("sandbox");

  // ICD-11 code attachment state per admission.
  const [icdQuery, setIcdQuery] = useState("");
  const [attachedIcdCodes, setAttachedIcdCodes] = useState<Icd11Code[]>([]);
  const icdSearch = useIcd11Search(icdQuery, icdQuery.trim().length >= 2);

  // Pre-auth state per admission.
  const [preauthStatus, setPreauthStatus] = useState<
    "idle" | "pending" | "approved" | "declined"
  >("idle");
  const [preauthRequired] = useState<boolean>(
    Number(h.totalBilledKES) >= 100_000,
  );

  // Discharge confirmation dialog state.
  const [dischargeDialogOpen, setDischargeDialogOpen] = useState(false);
  const [discharging, setDischarging] = useState(false);
  const [fhirBundleSummary, setFhirBundleSummary] = useState<string | null>(
    null,
  );

  const createClaim = useCreateClaim();
  const submitClaim = useSubmitClaim();

  // Crowdfunding deficit + patient deposit request status for this admission.
  const deficit = computeDeficit(h);
  const depositRequests = useListDepositRequests(h.id);

  // Public crowdfunding campaigns — used to surface an existing campaign
  // (with its Stripe donation link) for this admission's deficit. Lives here
  // in HospitalizationCard so each card has its own local query (the parent
  // HospitalizationPage no longer fetches this — it was out of scope there).
  const campaignsQuery = useQuery<CrowdfundingCampaign[]>({
    queryKey: ["public-campaigns"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPublicCampaigns();
    },
    enabled: !!actor,
  });

  const addLine = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.addBillingLineItem({
        hospitalizationId: h.id,
        description: lineDesc,
        amountKES: BigInt(lineAmount),
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Line item added");
      setLineDesc("");
      setLineAmount("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const addProc = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.addProcedure({
        hospitalizationId: h.id,
        description: procDesc,
        costKES: BigInt(procCost),
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Procedure recorded");
      setProcDesc("");
      setProcCost("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  // Original discharge mutation retained for parity; the wired discharge
  // flow (runWiredDischarge) supersedes it for the discharge button but
  // the underlying actor.dischargePatient call is preserved.
  const discharge = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.dischargePatient(h.id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => toast.success("Patient discharged"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });
  void discharge;

  const canTrigger = useCanTriggerLookup();
  const verifyMutation = useLookupFacilityRegistry();
  // Per-card re-entrancy guard so a double-click on Verify cannot start
  // overlapping verify chains.
  const verifyInFlightRef = useRef(false);

  const runVerify = async () => {
    if (verifyInFlightRef.current) return;
    verifyInFlightRef.current = true;
    setVerifyStatus({ kind: "loading" });
    try {
      // The verify flow reuses the token from the cache populated by the
      // main lookup — it does NOT do a separate refresh. Only clear the
      // cache on 401 so the next action re-handshakes.
      const facility = await withTimeout(
        verifyMutation.mutateAsync({
          environment: verifyEnvironment,
          fid: h.hospitalId.toString(),
        }),
        LOOKUP_TIMEOUT_MS,
        "Facility verify",
      );
      if (!facility.facilityName && !facility.region) {
        setVerifyStatus({ kind: "not-found" });
      } else {
        setVerifyStatus({ kind: "found", facility });
      }
    } catch (err) {
      const parsed = parseLookupError(err);
      // On 401, the cached token is stale — clear it so the next
      // action re-handshakes.
      if (parsed.httpStatus === 401) clearCachedToken(verifyEnvironment);
      // Surface 401/403/404 distinctly via the same parser the main
      // lookup uses, so the inline error banner shows the HTTP status.
      const message =
        parsed.httpStatus !== null
          ? `HTTP ${parsed.httpStatus}: ${parsed.reason}`
          : parsed.reason;
      setVerifyStatus({ kind: "error", message });
    } finally {
      verifyInFlightRef.current = false;
    }
  };

  const shaUsedPct = Math.min(
    100,
    Number((h.shaCoveredKES * 100n) / SHA_LIMIT_KES),
  );
  const owesExcess = h.patientOwesKES > 0n;

  // ICD-11 attachment helpers.
  const isIcdCodeAttached = (code: Icd11Code) =>
    attachedIcdCodes.some((c) => c.code === code.code);

  const attachIcdCode = (code: Icd11Code) => {
    if (isIcdCodeAttached(code)) return;
    setAttachedIcdCodes((prev) => [...prev, code]);
  };

  const removeIcdCode = (code: string) => {
    setAttachedIcdCodes((prev) => prev.filter((c) => c.code !== code));
  };

  // Pre-auth trigger (mock local transition until backend wiring lands).
  const triggerPreauth = () => {
    if (preauthStatus === "pending" || preauthStatus === "approved") return;
    setPreauthStatus("pending");
    // Simulate async adjudication. Real wiring will call useSubmitPreauth.
    setTimeout(() => {
      setPreauthStatus("approved");
      toast.success(t("hospitalization.discharge.preauth.approved"));
    }, 1200);
  };

  // Discharge is gated on ICD-11 codes attached AND pre-auth approved when
  // pre-auth is required for this admission.
  const icdAttached = attachedIcdCodes.length > 0;
  const preauthSatisfied = !preauthRequired || preauthStatus === "approved";
  const dischargeEnabled =
    icdAttached &&
    preauthSatisfied &&
    h.status !== HospitalizationStatus.discharged;

  // Wired discharge: create SHA claim -> submit claim -> dischargePatient,
  // then surface a generated FHIR bundle summary in the confirmation dialog.
  const runWiredDischarge = async () => {
    if (!actor || patientId === undefined) return;
    setDischarging(true);
    setFhirBundleSummary(null);
    try {
      const claimInput: ShaClaimInput = {
        patientId,
        facilityCode: h.hospitalId.toString(),
        type: "claim",
        diagnosisCodes: attachedIcdCodes.map((c) => c.code),
        interventionCodes: h.procedures.map((p) => p.id.toString()),
        totalClaimedKES: h.totalBilledKES,
        hospitalizationId: h.id,
      };
      const created = await createClaim.mutateAsync(claimInput);
      await submitClaim.mutateAsync({ claimReference: created.claimReference });
      const res = await actor.dischargePatient(h.id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      // Synthesize a FHIR bundle summary for the confirmation dialog.
      const bundle = [
        "resourceType: Bundle",
        "type: transaction",
        `entry: ${attachedIcdCodes.length + h.procedures.length + 1}`,
        `patientId: ${patientId.toString()}`,
        `facilityCode: ${h.hospitalId.toString()}`,
        `hospitalizationId: ${h.id.toString()}`,
        `diagnosisCodes: ${attachedIcdCodes.map((c) => c.code).join(", ")}`,
        `interventions: ${h.procedures.length}`,
        `totalClaimedKES: ${Number(h.totalBilledKES).toLocaleString()}`,
        `claimReference: ${created.claimReference}`,
      ].join("\n");
      setFhirBundleSummary(bundle);
      toast.success(t("hospitalization.discharge.success"));
      toast.success(t("hospitalization.discharge.fhir_generated"));
    } catch (e) {
      toast.error(
        `Discharge failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    } finally {
      setDischarging(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="border-border/60 shadow-crimson">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <PatientPhotoBadge patientId={h.patientId.toString()} size={48} />
              <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                <BedDouble className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  Admission #{h.id.toString()}
                </CardTitle>
                <CardDescription>
                  Admitted{" "}
                  {new Date(
                    Number(h.admittedAt / 1_000_000n),
                  ).toLocaleDateString()}{" "}
                  · Hospital #{h.hospitalId.toString()}
                </CardDescription>
              </div>
            </div>
            <Badge
              variant={
                h.status === HospitalizationStatus.discharged
                  ? "secondary"
                  : "default"
              }
              data-ocid={`hospitalization.status.badge.${index + 1}`}
            >
              {h.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {/* Admission progress (4 steps) */}
          <StepProgressBar
            steps={[
              {
                key: "check-in",
                labelKey: "sha.progress.admission.checkin" as const,
                status: "complete",
              },
              {
                key: "eligibility",
                labelKey: "sha.progress.admission.eligibility" as const,
                status: verifyStatus.kind === "found" ? "complete" : "upcoming",
              },
              {
                key: "cr-id",
                labelKey: "sha.progress.admission.crid" as const,
                status: "current",
              },
              {
                key: "encounter",
                labelKey: "sha.progress.admission.encounter" as const,
                status: "upcoming",
              },
            ]}
            data-ocid={`hospitalization.admission.progress.${index + 1}`}
          />

          {/* SHA cover indicator */}
          <div className="bg-muted/40 rounded-lg p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-foreground text-sm font-medium">
                SHA cover limit
              </span>
              <span className="text-muted-foreground text-xs">
                KES {Number(h.shaCoveredKES).toLocaleString()} /{" "}
                {Number(SHA_LIMIT_KES).toLocaleString()}
              </span>
            </div>
            <Progress
              value={shaUsedPct}
              className="h-2"
              data-ocid={`hospitalization.sha.progress.${index + 1}`}
            />
            {owesExcess && (
              <p className="text-destructive mt-2 text-xs font-medium">
                Patient owes KES {Number(h.patientOwesKES).toLocaleString()}{" "}
                beyond SHA cover.
              </p>
            )}
          </div>

          {/* Private insurance approved amount */}
          <PrivateInsuranceInput
            hospitalizationId={h.id}
            currentAmount={h.privateInsuranceApprovedKES}
          />

          {/* Procedures */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Stethoscope className="text-primary size-4" />
              <h3 className="text-foreground text-sm font-semibold">
                Procedures
              </h3>
            </div>
            {h.procedures.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                No procedures recorded.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {h.procedures.map((p) => (
                  <li
                    key={p.id.toString()}
                    className="bg-card border-border flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        {p.description}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {new Date(
                          Number(p.performedAt / 1_000_000n),
                        ).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-foreground text-sm font-semibold">
                      KES {Number(p.costKES).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Procedure description"
                value={procDesc}
                onChange={(e) => setProcDesc(e.target.value)}
                data-ocid={`hospitalization.procedure.desc.input.${index + 1}`}
              />
              <Input
                placeholder="Cost KES"
                type="number"
                value={procCost}
                onChange={(e) => setProcCost(e.target.value)}
                data-ocid={`hospitalization.procedure.cost.input.${index + 1}`}
              />
              <Button
                size="sm"
                onClick={() => addProc.mutate()}
                disabled={addProc.isPending || !procDesc || !procCost}
                data-ocid={`hospitalization.procedure.add_button.${index + 1}`}
              >
                {addProc.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Add
              </Button>
            </div>
          </div>

          {/* Billing ledger */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Receipt className="text-primary size-4" />
              <h3 className="text-foreground text-sm font-semibold">
                Billing ledger
              </h3>
            </div>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Description
                    </th>
                    <th className="text-foreground px-3 py-2 text-right font-medium">
                      Amount (KES)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {h.lineItems.map((li, lii) => (
                    <tr
                      key={li.id.toString()}
                      className="border-t"
                      data-ocid={`hospitalization.ledger.row.${index + 1}.${lii + 1}`}
                    >
                      <td className="px-3 py-2">
                        <p className="text-foreground font-medium">
                          {li.description}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {new Date(
                            Number(li.timestamp / 1_000_000n),
                          ).toLocaleString()}
                        </p>
                      </td>
                      <td className="text-foreground px-3 py-2 text-right font-semibold">
                        {Number(li.amountKES).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {h.lineItems.length === 0 && (
                    <tr>
                      <td
                        colSpan={2}
                        className="text-muted-foreground px-3 py-4 text-center text-xs"
                      >
                        No line items yet.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-primary/5">
                  <tr className="border-t">
                    <td className="text-foreground px-3 py-2 font-semibold">
                      Total billed
                    </td>
                    <td
                      className="text-primary px-3 py-2 text-right font-bold"
                      data-ocid={`hospitalization.ledger.total.${index + 1}`}
                    >
                      KES {Number(h.totalBilledKES).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Line item description"
                value={lineDesc}
                onChange={(e) => setLineDesc(e.target.value)}
                data-ocid={`hospitalization.line.desc.input.${index + 1}`}
              />
              <Input
                placeholder="Amount KES"
                type="number"
                value={lineAmount}
                onChange={(e) => setLineAmount(e.target.value)}
                data-ocid={`hospitalization.line.amount.input.${index + 1}`}
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addLine.mutate()}
                disabled={addLine.isPending || !lineDesc || !lineAmount}
                data-ocid={`hospitalization.line.add_button.${index + 1}`}
              >
                {addLine.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Add line
              </Button>
            </div>
          </div>

          {/* Deficit, crowdfunding, and deposit request status */}
          {deficit > 0n && <DeficitAlertPanel deficit={deficit} />}
          {deficit > 0n && (
            <CrowdfundingBanner
              hospitalizationId={h.id}
              deficit={deficit}
              campaign={(campaignsQuery.data ?? []).find(
                (c) => c.hospitalizationId === h.id,
              )}
            />
          )}
          {depositRequests.data && depositRequests.data.length > 0 && (
            <div
              className="border-border bg-card rounded-lg border p-3"
              data-ocid="hospitalization.deposit_requests.panel"
            >
              <h4 className="text-foreground mb-2 text-xs font-semibold">
                Deposit requests
              </h4>
              <ul className="space-y-1">
                {depositRequests.data.map((req, i) => (
                  <li
                    key={req.id ?? i}
                    className="text-muted-foreground text-xs"
                    data-ocid={`hospitalization.deposit_request.item.${i + 1}`}
                  >
                    KES {Number(req.totalEstimatedKES ?? 0).toLocaleString()} —{" "}
                    {req.status ?? "pending"}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SHA registry verification (per admission) */}
          <AdmissionVerifyBlock
            status={verifyStatus}
            canTrigger={canTrigger}
            isVerifying={verifyMutation.isPending}
            onVerify={() => void runVerify()}
            index={index}
            environment={verifyEnvironment}
            onEnvironmentChange={setVerifyEnvironment}
          />

          {h.status !== HospitalizationStatus.discharged && (
            <>
              {/* Discharge progress (6 steps) */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Activity className="text-primary size-4" />
                  <h3 className="text-foreground text-sm font-semibold">
                    {t("hospitalization.discharge.progress.title")}
                  </h3>
                </div>
                <StepProgressBar
                  steps={[
                    {
                      key: "admission",
                      labelKey: "sha.progress.discharge.admission" as const,
                      status: "complete",
                    },
                    {
                      key: "encounter",
                      labelKey: "sha.progress.discharge.encounter" as const,
                      status: "complete",
                    },
                    {
                      key: "icd11",
                      labelKey: "sha.progress.discharge.icd11" as const,
                      status: icdAttached ? "complete" : "current",
                    },
                    {
                      key: "preauth",
                      labelKey: "sha.progress.discharge.preauth" as const,
                      status:
                        preauthStatus === "approved"
                          ? "complete"
                          : icdAttached
                            ? "current"
                            : "upcoming",
                    },
                    {
                      key: "fhir",
                      labelKey: "sha.progress.discharge.fhir" as const,
                      status: "upcoming",
                    },
                    {
                      key: "submission",
                      labelKey: "sha.progress.discharge.submit" as const,
                      status: "upcoming",
                    },
                  ]}
                  data-ocid={`hospitalization.discharge.progress.${index + 1}`}
                />
              </div>

              {/* ICD-11 code attachment */}
              <div className="border-border/60 bg-muted/30 rounded-lg border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Tag className="text-primary size-4" />
                  <h3 className="text-foreground text-sm font-semibold">
                    {t("hospitalization.discharge.icd11.title")}
                  </h3>
                </div>
                <p className="text-muted-foreground mb-2 text-xs">
                  {t("hospitalization.discharge.icd11.subtitle")}
                </p>
                <Input
                  type="text"
                  value={icdQuery}
                  onChange={(e) => setIcdQuery(e.target.value)}
                  placeholder={t(
                    "hospitalization.discharge.icd11.search_placeholder",
                  )}
                  data-ocid={`hospitalization.icd11.search.${index + 1}`}
                />
                {icdSearch.isLoading && (
                  <div className="text-muted-foreground mt-2 flex items-center gap-2 text-xs">
                    <Loader2 className="size-3 animate-spin" />
                    {t("hospitalization.discharge.icd11.searching")}
                  </div>
                )}
                {icdSearch.data?.codes && icdSearch.data.codes.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {icdSearch.data.codes.map((code) => (
                      <button
                        key={code.code}
                        type="button"
                        onClick={() => attachIcdCode(code)}
                        disabled={isIcdCodeAttached(code)}
                        className="border-primary/40 bg-primary/5 hover:bg-primary/10 disabled:opacity-50 rounded-full border px-3 py-1 text-xs font-medium"
                        data-ocid={`hospitalization.icd11.result.${index + 1}.${code.code}`}
                      >
                        {code.code} · {code.title}
                      </button>
                    ))}
                  </div>
                )}
                {attachedIcdCodes.length > 0 && (
                  <div className="mt-3 flex flex-col gap-2">
                    <span className="text-foreground text-xs font-medium">
                      {t("hospitalization.discharge.icd11.attached")}
                    </span>
                    <ul className="flex flex-col gap-1.5">
                      {attachedIcdCodes.map((code) => (
                        <li
                          key={code.code}
                          className="bg-card border-border flex items-center justify-between rounded-md border px-2 py-1.5"
                        >
                          <span className="text-foreground text-xs">
                            <span className="font-mono font-semibold">
                              {code.code}
                            </span>{" "}
                            · {code.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeIcdCode(code.code)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label={t(
                              "hospitalization.discharge.icd11.remove",
                            )}
                            data-ocid={`hospitalization.icd11.remove.${index + 1}.${code.code}`}
                          >
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Pre-auth trigger */}
              <div className="border-border/60 bg-muted/30 rounded-lg border p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="text-primary size-4" />
                    <h3 className="text-foreground text-sm font-semibold">
                      {t("hospitalization.discharge.preauth.title")}
                    </h3>
                  </div>
                  <ShaStatusBadge kind="preauth" status={preauthStatus} />
                </div>
                <p className="text-muted-foreground mb-3 text-xs">
                  {preauthRequired
                    ? t("hospitalization.discharge.preauth.required")
                    : t("hospitalization.discharge.preauth.not_required")}
                </p>
                {preauthRequired && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={triggerPreauth}
                    disabled={
                      preauthStatus === "pending" ||
                      preauthStatus === "approved" ||
                      !icdAttached
                    }
                    className="gap-1.5"
                    data-ocid={`hospitalization.preauth.button.${index + 1}`}
                  >
                    {preauthStatus === "pending" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}
                    {t("hospitalization.discharge.preauth.trigger")}
                  </Button>
                )}
              </div>

              {/* Gated discharge button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDischargeDialogOpen(true)}
                disabled={!dischargeEnabled}
                className="w-fit gap-1.5"
                data-ocid={`hospitalization.discharge.button.${index + 1}`}
                title={
                  !dischargeEnabled
                    ? t("hospitalization.discharge.button_disabled")
                    : undefined
                }
              >
                <Activity className="size-4" />
                {t("hospitalization.discharge.button")}
              </Button>

              {/* Discharge confirmation dialog with FHIR bundle summary */}
              <Dialog
                open={dischargeDialogOpen}
                onOpenChange={(open) => {
                  setDischargeDialogOpen(open);
                  if (!open) setFhirBundleSummary(null);
                }}
              >
                <DialogContent
                  data-ocid={`hospitalization.discharge.dialog.${index + 1}`}
                >
                  <DialogHeader>
                    <DialogTitle>
                      {t("hospitalization.discharge.confirm.title")}
                    </DialogTitle>
                    <DialogDescription>
                      {t("hospitalization.discharge.confirm.description")}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <FileText className="text-primary size-4" />
                      <span className="text-foreground text-sm font-medium">
                        {t("hospitalization.discharge.confirm.fhir_summary")}
                      </span>
                    </div>
                    <pre className="bg-card border-border max-h-64 overflow-auto rounded-md border p-3 font-mono text-xs whitespace-pre-wrap">
                      {fhirBundleSummary ??
                        t("hospitalization.discharge.confirm.fhir_pending")}
                    </pre>
                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">
                          {t("hospitalization.discharge.confirm.diagnoses")}
                        </dt>
                        <dd className="text-foreground font-medium">
                          {attachedIcdCodes.length}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">
                          {t("hospitalization.discharge.confirm.total_kes")}
                        </dt>
                        <dd className="text-foreground font-medium">
                          {Number(h.totalBilledKES).toLocaleString()}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDischargeDialogOpen(false)}
                      disabled={discharging}
                    >
                      {t("hospitalization.discharge.confirm.cancel")}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => void runWiredDischarge()}
                      disabled={discharging}
                      className="gap-1.5"
                      data-ocid={`hospitalization.discharge.confirm.button.${index + 1}`}
                    >
                      {discharging ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Activity className="size-4" />
                      )}
                      {t("hospitalization.discharge.confirm.confirm")}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Per-admission verification block                                   */
/* ------------------------------------------------------------------ */

function AdmissionVerifyBlock({
  status,
  canTrigger,
  isVerifying,
  onVerify,
  index,
  environment,
  onEnvironmentChange,
}: {
  status: LookupStatus;
  canTrigger: boolean;
  isVerifying: boolean;
  onVerify: () => void;
  index: number;
  environment: HieEnvironment;
  onEnvironmentChange: (env: HieEnvironment) => void;
}) {
  const buttonMarker = `admission_verify_button.${index + 1}`;
  const resultMarker = `admission_verify_result.${index + 1}`;

  return (
    <div
      className="border-border/60 bg-muted/30 rounded-lg border p-4"
      data-ocid={`admission_verify.section.${index + 1}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-primary size-4" />
          <h3 className="text-foreground text-sm font-semibold">
            SHA registry verification
          </h3>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onVerify}
          disabled={!canTrigger || isVerifying}
          className="gap-1.5"
          data-ocid={buttonMarker}
          title={canTrigger ? undefined : MEMBER_LOOKUP_TOOLTIP}
        >
          {isVerifying ? (
            <Loader2 className="size-4 animate-spin" />
          ) : !canTrigger ? (
            <Lock className="size-4" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
          Verify against SHA registry
        </Button>
      </div>

      {/* Per-admission environment selector — provider/staff only. */}
      {canTrigger && (
        <div className="mt-3 flex flex-col gap-2">
          <span className="text-muted-foreground text-xs font-medium">
            Environment
          </span>
          <Tabs
            value={environment}
            onValueChange={(v) => onEnvironmentChange(v as HieEnvironment)}
          >
            <TabsList data-ocid={`admission_verify_env.${index + 1}`}>
              {FACILITY_ENVIRONMENTS.map((env) => (
                <TabsTrigger
                  key={env.value}
                  value={env.value}
                  data-ocid={`admission_verify_env.tab.${env.value}.${index + 1}`}
                >
                  {env.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      )}

      {!canTrigger && (
        <p
          className="text-muted-foreground mt-2 text-xs"
          data-ocid={`admission_verify.member_notice.${index + 1}`}
        >
          {MEMBER_LOOKUP_TOOLTIP}
        </p>
      )}

      {/* Inline verification result */}
      {status.kind === "loading" && (
        <div
          className="mt-3 flex items-center gap-2 rounded-md p-3"
          data-ocid={`${resultMarker}.loading_state`}
        >
          <Loader2 className="text-primary size-4 animate-spin" />
          <span className="text-muted-foreground text-sm">
            Verifying facility…
          </span>
        </div>
      )}

      {status.kind === "not-found" && (
        <div
          className="bg-compliance-warn-soft text-compliance-warn mt-3 flex items-center gap-2 rounded-md p-3"
          data-ocid={`${resultMarker}.empty_state`}
        >
          <AlertTriangle className="size-4 shrink-0" />
          <p className="text-sm font-medium">
            No facility found for this admission's hospital code.
          </p>
        </div>
      )}

      {status.kind === "error" && (
        <div
          className="bg-compliance-fail-soft text-compliance-fail mt-3 flex items-center gap-2 rounded-md p-3"
          data-ocid={`${resultMarker}.error_state`}
        >
          <XCircle className="size-4 shrink-0" />
          <p className="text-sm font-medium break-words">
            Verification failed: {status.message}
          </p>
        </div>
      )}

      {status.kind === "found" && (
        <AdmissionVerifyResult
          facility={status.facility}
          marker={resultMarker}
        />
      )}
    </div>
  );
}

/** Compact inline verification summary rendered inside each admission card. */
function AdmissionVerifyResult({
  facility,
  marker,
}: {
  facility: FacilityRegistryResult;
  marker: string;
}) {
  const verified = isFacilityVerified(facility.verifiedAt);
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-md p-3" data-ocid={marker}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-foreground text-sm font-medium">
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
