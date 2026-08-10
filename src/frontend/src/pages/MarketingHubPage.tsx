import { AiStatusTab } from "@/components/marketing/AiStatusTab";
import BlogManagerTab from "@/components/marketing/BlogManagerTab";
import CalendarTab from "@/components/marketing/CalendarTab";
import GeneratorTab from "@/components/marketing/GeneratorTab";
import { IntegrationsTab } from "@/components/marketing/IntegrationsTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/hooks/use-t";
import { useAuth } from "@/stores/auth-store";

export default function MarketingHubPage() {
  const t = useT();
  const { user } = useAuth();

  if (!user?.isMaster) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">
          The Marketing Hub is restricted to super-admin users.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1
          className="text-3xl font-bold"
          style={{ color: "var(--mkt-heading, var(--primary))" }}
        >
          {t("marketing.hub.title")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          phelp.ai health agent — marketing command center
        </p>
      </header>

      <Tabs defaultValue="generator" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="generator">
            {t("marketing.tab.generator")}
          </TabsTrigger>
          <TabsTrigger value="calendar">
            {t("marketing.tab.calendar")}
          </TabsTrigger>
          <TabsTrigger value="blog">{t("marketing.tab.blog")}</TabsTrigger>
          <TabsTrigger value="integrations">
            {t("marketing.tab.integrations")}
          </TabsTrigger>
          <TabsTrigger value="ai-status">
            {t("marketing.tab.ai-status")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generator">
          <GeneratorTab />
        </TabsContent>

        <TabsContent value="calendar">
          <CalendarTab />
        </TabsContent>

        <TabsContent value="blog">
          <BlogManagerTab />
        </TabsContent>

        <TabsContent value="integrations">
          <IntegrationsTab />
        </TabsContent>

        <TabsContent value="ai-status">
          <AiStatusTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
