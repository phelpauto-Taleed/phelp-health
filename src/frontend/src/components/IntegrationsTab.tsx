import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/use-t";
import { Link } from "@tanstack/react-router";

type IntegrationKey = "sha" | "ai" | "hie" | "dha" | "mpesa";

interface IntegrationConfig {
  key: IntegrationKey;
  labelKey:
    | "developer.integrations.sha"
    | "developer.integrations.ai"
    | "developer.integrations.hie"
    | "developer.integrations.dha"
    | "developer.integrations.mpesa";
  route: string;
}

const INTEGRATIONS: IntegrationConfig[] = [
  {
    key: "sha",
    labelKey: "developer.integrations.sha",
    route: "/compliance/sha-config",
  },
  {
    key: "ai",
    labelKey: "developer.integrations.ai",
    route: "/compliance/ai-config",
  },
  {
    key: "hie",
    labelKey: "developer.integrations.hie",
    route: "/compliance/hie-config",
  },
  {
    key: "dha",
    labelKey: "developer.integrations.dha",
    route: "/compliance/dha-config",
  },
  {
    key: "mpesa",
    labelKey: "developer.integrations.mpesa",
    route: "/developer/mpesa-settings",
  },
];

export function IntegrationsTab() {
  const t = useT();

  return (
    <section className="space-y-6" data-ocid="developer.integrations.panel">
      <header>
        <h2 className="text-2xl font-semibold text-foreground">
          {t("developer.integrations.title")}
        </h2>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INTEGRATIONS.map((integration) => (
          <div
            key={integration.key}
            data-ocid={`developer.integrations.card.${integration.key}`}
            className="bg-dev-pane flex flex-col justify-between rounded-lg border border-border p-5 shadow-sm"
          >
            <div className="space-y-1">
              <h3 className="text-lg font-medium text-foreground">
                {t(integration.labelKey)}
              </h3>
            </div>

            <div className="mt-4">
              <Button asChild variant="default" size="sm">
                <Link
                  to={integration.route}
                  data-ocid={`developer.integrations.configure.${integration.key}`}
                >
                  {t("developer.integrations.configure")}
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default IntegrationsTab;
