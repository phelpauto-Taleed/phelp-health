import { HieEnvironment } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateFacilityOnboarding,
  useLookupFacilityByMfl,
  usePreviewHandshake,
} from "@/hooks/use-facility-onboarding";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { AdapterMode, ConnectorPreset } from "@/types/facility-onboarding";
import type {
  FacilityOnboardingInput,
  FacilityRegistryLookup,
  HandshakeResult,
  IntegrationEndpointsInput,
} from "@/types/facility-onboarding";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Network,
  Plug,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useState } from "react";

const ADAPTER_MODES: { value: AdapterMode; key: string }[] = [
  {
    value: AdapterMode.directFhir,
    key: "facility.onboarding.wizard.adapter.direct_fhir",
  },
  {
    value: AdapterMode.portalMode,
    key: "facility.onboarding.wizard.adapter.portal_mode",
  },
  {
    value: AdapterMode.prebuiltConnector,
    key: "facility.onboarding.wizard.adapter.prebuilt_connector",
  },
];

const CONNECTOR_PRESETS: ConnectorPreset[] = [
  ConnectorPreset.openmrs,
  ConnectorPreset.kehmis,
  ConnectorPreset.smartApplications,
  ConnectorPreset.custom,
];

export function FacilityOnboardingWizardPage() {
  const t = useT();
  const tt = (k: string) => t(k as TranslationKey);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [environment, setEnvironment] = useState<HieEnvironment>(
    HieEnvironment.production,
  );
  const [mflCode, setMflCode] = useState("");
  const [lookup, setLookup] = useState<FacilityRegistryLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [endpoints, setEndpoints] = useState<IntegrationEndpointsInput>({
    webhookUrl: "",
    hmisApiBaseUrl: "",
    hmisApiKey: "",
    adapterMode: AdapterMode.directFhir,
    connectorPreset: ConnectorPreset.openmrs,
  });

  const [handshake, setHandshake] = useState<HandshakeResult | null>(null);
  const [handshakeError, setHandshakeError] = useState<string | null>(null);
  const [onboardingResult, setOnboardingResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const lookupMutation = useLookupFacilityByMfl();
  const handshakeMutation = usePreviewHandshake();
  const createMutation = useCreateFacilityOnboarding();

  const handleLookup = () => {
    if (!mflCode.trim()) return;
    setLookupError(null);
    setLookup(null);
    lookupMutation.mutate(
      { environment, mflCode: mflCode.trim() },
      {
        onSuccess: (data: FacilityRegistryLookup) => {
          setLookup(data);
        },
        onError: (err: unknown) => {
          setLookupError(err instanceof Error ? err.message : "Lookup failed");
        },
      },
    );
  };

  const handleConnect = () => {
    if (!lookup) return;
    setHandshakeError(null);
    setHandshake(null);
    setOnboardingResult(null);
    handshakeMutation.mutate(endpoints, {
      onSuccess: (hs: HandshakeResult) => {
        setHandshake(hs);
        if (hs.success) {
          const input: FacilityOnboardingInput = {
            mflCode: mflCode.trim(),
            registryLookup: lookup,
            endpoints,
          };
          createMutation.mutate(input, {
            onSuccess: (res) => {
              if (res && res.__kind__ === "ok") {
                setOnboardingResult({
                  ok: true,
                  message: tt("facility.onboarding.wizard.success_message"),
                });
              } else {
                setOnboardingResult({
                  ok: false,
                  message:
                    res && res.__kind__ === "err"
                      ? String(res.err)
                      : tt("facility.onboarding.wizard.error_message"),
                });
              }
            },
            onError: (err: unknown) => {
              setOnboardingResult({
                ok: false,
                message:
                  err instanceof Error
                    ? err.message
                    : tt("facility.onboarding.wizard.error_message"),
              });
            },
          });
        }
      },
      onError: (err: unknown) => {
        setHandshakeError(
          err instanceof Error ? err.message : "Handshake failed",
        );
      },
    });
  };

  const canProceedFromStep1 = !!lookup;
  const canProceedFromStep2 =
    endpoints.webhookUrl.trim() !== "" &&
    endpoints.hmisApiBaseUrl.trim() !== "" &&
    endpoints.hmisApiKey.trim() !== "";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <BackButton
        fallback="/facilities"
        marker="facility.onboarding.back_button"
      />

      <div className="mt-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h1
            className="font-display text-3xl font-semibold text-foreground"
            data-ocid="facility.onboarding.page"
          >
            {tt("facility.onboarding.wizard.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tt("facility.onboarding.wizard.subtitle")}
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="mt-8 flex items-center gap-2">
        {[
          {
            n: 1,
            label: tt("facility.onboarding.wizard.step.identification"),
          },
          {
            n: 2,
            label: tt("facility.onboarding.wizard.step.endpoints"),
          },
          {
            n: 3,
            label: tt("facility.onboarding.wizard.step.handshake"),
          },
        ].map((s, idx) => (
          <div key={s.n} className="flex flex-1 items-center gap-2">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors"
              data-ocid={`facility.onboarding.step.${s.n}`}
              aria-current={step === s.n ? "step" : undefined}
              style={{
                backgroundColor:
                  step >= s.n ? "var(--color-primary)" : "var(--color-muted)",
                color:
                  step >= s.n
                    ? "var(--color-primary-foreground)"
                    : "var(--color-muted-foreground)",
              }}
            >
              {step > s.n ? <CheckCircle2 className="h-4 w-4" /> : s.n}
            </div>
            <span
              className={`hidden text-sm font-medium sm:inline ${
                step >= s.n ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {s.label}
            </span>
            {idx < 2 && (
              <div
                className="h-px flex-1"
                style={{
                  backgroundColor:
                    step > s.n ? "var(--color-primary)" : "var(--color-border)",
                }}
              />
            )}
          </div>
        ))}
      </div>

      <Card className="mt-6 border-border bg-card p-6 shadow-subtle">
        {/* STEP 1 — Identification */}
        {step === 1 && (
          <div
            className="space-y-5"
            data-ocid="facility.onboarding.step1.section"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">
                {tt("facility.onboarding.wizard.step.identification")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {tt("facility.onboarding.wizard.step.identification_help")}
              </p>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="env"
                data-ocid="facility.onboarding.environment.label"
              >
                {tt("facility.onboarding.wizard.environment")}
              </Label>
              <Select
                value={environment}
                onValueChange={(v) => setEnvironment(v as HieEnvironment)}
              >
                <SelectTrigger
                  id="env"
                  data-ocid="facility.onboarding.environment.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={HieEnvironment.production}>
                    Production
                  </SelectItem>
                  <SelectItem value={HieEnvironment.sandbox}>
                    Sandbox
                  </SelectItem>
                  <SelectItem value={HieEnvironment.uat}>UAT</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mfl" data-ocid="facility.onboarding.mfl.label">
                {tt("facility.onboarding.wizard.mfl_code")}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="mfl"
                  value={mflCode}
                  onChange={(e) => setMflCode(e.target.value)}
                  placeholder={tt("facility.onboarding.wizard.mfl_placeholder")}
                  data-ocid="facility.onboarding.mfl.input"
                />
                <Button
                  type="button"
                  onClick={handleLookup}
                  disabled={!mflCode.trim() || lookupMutation.isPending}
                  data-ocid="facility.onboarding.lookup_button"
                >
                  {lookupMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="mr-2 h-4 w-4" />
                  )}
                  {tt("facility.onboarding.wizard.lookup")}
                </Button>
              </div>
            </div>

            {lookupError && (
              <div
                className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                data-ocid="facility.onboarding.lookup.error_state"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                <span>{lookupError}</span>
              </div>
            )}

            {lookup && (
              <div
                className="rounded-lg border border-primary/30 bg-primary/5 p-4"
                data-ocid="facility.onboarding.lookup.success_state"
              >
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <span className="font-semibold text-foreground">
                    {lookup.facilityName}
                  </span>
                  <Badge variant="secondary" className="ml-auto">
                    {lookup.facilityLevel}
                  </Badge>
                </div>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">FID</dt>
                    <dd className="font-medium text-foreground">
                      {lookup.fid}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {tt("facility.onboarding.wizard.field.region")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {lookup.region}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {tt("facility.onboarding.wizard.field.keph_level")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {lookup.kephLevel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {tt("facility.onboarding.wizard.field.verified_at")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {Number(lookup.verifiedAt)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 — Endpoints */}
        {step === 2 && (
          <div
            className="space-y-5"
            data-ocid="facility.onboarding.step2.section"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">
                {tt("facility.onboarding.wizard.step.endpoints")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {tt("facility.onboarding.wizard.step.endpoints_help")}
              </p>
            </div>

            <div className="space-y-2">
              <Label data-ocid="facility.onboarding.webhook.label">
                {tt("facility.onboarding.wizard.webhook_url")}
              </Label>
              <Input
                value={endpoints.webhookUrl}
                onChange={(e) =>
                  setEndpoints({ ...endpoints, webhookUrl: e.target.value })
                }
                placeholder="https://facility.example/webhooks/events"
                data-ocid="facility.onboarding.webhook.input"
              />
            </div>

            <div className="space-y-2">
              <Label data-ocid="facility.onboarding.hmis_base.label">
                {tt("facility.onboarding.wizard.hmis_api_base")}
              </Label>
              <Input
                value={endpoints.hmisApiBaseUrl}
                onChange={(e) =>
                  setEndpoints({ ...endpoints, hmisApiBaseUrl: e.target.value })
                }
                placeholder="https://hmis.example.gov/api"
                data-ocid="facility.onboarding.hmis_base.input"
              />
            </div>

            <div className="space-y-2">
              <Label data-ocid="facility.onboarding.hmis_key.label">
                {tt("facility.onboarding.wizard.hmis_api_key")}
              </Label>
              <Input
                type="password"
                value={endpoints.hmisApiKey}
                onChange={(e) =>
                  setEndpoints({ ...endpoints, hmisApiKey: e.target.value })
                }
                placeholder="••••••••••••"
                data-ocid="facility.onboarding.hmis_key.input"
              />
            </div>

            <div className="space-y-3">
              <Label data-ocid="facility.onboarding.adapter.label">
                {tt("facility.onboarding.wizard.adapter_mode")}
              </Label>
              <RadioGroup
                value={endpoints.adapterMode}
                onValueChange={(v) =>
                  setEndpoints({
                    ...endpoints,
                    adapterMode: v as AdapterMode,
                  })
                }
                className="grid gap-2 sm:grid-cols-3"
              >
                {ADAPTER_MODES.map((m) => (
                  <label
                    key={m.value}
                    htmlFor={`adapter-${m.value}`}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                      endpoints.adapterMode === m.value
                        ? "border-primary bg-primary/5"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                    data-ocid={`facility.onboarding.adapter.option.${m.value}`}
                  >
                    <RadioGroupItem
                      id={`adapter-${m.value}`}
                      value={m.value}
                      className="mt-0.5"
                      data-ocid={`facility.onboarding.adapter.radio.${m.value}`}
                    />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        {m.value === AdapterMode.directFhir && (
                          <Plug className="h-3.5 w-3.5 text-primary" />
                        )}
                        {m.value === AdapterMode.portalMode && (
                          <Network className="h-3.5 w-3.5 text-primary" />
                        )}
                        {m.value === AdapterMode.prebuiltConnector && (
                          <Building2 className="h-3.5 w-3.5 text-primary" />
                        )}
                        {tt(m.key)}
                      </div>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </div>

            {endpoints.adapterMode === AdapterMode.prebuiltConnector && (
              <div className="space-y-2">
                <Label data-ocid="facility.onboarding.connector.label">
                  {tt("facility.onboarding.wizard.connector_preset")}
                </Label>
                <Select
                  value={endpoints.connectorPreset}
                  onValueChange={(v) =>
                    setEndpoints({
                      ...endpoints,
                      connectorPreset: v as ConnectorPreset,
                    })
                  }
                >
                  <SelectTrigger data-ocid="facility.onboarding.connector.select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONNECTOR_PRESETS.map((p) => (
                      <SelectItem
                        key={p}
                        value={p}
                        data-ocid={`facility.onboarding.connector.option.${p}`}
                      >
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 — Handshake */}
        {step === 3 && (
          <div
            className="space-y-5"
            data-ocid="facility.onboarding.step3.section"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">
                {tt("facility.onboarding.wizard.step.handshake")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {tt("facility.onboarding.wizard.step.handshake_help")}
              </p>
            </div>

            {/* Summary */}
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {tt("facility.onboarding.wizard.summary")}
              </div>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">MFL</dt>
                  <dd className="font-medium text-foreground">{mflCode}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {tt("facility.onboarding.wizard.field.facility")}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {lookup?.facilityName ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {tt("facility.onboarding.wizard.adapter_mode")}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {endpoints.adapterMode}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {tt("facility.onboarding.wizard.webhook_url")}
                  </dt>
                  <dd className="truncate font-mono text-xs text-foreground">
                    {endpoints.webhookUrl}
                  </dd>
                </div>
              </dl>
            </div>

            <Button
              type="button"
              onClick={handleConnect}
              disabled={handshakeMutation.isPending || createMutation.isPending}
              className="w-full"
              size="lg"
              data-ocid="facility.onboarding.connect_button"
            >
              {handshakeMutation.isPending || createMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plug className="mr-2 h-4 w-4" />
              )}
              {tt("facility.onboarding.wizard.connect_facility")}
            </Button>

            {handshakeError && (
              <div
                className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                data-ocid="facility.onboarding.handshake.error_state"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                <span>{handshakeError}</span>
              </div>
            )}

            {handshake && (
              <div
                className={`rounded-lg border p-4 ${
                  handshake.success
                    ? "border-primary/30 bg-primary/5"
                    : "border-destructive/30 bg-destructive/5"
                }`}
                data-ocid="facility.onboarding.handshake.result"
              >
                <div className="mb-3 flex items-center gap-2">
                  {handshake.success ? (
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive" />
                  )}
                  <span className="font-semibold text-foreground">
                    {handshake.success
                      ? tt("facility.onboarding.wizard.status_connected")
                      : tt("facility.onboarding.wizard.status_failed")}
                  </span>
                  {handshake.sslValidated && handshake.httpsValid && (
                    <Badge
                      variant="secondary"
                      className="ml-auto gap-1 bg-primary/10 text-primary"
                    >
                      <Lock className="h-3 w-3" />
                      {tt("facility.onboarding.wizard.ssl_badge")}
                    </Badge>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">HTTP</dt>
                    <dd className="font-medium text-foreground">
                      {Number(handshake.httpStatus)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {tt("facility.onboarding.wizard.field.response_time")}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {Number(handshake.responseTimeMs)} ms
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">HTTPS</dt>
                    <dd className="font-medium text-foreground">
                      {handshake.httpsValid ? (
                        <span className="inline-flex items-center gap-1 text-primary">
                          <ShieldCheck className="h-3.5 w-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="text-destructive">Invalid</span>
                      )}
                    </dd>
                  </div>
                </dl>
                {!handshake.success && handshake.reason && (
                  <p className="mt-3 text-sm text-destructive">
                    {handshake.reason}
                  </p>
                )}
              </div>
            )}

            {onboardingResult && (
              <div
                className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
                  onboardingResult.ok
                    ? "border-primary/30 bg-primary/5 text-primary"
                    : "border-destructive/30 bg-destructive/5 text-destructive"
                }`}
                data-ocid={
                  onboardingResult.ok
                    ? "facility.onboarding.success_state"
                    : "facility.onboarding.error_state"
                }
              >
                {onboardingResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{onboardingResult.message}</span>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between">
        {step > 1 ? (
          <Button
            variant="outline"
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            data-ocid="facility.onboarding.prev_button"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {tt("facility.onboarding.wizard.back")}
          </Button>
        ) : (
          <span />
        )}

        {step < 3 ? (
          <Button
            onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
            disabled={
              (step === 1 && !canProceedFromStep1) ||
              (step === 2 && !canProceedFromStep2)
            }
            data-ocid="facility.onboarding.next_button"
          >
            {tt("facility.onboarding.wizard.next")}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
