import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetFacilityOnboarding,
  useTestConnection,
  useUpdateFacilityEndpoints,
} from "@/hooks/use-facility-onboarding";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import {
  AdapterMode,
  ConnectionStatus,
  ConnectorPreset,
  type FacilityOnboarding,
  type HandshakeResult,
  IntegrationEndpointsView,
} from "@/types/facility-onboarding";
import { useParams } from "@tanstack/react-router";
import {
  CheckCircle,
  PenSquare,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { useState } from "react";

const ADAPTER_MODES: AdapterMode[] = [
  AdapterMode.directFhir,
  AdapterMode.portalMode,
  AdapterMode.prebuiltConnector,
];
const CONNECTOR_PRESETS: ConnectorPreset[] = [
  ConnectorPreset.openmrs,
  ConnectorPreset.kehmis,
  ConnectorPreset.smartApplications,
  ConnectorPreset.custom,
];

function statusBadgeClass(status: ConnectionStatus | undefined): string {
  switch (status) {
    case ConnectionStatus.connected:
      return "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700";
    case ConnectionStatus.disconnected:
      return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-200 dark:border-red-700";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function statusDotClass(status: ConnectionStatus | undefined): string {
  switch (status) {
    case ConnectionStatus.connected:
      return "bg-emerald-500";
    case ConnectionStatus.disconnected:
      return "bg-red-500";
    default:
      return "bg-muted-foreground/50";
  }
}

function formatTimestamp(ts: bigint | null): string {
  if (!ts) return "—";
  try {
    const ms = Number(ts);
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    return new Date(ms).toLocaleString();
  } catch {
    return "—";
  }
}

function isOk<T>(
  r: { __kind__: "ok" | "err"; ok?: T; err?: unknown } | undefined,
): r is { __kind__: "ok"; ok: T } {
  return !!r && r.__kind__ === "ok";
}

function isErr(
  r: { __kind__: "ok" | "err" } | undefined,
): r is { __kind__: "err"; err: unknown } {
  return !!r && r.__kind__ === "err";
}

export function FacilityOnboardingDetailPage() {
  const t = useT();
  const tt = (k: string) => t(k as TranslationKey);
  const { id } = useParams({ strict: false });
  const onboardingId = id ?? null;

  const { data, isLoading, isError } = useGetFacilityOnboarding(id) as {
    data: FacilityOnboarding | null | undefined;
    isLoading: boolean;
    isError: boolean;
  };

  const updateMutation = useUpdateFacilityEndpoints();
  const testMutation = useTestConnection();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    webhookUrl: "",
    hmisApiBaseUrl: "",
    hmisApiKey: "",
    adapterMode: AdapterMode.directFhir,
    connectorPreset: ConnectorPreset.custom,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<HandshakeResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const facility: FacilityOnboarding | null | undefined = data;
  const endpoints = facility?.endpoints;
  const lastHandshake = testResult ?? facility?.lastHandshake ?? null;
  const currentStatus: ConnectionStatus | undefined = facility?.status;
  const maskedKey = endpoints?.hmisApiKey
    ? `••••${endpoints.hmisApiKey.slice(-4)}`
    : "—";

  function startEdit() {
    setFormError(null);
    setFormSuccess(null);
    setForm({
      webhookUrl: endpoints?.webhookUrl ?? "",
      hmisApiBaseUrl: endpoints?.hmisApiBaseUrl ?? "",
      hmisApiKey: "",
      adapterMode: endpoints?.adapterMode ?? AdapterMode.directFhir,
      connectorPreset: endpoints?.connectorPreset ?? ConnectorPreset.custom,
    });
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setFormError(null);
    setFormSuccess(null);
  }

  async function handleSave() {
    if (!onboardingId) return;
    setFormError(null);
    setFormSuccess(null);
    const input = {
      webhookUrl: form.webhookUrl.trim() ?? "",
      hmisApiBaseUrl: form.hmisApiBaseUrl.trim() ?? "",
      hmisApiKey: form.hmisApiKey.trim() ?? "",
      adapterMode: form.adapterMode,
      connectorPreset: form.connectorPreset,
    };
    try {
      const result = await updateMutation.mutateAsync({
        id: BigInt(onboardingId),
        input: { endpoints: input },
      });
      if (isOk<FacilityOnboarding>(result)) {
        setFormSuccess(tt("facility.onboarding.detail.save_success"));
        setEditing(false);
      } else if (isErr(result)) {
        setFormError(tt("facility.onboarding.detail.save_error"));
      }
    } catch {
      setFormError(tt("facility.onboarding.detail.save_error"));
    }
  }

  async function handleTestConnection() {
    if (!onboardingId) return;
    setTestError(null);
    try {
      const result = await testMutation.mutateAsync(BigInt(onboardingId));
      if (isOk<HandshakeResult>(result)) {
        setTestResult(result.ok);
      } else if (isErr(result)) {
        setTestError(tt("facility.onboarding.detail.test_error"));
      }
    } catch {
      setTestError(tt("facility.onboarding.detail.test_error"));
    }
  }

  if (!id) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <BackButton
          fallback="/facilities"
          marker="facility.detail.back_button"
        />
        <div className="mt-8 rounded-lg border border-border bg-card p-8 text-center">
          <p
            className="text-sm text-muted-foreground"
            data-ocid="facility.detail.error_state"
          >
            {tt("facility.onboarding.detail.not_found")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <BackButton fallback="/facilities" marker="facility.detail.back_button" />

      {/* Header */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1
            className="font-display text-3xl font-semibold text-foreground"
            data-ocid="facility.detail.page"
          >
            {tt("facility.onboarding.detail.title")}
          </h1>
          <p
            className="mt-1 text-sm text-muted-foreground"
            data-ocid="facility.detail.mfl_code"
          >
            {tt("facility.onboarding.detail.mfl_code_label")}:{" "}
            {facility?.mflCode ?? id}
          </p>
        </div>
        {facility ? (
          <Badge
            variant="outline"
            className={`flex items-center gap-2 self-start ${statusBadgeClass(currentStatus)}`}
            data-ocid="facility.detail.status_badge"
          >
            <span
              className={`h-2 w-2 rounded-full ${statusDotClass(currentStatus)}`}
            />
            {tt(
              `facility.onboarding.status.${currentStatus?.toLowerCase() ?? "unverified"}`,
            )}
          </Badge>
        ) : null}
      </div>

      {isLoading ? (
        <div
          className="mt-8 space-y-4"
          data-ocid="facility.detail.loading_state"
        >
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : isError || !facility ? (
        <div
          className="mt-8 rounded-lg border border-border bg-card p-8 text-center"
          data-ocid="facility.detail.error_state"
        >
          <p className="text-sm text-muted-foreground">
            {tt("facility.onboarding.detail.not_found")}
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Endpoints summary */}
          <Card data-ocid="facility.detail.endpoints_card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg font-semibold text-foreground">
                {tt("facility.onboarding.detail.endpoints_title")}
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={startEdit}
                disabled={editing}
                data-ocid="facility.detail.edit_button"
              >
                <PenSquare className="mr-2 h-4 w-4" />
                {tt("facility.onboarding.detail.edit_button")}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <DetailRow
                label={tt("facility.onboarding.detail.webhook_url_label")}
                value={endpoints?.webhookUrl ?? "—"}
                marker="facility.detail.webhook_url"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.hmis_api_base_url_label")}
                value={endpoints?.hmisApiBaseUrl ?? "—"}
                marker="facility.detail.hmis_api_base_url"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.hmis_api_key_label")}
                value={maskedKey}
                marker="facility.detail.hmis_api_key"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.adapter_mode_label")}
                value={
                  endpoints?.adapterMode
                    ? tt(
                        `facility.onboarding.detail.adapter_mode.${endpoints.adapterMode.toLowerCase()}`,
                      )
                    : "—"
                }
                marker="facility.detail.adapter_mode"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.connector_preset_label")}
                value={
                  endpoints?.connectorPreset
                    ? tt(
                        `facility.onboarding.detail.connector_preset.${endpoints.connectorPreset.toLowerCase()}`,
                      )
                    : "—"
                }
                marker="facility.detail.connector_preset"
              />
            </CardContent>
          </Card>

          {/* Last handshake / connection status */}
          <Card data-ocid="facility.detail.handshake_card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg font-semibold text-foreground">
                {tt("facility.onboarding.detail.handshake_title")}
              </CardTitle>
              <Button
                variant="default"
                size="sm"
                onClick={handleTestConnection}
                disabled={testMutation.isPending}
                data-ocid="facility.detail.test_connection_button"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${testMutation.isPending ? "animate-spin" : ""}`}
                />
                {tt("facility.onboarding.detail.test_connection_button")}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Badge
                  variant="outline"
                  className={statusBadgeClass(
                    lastHandshake?.success
                      ? ConnectionStatus.connected
                      : lastHandshake
                        ? ConnectionStatus.disconnected
                        : ConnectionStatus.unverified,
                  )}
                  data-ocid="facility.detail.handshake_status"
                >
                  {lastHandshake?.success ? (
                    <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                  ) : lastHandshake ? (
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                  ) : (
                    <TriangleAlert className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {lastHandshake?.success
                    ? tt("facility.onboarding.status.connected")
                    : lastHandshake
                      ? tt("facility.onboarding.status.disconnected")
                      : tt("facility.onboarding.status.unverified")}
                </Badge>
                {lastHandshake?.sslValidated ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
                    data-ocid="facility.detail.ssl_badge"
                  >
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                    {tt("facility.onboarding.detail.ssl_validated")}
                  </Badge>
                ) : null}
                {lastHandshake?.httpsValid ? (
                  <Badge
                    variant="outline"
                    className="border-border bg-muted text-muted-foreground"
                    data-ocid="facility.detail.https_badge"
                  >
                    HTTPS
                  </Badge>
                ) : null}
              </div>

              <DetailRow
                label={tt("facility.onboarding.detail.last_handshake_label")}
                value={formatTimestamp(lastHandshake?.checkedAt ?? null)}
                marker="facility.detail.last_handshake"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.http_status_label")}
                value={
                  lastHandshake?.httpStatus != null
                    ? String(Number(lastHandshake.httpStatus))
                    : "—"
                }
                marker="facility.detail.http_status"
              />
              <DetailRow
                label={tt("facility.onboarding.detail.response_time_label")}
                value={
                  lastHandshake?.responseTimeMs != null
                    ? `${Number(lastHandshake.responseTimeMs)} ms`
                    : "—"
                }
                marker="facility.detail.response_time"
              />
              {lastHandshake?.reason ? (
                <DetailRow
                  label={tt("facility.onboarding.detail.reason_label")}
                  value={lastHandshake.reason}
                  marker="facility.detail.reason"
                />
              ) : null}

              {testError ? (
                <p
                  className="text-sm text-red-600 dark:text-red-400"
                  data-ocid="facility.detail.test_error"
                >
                  {testError}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Edit form */}
          {editing ? (
            <Card data-ocid="facility.detail.edit_dialog">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-foreground">
                  {tt("facility.onboarding.detail.edit_title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="webhook-url"
                    data-ocid="facility.detail.webhook_url_input_label"
                  >
                    {tt("facility.onboarding.detail.webhook_url_label")}
                  </Label>
                  <Input
                    id="webhook-url"
                    value={form.webhookUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, webhookUrl: e.target.value }))
                    }
                    placeholder="https://facility.example/webhooks/fhir"
                    data-ocid="facility.detail.webhook_url_input"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="hmis-base-url"
                    data-ocid="facility.detail.hmis_base_url_input_label"
                  >
                    {tt("facility.onboarding.detail.hmis_api_base_url_label")}
                  </Label>
                  <Input
                    id="hmis-base-url"
                    value={form.hmisApiBaseUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, hmisApiBaseUrl: e.target.value }))
                    }
                    placeholder="https://hmis.example/api"
                    data-ocid="facility.detail.hmis_base_url_input"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="hmis-api-key"
                    data-ocid="facility.detail.hmis_api_key_input_label"
                  >
                    {tt("facility.onboarding.detail.hmis_api_key_label")}
                  </Label>
                  <Input
                    id="hmis-api-key"
                    type="password"
                    value={form.hmisApiKey}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, hmisApiKey: e.target.value }))
                    }
                    placeholder={tt(
                      "facility.onboarding.detail.api_key_placeholder",
                    )}
                    data-ocid="facility.detail.hmis_api_key_input"
                  />
                  <p className="text-xs text-muted-foreground">
                    {tt("facility.onboarding.detail.api_key_hint")}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label data-ocid="facility.detail.adapter_mode_select_label">
                      {tt("facility.onboarding.detail.adapter_mode_label")}
                    </Label>
                    <Select
                      value={form.adapterMode}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          adapterMode: v as AdapterMode,
                        }))
                      }
                      data-ocid="facility.detail.adapter_mode_select"
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ADAPTER_MODES.map((m) => (
                          <SelectItem
                            key={m}
                            value={m}
                            data-ocid={`facility.detail.adapter_mode_option.${m.toLowerCase()}`}
                          >
                            {tt(
                              `facility.onboarding.detail.adapter_mode.${m.toLowerCase()}`,
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label data-ocid="facility.detail.connector_preset_select_label">
                      {tt("facility.onboarding.detail.connector_preset_label")}
                    </Label>
                    <Select
                      value={form.connectorPreset}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          connectorPreset: v as ConnectorPreset,
                        }))
                      }
                      data-ocid="facility.detail.connector_preset_select"
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONNECTOR_PRESETS.map((p) => (
                          <SelectItem
                            key={p}
                            value={p}
                            data-ocid={`facility.detail.connector_preset_option.${p.toLowerCase()}`}
                          >
                            {tt(
                              `facility.onboarding.detail.connector_preset.${p.toLowerCase()}`,
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {formError ? (
                  <p
                    className="text-sm text-red-600 dark:text-red-400"
                    data-ocid="facility.detail.save_error"
                  >
                    {formError}
                  </p>
                ) : null}
                {formSuccess ? (
                  <p
                    className="text-sm text-emerald-600 dark:text-emerald-400"
                    data-ocid="facility.detail.save_success"
                  >
                    {formSuccess}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={cancelEdit}
                    disabled={updateMutation.isPending}
                    data-ocid="facility.detail.cancel_button"
                  >
                    {tt("facility.onboarding.detail.cancel_button")}
                  </Button>
                  <Button
                    variant="default"
                    onClick={handleSave}
                    disabled={updateMutation.isPending}
                    data-ocid="facility.detail.save_button"
                  >
                    {updateMutation.isPending
                      ? tt("facility.onboarding.detail.saving")
                      : tt("facility.onboarding.detail.save_button")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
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
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span
        className="min-w-0 break-words text-sm text-foreground sm:text-right"
        data-ocid={marker}
      >
        {value}
      </span>
    </div>
  );
}
