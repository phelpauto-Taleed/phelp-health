/**
 * AiSettingsPage — the admin-only OpenAI API key configuration page at
 * /settings/ai. Distinct from AiConfigPage.tsx (the read-only Caffeine AI
 * display at /compliance/ai-config). This page lets a staff admin supply
 * the OpenAI API key that powers Dr. Love's clinical AI
 * responses. Without it, the agent falls back to a limited offline mode.
 *
 * Preserves the red-and-white Clinical Crimson theme. Route is guarded by
 * guardInterface('staff') in App.tsx; a visual access-denied gate is kept
 * for direct navigation.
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
import { useAiConfigStatus } from "@/hooks/use-ai-config";
import { useIsAiConfigured, useSetAiApiKey } from "@/hooks/use-ai-settings";
import { useT } from "@/hooks/use-t";
import { interfaceFromRole, useAuth } from "@/stores/auth-store";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Save,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Resolve whether the current user is staff (admin gate for this page). */
function useIsStaff(): boolean {
  const { user } = useAuth();
  return interfaceFromRole(user?.registrationRole) === "staff";
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function AiSettingsPage() {
  const t = useT();
  const isStaff = useIsStaff();
  const qc = useQueryClient();

  const configuredQuery = useIsAiConfigured();
  const isConfigured = configuredQuery.data ?? false;
  const isChecking = configuredQuery.isLoading;

  // Read the masked-key status so the saved key is visible after a deploy
  // and never appears "lost". Mirrors the AiConfigPage surface but is shown
  // here as a read-only confirmation alongside the save form.
  const statusQuery = useAiConfigStatus();
  const maskedKey = statusQuery.data?.maskedKey ?? "";
  const hasMaskedKey = maskedKey.length > 0;

  const saveKey = useSetAiApiKey();

  const [apiKey, setApiKey] = useState("");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineSuccess, setInlineSuccess] = useState(false);

  // Access-denied gate — only staff may view this page. The route guard
  // (guardInterface('staff')) already blocks non-staff navigation, but we
  // keep a visual access-denied message for anyone who reaches the page
  // directly.
  if (!isStaff) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <BackButton className="mb-6" fallback="/staff" />
        <Card data-ocid="ai_settings.access_denied.card">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="bg-compliance-fail-soft text-compliance-fail flex size-12 items-center justify-center rounded-full">
              <XCircle className="size-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              {t("aiSettings.error")}
            </h1>
            <p className="text-muted-foreground text-sm">
              {t("aiSettings.error")}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setInlineError(null);
    setInlineSuccess(false);
    const trimmed = apiKey.trim();
    if (!trimmed) {
      setInlineError(t("aiSettings.error"));
      return;
    }
    saveKey.mutate(trimmed, {
      onSuccess: () => {
        setApiKey("");
        setInlineSuccess(true);
        toast.success(t("aiSettings.success"));
        // Refresh the masked-key status so the saved key is shown
        // immediately after a successful save (and survives deploys).
        qc.invalidateQueries({ queryKey: ["ai-config"] });
      },
      onError: (err) => {
        const message =
          err instanceof Error && err.message
            ? err.message
            : t("aiSettings.error");
        setInlineError(message);
        toast.error(t("aiSettings.error"));
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <BackButton
        className="mb-6"
        fallback="/staff"
        marker="ai_settings.back_button"
      />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Bot className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              {t("aiSettings.title")}
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {t("aiSettings.help")}
            </p>
          </div>
        </div>
      </motion.header>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <Card className="shadow-crimson">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="text-primary size-5" />
              {t("aiSettings.title")}
            </CardTitle>
            <CardDescription>{t("aiSettings.help")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {/* ---------------- Configuration status indicator ---------------- */}
            <div
              className="border-input bg-muted/30 flex items-center gap-3 rounded-lg border px-4 py-3"
              data-ocid="ai_settings.status.section"
            >
              {isChecking ? (
                <>
                  <Loader2 className="text-primary size-5 animate-spin" />
                  <span
                    className="text-muted-foreground text-sm"
                    data-ocid="ai_settings.status.loading_state"
                  >
                    {t("aiSettings.status.notConfigured")}
                  </span>
                </>
              ) : isConfigured ? (
                <>
                  <div className="bg-compliance-ok-soft text-compliance-ok flex size-9 shrink-0 items-center justify-center rounded-full">
                    <CheckCircle2 className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Badge
                      className="bg-compliance-ok text-compliance-ok-foreground gap-1 text-xs"
                      data-ocid="ai_settings.status.connected_badge"
                    >
                      <CheckCircle2 className="size-3" />
                      {t("aiSettings.status.connected")}
                    </Badge>
                    <p className="text-muted-foreground mt-1.5 text-xs">
                      {t("aiSettings.help")}
                    </p>

                    {/* Saved-key confirmation so the key is never perceived as
                        lost after a deploy. Read-only: shows the masked key
                        (•••• + last 4 chars) and a persisted indicator. */}
                    <div
                      className="border-input bg-card/60 mt-3 flex flex-col gap-2 rounded-md border px-3 py-2.5"
                      data-ocid="ai_settings.saved_key.section"
                    >
                      {hasMaskedKey && (
                        <div className="flex items-center gap-2">
                          <Lock className="text-primary size-3.5 shrink-0" />
                          <span
                            className="text-muted-foreground text-xs"
                            data-ocid="ai_settings.saved_key.masked_value"
                          >
                            {t("aiSettings.savedKey.label")}:{" "}
                            <span className="text-foreground font-mono">
                              {t("aiSettings.savedKey.masked")}: {maskedKey}
                            </span>
                          </span>
                        </div>
                      )}
                      <div
                        className="flex items-center gap-2"
                        data-ocid="ai_settings.saved_key.persisted_badge"
                      >
                        <CheckCircle2 className="text-compliance-ok size-3.5 shrink-0" />
                        <span className="text-compliance-ok text-xs font-medium">
                          {t("aiSettings.savedKey.persisted")}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
                    <AlertTriangle className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Badge
                      className="bg-primary/10 text-primary gap-1 text-xs"
                      data-ocid="ai_settings.status.not_configured_badge"
                    >
                      <AlertTriangle className="size-3" />
                      {t("aiSettings.status.notConfigured")}
                    </Badge>
                    <p className="text-muted-foreground mt-1.5 text-xs">
                      {t("aiSettings.help")}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* ---------------- API key form ---------------- */}
            <form
              onSubmit={handleSave}
              className="flex flex-col gap-4"
              data-ocid="ai_settings.form"
            >
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="ai-settings-api-key"
                  data-ocid="ai_settings.api_key.label"
                >
                  {t("aiSettings.apiKey.label")}
                </Label>
                <Input
                  id="ai-settings-api-key"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    if (inlineError) setInlineError(null);
                    if (inlineSuccess) setInlineSuccess(false);
                  }}
                  placeholder={t("aiSettings.apiKey.placeholder")}
                  data-ocid="ai_settings.api_key.input"
                  className="font-mono"
                />
              </div>

              {/* Inline feedback */}
              {inlineError && (
                <p
                  role="alert"
                  className="text-compliance-fail flex items-center gap-2 text-sm"
                  data-ocid="ai_settings.form.error_state"
                >
                  <XCircle className="size-4" />
                  {inlineError}
                </p>
              )}
              {inlineSuccess && (
                <p
                  className="text-compliance-ok flex items-center gap-2 text-sm"
                  data-ocid="ai_settings.form.success_state"
                >
                  <CheckCircle2 className="size-4" />
                  {t("aiSettings.success")}
                </p>
              )}

              <div className="flex items-center gap-3">
                <Button
                  type="submit"
                  disabled={saveKey.isPending}
                  data-ocid="ai_settings.save_button"
                  className="shadow-crimson gap-2"
                >
                  {saveKey.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t("aiSettings.saving")}
                    </>
                  ) : (
                    <>
                      <Save className="size-4" />
                      {t("aiSettings.save")}
                    </>
                  )}
                </Button>
                {saveKey.isError && !inlineError && (
                  <span
                    className="text-compliance-fail text-sm"
                    data-ocid="ai_settings.save.error_state"
                  >
                    {t("aiSettings.error")}
                  </span>
                )}
              </div>
            </form>

            {/* ---------------- Help text ---------------- */}
            <div
              className="bg-muted/40 border-border/60 rounded-lg border p-4"
              data-ocid="ai_settings.help.section"
            >
              <p className="text-muted-foreground text-xs leading-relaxed">
                {t("aiSettings.help")}
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default AiSettingsPage;
