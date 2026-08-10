/**
 * MpesaSettingsPage — the Super Admin M-Pesa & Payment Gateway Settings page
 * at /developer/mpesa-settings.
 *
 * Premium health-tech configuration dashboard for the Safaricom Daraja 2.0
 * payment gateway. Surfaces:
 *   - Sandbox / Live environment toggle
 *   - Secure credential vault with show/hide toggles (Consumer Key, Consumer
 *     Secret, Business Shortcode, Lipa Na M-Pesa Passkey, Initiator Name,
 *     Security Credential)
 *   - Test Connection button wired to useTestDarajaConnection with the
 *     mpesa-conn-testing amber pulse while pending
 *   - Auto-generated, copyable Webhook URLs (Validation, Confirmation,
 *     Ratiba Callback)
 *   - Super-admin standing orders overview table (useListStandingOrders)
 *
 * Clinical Crimson red-and-white theme. Uses --primary for form elements and
 * the new --mpesa-* design tokens for environment, connection, vault, webhook,
 * and standing-order surfaces. Mirrors the Developer Suite admin language:
 * white cards, crimson left accents, mono counters, soft tints.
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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useClearDarajaCredentials,
  useDarajaCredentials,
  useListStandingOrders,
  useSetDarajaCredentials,
  useTestDarajaConnection,
} from "@/hooks/use-mpesa-daraja";
import type { DarajaEnvironment } from "@/types/marketing";
import type { StandingOrder, StandingOrderStatus } from "@/types/new-features";
import {
  CheckCircle2,
  Clipboard,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Pause,
  PlayCircle,
  Radio,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wifi,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { type FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const ENVIRONMENTS: {
  value: DarajaEnvironment;
  label: string;
  hint: string;
}[] = [
  { value: "sandbox", label: "Sandbox", hint: "Safaricom test environment" },
  { value: "production", label: "Live", hint: "Live M-Pesa payments" },
];

const ENV_LABEL: Record<DarajaEnvironment, string> = {
  sandbox: "Sandbox",
  production: "Live",
};

const WEBHOOK_BASE = "https://api.phelp-health.com/v1/mpesa";

const WEBHOOKS: {
  key: string;
  label: string;
  path: string;
  description: string;
}[] = [
  {
    key: "validation",
    label: "Validation URL",
    path: "/validation",
    description:
      "Safaricom calls this before settling a C2B payment to validate the account.",
  },
  {
    key: "confirmation",
    label: "Confirmation URL",
    path: "/confirmation",
    description:
      "Safaricom calls this once a C2B payment is settled to confirm receipt.",
  },
  {
    key: "ratiba-callback",
    label: "Ratiba Callback URL",
    path: "/ratiba-callback",
    description:
      "Safaricom calls this after a standing-order (Ratiba) STK push completes.",
  },
];

const STANDING_ORDER_STATUS_META: Record<
  StandingOrderStatus,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  active: {
    label: "Active",
    className: "bg-mpesa-stk-success",
    icon: CheckCircle2,
  },
  paused: {
    label: "Paused",
    className: "bg-mpesa-stk-pending",
    icon: Pause,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-mpesa-conn-failure",
    icon: XCircle,
  },
  declined: {
    label: "Declined",
    className: "bg-mpesa-conn-failure",
    icon: XCircle,
  },
  fallbackStk: {
    label: "Fallback STK",
    className: "bg-mpesa-stk-pending",
    icon: RefreshCw,
  },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function maskLast4(value: string | undefined | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(4, trimmed.length - 4)) + trimmed.slice(-4);
}

function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "—";
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(3, trimmed.length - 4)) + trimmed.slice(-4);
}

function formatTimestamp(ts: number | bigint | undefined): string {
  if (ts === undefined || ts === null) return "—";
  try {
    return new Date(Number(ts)).toLocaleString();
  } catch {
    return String(ts);
  }
}

function formatKes(amount: number | bigint): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return `KES ${n.toLocaleString()}`;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function MpesaSettingsPage() {
  const [environment, setEnvironment] = useState<DarajaEnvironment>("sandbox");

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/developer" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Smartphone className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                M-Pesa &amp; Payment Gateway
              </h1>
              <Badge
                className="bg-gradient-master text-white inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-master"
                data-ocid="mpesa_settings.master_pill"
              >
                Super Admin
              </Badge>
            </div>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Configure the Safaricom Daraja 2.0 payment gateway — credential
              vault, environment toggle, connection tester, webhook endpoints,
              and the standing-orders overview. In-app receipts only; no email
              or SMS confirmations.
            </p>
          </div>
        </div>
      </motion.header>

      <div className="flex flex-col gap-6">
        <EnvironmentToggle
          environment={environment}
          onChange={setEnvironment}
        />

        <CredentialVaultCard environment={environment} />

        <ConnectionTesterCard />

        <WebhookUrlsCard environment={environment} />

        <StandingOrdersCard />
      </div>
    </div>
  );
}

export default MpesaSettingsPage;

/* ------------------------------------------------------------------ */
/* Environment toggle                                                  */
/* ------------------------------------------------------------------ */

function EnvironmentToggle({
  environment,
  onChange,
}: {
  environment: DarajaEnvironment;
  onChange: (env: DarajaEnvironment) => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
      data-ocid="mpesa_settings.environment.section"
    >
      <Card className="bg-mpesa-config-panel border-border shadow-subtle">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Radio className="text-primary size-5" />
            Environment
          </CardTitle>
          <CardDescription>
            Switch between the Safaricom sandbox (test) and live (production)
            M-Pesa environments. Credentials are stored per environment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Daraja environment"
            className="grid gap-3 sm:grid-cols-2"
          >
            {ENVIRONMENTS.map((env) => {
              const active = environment === env.value;
              const isLive = env.value === "production";
              return (
                <button
                  key={env.value}
                  type="button"
                  aria-pressed={active}
                  data-ocid={`mpesa_settings.environment.toggle.${env.value}`}
                  onClick={() => onChange(env.value)}
                  className={[
                    "group flex items-start gap-3 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    active
                      ? isLive
                        ? "bg-mpesa-env-live border-transparent shadow-subtle"
                        : "bg-mpesa-env-sandbox border-transparent shadow-subtle"
                      : "border-border bg-card hover:border-primary/40 hover:bg-primary/5",
                  ].join(" ")}
                >
                  <div
                    className={[
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
                      active
                        ? isLive
                          ? "bg-white/20 text-white"
                          : "bg-white/25 text-white"
                        : "bg-primary/10 text-primary",
                    ].join(" ")}
                  >
                    {isLive ? (
                      <ShieldCheck className="size-5" />
                    ) : (
                      <Radio className="size-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={[
                        "font-display text-base font-semibold",
                        active ? "text-white" : "text-foreground",
                      ].join(" ")}
                    >
                      {env.label}
                    </div>
                    <div
                      className={[
                        "mt-0.5 text-sm",
                        active ? "text-white/85" : "text-muted-foreground",
                      ].join(" ")}
                    >
                      {env.hint}
                    </div>
                  </div>
                  <div
                    className={[
                      "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      active
                        ? "border-white bg-white"
                        : "border-muted-foreground/40 bg-transparent",
                    ].join(" ")}
                  >
                    {active && (
                      <span className="bg-primary size-2 rounded-full" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Credential vault card                                               */
/* ------------------------------------------------------------------ */

interface CredentialFormState {
  shortcode: string;
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  initiatorName: string;
  securityCredential: string;
}

const EMPTY_FORM: CredentialFormState = {
  shortcode: "",
  consumerKey: "",
  consumerSecret: "",
  passkey: "",
  initiatorName: "",
  securityCredential: "",
};

function CredentialVaultCard({
  environment,
}: {
  environment: DarajaEnvironment;
}) {
  const { data: creds, isLoading } = useDarajaCredentials();
  const setMutation = useSetDarajaCredentials();
  const clearMutation = useClearDarajaCredentials();

  const [form, setForm] = useState<CredentialFormState>(EMPTY_FORM);
  const [show, setShow] = useState<Record<keyof CredentialFormState, boolean>>({
    shortcode: false,
    consumerKey: false,
    consumerSecret: false,
    passkey: false,
    initiatorName: false,
    securityCredential: false,
  });

  const configured =
    !!creds &&
    !!creds.consumerKey &&
    !!creds.consumerSecret &&
    !!creds.shortcode &&
    !!creds.passkey;

  const update = (field: keyof CredentialFormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const toggleShow = (field: keyof CredentialFormState) =>
    setShow((prev) => ({ ...prev, [field]: !prev[field] }));

  const canSubmit =
    form.shortcode.trim().length > 0 &&
    form.consumerKey.trim().length > 0 &&
    form.consumerSecret.trim().length > 0 &&
    form.passkey.trim().length > 0 &&
    !setMutation.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) {
      toast.error("Missing required credentials", {
        description:
          "Business Shortcode, Consumer Key, Consumer Secret, and Lipa Na M-Pesa Passkey are required.",
      });
      return;
    }
    setMutation.mutate(
      {
        shortcode: form.shortcode.trim(),
        consumerKey: form.consumerKey.trim(),
        consumerSecret: form.consumerSecret.trim(),
        passkey: form.passkey.trim(),
        environment,
      },
      {
        onSuccess: () => {
          toast.success(`${ENV_LABEL[environment]} credentials saved`, {
            description:
              "The Daraja credential vault has been updated. Initiator and security credential are stored locally for B2B operations.",
          });
          setForm((prev) => ({
            ...EMPTY_FORM,
            initiatorName: prev.initiatorName,
            securityCredential: prev.securityCredential,
          }));
        },
        onError: (err: unknown) => {
          toast.error("Failed to save credentials", {
            description:
              err instanceof Error ? err.message : "Unknown backend error.",
          });
        },
      },
    );
  }

  function handleClear() {
    clearMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Credential vault cleared", {
          description:
            "All stored Daraja credentials have been removed from the canister.",
        });
        setForm(EMPTY_FORM);
      },
      onError: (err: unknown) => {
        toast.error("Failed to clear credentials", {
          description:
            err instanceof Error ? err.message : "Unknown backend error.",
        });
      },
    });
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      data-ocid="mpesa_settings.credential_vault.section"
    >
      <Card className="bg-card border-border shadow-subtle">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Lock className="text-primary size-5" />
                Credential Vault
              </CardTitle>
              <CardDescription>
                Encrypted Daraja credentials for the{" "}
                <span className="text-foreground font-medium">
                  {ENV_LABEL[environment]}
                </span>{" "}
                environment. Secrets are masked after saving; toggle the eye
                icon to reveal while editing.
              </CardDescription>
            </div>
            <Badge
              className={
                configured
                  ? "bg-mpesa-conn-success"
                  : "bg-muted text-muted-foreground"
              }
              data-ocid="mpesa_settings.credential_vault.status_badge"
            >
              {isLoading
                ? "Checking…"
                : configured
                  ? "Configured"
                  : "Not configured"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <SecretField
                id="mpesa-shortcode"
                label="Business Shortcode (Paybill / Till Number)"
                placeholder={
                  configured && creds?.shortcode
                    ? maskLast4(creds.shortcode)
                    : "e.g. 174379"
                }
                value={form.shortcode}
                onChange={(v) => update("shortcode", v)}
                revealed={show.shortcode}
                onToggleReveal={() => toggleShow("shortcode")}
                required
                marker="mpesa_settings.credential_vault.shortcode_input"
              />
              <SecretField
                id="mpesa-consumer-key"
                label="Consumer Key"
                placeholder={
                  configured && creds?.consumerKey
                    ? maskLast4(creds.consumerKey)
                    : "Daraja app consumer key"
                }
                value={form.consumerKey}
                onChange={(v) => update("consumerKey", v)}
                revealed={show.consumerKey}
                onToggleReveal={() => toggleShow("consumerKey")}
                required
                marker="mpesa_settings.credential_vault.consumer_key_input"
              />
              <SecretField
                id="mpesa-consumer-secret"
                label="Consumer Secret"
                placeholder={
                  configured && creds?.consumerSecret
                    ? maskLast4(creds.consumerSecret)
                    : "Daraja app consumer secret"
                }
                value={form.consumerSecret}
                onChange={(v) => update("consumerSecret", v)}
                revealed={show.consumerSecret}
                onToggleReveal={() => toggleShow("consumerSecret")}
                required
                marker="mpesa_settings.credential_vault.consumer_secret_input"
              />
              <SecretField
                id="mpesa-passkey"
                label="Lipa Na M-Pesa Passkey"
                placeholder={
                  configured && creds?.passkey
                    ? maskLast4(creds.passkey)
                    : "Lipa Na M-Pesa online passkey"
                }
                value={form.passkey}
                onChange={(v) => update("passkey", v)}
                revealed={show.passkey}
                onToggleReveal={() => toggleShow("passkey")}
                required
                marker="mpesa_settings.credential_vault.passkey_input"
              />
              <SecretField
                id="mpesa-initiator"
                label="Initiator Name"
                placeholder="e.g. phelpapi"
                value={form.initiatorName}
                onChange={(v) => update("initiatorName", v)}
                revealed={show.initiatorName}
                onToggleReveal={() => toggleShow("initiatorName")}
                hint="The B2B/B2C transaction initiator username."
                marker="mpesa_settings.credential_vault.initiator_input"
              />
              <SecretField
                id="mpesa-security-credential"
                label="Security Credential (encrypted)"
                placeholder="Encrypted initiator password"
                value={form.securityCredential}
                onChange={(v) => update("securityCredential", v)}
                revealed={show.securityCredential}
                onToggleReveal={() => toggleShow("securityCredential")}
                hint="Base64-encoded, encrypted with the Safaricom public key certificate."
                marker="mpesa_settings.credential_vault.security_credential_input"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="submit"
                disabled={!canSubmit}
                data-ocid="mpesa_settings.credential_vault.save_button"
                className="gap-1.5"
              >
                {setMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save credentials
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                disabled={clearMutation.isPending || !configured}
                data-ocid="mpesa_settings.credential_vault.clear_button"
                className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5"
              >
                {clearMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Reset vault
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* Secret field — masked input with show/hide toggle                   */
/* ------------------------------------------------------------------ */

function SecretField({
  id,
  label,
  placeholder,
  value,
  onChange,
  revealed,
  onToggleReveal,
  required,
  hint,
  marker,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  revealed: boolean;
  onToggleReveal: () => void;
  required?: boolean;
  hint?: string;
  marker: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      <div className="bg-mpesa-vault shadow-mpesa-vault flex items-center gap-1.5 rounded-lg border border-input pr-1.5 focus-within:ring-2 focus-within:ring-ring">
        <Input
          id={id}
          type={revealed ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          data-ocid={marker}
          className="border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleReveal}
          aria-label={revealed ? `Hide ${label}` : `Reveal ${label}`}
          aria-pressed={revealed}
          data-ocid={`${marker}.reveal_toggle`}
          className="text-muted-foreground hover:text-foreground size-8 shrink-0"
        >
          {revealed ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </Button>
      </div>
      {hint && (
        <p className="text-muted-foreground text-xs leading-relaxed">{hint}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Connection tester card                                              */
/* ------------------------------------------------------------------ */

type ConnState = "idle" | "testing" | "success" | "failure";

function ConnectionTesterCard() {
  const testMutation = useTestDarajaConnection();

  const connState: ConnState = testMutation.isPending
    ? "testing"
    : testMutation.isSuccess
      ? "success"
      : testMutation.isError
        ? "failure"
        : "idle";

  function handleTest() {
    testMutation.mutate(undefined, {
      onSuccess: (
        result: { ok: null } | { err: string } | null | undefined,
      ) => {
        if (result && "err" in result && result.err) {
          toast.error("Daraja connection failed", {
            description: result.err,
          });
          return;
        }
        toast.success("Daraja connection successful", {
          description: "OAuth token retrieved and cached successfully.",
        });
      },
      onError: (err: unknown) => {
        toast.error("Daraja connection failed", {
          description:
            err instanceof Error ? err.message : "Unknown backend error.",
        });
      },
    });
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      data-ocid="mpesa_settings.connection_tester.section"
    >
      <Card className="bg-card border-border shadow-subtle">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Wifi className="text-primary size-5" />
            Test Connection
          </CardTitle>
          <CardDescription>
            Fires an OAuth token request against the stored Daraja credentials
            to verify the gateway is reachable and the keys are valid.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <ConnectionStatusDot state={connState} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {connState === "testing" && "Testing connection…"}
                  {connState === "success" && "Connected"}
                  {connState === "failure" && "Connection failed"}
                  {connState === "idle" && "Not tested yet"}
                </p>
                <p className="text-muted-foreground text-xs">
                  {connState === "testing" &&
                    "Awaiting Safaricom OAuth response."}
                  {connState === "success" &&
                    "OAuth token retrieved and cached successfully."}
                  {connState === "failure" &&
                    (testMutation.error instanceof Error
                      ? testMutation.error.message
                      : "Check credentials and environment, then retry.")}
                  {connState === "idle" &&
                    "Run a test to verify the gateway credentials."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={handleTest}
              disabled={testMutation.isPending}
              data-ocid="mpesa_settings.connection_tester.test_button"
              className={[
                "gap-1.5",
                connState === "testing"
                  ? "bg-mpesa-conn-testing mpesa-conn-testing"
                  : "",
              ].join(" ")}
            >
              {connState === "testing" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {connState === "testing" ? "Testing…" : "Test Connection"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.section>
  );
}

function ConnectionStatusDot({ state }: { state: ConnState }) {
  const base =
    "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors";
  if (state === "testing") {
    return (
      <div
        className={`${base} bg-mpesa-conn-testing mpesa-conn-testing`}
        data-ocid="mpesa_settings.connection_tester.status.testing"
      >
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }
  if (state === "success") {
    return (
      <div
        className={`${base} bg-mpesa-conn-success`}
        data-ocid="mpesa_settings.connection_tester.status.success"
      >
        <CheckCircle2 className="size-5" />
      </div>
    );
  }
  if (state === "failure") {
    return (
      <div
        className={`${base} bg-mpesa-conn-failure`}
        data-ocid="mpesa_settings.connection_tester.status.failure"
      >
        <XCircle className="size-5" />
      </div>
    );
  }
  return (
    <div
      className={`${base} bg-muted text-muted-foreground`}
      data-ocid="mpesa_settings.connection_tester.status.idle"
    >
      <Wifi className="size-5" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Webhook URLs card                                                   */
/* ------------------------------------------------------------------ */

function WebhookUrlsCard({
  environment,
}: {
  environment: DarajaEnvironment;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      data-ocid="mpesa_settings.webhooks.section"
    >
      <Card className="bg-card border-border shadow-subtle">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Radio className="text-primary size-5" />
            Webhook URLs
          </CardTitle>
          <CardDescription>
            Auto-generated callback endpoints for the{" "}
            <span className="text-foreground font-medium">
              {ENV_LABEL[environment]}
            </span>{" "}
            environment. Register these in the Safaricom Daraja portal under C2B
            confirmation/validation and the B2B Ratiba callback.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            {WEBHOOKS.map((hook, idx) => {
              const url = `${WEBHOOK_BASE}${hook.path}`;
              return (
                <WebhookRow
                  key={hook.key}
                  label={hook.label}
                  description={hook.description}
                  url={url}
                  index={idx}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.section>
  );
}

function WebhookRow({
  label,
  description,
  url,
  index,
}: {
  label: string;
  description: string;
  url: string;
  index: number;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(`${label} copied`, {
        description: "Paste it into the Safaricom Daraja portal.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed", {
        description: "Clipboard access was denied. Copy the URL manually.",
      });
    }
  }

  return (
    <div
      className="bg-mpesa-webhook-row flex flex-col gap-2 rounded-lg border border-border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between"
      data-ocid={`mpesa_settings.webhooks.row.${index}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
          {description}
        </p>
        <code className="text-mpesa-ratiba-active mt-1.5 block truncate font-mono text-xs">
          {url}
        </code>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        data-ocid={`mpesa_settings.webhooks.copy_button.${index}`}
        aria-label={`Copy ${label} to clipboard`}
        className="border-primary/30 text-primary hover:bg-primary/10 hover:text-primary shrink-0 gap-1.5"
      >
        {copied ? (
          <>
            <ClipboardCheck className="size-4" />
            Copied
          </>
        ) : (
          <>
            <Clipboard className="size-4" />
            Copy
          </>
        )}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Standing orders overview table                                      */
/* ------------------------------------------------------------------ */

function StandingOrdersCard() {
  const { data: orders, isLoading } = useListStandingOrders();

  const summary = useMemo(() => {
    const list = orders ?? [];
    return {
      total: list.length,
      active: list.filter((o) => o.status === "active").length,
      paused: list.filter((o) => o.status === "paused").length,
      cancelled: list.filter((o) => o.status === "cancelled").length,
    };
  }, [orders]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      data-ocid="mpesa_settings.standing_orders.section"
    >
      <Card className="bg-card border-border shadow-subtle">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-lg">
                <PlayCircle className="text-primary size-5" />
                Standing Orders Overview
              </CardTitle>
              <CardDescription>
                Super-admin view of every weekly Ratiba standing order across
                all members. Status reflects the latest Safaricom callback.
              </CardDescription>
            </div>
            <div className="flex shrink-0 gap-2">
              <SummaryPill
                label="Active"
                value={summary.active}
                className="bg-mpesa-stk-success"
              />
              <SummaryPill
                label="Paused"
                value={summary.paused}
                className="bg-mpesa-stk-pending"
              />
              <SummaryPill
                label="Cancelled"
                value={summary.cancelled}
                className="bg-mpesa-conn-failure"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div
              className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-sm text-muted-foreground"
              data-ocid="mpesa_settings.standing_orders.loading_state"
            >
              <Loader2 className="size-4 animate-spin" />
              Loading standing orders…
            </div>
          ) : orders && orders.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="text-muted-foreground">
                      Member Phone
                    </TableHead>
                    <TableHead className="text-muted-foreground">
                      Plan
                    </TableHead>
                    <TableHead className="text-muted-foreground text-right">
                      Amount
                    </TableHead>
                    <TableHead className="text-muted-foreground">
                      Status
                    </TableHead>
                    <TableHead className="text-muted-foreground">
                      Start Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order, idx) => (
                    <StandingOrderRow
                      key={`${order.phone}-${order.darajaOrderId ?? idx}`}
                      order={order}
                      index={idx}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-center"
              data-ocid="mpesa_settings.standing_orders.empty_state"
            >
              <PlayCircle className="text-muted-foreground/50 size-8" />
              <p className="text-sm font-medium text-foreground">
                No standing orders yet
              </p>
              <p className="text-muted-foreground max-w-sm text-xs">
                Weekly Ratiba subscriptions will appear here once members
                subscribe from the member portal.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.section>
  );
}

function StandingOrderRow({
  order,
  index,
}: {
  order: StandingOrder;
  index: number;
}) {
  const meta = STANDING_ORDER_STATUS_META[order.status];
  const Icon = meta.icon;
  return (
    <TableRow
      className="bg-mpesa-txn-row hover:bg-muted/40"
      data-ocid={`mpesa_settings.standing_orders.row.${index}`}
    >
      <TableCell className="font-mono text-xs">
        {maskPhone(order.phone)}
      </TableCell>
      <TableCell className="text-sm text-foreground">
        {order.accountReference || "—"}
      </TableCell>
      <TableCell className="font-mono text-right text-xs">
        {formatKes(order.amount)}
      </TableCell>
      <TableCell>
        <Badge
          className={`${meta.className} gap-1`}
          data-ocid={`mpesa_settings.standing_orders.row.${index}.status_badge`}
        >
          <Icon className="size-3" />
          {meta.label}
        </Badge>
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatTimestamp(order.startDate)}
      </TableCell>
    </TableRow>
  );
}

function SummaryPill({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-border bg-card px-3 py-1.5">
      <span className="font-mono text-lg font-semibold leading-none text-foreground">
        {value}
      </span>
      <span
        className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`}
      >
        {label}
      </span>
    </div>
  );
}
