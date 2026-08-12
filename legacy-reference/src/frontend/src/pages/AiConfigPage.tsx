import { AiProvider } from "@/backend";
/**
 * AiConfigPage — the staff AI provider configuration view at
 * /compliance/ai-config.
 *
 * The health agent is powered by OpenAI (via the openai-client mops package).
 * An OpenAI API key is required to enable clinical analysis; staff configure
 * the key on the /settings/ai page. This page is a read-only informational
 * display: it shows that OpenAI is the active provider and links to the key
 * configuration page.
 *
 * Preserves the red-and-white Clinical Crimson theme and the existing admin
 * guard (guardInterface('staff') on the route + a visual access-denied gate).
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAiConfigStatus } from "@/hooks/use-ai-config";
import { useT } from "@/hooks/use-t";
import { interfaceFromRole, useAuth } from "@/stores/auth-store";
import { Link } from "@tanstack/react-router";
import {
  Bot,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Resolve whether the current user can trigger live lookups (admin/staff only). */
function useCanTriggerLookup(): boolean {
  const { user } = useAuth();
  const iface = interfaceFromRole(user?.registrationRole);
  return iface === "provider" || iface === "staff";
}

/** Whether the backend reports Caffeine AI as the active provider. */
function isCaffeineActive(provider: AiProvider | undefined): boolean {
  return provider === AiProvider.openai;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function AiConfigPage() {
  const t = useT();
  const canTrigger = useCanTriggerLookup();

  const statusQuery = useAiConfigStatus();
  const status = statusQuery.data ?? null;

  // Access-denied gate — only staff may view this page. The route guard
  // (guardInterface('staff')) already blocks non-staff navigation, but we keep
  // a visual access-denied message for anyone who reaches the page directly.
  if (!canTrigger) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <BackButton className="mb-6" fallback="/compliance" />
        <Card data-ocid="ai_config.access_denied.card">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="bg-compliance-fail-soft text-compliance-fail flex size-12 items-center justify-center rounded-full">
              <XCircle className="size-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              {t("aiConfig.accessDenied")}
            </h1>
            <p className="text-muted-foreground text-sm">
              {t("aiConfig.accessDenied")}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const active = isCaffeineActive(status?.provider);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" fallback="/compliance" />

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
              {t("aiConfig.title")}
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {t("aiConfig.openaiRequired")} —{" "}
              {t("aiConfig.openaiRequiredHint")}
            </p>
          </div>
        </div>
      </motion.header>

      <div className="grid gap-6 md:grid-cols-3">
        {/* ---------------- Active provider card (2/3) ---------------- */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="md:col-span-2"
          data-ocid="ai_config.provider.section"
        >
          <ActiveProviderCard
            isLoading={statusQuery.isLoading}
            model={status?.model ?? ""}
          />
        </motion.div>

        {/* ---------------- Status card (1/3) ---------------- */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          data-ocid="ai_config.status.section"
        >
          <StatusCard isLoading={statusQuery.isLoading} active={active} />
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Active provider card                                               */
/* ------------------------------------------------------------------ */

function ActiveProviderCard({
  isLoading,
  model,
}: {
  isLoading: boolean;
  model: string;
}) {
  const t = useT();

  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="text-primary size-5" />
          {t("aiConfig.provider")}
        </CardTitle>
        <CardDescription>
          The active AI provider powering triage and clinical reasoning.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="ai_config.provider.loading_state"
          >
            <Loader2 className="text-primary size-6 animate-spin" />
          </div>
        ) : (
          <div
            className="flex flex-col gap-5"
            data-ocid="ai_config.provider.display"
          >
            {/* Read-only provider indicator */}
            <div className="border-input bg-muted/30 flex items-center gap-3 rounded-lg border px-4 py-3">
              <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Bot className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-foreground text-sm font-semibold">
                  {t("aiConfig.providerOpenaiBadge")}
                </p>
                <p className="text-muted-foreground text-xs">
                  {t("aiConfig.providerOpenaiNote")}
                </p>
              </div>
              <Badge
                className="bg-compliance-ok text-compliance-ok-foreground gap-1 text-xs"
                data-ocid="ai_config.provider.active_badge"
              >
                <CheckCircle2 className="size-3" />
                Active
              </Badge>
            </div>

            {/* Provider details */}
            <dl className="flex flex-col gap-3 text-sm">
              <DetailRow
                label={t("aiConfig.provider")}
                value={t("aiConfig.providerOpenaiBadge")}
                marker="ai_config.provider.value"
              />
              <DetailRow
                label={t("aiConfig.model")}
                value={model || "OpenAI"}
                mono
                marker="ai_config.provider.model"
              />
              <DetailRow
                label={t("aiConfig.apiKey")}
                value={t("aiConfig.apiKeyRequired")}
                marker="ai_config.provider.api_key"
              />
            </dl>

            <p className="text-muted-foreground text-xs leading-relaxed">
              {t("aiConfig.openaiRequiredHint")}{" "}
              <Link
                to="/settings/ai"
                className="text-primary underline-offset-2 hover:underline"
                data-ocid="ai_config.configure_key_link"
              >
                {t("aiConfig.configureKeyLink")}
              </Link>
              .
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Status card                                                        */
/* ------------------------------------------------------------------ */

function StatusCard({
  isLoading,
  active,
}: {
  isLoading: boolean;
  active: boolean;
}) {
  const t = useT();

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="text-primary size-4" />
          {t("aiConfig.status")}
        </CardTitle>
        <CardDescription>{t("aiConfig.status")}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            className="flex items-center justify-center py-8"
            data-ocid="ai_config.status.loading_state"
          >
            <Loader2 className="text-primary size-5 animate-spin" />
          </div>
        ) : (
          <div
            className="flex flex-col items-center gap-3 py-4 text-center"
            data-ocid="ai_config.status.display"
          >
            <div
              className={`flex size-12 items-center justify-center rounded-full ${
                active
                  ? "bg-compliance-ok-soft text-compliance-ok"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <CheckCircle2 className="size-6" />
            </div>
            <Badge
              className="bg-compliance-ok text-compliance-ok-foreground gap-1 text-xs"
              data-ocid="ai_config.status.active_badge"
            >
              <CheckCircle2 className="size-3" />
              {t("aiConfig.keySet")}
            </Badge>
            <p className="text-muted-foreground text-sm">
              {t("aiConfig.statusOpenaiActive")}
            </p>
            <p className="text-muted-foreground text-xs">
              {t("aiConfig.statusKeyRequiredHint")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Detail row                                                         */
/* ------------------------------------------------------------------ */

function DetailRow({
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
