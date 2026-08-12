/**
 * HieConfigPage — the staff HIE credential configuration view at
 * /compliance/hie-config.
 *
 * Lets an admin configure SHA HIE OAuth2 client credentials per environment
 * (sandbox / uat / production), view masked current credentials and token
 * refresh status, manually refresh the cached token, and inspect the HIE
 * integration health for the selected environment.
 *
 * Red-and-white Clinical Crimson theme. Uses --primary for form elements and
 * --compliance / --hie-* tokens for status indicators.
 */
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useHieCredentials,
  useHieHealthStatus,
  useRefreshHieToken,
  useSetHieCredentials,
} from "@/hooks/use-sha-hie";
import type { HieEnvironment, HieHealthStatus } from "@/types/new-features";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const ENVIRONMENTS: { value: HieEnvironment; label: string; hint: string }[] = [
  { value: "sandbox", label: "Sandbox", hint: "Test environment" },
  { value: "uat", label: "UAT", hint: "Pre-production" },
  { value: "production", label: "Production", hint: "Live HIE" },
];

const ENV_LABEL: Record<HieEnvironment, string> = {
  sandbox: "Sandbox",
  uat: "UAT",
  production: "Production",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDateTime(ts: bigint | null | undefined): string {
  if (ts === undefined || ts === null) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCountdown(seconds: number | undefined): string {
  if (seconds === undefined) return "No token";
  if (seconds <= 0) return "Expired";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hours}h ${remMins}m`;
  }
  return `${mins}m ${secs}s`;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function HieConfigPage() {
  const [environment, setEnvironment] = useState<HieEnvironment>("sandbox");

  const credsQuery = useHieCredentials(environment);
  const healthQuery = useHieHealthStatus();
  const setCredsMutation = useSetHieCredentials();
  const refreshMutation = useRefreshHieToken();

  const creds = credsQuery.data ?? null;
  const health = healthQuery.data;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <KeyRound className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              HIE Credential Configuration
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Configure SHA HIE OAuth2 client credentials per environment and
              monitor token refresh + integration health (Kenya DHA 2023).
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Environment selector ---------------- */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mb-6"
        data-ocid="hie_config.environment.section"
      >
        <Tabs
          value={environment}
          onValueChange={(v) => setEnvironment(v as HieEnvironment)}
        >
          <TabsList>
            {ENVIRONMENTS.map((env) => (
              <TabsTrigger
                key={env.value}
                value={env.value}
                data-ocid={`hie_config.environment.tab.${env.value}`}
              >
                {env.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {ENVIRONMENTS.map((env) => (
            <TabsContent key={env.value} value={env.value} className="mt-6">
              <div className="grid gap-6 lg:grid-cols-3">
                {/* ---------------- Credential form (2/3) ---------------- */}
                <div
                  className="lg:col-span-2"
                  data-ocid={`hie_config.${env.value}.form.section`}
                >
                  <CredentialForm
                    environment={env.value}
                    existing={creds}
                    isLoading={credsQuery.isLoading}
                    isSaving={setCredsMutation.isPending}
                    onSave={(input) =>
                      setCredsMutation.mutate(input, {
                        onSuccess: () =>
                          toast.success(
                            `${ENV_LABEL[env.value]} HIE credentials saved`,
                          ),
                        onError: (err) =>
                          toast.error(
                            `Failed to save credentials: ${err.message}`,
                          ),
                      })
                    }
                  />
                </div>

                {/* ---------------- Current status (1/3) ---------------- */}
                <div
                  className="flex flex-col gap-6"
                  data-ocid={`hie_config.${env.value}.status.section`}
                >
                  <CurrentStatusCard
                    environment={env.value}
                    creds={creds}
                    isLoading={credsQuery.isLoading}
                  />
                  <TokenRefreshCard
                    environment={env.value}
                    creds={creds}
                    isRefreshing={refreshMutation.isPending}
                    onRefresh={() =>
                      refreshMutation.mutate(
                        { environment: env.value },
                        {
                          onSuccess: (data) =>
                            toast.success(
                              `Token refreshed — expires in ${data.expiresInSeconds}s`,
                            ),
                          onError: (err) =>
                            toast.error(`Token refresh failed: ${err.message}`),
                        },
                      )
                    }
                  />
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </motion.div>

      {/* ---------------- Health status (full width) ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="hie_config.health.section"
      >
        <HealthStatusCard
          environment={environment}
          health={health}
          isLoading={healthQuery.isLoading}
        />
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Credential form                                                    */
/* ------------------------------------------------------------------ */

interface FormState {
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  apiBaseUrl: string;
}

const EMPTY_FORM: FormState = {
  clientId: "",
  clientSecret: "",
  tokenUrl: "",
  apiBaseUrl: "",
};

function CredentialForm({
  environment,
  existing,
  isLoading,
  isSaving,
  onSave,
}: {
  environment: HieEnvironment;
  existing: {
    clientId: string;
    tokenUrl: string;
    apiBaseUrl: string;
  } | null;
  isLoading: boolean;
  isSaving: boolean;
  onSave: (input: {
    environment: HieEnvironment;
    clientId: string;
    clientSecret: string;
    tokenUrl: string;
    apiBaseUrl: string;
  }) => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showSecret, setShowSecret] = useState(false);

  // Pre-fill the form when existing credentials load or environment changes.
  // The secret is never returned by the backend, so it stays blank until the
  // admin types a new one.
  useEffect(() => {
    if (existing) {
      setForm({
        clientId: existing.clientId,
        clientSecret: "",
        tokenUrl: existing.tokenUrl,
        apiBaseUrl: existing.apiBaseUrl,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [existing]);

  const update = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const canSubmit =
    form.clientId.trim().length > 0 &&
    form.clientSecret.trim().length > 0 &&
    form.tokenUrl.trim().length > 0 &&
    form.apiBaseUrl.trim().length > 0 &&
    !isSaving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      environment,
      clientId: form.clientId.trim(),
      clientSecret: form.clientSecret.trim(),
      tokenUrl: form.tokenUrl.trim(),
      apiBaseUrl: form.apiBaseUrl.trim(),
    });
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <KeyRound className="text-primary size-5" />
          {ENV_LABEL[environment]} credentials
        </CardTitle>
        <CardDescription>
          OAuth2 client credentials for the SHA HIE{" "}
          {ENV_LABEL[environment].toLowerCase()} endpoint. The client secret is
          never returned after saving.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid={`hie_config.${environment}.form.loading_state`}
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid={`hie_config.${environment}.form`}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor={`client-id-${environment}`}>Client ID</Label>
              <Input
                id={`client-id-${environment}`}
                type="text"
                value={form.clientId}
                onChange={(e) => update("clientId", e.target.value)}
                placeholder="e.g. sha-hie-client-xxxx"
                autoComplete="off"
                data-ocid={`hie_config.${environment}.form.input.client_id`}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`client-secret-${environment}`}>
                Client secret
              </Label>
              <div className="relative">
                <Input
                  id={`client-secret-${environment}`}
                  type={showSecret ? "text" : "password"}
                  value={form.clientSecret}
                  onChange={(e) => update("clientSecret", e.target.value)}
                  placeholder={
                    existing
                      ? "•••••••• (enter a new secret to replace)"
                      : "OAuth2 client secret"
                  }
                  autoComplete="new-password"
                  className="pr-10"
                  data-ocid={`hie_config.${environment}.form.input.client_secret`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSecret((s) => !s)}
                  aria-label={showSecret ? "Hide secret" : "Show secret"}
                  className="text-muted-foreground hover:text-foreground absolute right-1 top-1/2 h-7 -translate-y-1/2 px-2"
                  data-ocid={`hie_config.${environment}.form.toggle.secret_visibility`}
                >
                  {showSecret ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`token-url-${environment}`}>Token URL</Label>
              <Input
                id={`token-url-${environment}`}
                type="url"
                value={form.tokenUrl}
                onChange={(e) => update("tokenUrl", e.target.value)}
                placeholder="https://auth.sha.go.ke/oauth2/token"
                autoComplete="off"
                data-ocid={`hie_config.${environment}.form.input.token_url`}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`base-url-${environment}`}>API base URL</Label>
              <Input
                id={`base-url-${environment}`}
                type="url"
                value={form.apiBaseUrl}
                onChange={(e) => update("apiBaseUrl", e.target.value)}
                placeholder="https://api.sha.go.ke/v1"
                autoComplete="off"
                data-ocid={`hie_config.${environment}.form.input.base_url`}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-muted-foreground text-xs">
                {existing
                  ? "Saving replaces the existing credentials for this environment."
                  : "No credentials configured for this environment yet."}
              </p>
              <Button
                type="submit"
                disabled={!canSubmit}
                data-ocid={`hie_config.${environment}.form.submit_button`}
                className="gap-1.5"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ShieldCheck className="size-4" />
                )}
                Save credentials
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Current status card                                                */
/* ------------------------------------------------------------------ */

function CurrentStatusCard({
  environment,
  creds,
  isLoading,
}: {
  environment: HieEnvironment;
  creds: {
    clientId: string;
    tokenUrl: string;
    apiBaseUrl: string;
    hasToken: boolean;
    lastRefreshAt?: bigint;
    tokenExpiresAt?: bigint;
  } | null;
  isLoading: boolean;
}) {
  const hasToken = creds?.hasToken ?? false;
  const expiresInSeconds =
    creds?.tokenExpiresAt !== undefined
      ? Math.max(
          0,
          Number(creds.tokenExpiresAt) / 1_000_000_000 - Date.now() / 1000,
        )
      : undefined;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Server className="text-primary size-4" />
          Current status
        </CardTitle>
        <CardDescription>
          {ENV_LABEL[environment]} credential snapshot.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-8"
            data-ocid={`hie_config.${environment}.status.loading_state`}
          >
            <Loader2 className="text-primary size-5 animate-spin" />
          </div>
        ) : !creds ? (
          <div
            className="flex flex-col items-center gap-2 py-6 text-center"
            data-ocid={`hie_config.${environment}.status.empty_state`}
          >
            <div className="bg-muted text-muted-foreground flex size-9 items-center justify-center rounded-full">
              <KeyRound className="size-4" />
            </div>
            <p className="text-muted-foreground text-sm">
              No credentials configured
            </p>
            <p className="text-muted-foreground text-xs">
              Use the form to set {ENV_LABEL[environment].toLowerCase()}{" "}
              credentials.
            </p>
          </div>
        ) : (
          <dl className="flex flex-col gap-3 text-sm">
            <StatusRow
              label="Client ID"
              value={creds.clientId}
              marker={`hie_config.${environment}.status.client_id`}
            />
            <StatusRow
              label="API base URL"
              value={creds.apiBaseUrl || "—"}
              mono
              marker={`hie_config.${environment}.status.api_base_url`}
            />
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Token</dt>
              <dd>
                {hasToken ? (
                  <Badge
                    className="bg-compliance-ok text-compliance-ok-foreground gap-1 text-xs"
                    data-ocid={`hie_config.${environment}.status.token_present`}
                  >
                    <CheckCircle2 className="size-3" />
                    Present
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-muted-foreground text-xs"
                    data-ocid={`hie_config.${environment}.status.token_absent`}
                  >
                    No token
                  </Badge>
                )}
              </dd>
            </div>
            <StatusRow
              label="Token expires in"
              value={formatCountdown(expiresInSeconds)}
              mono
              marker={`hie_config.${environment}.status.token_expires`}
            />
            <StatusRow
              label="Last refresh"
              value={formatDateTime(creds.lastRefreshAt)}
              marker={`hie_config.${environment}.status.last_refresh`}
            />
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function StatusRow({
  label,
  value,
  mono,
  marker,
}: {
  label: string;
  value: string;
  mono?: boolean;
  marker: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={`text-foreground text-right text-sm font-medium break-all ${
          mono ? "font-mono" : ""
        }`}
        data-ocid={marker}
      >
        {value}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Token refresh card                                                 */
/* ------------------------------------------------------------------ */

function TokenRefreshCard({
  environment,
  creds,
  isRefreshing,
  onRefresh,
}: {
  environment: HieEnvironment;
  creds: {
    hasToken?: boolean;
    tokenExpiresAt?: bigint;
    lastRefreshAt?: bigint;
  } | null;
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  const expiresInSeconds =
    creds?.tokenExpiresAt !== undefined
      ? Math.max(
          0,
          Number(creds.tokenExpiresAt) / 1_000_000_000 - Date.now() / 1000,
        )
      : undefined;
  const hasToken = creds?.hasToken ?? false;
  const isExpiringSoon =
    expiresInSeconds !== undefined && expiresInSeconds <= 300;
  const isExpired =
    hasToken && expiresInSeconds !== undefined && expiresInSeconds <= 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <RefreshCw className="text-primary size-4" />
          Token refresh
        </CardTitle>
        <CardDescription>
          Manually refresh the cached OAuth2 token.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div
          className={`flex items-center gap-3 rounded-lg p-3 text-sm ${
            isExpired
              ? "bg-compliance-fail-soft text-compliance-fail"
              : isExpiringSoon
                ? "bg-compliance-warn-soft text-compliance-warn"
                : "bg-compliance-ok-soft text-compliance-ok"
          }`}
          data-ocid={`hie_config.${environment}.refresh.countdown`}
        >
          {isExpired ? (
            <XCircle className="size-5 shrink-0" />
          ) : isExpiringSoon ? (
            <AlertTriangle className="size-5 shrink-0" />
          ) : (
            <CheckCircle2 className="size-5 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {isExpired
                ? "Token expired"
                : isExpiringSoon
                  ? "Token expiring soon"
                  : "Token active"}
            </p>
            <p className="text-xs opacity-80">
              Expires in {formatCountdown(expiresInSeconds)}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onRefresh}
          disabled={isRefreshing}
          data-ocid={`hie_config.${environment}.refresh.button`}
          className="gap-1.5"
        >
          {isRefreshing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          Refresh token
        </Button>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Health status card                                                 */
/* ------------------------------------------------------------------ */

function HealthStatusCard({
  environment,
  health,
  isLoading,
}: {
  environment: HieEnvironment;
  health: HieHealthStatus | undefined;
  isLoading: boolean;
}) {
  const reachable = health?.isReachable ?? false;

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="text-primary size-5" />
          HIE integration health
        </CardTitle>
        <CardDescription>
          Aggregated endpoint status for the{" "}
          {ENV_LABEL[environment].toLowerCase()} environment.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="hie_config.health.loading_state"
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : !health ? (
          <div
            className="flex flex-col items-center gap-2 py-8 text-center"
            data-ocid="hie_config.health.empty_state"
          >
            <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
              <Activity className="size-5" />
            </div>
            <p className="text-muted-foreground text-sm">
              No health data available
            </p>
            <p className="text-muted-foreground text-xs">
              Health status appears after the first token refresh or registry
              call.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Aggregate status */}
            <div
              className={`flex items-center gap-3 rounded-lg p-4 ${
                reachable ? "bg-compliance-ok-soft" : "bg-compliance-fail-soft"
              }`}
              data-ocid="hie_config.health.aggregate"
            >
              <span
                className={`size-3 rounded-full ${
                  reachable ? "bg-hie-operational" : "bg-hie-down"
                }`}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`font-display text-lg font-bold ${
                    reachable ? "text-compliance-ok" : "text-compliance-fail"
                  }`}
                >
                  {reachable ? "Reachable" : "Not reachable"}
                </p>
                <p className="text-muted-foreground text-xs">
                  Environment: {ENV_LABEL[health.environment]}
                </p>
              </div>
              <Badge
                className={
                  reachable
                    ? "bg-compliance-ok text-compliance-ok-foreground text-xs"
                    : "bg-compliance-fail text-compliance-fail-foreground text-xs"
                }
                data-ocid="hie_config.health.reachability"
              >
                {reachable ? "Reachable" : "Not reachable"}
              </Badge>
            </div>

            {/* Field breakdown */}
            <dl className="flex flex-col gap-2">
              <HealthRow
                label="Last token refresh"
                value={formatDateTime(health.lastTokenRefresh)}
                marker="hie_config.health.last_token_refresh"
              />
              <HealthRow
                label="Last successful registry call"
                value={formatDateTime(health.lastSuccessfulRegistryCall)}
                marker="hie_config.health.last_registry_call"
              />
              <HealthRow
                label="Last claim submission"
                value={formatDateTime(health.lastClaimSubmissionAt)}
                marker="hie_config.health.last_claim_at"
              />
              <HealthRow
                label="Last claim outcome"
                value={health.lastClaimSubmissionOutcome ?? "—"}
                marker="hie_config.health.last_claim_outcome"
              />
            </dl>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HealthRow({
  label,
  value,
  marker,
}: {
  label: string;
  value: string;
  marker: string;
}) {
  return (
    <div
      className="border-border/60 flex items-start justify-between gap-3 rounded-lg border p-3"
      data-ocid={marker}
    >
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-foreground text-right text-sm font-medium break-words">
        {value}
      </dd>
    </div>
  );
}
