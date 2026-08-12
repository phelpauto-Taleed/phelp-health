import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAiProviderStatus } from "@/hooks/use-ai-provider-status";
import { useT } from "@/hooks/use-t";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  ServerCog,
  Settings,
  XCircle,
} from "lucide-react";

/**
 * AI Provider Status diagnostic card.
 * Lets the marketing team self-diagnose whether they are running against the
 * in-memory mock backend (key resets each session) or the live canister
 * (key persists in stable storage), and whether an OpenAI key is configured.
 */
export function AiStatusTab() {
  const t = useT();
  const query = useAiProviderStatus();
  const isMock = query.data?.isMock ?? true;
  const isAiConfigured = query.data?.isAiConfigured ?? false;
  const maskedKey = query.data?.maskedKey ?? "";
  const provider = query.data?.provider ?? "openai";
  const model = query.data?.model ?? "gpt-4o-mini";

  const providerStyle = {
    "--mkt-provider-mock-bg": "var(--mkt-provider-mock-bg)",
    "--mkt-provider-mock-fg": "var(--mkt-provider-mock-fg)",
    "--mkt-provider-mock-border": "var(--mkt-provider-mock-border)",
    "--mkt-provider-canister-bg": "var(--mkt-provider-canister-bg)",
    "--mkt-provider-canister-fg": "var(--mkt-provider-canister-fg)",
    "--mkt-provider-canister-border": "var(--mkt-provider-canister-border)",
    "--mkt-provider-key-on-bg": "var(--mkt-provider-key-on-bg)",
    "--mkt-provider-key-on-fg": "var(--mkt-provider-key-on-fg)",
    "--mkt-provider-key-on-border": "var(--mkt-provider-key-on-border)",
    "--mkt-provider-key-off-bg": "var(--mkt-provider-key-off-bg)",
    "--mkt-provider-key-off-fg": "var(--mkt-provider-key-off-fg)",
    "--mkt-provider-key-off-border": "var(--mkt-provider-key-off-border)",
  } as React.CSSProperties;

  return (
    <div className="mx-auto w-full max-w-3xl py-6" style={providerStyle}>
      <Card className="border-border bg-card shadow-subtle">
        <CardHeader className="gap-2">
          <div className="flex items-center gap-2">
            <ServerCog className="h-5 w-5 text-primary" aria-hidden="true" />
            <CardTitle className="text-xl text-foreground">
              {t("marketing.aistatus.title")}
            </CardTitle>
          </div>
          <CardDescription className="text-muted-foreground">
            {t("marketing.aistatus.title")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Backend Mode */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("marketing.aistatus.title")}
            </h3>

            {isMock ? (
              <output
                className="flex items-start gap-3 rounded-md border p-4"
                style={{
                  backgroundColor: "var(--mkt-provider-mock-bg)",
                  color: "var(--mkt-provider-mock-fg)",
                  borderColor: "var(--mkt-provider-mock-border)",
                }}
              >
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: "var(--mkt-provider-mock-fg)" }}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: "var(--mkt-provider-mock-bg)",
                        color: "var(--mkt-provider-mock-fg)",
                        borderColor: "var(--mkt-provider-mock-border)",
                      }}
                    >
                      {t("marketing.aistatus.mock")}
                    </Badge>
                    <span className="text-sm font-medium">
                      Mock Backend (In-Memory)
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed opacity-90">
                    {t("marketing.aistatus.guidance.mock")}
                  </p>
                </div>
              </output>
            ) : (
              <output
                className="flex items-start gap-3 rounded-md border p-4"
                style={{
                  backgroundColor: "var(--mkt-provider-canister-bg)",
                  color: "var(--mkt-provider-canister-fg)",
                  borderColor: "var(--mkt-provider-canister-border)",
                }}
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: "var(--mkt-provider-canister-fg)" }}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: "var(--mkt-provider-canister-bg)",
                        color: "var(--mkt-provider-canister-fg)",
                        borderColor: "var(--mkt-provider-canister-border)",
                      }}
                    >
                      {t("marketing.aistatus.canister")}
                    </Badge>
                    <span className="text-sm font-medium">Live Canister</span>
                  </div>
                  <p className="text-sm leading-relaxed opacity-90">
                    {t("marketing.aistatus.guidance.canister")}
                  </p>
                </div>
              </output>
            )}
          </section>

          {/* OpenAI Key Status */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              OpenAI Key
            </h3>

            {isAiConfigured ? (
              <output
                className="flex items-start gap-3 rounded-md border p-4"
                style={{
                  backgroundColor: "var(--mkt-provider-key-on-bg)",
                  color: "var(--mkt-provider-key-on-fg)",
                  borderColor: "var(--mkt-provider-key-on-border)",
                }}
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: "var(--mkt-provider-key-on-fg)" }}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">
                      {t("marketing.aistatus.keyconfigured")}
                    </span>
                    {maskedKey && (
                      <Badge
                        variant="outline"
                        style={{
                          backgroundColor: "var(--mkt-provider-key-on-bg)",
                          color: "var(--mkt-provider-key-on-fg)",
                          borderColor: "var(--mkt-provider-key-on-border)",
                        }}
                      >
                        {maskedKey}
                      </Badge>
                    )}
                  </div>
                  {(provider || model) && (
                    <p className="text-sm leading-relaxed opacity-90">
                      {provider && <span>Provider: {provider}</span>}
                      {provider && model && <span> · </span>}
                      {model && <span>Model: {model}</span>}
                    </p>
                  )}
                </div>
              </output>
            ) : (
              <output
                className="flex items-start gap-3 rounded-md border p-4"
                style={{
                  backgroundColor: "var(--mkt-provider-key-off-bg)",
                  color: "var(--mkt-provider-key-off-fg)",
                  borderColor: "var(--mkt-provider-key-off-border)",
                }}
              >
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: "var(--mkt-provider-key-off-fg)" }}
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <span className="block text-sm font-medium">
                    {t("marketing.aistatus.keynotconfigured")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = "/settings/ai";
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 hover:opacity-80"
                    style={{ color: "var(--mkt-provider-key-off-fg)" }}
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    {t("marketing.aistatus.link.settings")}
                  </button>
                </div>
              </output>
            )}
          </section>
        </CardContent>
      </Card>
    </div>
  );
}

export default AiStatusTab;
