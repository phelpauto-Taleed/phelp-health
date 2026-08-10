import { UserRole } from "@/backend";
/**
 * DhaConfigPage — the staff DHA/AfyaLink credential configuration view at
 * /compliance/dha-config.
 *
 * Lets an admin configure DHA/AfyaLink integration credentials (OAuth2
 * Token Auth primary, Basic Auth fallback, RSA key pair for signature
 * verification), view masked current secrets with reveal-on-demand
 * toggles, test the connection (Token Auth → Basic Auth fallback), and
 * inspect recent inbound DHA callback notifications that passed
 * signature verification.
 *
 * Mirrors HieConfigPage's structure, styling, and red-and-white Clinical
 * Crimson theme. Uses --primary for form elements and --compliance-* tokens
 * for status indicators. No credentials are hardcoded — the admin enters
 * real values at runtime through this screen.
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
import { Textarea } from "@/components/ui/textarea";
import {
  useDhaNotifications,
  useDhaSettings,
  useSetDhaSettings,
  useTestDhaConnection,
} from "@/hooks/use-dha-afyalink";
import { useAuth } from "@/stores/auth-store";
import type {
  DhaAuthMethod,
  DhaConnectionTestResult,
  DhaNotificationRecord,
  DhaSettingsInput,
  DhaSettingsView,
} from "@/types/new-features";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Plug,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatDateTime(ts: bigint | undefined): string {
  if (ts === undefined) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function authMethodLabel(method: DhaAuthMethod | undefined): string {
  if (method === "tokenAuth") return "Token Auth";
  if (method === "basicAuth") return "Basic Auth";
  return "—";
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function DhaConfigPage() {
  const { user } = useAuth();
  const role = user?.role ?? UserRole.guest;
  const isAdmin = role === UserRole.admin;

  // Reveal flags drive the backend read — toggling a reveal refetches with
  // the corresponding flag set to true so the actual secret is returned.
  const [revealClientSecret, setRevealClientSecret] = useState(false);
  const [revealBasicAuthPassword, setRevealBasicAuthPassword] = useState(false);
  const [revealRsaPrivateKey, setRevealRsaPrivateKey] = useState(false);

  const settingsQuery = useDhaSettings(
    revealClientSecret,
    revealBasicAuthPassword,
    revealRsaPrivateKey,
  );
  const notificationsQuery = useDhaNotifications();
  const setMutation = useSetDhaSettings();
  const testMutation = useTestDhaConnection();

  const settings = settingsQuery.data ?? null;
  const notifications = notificationsQuery.data ?? [];

  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-4xl px-6 py-10">
        <BackButton className="mb-6" fallback="/compliance" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card className="border-compliance-fail/40 bg-compliance-fail-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-compliance-fail">
                <AlertTriangle className="size-5" />
                Access denied
              </CardTitle>
              <CardDescription>
                DHA/AfyaLink credential configuration is restricted to admin
                staff.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p
                className="text-sm text-muted-foreground"
                data-ocid="dha_config.access_denied"
              >
                Your current role does not have permission to view or edit
                DHA/AfyaLink credentials. Contact an administrator if you
                believe this is an error.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton
        className="mb-6"
        fallback="/compliance"
        label="DHA/AfyaLink Configuration"
      />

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
              DHA/AfyaLink Credential Configuration
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Enter your DHA/AfyaLink credentials. Secrets are masked and stored
              securely. No credentials are hardcoded — you enter them here at
              runtime.
            </p>
          </div>
        </div>
      </motion.header>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mb-6"
        data-ocid="dha_config.form.section"
      >
        <CredentialForm
          existing={settings}
          isLoading={settingsQuery.isLoading}
          isSaving={setMutation.isPending}
          revealClientSecret={revealClientSecret}
          revealBasicAuthPassword={revealBasicAuthPassword}
          revealRsaPrivateKey={revealRsaPrivateKey}
          onToggleRevealClientSecret={() => setRevealClientSecret((v) => !v)}
          onToggleRevealBasicAuthPassword={() =>
            setRevealBasicAuthPassword((v) => !v)
          }
          onToggleRevealRsaPrivateKey={() => setRevealRsaPrivateKey((v) => !v)}
          onSave={(input) =>
            setMutation.mutate(input, {
              onSuccess: () => toast.success("DHA/AfyaLink credentials saved"),
              onError: (err) =>
                toast.error(`Failed to save credentials: ${err.message}`),
            })
          }
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="mb-6"
        data-ocid="dha_config.test_connection.section"
      >
        <TestConnectionCard
          result={testMutation.data}
          isTesting={testMutation.isPending}
          onTest={() =>
            testMutation.mutate(undefined, {
              onSuccess: (data) =>
                data.success
                  ? toast.success(
                      `Connection OK via ${authMethodLabel(data.method)}`,
                    )
                  : toast.error(`Connection failed: ${data.message}`),
              onError: (err) =>
                toast.error(`Connection test failed: ${err.message}`),
            })
          }
        />
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        data-ocid="dha_config.notifications.section"
      >
        <NotificationsCard
          notifications={notifications}
          isLoading={notificationsQuery.isLoading}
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
  basicAuthAgent: string;
  basicAuthUsername: string;
  basicAuthPassword: string;
  rsaPublicKey: string;
  rsaPrivateKey: string;
}

const EMPTY_FORM: FormState = {
  clientId: "",
  clientSecret: "",
  basicAuthAgent: "",
  basicAuthUsername: "",
  basicAuthPassword: "",
  rsaPublicKey: "",
  rsaPrivateKey: "",
};

function CredentialForm({
  existing,
  isLoading,
  isSaving,
  revealClientSecret,
  revealBasicAuthPassword,
  revealRsaPrivateKey,
  onToggleRevealClientSecret,
  onToggleRevealBasicAuthPassword,
  onToggleRevealRsaPrivateKey,
  onSave,
}: {
  existing: DhaSettingsView | null;
  isLoading: boolean;
  isSaving: boolean;
  revealClientSecret: boolean;
  revealBasicAuthPassword: boolean;
  revealRsaPrivateKey: boolean;
  onToggleRevealClientSecret: () => void;
  onToggleRevealBasicAuthPassword: () => void;
  onToggleRevealRsaPrivateKey: () => void;
  onSave: (input: DhaSettingsInput) => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  // Pre-fill the form when existing settings load. Secrets are only
  // populated when the corresponding reveal flag is true (the backend
  // returns masked dots otherwise); when masked, we leave the secret
  // field blank so the admin must type a new value to replace it.
  useEffect(() => {
    if (existing) {
      setForm({
        clientId: existing.clientId,
        clientSecret: revealClientSecret ? existing.clientSecret : "",
        basicAuthAgent: existing.basicAuthAgent,
        basicAuthUsername: existing.basicAuthUsername,
        basicAuthPassword: revealBasicAuthPassword
          ? existing.basicAuthPassword
          : "",
        rsaPublicKey: existing.rsaPublicKey,
        rsaPrivateKey: revealRsaPrivateKey ? existing.rsaPrivateKey : "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [
    existing,
    revealClientSecret,
    revealBasicAuthPassword,
    revealRsaPrivateKey,
  ]);

  const update = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const canSubmit =
    form.clientId.trim().length > 0 &&
    form.clientSecret.trim().length > 0 &&
    !isSaving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      clientId: form.clientId.trim(),
      clientSecret: form.clientSecret.trim(),
      basicAuthAgent: form.basicAuthAgent.trim(),
      basicAuthUsername: form.basicAuthUsername.trim(),
      basicAuthPassword: form.basicAuthPassword.trim(),
      rsaPublicKey: form.rsaPublicKey.trim(),
      rsaPrivateKey: form.rsaPrivateKey.trim(),
    });
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <KeyRound className="text-primary size-5" />
          DHA/AfyaLink Credential Configuration
        </CardTitle>
        <CardDescription>
          Enter your DHA/AfyaLink credentials. Secrets are masked and stored
          securely. No credentials are hardcoded — you enter them here at
          runtime.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="dha_config.form.loading_state"
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-8"
            data-ocid="dha_config.form"
          >
            {/* ---------------- GROUP 1 — OAuth2 / Token Auth ---------------- */}
            <fieldset className="flex flex-col gap-4">
              <legend className="flex items-center gap-2">
                <Badge
                  className="bg-primary/10 text-primary border-primary/20 gap-1 text-xs"
                  data-ocid="dha_config.form.group.token_auth"
                >
                  <ShieldCheck className="size-3" />
                  Primary · Token Auth
                </Badge>
                <span className="text-muted-foreground text-xs">
                  OAuth2 client credentials
                </span>
              </legend>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-client-id">Client ID</Label>
                <Input
                  id="dha-client-id"
                  type="text"
                  value={form.clientId}
                  onChange={(e) => update("clientId", e.target.value)}
                  placeholder="e.g. afyalink-client-xxxx"
                  autoComplete="off"
                  data-ocid="dha_config.form.input.client_id"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-client-secret">Client Secret</Label>
                <SecretInput
                  id="dha-client-secret"
                  value={form.clientSecret}
                  onChange={(v) => update("clientSecret", v)}
                  revealed={revealClientSecret}
                  onToggle={onToggleRevealClientSecret}
                  placeholder={
                    existing && !revealClientSecret
                      ? "•••••••• (reveal to view, or enter a new secret to replace)"
                      : "OAuth2 client secret"
                  }
                  marker="dha_config.form.input.client_secret"
                  toggleMarker="dha_config.form.toggle.client_secret_visibility"
                />
              </div>
            </fieldset>

            {/* ---------------- GROUP 2 — Basic Auth (Fallback) ---------------- */}
            <fieldset className="flex flex-col gap-4">
              <legend className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="text-muted-foreground gap-1 text-xs"
                  data-ocid="dha_config.form.group.basic_auth"
                >
                  <Lock className="size-3" />
                  Fallback · Basic Auth
                </Badge>
                <span className="text-muted-foreground text-xs">
                  Used when Token Auth fails
                </span>
              </legend>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-basic-agent">Basic Auth Agent</Label>
                <Input
                  id="dha-basic-agent"
                  type="text"
                  value={form.basicAuthAgent}
                  onChange={(e) => update("basicAuthAgent", e.target.value)}
                  placeholder="e.g. AfyaLink"
                  autoComplete="off"
                  data-ocid="dha_config.form.input.basic_auth_agent"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-basic-username">Basic Auth Username</Label>
                <Input
                  id="dha-basic-username"
                  type="text"
                  value={form.basicAuthUsername}
                  onChange={(e) => update("basicAuthUsername", e.target.value)}
                  placeholder="Basic auth username"
                  autoComplete="off"
                  data-ocid="dha_config.form.input.basic_auth_username"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-basic-password">Basic Auth Password</Label>
                <SecretInput
                  id="dha-basic-password"
                  value={form.basicAuthPassword}
                  onChange={(v) => update("basicAuthPassword", v)}
                  revealed={revealBasicAuthPassword}
                  onToggle={onToggleRevealBasicAuthPassword}
                  placeholder={
                    existing && !revealBasicAuthPassword
                      ? "•••••••• (reveal to view, or enter a new password to replace)"
                      : "Basic auth password"
                  }
                  marker="dha_config.form.input.basic_auth_password"
                  toggleMarker="dha_config.form.toggle.basic_auth_password_visibility"
                />
              </div>
            </fieldset>

            {/* ---------------- GROUP 3 — RSA Keys ---------------- */}
            <fieldset className="flex flex-col gap-4">
              <legend className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="text-muted-foreground gap-1 text-xs"
                  data-ocid="dha_config.form.group.rsa_keys"
                >
                  <KeyRound className="size-3" />
                  Signature Verification · RSA Keys
                </Badge>
                <span className="text-muted-foreground text-xs">
                  Verifies incoming callback signatures
                </span>
              </legend>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-rsa-public">RSA Public Key</Label>
                <Textarea
                  id="dha-rsa-public"
                  value={form.rsaPublicKey}
                  onChange={(e) => update("rsaPublicKey", e.target.value)}
                  placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
                  autoComplete="off"
                  rows={5}
                  className="font-mono text-xs"
                  data-ocid="dha_config.form.input.rsa_public_key"
                />
                <p className="text-muted-foreground text-xs">
                  Used to verify signatures on inbound DHA callback
                  notifications. Always visible.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dha-rsa-private">RSA Private Key</Label>
                <div className="relative">
                  <Textarea
                    id="dha-rsa-private"
                    value={form.rsaPrivateKey}
                    onChange={(e) => update("rsaPrivateKey", e.target.value)}
                    placeholder={
                      existing && !revealRsaPrivateKey
                        ? "•••••••• (reveal to view, or enter a new key to replace)"
                        : "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
                    }
                    autoComplete="off"
                    rows={5}
                    className={`font-mono text-xs ${
                      revealRsaPrivateKey ? "" : "pr-10"
                    }`}
                    data-ocid="dha_config.form.input.rsa_private_key"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onToggleRevealRsaPrivateKey}
                    aria-label={
                      revealRsaPrivateKey
                        ? "Hide private key"
                        : "Show private key"
                    }
                    className="text-muted-foreground hover:text-foreground absolute right-1 top-1 h-7 px-2"
                    data-ocid="dha_config.form.toggle.rsa_private_key_visibility"
                  >
                    {revealRsaPrivateKey ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs">
                  Used to sign outbound requests. Masked by default — toggle the
                  eye to reveal (refetches from backend).
                </p>
              </div>
            </fieldset>

            {/* ---------------- Save ---------------- */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-muted-foreground text-xs">
                {existing
                  ? "Saving replaces the existing DHA/AfyaLink credentials."
                  : "No credentials configured yet."}
              </p>
              <Button
                type="submit"
                disabled={!canSubmit}
                data-ocid="dha_config.form.submit_button"
                className="gap-1.5"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ShieldCheck className="size-4" />
                )}
                Save Credentials
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Secret input (password + reveal toggle)                            */
/* ------------------------------------------------------------------ */

function SecretInput({
  id,
  value,
  onChange,
  revealed,
  onToggle,
  placeholder,
  marker,
  toggleMarker,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  revealed: boolean;
  onToggle: () => void;
  placeholder: string;
  marker: string;
  toggleMarker: string;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type={revealed ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
        className="pr-10"
        data-ocid={marker}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onToggle}
        aria-label={revealed ? "Hide secret" : "Show secret"}
        className="text-muted-foreground hover:text-foreground absolute right-1 top-1/2 h-7 -translate-y-1/2 px-2"
        data-ocid={toggleMarker}
      >
        {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Test connection card                                               */
/* ------------------------------------------------------------------ */

function TestConnectionCard({
  result,
  isTesting,
  onTest,
}: {
  result: DhaConnectionTestResult | undefined;
  isTesting: boolean;
  onTest: () => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Plug className="text-primary size-5" />
          Test Connection
        </CardTitle>
        <CardDescription>
          Validates the currently-persisted credentials against DHA/AfyaLink.
          The backend tries Token Auth first and falls back to Basic Auth.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={onTest}
          disabled={isTesting}
          data-ocid="dha_config.test_connection.button"
          className="gap-1.5 self-start"
        >
          {isTesting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plug className="size-4" />
          )}
          Test Connection
        </Button>

        {result && (
          <div
            className={`flex items-start gap-3 rounded-lg p-4 text-sm ${
              result.success
                ? "bg-compliance-ok-soft text-compliance-ok"
                : "bg-compliance-fail-soft text-compliance-fail"
            }`}
            data-ocid={
              result.success
                ? "dha_config.test_connection.success_state"
                : "dha_config.test_connection.error_state"
            }
          >
            {result.success ? (
              <CheckCircle2 className="size-5 shrink-0" />
            ) : (
              <XCircle className="size-5 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {result.success ? "Connection successful" : "Connection failed"}
              </p>
              <p className="text-xs opacity-80 break-words">{result.message}</p>
              {result.success && result.method && (
                <p className="text-xs opacity-80">
                  Auth method:{" "}
                  <span className="font-medium">
                    {authMethodLabel(result.method)}
                  </span>
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Recent notifications card                                          */
/* ------------------------------------------------------------------ */

function NotificationsCard({
  notifications,
  isLoading,
}: {
  notifications: DhaNotificationRecord[];
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="text-primary size-5" />
          Recent Notifications
        </CardTitle>
        <CardDescription>
          Inbound DHA/AfyaLink callback notifications that passed signature
          verification against the configured RSA public key.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="dha_config.notifications.loading_state"
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div
            className="flex flex-col items-center gap-2 py-8 text-center"
            data-ocid="dha_config.notifications.empty_state"
          >
            <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
              <Activity className="size-5" />
            </div>
            <p className="text-muted-foreground text-sm">
              No notifications received yet
            </p>
            <p className="text-muted-foreground text-xs">
              Inbound DHA callbacks will appear here once they pass signature
              verification.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {notifications.map((n, i) => (
              <li
                key={n.id.toString()}
                data-ocid={`dha_config.notifications.item.${i + 1}`}
                className="border-border/60 flex items-start gap-3 rounded-lg border p-3"
              >
                {n.verified ? (
                  <CheckCircle2 className="text-compliance-ok mt-0.5 size-4 shrink-0" />
                ) : (
                  <XCircle className="text-compliance-fail mt-0.5 size-4 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-foreground text-sm font-medium">
                      Notification #{n.id.toString()}
                    </p>
                    <Badge
                      variant="outline"
                      className={
                        n.verified
                          ? "text-compliance-ok text-xs"
                          : "text-compliance-fail text-xs"
                      }
                    >
                      {n.verified ? "Verified" : "Unverified"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Received {formatDateTime(n.receivedAt)}
                  </p>
                  <p className="text-muted-foreground mt-1 font-mono text-xs break-words">
                    {truncate(n.payload, 120)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
