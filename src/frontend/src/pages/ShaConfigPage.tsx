/**
 * ShaConfigPage — the admin SHA Configuration Panel at
 * /compliance/sha-config.
 *
 * Parent page for the SHA integration layer. Exposes the
 * sandbox/production environment toggle, base OAuth2 settings, the
 * 7-endpoint dynamic editor, the connection tester, validation mode,
 * eligibility cache TTL, and the data mapping suite. Links into the
 * existing HIE and DHA config pages as sub-sections.
 *
 * Red-and-white Clinical Crimson theme. Uses --primary for form
 * elements and --sha-* tokens for environment + connection status.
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
  useGetDataMappingSuite,
  useRunShaValidationMode,
  useSetDataMappingSuite,
  useSetShaConfig,
  useShaConfig,
  useTestShaConnection,
} from "@/hooks/use-sha-hie";
import type {
  ConnectionTestResult,
  DataMappingRule,
  DataMappingSuite,
  ShaConfigEnvironment,
  ShaConfigRecord,
  ShaConfigView,
  ValidationModeResult,
} from "@/types/new-features";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FlaskConical,
  Link2,
  Loader2,
  Map as MapIcon,
  Plug,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const ENVIRONMENTS: {
  value: ShaConfigEnvironment;
  label: string;
  hint: string;
}[] = [
  { value: "sandbox", label: "Sandbox", hint: "Test environment" },
  { value: "production", label: "Production", hint: "Live SHA HIE" },
];

const ENV_LABEL: Record<ShaConfigEnvironment, string> = {
  sandbox: "Sandbox",
  production: "Production",
};

const ENDPOINT_FIELDS: {
  key: keyof ShaConfigView["endpoints"];
  label: string;
  placeholder: string;
}[] = [
  {
    key: "eligibility",
    label: "Eligibility endpoint",
    placeholder: "/api/v1/eligibility/check",
  },
  {
    key: "facilityProvider",
    label: "Facility / Provider endpoint",
    placeholder: "/api/v1/facility",
  },
  {
    key: "benefitPackage",
    label: "Benefit Package endpoint",
    placeholder: "/api/v1/benefit-package",
  },
  {
    key: "preAuth",
    label: "Pre-Authorization endpoint",
    placeholder: "/api/v1/preauth",
  },
  {
    key: "claimSubmission",
    label: "Claim Submission endpoint",
    placeholder: "/api/v1/claims/submit",
  },
  {
    key: "claimStatus",
    label: "Claim Status endpoint",
    placeholder: "/api/v1/claims/status",
  },
  {
    key: "drugFormulary",
    label: "Drug Formulary endpoint",
    placeholder: "/api/v1/formulary",
  },
];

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

function emptyEndpoints(): ShaConfigView["endpoints"] {
  return {
    eligibility: "",
    facilityProvider: "",
    benefitPackage: "",
    preAuth: "",
    claimSubmission: "",
    claimStatus: "",
    drugFormulary: "",
  };
}

function emptyBaseSettings(): ShaConfigView["baseSettings"] {
  return {
    baseUrl: "",
    apiKey: "",
    secretKey: "",
    grantType: "client_credentials",
    clientId: "",
    authEndpoint: "",
    tokenRefreshInterval: BigInt(3600),
    oauthScope: "sha-hie",
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function ShaConfigPage() {
  const [environment, setEnvironment] =
    useState<ShaConfigEnvironment>("sandbox");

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
            <Settings className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              SHA Configuration
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Configure the Social Health Authority integration layer — base
              OAuth2 settings, the 7-endpoint suite, connection tester,
              validation mode, eligibility cache, and data mapping. Links into
              HIE and DHA config as sub-sections.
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
        data-ocid="sha_config.environment.section"
      >
        <Tabs
          value={environment}
          onValueChange={(v) => setEnvironment(v as ShaConfigEnvironment)}
        >
          <TabsList>
            {ENVIRONMENTS.map((env) => (
              <TabsTrigger
                key={env.value}
                value={env.value}
                data-ocid={`sha_config.environment.tab.${env.value}`}
              >
                {env.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {ENVIRONMENTS.map((env) => (
            <TabsContent key={env.value} value={env.value} className="mt-6">
              <EnvironmentPanel environment={env.value} />
            </TabsContent>
          ))}
        </Tabs>
      </motion.div>

      {/* ---------------- Sub-section nav cards ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        data-ocid="sha_config.subsections.section"
      >
        <SubSectionNav />
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Environment panel — base settings + endpoints + tester + validation */
/* ------------------------------------------------------------------ */

function EnvironmentPanel({
  environment,
}: { environment: ShaConfigEnvironment }) {
  const configQuery = useShaConfig(environment);
  const setConfigMutation = useSetShaConfig();
  const testConnectionMutation = useTestShaConnection();
  const validationMutation = useRunShaValidationMode();

  const config = configQuery.data ?? null;

  return (
    <div className="flex flex-col gap-6">
      <BaseSettingsCard
        environment={environment}
        config={config}
        isLoading={configQuery.isLoading}
        isSaving={setConfigMutation.isPending}
        onSave={(record) =>
          setConfigMutation.mutate(record, {
            onSuccess: () =>
              toast.success(
                `${ENV_LABEL[environment]} SHA configuration saved`,
              ),
            onError: (err) =>
              toast.error(`Failed to save configuration: ${err.message}`),
          })
        }
      />

      <EndpointsCard
        environment={environment}
        config={config}
        isLoading={configQuery.isLoading}
        isSaving={setConfigMutation.isPending}
        onSave={(record) =>
          setConfigMutation.mutate(record, {
            onSuccess: () =>
              toast.success(`${ENV_LABEL[environment]} endpoints saved`),
            onError: (err) =>
              toast.error(`Failed to save endpoints: ${err.message}`),
          })
        }
      />

      <ConnectionTesterCard
        environment={environment}
        isTesting={testConnectionMutation.isPending}
        result={testConnectionMutation.data ?? null}
        onTest={() =>
          testConnectionMutation.mutate(environment, {
            onError: (err) =>
              toast.error(`Connection test failed: ${err.message}`),
          })
        }
      />

      <ValidationModeCard
        environment={environment}
        isRunning={validationMutation.isPending}
        result={validationMutation.data ?? null}
        onRun={() =>
          validationMutation.mutate(environment, {
            onSuccess: (data) =>
              data.passed
                ? toast.success("Validation mode passed all pillars")
                : toast.warning(
                    "Validation mode completed with failures — see pillar results",
                  ),
            onError: (err) =>
              toast.error(`Validation mode failed: ${err.message}`),
          })
        }
      />

      <EligibilityTtlCard
        environment={environment}
        config={config}
        isLoading={configQuery.isLoading}
        isSaving={setConfigMutation.isPending}
        onSave={(record) =>
          setConfigMutation.mutate(record, {
            onSuccess: () => toast.success("Eligibility TTL updated"),
            onError: (err) =>
              toast.error(`Failed to update TTL: ${err.message}`),
          })
        }
      />

      <DataMappingSuiteCard />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Base settings card                                                 */
/* ------------------------------------------------------------------ */

interface BaseFormState {
  baseUrl: string;
  apiKey: string;
  secretKey: string;
  grantType: string;
  clientId: string;
  authEndpoint: string;
  tokenRefreshInterval: string;
  oauthScope: string;
}

function BaseSettingsCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave,
}: {
  environment: ShaConfigEnvironment;
  config: ShaConfigView | null;
  isLoading: boolean;
  isSaving: boolean;
  onSave: (record: ShaConfigRecord) => void;
}) {
  const [form, setForm] = useState<BaseFormState>({
    baseUrl: "",
    apiKey: "",
    secretKey: "",
    grantType: "client_credentials",
    clientId: "",
    authEndpoint: "",
    tokenRefreshInterval: "3600",
    oauthScope: "sha-hie",
  });
  const [showSecret, setShowSecret] = useState(false);

  useEffect(() => {
    if (config) {
      setForm({
        baseUrl: config.baseSettings.baseUrl,
        apiKey: config.baseSettings.apiKey,
        secretKey: "",
        grantType: config.baseSettings.grantType,
        clientId: config.baseSettings.clientId,
        authEndpoint: config.baseSettings.authEndpoint,
        tokenRefreshInterval: String(config.baseSettings.tokenRefreshInterval),
        oauthScope: config.baseSettings.oauthScope,
      });
    }
  }, [config]);

  const update = (field: keyof BaseFormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const canSubmit =
    form.baseUrl.trim().length > 0 &&
    form.clientId.trim().length > 0 &&
    form.authEndpoint.trim().length > 0 &&
    !isSaving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      environment,
      baseSettings: {
        baseUrl: form.baseUrl.trim(),
        apiKey: form.apiKey.trim(),
        secretKey: form.secretKey.trim(),
        grantType: form.grantType.trim(),
        clientId: form.clientId.trim(),
        authEndpoint: form.authEndpoint.trim(),
        tokenRefreshInterval: BigInt(Number(form.tokenRefreshInterval) || 3600),
        oauthScope: form.oauthScope.trim(),
      },
      endpoints: config?.endpoints ?? emptyEndpoints(),
      eligibilityTtlSeconds: config?.eligibilityTtlSeconds ?? BigInt(86400),
    });
  };

  return (
    <Card data-ocid={`sha_config.${environment}.base_settings.card`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings className="text-primary size-5" />
          Base settings — {ENV_LABEL[environment]}
        </CardTitle>
        <CardDescription>
          OAuth2 client credentials and base API settings shared across all 7
          SHA endpoints. The secret key is never returned after saving.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid={`sha_config.${environment}.base_settings.loading_state`}
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid={`sha_config.${environment}.base_settings.form`}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`base-url-${environment}`}>Base URL</Label>
                <Input
                  id={`base-url-${environment}`}
                  type="url"
                  value={form.baseUrl}
                  onChange={(e) => update("baseUrl", e.target.value)}
                  placeholder="https://api.sha.go.ke"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.base_url`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`client-id-${environment}`}>Client ID</Label>
                <Input
                  id={`client-id-${environment}`}
                  type="text"
                  value={form.clientId}
                  onChange={(e) => update("clientId", e.target.value)}
                  placeholder="sha-hie-client-xxxx"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.client_id`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`api-key-${environment}`}>API key</Label>
                <Input
                  id={`api-key-${environment}`}
                  type="text"
                  value={form.apiKey}
                  onChange={(e) => update("apiKey", e.target.value)}
                  placeholder={
                    config ? "•••••••• (enter a new key to replace)" : "API key"
                  }
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.api_key`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`secret-key-${environment}`}>Secret key</Label>
                <div className="relative">
                  <Input
                    id={`secret-key-${environment}`}
                    type={showSecret ? "text" : "password"}
                    value={form.secretKey}
                    onChange={(e) => update("secretKey", e.target.value)}
                    placeholder={
                      config
                        ? "•••••••• (enter a new secret to replace)"
                        : "OAuth2 client secret"
                    }
                    autoComplete="new-password"
                    className="pr-10"
                    data-ocid={`sha_config.${environment}.base_settings.input.secret_key`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSecret((s) => !s)}
                    aria-label={showSecret ? "Hide secret" : "Show secret"}
                    className="text-muted-foreground hover:text-foreground absolute right-1 top-1/2 h-7 -translate-y-1/2 px-2"
                    data-ocid={`sha_config.${environment}.base_settings.toggle.secret_visibility`}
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
                <Label htmlFor={`grant-type-${environment}`}>Grant type</Label>
                <Input
                  id={`grant-type-${environment}`}
                  type="text"
                  value={form.grantType}
                  onChange={(e) => update("grantType", e.target.value)}
                  placeholder="client_credentials"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.grant_type`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`auth-endpoint-${environment}`}>
                  Auth endpoint
                </Label>
                <Input
                  id={`auth-endpoint-${environment}`}
                  type="url"
                  value={form.authEndpoint}
                  onChange={(e) => update("authEndpoint", e.target.value)}
                  placeholder="https://auth.sha.go.ke/oauth2/token"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.auth_endpoint`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`refresh-interval-${environment}`}>
                  Token refresh interval (seconds)
                </Label>
                <Input
                  id={`refresh-interval-${environment}`}
                  type="number"
                  min={60}
                  value={form.tokenRefreshInterval}
                  onChange={(e) =>
                    update("tokenRefreshInterval", e.target.value)
                  }
                  placeholder="3600"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.token_refresh_interval`}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`oauth-scope-${environment}`}>
                  OAuth scope
                </Label>
                <Input
                  id={`oauth-scope-${environment}`}
                  type="text"
                  value={form.oauthScope}
                  onChange={(e) => update("oauthScope", e.target.value)}
                  placeholder="sha-hie"
                  autoComplete="off"
                  data-ocid={`sha_config.${environment}.base_settings.input.oauth_scope`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="submit"
                disabled={!canSubmit}
                data-ocid={`sha_config.${environment}.base_settings.save_button`}
                className="gap-1.5"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save base settings
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Endpoints card — 7-endpoint dynamic editor                         */
/* ------------------------------------------------------------------ */

function EndpointsCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave,
}: {
  environment: ShaConfigEnvironment;
  config: ShaConfigView | null;
  isLoading: boolean;
  isSaving: boolean;
  onSave: (record: ShaConfigRecord) => void;
}) {
  const [endpoints, setEndpoints] = useState<ShaConfigView["endpoints"]>(
    emptyEndpoints(),
  );

  useEffect(() => {
    if (config) {
      setEndpoints(config.endpoints);
    }
  }, [config]);

  const update = (key: keyof ShaConfigView["endpoints"], value: string) =>
    setEndpoints((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      environment,
      baseSettings: config?.baseSettings ?? emptyBaseSettings(),
      endpoints,
      eligibilityTtlSeconds: config?.eligibilityTtlSeconds ?? BigInt(86400),
    });
  };

  return (
    <Card data-ocid={`sha_config.${environment}.endpoints.card`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Link2 className="text-primary size-5" />
          Endpoints — {ENV_LABEL[environment]}
        </CardTitle>
        <CardDescription>
          Per-endpoint path overrides for the 7 SHA endpoints. Paths are
          appended to the base URL.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid={`sha_config.${environment}.endpoints.loading_state`}
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid={`sha_config.${environment}.endpoints.form`}
          >
            <div className="flex flex-col gap-3">
              {ENDPOINT_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="border-border/60 flex flex-col gap-2 rounded-lg border p-3"
                  data-ocid={`sha_config.${environment}.endpoints.row.${field.key}`}
                >
                  <Label
                    htmlFor={`endpoint-${field.key}-${environment}`}
                    className="text-sm font-medium"
                  >
                    {field.label}
                  </Label>
                  <Input
                    id={`endpoint-${field.key}-${environment}`}
                    type="text"
                    value={endpoints[field.key]}
                    onChange={(e) => update(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    autoComplete="off"
                    className="font-mono text-sm"
                    data-ocid={`sha_config.${environment}.endpoints.input.${field.key}`}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid={`sha_config.${environment}.endpoints.save_button`}
                className="gap-1.5"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save endpoints
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Connection tester card                                             */
/* ------------------------------------------------------------------ */

function ConnectionTesterCard({
  environment,
  isTesting,
  result,
  onTest,
}: {
  environment: ShaConfigEnvironment;
  isTesting: boolean;
  result: ConnectionTestResult | null;
  onTest: () => void;
}) {
  const status = result?.status;
  const statusClass =
    status === "connected"
      ? "bg-sha-conn-connected-soft text-sha-conn-connected"
      : status === "invalid"
        ? "bg-sha-conn-invalid-soft text-sha-conn-invalid"
        : status === "unreachable"
          ? "bg-sha-conn-unreachable-soft text-sha-conn-unreachable"
          : "bg-muted text-muted-foreground";

  return (
    <Card data-ocid={`sha_config.${environment}.connection_tester.card`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Plug className="text-primary size-5" />
          Connection tester
        </CardTitle>
        <CardDescription>
          Test the {ENV_LABEL[environment].toLowerCase()} SHA endpoint
          connection — auth + reachability.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button
          type="button"
          onClick={onTest}
          disabled={isTesting}
          data-ocid={`sha_config.${environment}.connection_tester.test_button`}
          className="gap-1.5 self-start"
        >
          {isTesting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plug className="size-4" />
          )}
          Test connection
        </Button>

        {result ? (
          <div
            className={`flex items-start gap-3 rounded-lg p-4 ${statusClass}`}
            data-ocid={`sha_config.${environment}.connection_tester.result`}
          >
            {status === "connected" ? (
              <CheckCircle2 className="size-5 shrink-0" />
            ) : status === "invalid" ? (
              <XCircle className="size-5 shrink-0" />
            ) : status === "unreachable" ? (
              <AlertTriangle className="size-5 shrink-0" />
            ) : (
              <AlertTriangle className="size-5 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold">
                {status === "connected"
                  ? "Connected"
                  : status === "invalid"
                    ? "Invalid credentials"
                    : status === "unreachable"
                      ? "Endpoint unreachable"
                      : "Unknown status"}
              </p>
              <p className="text-sm opacity-90">{result.message}</p>
              <p className="text-xs opacity-70">
                Tested at {formatDateTime(result.timestamp)}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center"
            data-ocid={`sha_config.${environment}.connection_tester.empty_state`}
          >
            No connection test run yet. Click "Test connection" to verify
            reachability and credentials.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Validation mode card                                               */
/* ------------------------------------------------------------------ */

function ValidationModeCard({
  environment,
  isRunning,
  result,
  onRun,
}: {
  environment: ShaConfigEnvironment;
  isRunning: boolean;
  result: ValidationModeResult | null;
  onRun: () => void;
}) {
  return (
    <Card data-ocid={`sha_config.${environment}.validation_mode.card`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <FlaskConical className="text-primary size-5" />
          Validation mode
        </CardTitle>
        <CardDescription>
          Exercise all 7 integration pillars against a test member + test claim
          in the {ENV_LABEL[environment].toLowerCase()} environment.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button
          type="button"
          onClick={onRun}
          disabled={isRunning}
          data-ocid={`sha_config.${environment}.validation_mode.run_button`}
          className="gap-1.5 self-start"
        >
          {isRunning ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FlaskConical className="size-4" />
          )}
          Run validation mode
        </Button>

        {result ? (
          <div
            className="flex flex-col gap-3"
            data-ocid={`sha_config.${environment}.validation_mode.result`}
          >
            <div
              className={`flex items-center gap-3 rounded-lg p-3 ${
                result.passed
                  ? "bg-compliance-ok-soft text-compliance-ok"
                  : "bg-compliance-fail-soft text-compliance-fail"
              }`}
              data-ocid={`sha_config.${environment}.validation_mode.aggregate`}
            >
              {result.passed ? (
                <CheckCircle2 className="size-5 shrink-0" />
              ) : (
                <XCircle className="size-5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display font-bold">
                  {result.passed
                    ? "All pillars passed"
                    : "Validation completed with failures"}
                </p>
                <p className="text-xs opacity-80">
                  Test member: {result.testMemberId} · Test claim:{" "}
                  {result.testClaimReference}
                </p>
              </div>
            </div>

            <div
              className="flex flex-col gap-2"
              data-ocid={`sha_config.${environment}.validation_mode.pillars`}
            >
              {result.pillars.map((pillar, idx) => (
                <div
                  key={`${pillar.name}-${idx}`}
                  className={`border-border/60 flex items-start gap-3 rounded-lg border p-3 ${
                    pillar.passed
                      ? "bg-compliance-ok-soft"
                      : "bg-compliance-fail-soft"
                  }`}
                  data-ocid={`sha_config.${environment}.validation_mode.pillar.${idx}`}
                >
                  {pillar.passed ? (
                    <CheckCircle2 className="text-compliance-ok size-4 shrink-0" />
                  ) : (
                    <XCircle className="text-compliance-fail size-4 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{pillar.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {pillar.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center"
            data-ocid={`sha_config.${environment}.validation_mode.empty_state`}
          >
            No validation run yet. Click "Run validation mode" to exercise all
            integration pillars.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Eligibility TTL card                                               */
/* ------------------------------------------------------------------ */

function EligibilityTtlCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave,
}: {
  environment: ShaConfigEnvironment;
  config: ShaConfigView | null;
  isLoading: boolean;
  isSaving: boolean;
  onSave: (record: ShaConfigRecord) => void;
}) {
  const [ttl, setTtl] = useState<string>("86400");

  useEffect(() => {
    if (config) {
      setTtl(String(config.eligibilityTtlSeconds));
    }
  }, [config]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      environment,
      baseSettings: config?.baseSettings ?? emptyBaseSettings(),
      endpoints: config?.endpoints ?? emptyEndpoints(),
      eligibilityTtlSeconds: BigInt(Number(ttl) || 86400),
    });
  };

  return (
    <Card data-ocid={`sha_config.${environment}.eligibility_ttl.card`}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShieldCheck className="text-primary size-5" />
          Eligibility cache TTL
        </CardTitle>
        <CardDescription>
          How long a verified eligibility result stays cached before
          re-verification is required. Default: 86400 seconds (24 hours).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-8"
            data-ocid={`sha_config.${environment}.eligibility_ttl.loading_state`}
          >
            <Loader2 className="text-primary size-5 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid={`sha_config.${environment}.eligibility_ttl.form`}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor={`ttl-${environment}`}>Cache TTL (seconds)</Label>
              <Input
                id={`ttl-${environment}`}
                type="number"
                min={60}
                value={ttl}
                onChange={(e) => setTtl(e.target.value)}
                placeholder="86400"
                autoComplete="off"
                data-ocid={`sha_config.${environment}.eligibility_ttl.input`}
              />
              <p className="text-muted-foreground text-xs">
                {Number(ttl) >= 3600
                  ? `${Math.floor(Number(ttl) / 3600)} hour(s) ${Math.floor((Number(ttl) % 3600) / 60)} minute(s)`
                  : `${Math.floor(Number(ttl) / 60)} minute(s)`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid={`sha_config.${environment}.eligibility_ttl.save_button`}
                className="gap-1.5"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save TTL
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Data mapping suite card                                            */
/* ------------------------------------------------------------------ */

function DataMappingSuiteCard() {
  const suiteQuery = useGetDataMappingSuite();
  const setSuiteMutation = useSetDataMappingSuite();

  const [rules, setRules] = useState<DataMappingRule[]>([]);
  const [updatedBy, setUpdatedBy] = useState<string>("");

  useEffect(() => {
    if (suiteQuery.data) {
      setRules(suiteQuery.data.rules);
      setUpdatedBy(suiteQuery.data.updatedBy);
    }
  }, [suiteQuery.data]);

  const updateRule = (idx: number, patch: Partial<DataMappingRule>) =>
    setRules((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    );

  const addRule = () =>
    setRules((prev) => [
      ...prev,
      {
        localField: "",
        shaPath: "",
        fhirResource: "",
        required: false,
        transform: "",
      },
    ]);

  const removeRule = (idx: number) =>
    setRules((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const suite: DataMappingSuite = {
      rules,
      updatedAt: BigInt(Date.now() * 1_000_000),
      updatedBy: updatedBy || "admin",
    };
    setSuiteMutation.mutate(suite, {
      onSuccess: () => toast.success("Data mapping suite saved"),
      onError: (err) =>
        toast.error(`Failed to save mapping suite: ${err.message}`),
    });
  };

  return (
    <Card data-ocid="sha_config.data_mapping.card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MapIcon className="text-primary size-5" />
          Data mapping suite
        </CardTitle>
        <CardDescription>
          Field-level mapping rules between local records and SHA FHIR
          resources. Each rule maps a local field to a SHA FHIR path on a target
          resource.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {suiteQuery.isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="sha_config.data_mapping.loading_state"
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            data-ocid="sha_config.data_mapping.form"
          >
            <div
              className="flex flex-col gap-3"
              data-ocid="sha_config.data_mapping.rules"
            >
              {rules.length === 0 ? (
                <div
                  className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center"
                  data-ocid="sha_config.data_mapping.empty_state"
                >
                  No mapping rules yet. Click "Add rule" to define a field
                  mapping.
                </div>
              ) : (
                rules.map((rule, idx) => (
                  <div
                    key={`${rule.localField}-${rule.shaPath}-${idx}`}
                    className="border-border/60 grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                    data-ocid={`sha_config.data_mapping.rule.${idx}`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`rule-local-${idx}`} className="text-xs">
                        Local field
                      </Label>
                      <Input
                        id={`rule-local-${idx}`}
                        type="text"
                        value={rule.localField}
                        onChange={(e) =>
                          updateRule(idx, { localField: e.target.value })
                        }
                        placeholder="patient.fullName"
                        className="font-mono text-xs"
                        data-ocid={`sha_config.data_mapping.rule.${idx}.input.local_field`}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`rule-sha-${idx}`} className="text-xs">
                        SHA FHIR path
                      </Label>
                      <Input
                        id={`rule-sha-${idx}`}
                        type="text"
                        value={rule.shaPath}
                        onChange={(e) =>
                          updateRule(idx, { shaPath: e.target.value })
                        }
                        placeholder="Patient.name"
                        className="font-mono text-xs"
                        data-ocid={`sha_config.data_mapping.rule.${idx}.input.sha_path`}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`rule-fhir-${idx}`} className="text-xs">
                        FHIR resource
                      </Label>
                      <Input
                        id={`rule-fhir-${idx}`}
                        type="text"
                        value={rule.fhirResource}
                        onChange={(e) =>
                          updateRule(idx, { fhirResource: e.target.value })
                        }
                        placeholder="Patient"
                        className="font-mono text-xs"
                        data-ocid={`sha_config.data_mapping.rule.${idx}.input.fhir_resource`}
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          updateRule(idx, { required: !rule.required })
                        }
                        aria-label={
                          rule.required
                            ? "Mark as optional"
                            : "Mark as required"
                        }
                        data-ocid={`sha_config.data_mapping.rule.${idx}.toggle.required`}
                        className={
                          rule.required
                            ? "border-primary text-primary"
                            : "text-muted-foreground"
                        }
                      >
                        {rule.required ? "Required" : "Optional"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRule(idx)}
                        aria-label="Remove rule"
                        data-ocid={`sha_config.data_mapping.rule.${idx}.remove_button`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={addRule}
                data-ocid="sha_config.data_mapping.add_rule_button"
                className="gap-1.5"
              >
                <Plus className="size-4" />
                Add rule
              </Button>
              <Button
                type="submit"
                disabled={setSuiteMutation.isPending}
                data-ocid="sha_config.data_mapping.save_button"
                className="gap-1.5"
              >
                {setSuiteMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save mapping suite
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-section nav — links to HIE + DHA config                        */
/* ------------------------------------------------------------------ */

function SubSectionNav() {
  const links: {
    href: string;
    title: string;
    description: string;
    icon: typeof Database;
    marker: string;
  }[] = [
    {
      href: "/compliance/hie-config",
      title: "HIE Configuration",
      description:
        "OAuth2 client credentials per environment, token refresh, and HIE integration health.",
      icon: Database,
      marker: "sha_config.subsection.hie_config.link",
    },
    {
      href: "/compliance/dha-config",
      title: "DHA / AfyaLink Configuration",
      description:
        "DHA credentials, Token/Basic Auth connection test, and inbound notification callbacks.",
      icon: ShieldCheck,
      marker: "sha_config.subsection.dha_config.link",
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Link2 className="text-primary size-5" />
          Sub-sections
        </CardTitle>
        <CardDescription>
          The SHA Configuration Panel is the parent page. HIE and DHA
          configuration live as sub-sections.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              data-ocid={link.marker}
              className="border-border hover:border-primary/40 hover:bg-primary/5 group flex flex-col gap-2 rounded-lg border p-4 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                  <link.icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-semibold text-foreground">
                    {link.title}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="text-muted-foreground text-xs"
                >
                  Sub-section
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                {link.description}
              </p>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default ShaConfigPage;
