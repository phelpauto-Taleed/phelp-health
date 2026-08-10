import { Link } from "@tanstack/react-router";
import {
  Ambulance,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Columns2,
  Columns3,
  Columns4,
  Copy,
  Eye,
  EyeOff,
  Globe,
  HeartPulse,
  Info,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  MapPin,
  NotebookPen,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import {
  type ComponentType,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import AddFeaturePanel from "@/components/AddFeaturePanel";
import CacheSettingsTab from "@/components/CacheSettingsTab";
import DeveloperDrawer from "@/components/DeveloperDrawer";
import IntegrationsTab from "@/components/IntegrationsTab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsAiConfigured } from "@/hooks/use-ai-settings";
import {
  useDataVaultConfig,
  useGenerateClientApiKey,
  useSetDataVaultConfig,
  useTestApiGatewayConnection,
  useValidateQuerySslMode,
} from "@/hooks/use-data-vault";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import {
  CANONICAL_API_ENDPOINT_URL,
  type SanitizeResult,
  sanitizeApiGatewayUrlDetailed,
  sanitizeDatabaseHostDetailed,
} from "@/lib/sanitize-url";
import { CrowdfundingPage } from "@/pages/CrowdfundingPage";
import { MemberHomePage } from "@/pages/MemberHomePage";
import { ProviderAmbulancePage } from "@/pages/ProviderAmbulancePage";
import { ProviderDoctorPage } from "@/pages/ProviderDoctorPage";
import { ProviderHospitalPage } from "@/pages/ProviderHospitalPage";
import { TriagePage } from "@/pages/TriagePage";
import { useDataVaultStore } from "@/stores/data-vault-store";
import { useDeveloperStore } from "@/stores/developer-store";
import type {
  AwsRegion,
  ConnectionTestResult,
  DataResidencyRegime,
  DataVaultConfigView,
  DataVaultEngine,
  DataVaultEnvironment,
  SessionTokenExpiry,
} from "@/types/data-vault";
import { toast } from "sonner";

type ViewKey =
  | "member"
  | "hospital"
  | "doctor"
  | "ambulance"
  | "healthAgent"
  | "crowdfund";

interface ViewMeta {
  key: ViewKey;
  labelKey:
    | "developer.suite.views.member"
    | "developer.suite.views.hospital"
    | "developer.suite.views.doctor"
    | "developer.suite.views.ambulance"
    | "developer.suite.views.healthAgent"
    | "developer.suite.views.crowdfund";
  role: string;
  icon: typeof LayoutDashboard;
  Component: ComponentType;
}

const VIEWS: ViewMeta[] = [
  {
    key: "member",
    labelKey: "developer.suite.views.member",
    role: "Member",
    icon: LayoutDashboard,
    Component: MemberHomePage,
  },
  {
    key: "hospital",
    labelKey: "developer.suite.views.hospital",
    role: "Hospital",
    icon: Building2,
    Component: ProviderHospitalPage,
  },
  {
    key: "doctor",
    labelKey: "developer.suite.views.doctor",
    role: "Doctor",
    icon: Stethoscope,
    Component: ProviderDoctorPage,
  },
  {
    key: "ambulance",
    labelKey: "developer.suite.views.ambulance",
    role: "Ambulance",
    icon: Ambulance,
    Component: ProviderAmbulancePage,
  },
  {
    key: "healthAgent",
    labelKey: "developer.suite.views.healthAgent",
    role: "Health Agent",
    icon: HeartPulse,
    Component: TriagePage,
  },
  {
    key: "crowdfund",
    labelKey: "developer.suite.views.crowdfund",
    role: "Crowdfund",
    icon: Coins,
    Component: CrowdfundingPage,
  },
];

const VIEW_BY_KEY: Record<string, ViewMeta> = Object.fromEntries(
  VIEWS.map((v) => [v.key, v]),
);

const LAYOUT_OPTIONS: Array<{
  count: number;
  labelKey:
    | "developer.suite.layout.2panes"
    | "developer.suite.layout.3panes"
    | "developer.suite.layout.4panes";
  Icon: typeof Columns2;
}> = [
  { count: 2, labelKey: "developer.suite.layout.2panes", Icon: Columns2 },
  { count: 3, labelKey: "developer.suite.layout.3panes", Icon: Columns3 },
  { count: 4, labelKey: "developer.suite.layout.4panes", Icon: Columns4 },
];

export function DeveloperSuitePage() {
  const t = useT();
  const paneCount = useDeveloperStore((s) => s.paneCount);
  const dockedViews = useDeveloperStore((s) => s.dockedViews);
  const setPaneCount = useDeveloperStore((s) => s.setPaneCount);
  const setDockedView = useDeveloperStore((s) => s.setDockedView);
  const removePane = useDeveloperStore((s) => s.removePane);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("workspace");

  // Dock a view into the next available pane. If all panes are occupied with
  // this view already, replace the first pane. If the view is already docked
  // somewhere, do nothing (it's already visible).
  function dockView(viewKey: ViewKey) {
    const idx = dockedViews.indexOf(viewKey);
    if (idx !== -1) return; // already docked
    // Find first pane whose view is a duplicate of another, else first pane.
    setDockedView(0, viewKey);
  }

  function handleReplace(paneIndex: number, viewKey: ViewKey) {
    setDockedView(paneIndex, viewKey);
  }

  function handleRemove(paneIndex: number) {
    removePane(paneIndex);
  }

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Suite header bar — Super Admin redesign */}
      <header className="bg-background sticky top-0 z-30">
        <div className="mx-auto max-w-[1600px] px-4 pt-4">
          {/* Header card: title + badge (left), segmented pane control + tool group (right) */}
          <div
            className="bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card rounded-lg border p-4"
            data-ocid="developer.suite.header_card"
          >
            <div className="flex flex-wrap items-center gap-4">
              {/* Top-left: title + SUPER ADMIN badge */}
              <div className="flex items-center gap-3">
                <h1
                  className="text-foreground font-display text-xl font-bold tracking-tight"
                  data-ocid="developer.suite.title"
                >
                  {t("developer.suite.title")}
                </h1>
                <span
                  className="bg-gradient-master text-white inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-master"
                  data-ocid="developer.suite.master_pill"
                >
                  {t("developer.suite.superAdmin")}
                </span>
              </div>

              {/* Right-aligned: pane-layout segmented control + outlined tool group */}
              <div className="ml-auto flex items-center gap-3">
                {/* Pane-layout segmented control (2/3/4 Panes icon buttons) */}
                <fieldset
                  className="bg-dev-seg border-dev-seg inline-flex items-center gap-1 rounded-lg border p-1"
                  aria-label={t("developer.suite.layout.2panes")}
                  data-ocid="developer.suite.layout_selector"
                >
                  {LAYOUT_OPTIONS.map(({ count, labelKey, Icon }) => {
                    const active = paneCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPaneCount(count)}
                        aria-pressed={active}
                        title={t(labelKey)}
                        aria-label={t(labelKey)}
                        data-ocid={`developer.suite.layout.${count}panes`}
                        className={`inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active
                            ? "bg-dev-seg-active text-dev-tab-active border-dev-seg shadow-sm"
                            : "text-dev-seg bg-dev-tab-hover hover:text-dev-tab-active"
                        }`}
                      >
                        <Icon className="size-4" />
                      </button>
                    );
                  })}
                </fieldset>

                {/* Outlined tool group: Developer Notes + Improvement Hub */}
                <div
                  className="bg-dev-tool border-dev-tool inline-flex items-center gap-1 rounded-lg border p-1"
                  data-ocid="developer.suite.tool_group"
                >
                  <button
                    type="button"
                    onClick={() => setDrawerOpen((v) => !v)}
                    data-ocid="developer.suite.notes_button"
                    aria-expanded={drawerOpen}
                    title={t("developer.suite.developerNotes")}
                    aria-label={t("developer.suite.developerNotes")}
                    className="text-dev-tool bg-dev-tool-hover inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <NotebookPen className="size-4" />
                    <span className="hidden sm:inline">
                      {t("developer.suite.developerNotes")}
                    </span>
                  </button>

                  <Link
                    to="/developer/improvement-hub"
                    data-ocid="developer.suite.improvement_hub_link"
                    title={t("developer.suite.improvementHub")}
                    aria-label={t("developer.suite.improvementHub")}
                    className="text-dev-tool bg-dev-tool-hover inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Lightbulb className="size-4" />
                    <span className="hidden sm:inline">
                      {t("developer.suite.improvementHub")}
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Role-context dropdown card — 24px gap from header card */}
          <div
            className="bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card mt-6 rounded-lg border p-4"
            data-ocid="developer.suite.role_context_card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="text-foreground text-sm font-semibold"
                data-ocid="developer.suite.view_context_label"
              >
                {t("developer.suite.viewContext")}
              </span>
              <Select
                value={dockedViews[0] ?? ""}
                onValueChange={(value) => dockView(value as ViewKey)}
              >
                <SelectTrigger
                  data-ocid="developer.suite.view_context_select"
                  aria-label={t("developer.suite.viewContext")}
                  className="bg-dev-dropdown-trigger border-dev-dropdown-trigger bg-dev-dropdown-trigger-hover text-dev-dropdown-trigger-accent h-9 w-56 border font-medium"
                >
                  <SelectValue
                    placeholder={t("developer.suite.viewContextPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {VIEWS.map(({ key, labelKey, icon: Icon }) => (
                    <SelectItem
                      key={key}
                      value={key}
                      data-ocid={`developer.suite.view.${key}`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="size-3.5" />
                        {t(labelKey)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tab strip card — 24px gap from role-context card.
              Rendered at the top of <main> inside the single <Tabs> wrapper
              so the underline strip and the TabsContent panels share one
              activeTab value. See <main> below. */}
        </div>
      </header>

      {/* Main content — tabs.
          The <Tabs> wrapper spans the tab strip card (above, in <header>)
          and the TabsContent blocks below. The tab strip card is rendered
          first inside <main> for visual placement directly above the panel. */}
      <main className="bg-background flex-1">
        <div className="mx-auto max-w-[1600px] px-4 pb-4 pt-6">
          <div
            className="bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card rounded-lg border p-4"
            data-ocid="developer.suite.tabs_card"
          >
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex flex-col gap-0"
            >
              <TabsList
                data-ocid="developer.suite.tabs"
                className="bg-dev-tab-strip h-auto w-full justify-start gap-6 rounded-none border-0 bg-transparent p-0 shadow-none"
              >
                <TabsTrigger
                  value="workspace"
                  data-ocid="developer.suite.tab.workspace"
                  className="text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none"
                >
                  {t("developer.suite.tab.workspace")}
                </TabsTrigger>
                <TabsTrigger
                  value="add-feature"
                  data-ocid="developer.suite.tab.add_feature"
                  className="text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none"
                >
                  {t("developer.suite.tab.addFeature")}
                </TabsTrigger>
                <TabsTrigger
                  value="integrations"
                  data-ocid="developer.suite.tab.integrations"
                  className="text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none"
                >
                  {t("developer.suite.tab.integrations")}
                </TabsTrigger>
                <TabsTrigger
                  value="cache"
                  data-ocid="developer.suite.tab.cache"
                  className="text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none"
                >
                  {t("developer.suite.tab.cache")}
                </TabsTrigger>
                <TabsTrigger
                  value="data-vault"
                  data-ocid="developer.suite.tab.data_vault"
                  className="text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none"
                >
                  {t("developer.suite.tab.dataVault")}
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="workspace"
                className="bg-dev-workspace min-h-0 flex-1 p-3"
                data-ocid="developer.suite.workspace"
              >
                <ResizablePanelGroup
                  direction="horizontal"
                  className="h-[calc(100vh-220px)] min-h-[480px] gap-2"
                >
                  {dockedViews.map((viewKey, paneIndex) => {
                    const meta = VIEW_BY_KEY[viewKey] ?? VIEWS[0];
                    const PaneComponent = meta.Component;
                    const PaneIcon = meta.icon;
                    return (
                      <div key={viewKey} className="contents">
                        {paneIndex > 0 && (
                          <ResizableHandle
                            withHandle
                            className="bg-dev-divider w-1.5"
                          />
                        )}
                        <ResizablePanel
                          defaultSize={100 / paneCount}
                          minSize={20}
                          className="dev-pane-enter"
                        >
                          <Pane
                            paneIndex={paneIndex}
                            meta={meta}
                            label={t(meta.labelKey)}
                            role={meta.role}
                            Icon={PaneIcon}
                            onRemove={handleRemove}
                            onReplace={handleReplace}
                            dockedViews={dockedViews}
                          >
                            <PaneComponent />
                          </Pane>
                        </ResizablePanel>
                      </div>
                    );
                  })}
                </ResizablePanelGroup>
              </TabsContent>

              <TabsContent
                value="add-feature"
                className="bg-background min-h-0 flex-1 p-4"
                data-ocid="developer.suite.add_feature"
              >
                <AddFeaturePanel />
              </TabsContent>

              <TabsContent
                value="integrations"
                className="bg-background min-h-0 flex-1 p-4"
                data-ocid="developer.suite.integrations"
              >
                <div className="space-y-6">
                  <AiStatusRow />
                  <IntegrationsTab />
                </div>
              </TabsContent>

              <TabsContent
                value="cache"
                className="bg-background min-h-0 flex-1 p-4"
                data-ocid="developer.suite.cache"
              >
                <CacheSettingsTab />
              </TabsContent>

              <TabsContent
                value="data-vault"
                className="bg-background min-h-0 flex-1 p-4"
                data-ocid="developer.suite.data_vault"
              >
                <DataVaultTab />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Developer Notes drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end"
          data-ocid="developer.suite.drawer"
        >
          <div
            className="bg-dev-backdrop absolute inset-0"
            onClick={() => setDrawerOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setDrawerOpen(false);
            }}
            tabIndex={-1}
            aria-hidden="true"
          />
          <aside
            className="bg-card border-dev-pane relative h-full w-full max-w-md overflow-y-auto border-l shadow-master"
            aria-label="Developer Notes"
          >
            <div className="bg-dev-pane-header border-dev-pane sticky top-0 flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-foreground font-display text-base font-semibold">
                Developer Notes
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close developer notes"
                data-ocid="developer.suite.drawer.close_button"
                className="text-muted-foreground hover:text-foreground rounded-md p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="p-4">
              <DeveloperDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

interface PaneProps {
  paneIndex: number;
  meta: ViewMeta;
  label: string;
  role: string;
  Icon: typeof LayoutDashboard;
  onRemove: (paneIndex: number) => void;
  onReplace: (paneIndex: number, viewKey: ViewKey) => void;
  dockedViews: string[];
  children: React.ReactNode;
}

function Pane({
  paneIndex,
  label,
  role,
  Icon,
  onRemove,
  onReplace,
  dockedViews,
}: PaneProps) {
  const t = useT();
  const [replaceOpen, setReplaceOpen] = useState(false);

  return (
    <div
      className="bg-dev-pane border-dev-pane flex h-full flex-col overflow-hidden rounded-lg border shadow-subtle"
      data-ocid={`developer.suite.pane.${paneIndex}`}
    >
      {/* Pane header */}
      <div className="bg-dev-pane-header border-dev-pane flex items-center gap-2 border-b px-3 py-2">
        <Icon className="text-dev-pane-active size-4 shrink-0" />
        <span
          className="text-foreground font-display text-sm font-semibold"
          data-ocid={`developer.suite.pane.${paneIndex}.label`}
        >
          {label}
        </span>
        <span className="bg-dev-pane-active-soft text-dev-pane-active rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
          {role}
        </span>

        <div className="ml-auto flex items-center gap-1">
          {/* Replace dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setReplaceOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={replaceOpen}
              aria-label={t("developer.suite.pane.replace")}
              data-ocid={`developer.suite.pane.${paneIndex}.replace_button`}
              className="text-muted-foreground hover:text-foreground hover:bg-background inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="size-3.5" />
              <span className="hidden sm:inline">
                {t("developer.suite.pane.replace")}
              </span>
            </button>
            {replaceOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setReplaceOpen(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setReplaceOpen(false);
                  }}
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="bg-popover text-popover-foreground border-border absolute right-0 z-20 mt-1 min-w-[180px] rounded-md border p-1 shadow-md"
                  data-ocid={`developer.suite.pane.${paneIndex}.replace_menu`}
                >
                  {VIEWS.map((v) => {
                    const isCurrent = dockedViews[paneIndex] === v.key;
                    return (
                      <button
                        key={v.key}
                        type="button"
                        role="menuitem"
                        disabled={isCurrent}
                        onClick={() => {
                          onReplace(paneIndex, v.key);
                          setReplaceOpen(false);
                        }}
                        data-ocid={`developer.suite.pane.${paneIndex}.replace.${v.key}`}
                        className="hover:bg-accent hover:text-accent-foreground flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors disabled:opacity-50"
                      >
                        <v.icon className="size-3.5" />
                        {t(v.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Remove button */}
          <button
            type="button"
            onClick={() => onRemove(paneIndex)}
            aria-label={t("developer.suite.pane.remove")}
            data-ocid={`developer.suite.pane.${paneIndex}.remove_button`}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" />
            <span className="hidden sm:inline">
              {t("developer.suite.pane.remove")}
            </span>
          </button>
        </div>
      </div>

      {/* Pane body — embedded page */}
      <div
        className="min-h-0 flex-1 overflow-auto"
        data-ocid={`developer.suite.pane.${paneIndex}.body`}
      >
        <PaneBody paneIndex={paneIndex} />
      </div>
    </div>
  );
}

/**
 * PaneBody isolates the embedded page in its own component instance so that
 * swapping a pane's view via the replace dropdown unmounts the previous page
 * (resetting its internal state) and mounts the new one cleanly.
 */
function PaneBody({ paneIndex }: { paneIndex: number }) {
  const dockedViews = useDeveloperStore((s) => s.dockedViews);
  const viewKey = dockedViews[paneIndex] ?? "member";
  const meta = VIEW_BY_KEY[viewKey] ?? VIEWS[0];
  const PaneComponent = meta.Component;
  return <PaneComponent />;
}

/**
 * AiStatusRow — read-only status indicator shown at the top of the
 * Integrations tab. Calls `useIsAiConfigured()` to read whether the OpenAI
 * API key has been set (via the existing Integrations tab's setAiApiKey
 * flow) and renders a Configured / Not Configured pill plus an actionable
 * hint when the key is missing. This surface is read-only: it does NOT
 * accept or submit a key itself, and it does NOT send any probe diagnosis
 * request. It only reflects the persisted key state.
 *
 * Hoisted function declaration (like DataVaultTab) so the reference in the
 * Integrations TabsContent above resolves regardless of definition order.
 */
function AiStatusRow() {
  const t = useT();
  const { data: configured, isLoading } = useIsAiConfigured();

  const isConfigured = configured === true;

  return (
    <section
      className="bg-card border-border text-foreground shadow-subtle rounded-lg border p-4"
      data-ocid="developer.suite.ai_status.row"
      aria-labelledby="developer-suite-ai-status-title"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2
          id="developer-suite-ai-status-title"
          className="text-foreground font-display text-sm font-semibold"
          data-ocid="developer.suite.ai_status.title"
        >
          {t("developer.suite.aiStatus.title")}
        </h2>

        {isLoading ? (
          <Badge
            variant="secondary"
            data-ocid="developer.suite.ai_status.loading"
            className="bg-muted text-muted-foreground inline-flex items-center gap-1.5"
          >
            <Loader2 className="size-3.5 animate-spin" />
          </Badge>
        ) : isConfigured ? (
          <Badge
            variant="secondary"
            data-ocid="developer.suite.ai_status.configured"
            className="bg-emerald-100 text-emerald-700 inline-flex items-center gap-1.5 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <CheckCircle2 className="size-3.5" />
            {t("developer.suite.aiStatus.configured")}
          </Badge>
        ) : (
          <Badge
            variant="secondary"
            data-ocid="developer.suite.ai_status.not_configured"
            className="bg-red-100 text-red-700 inline-flex items-center gap-1.5 dark:bg-red-950/40 dark:text-red-300"
          >
            <XCircle className="size-3.5" />
            {t("developer.suite.aiStatus.notConfigured")}
          </Badge>
        )}
      </div>

      {!isLoading && !isConfigured && (
        <p
          className="text-muted-foreground mt-3 text-sm leading-relaxed"
          data-ocid="developer.suite.ai_status.hint"
        >
          {t("developer.suite.aiStatus.notConfiguredHint")}
        </p>
      )}
    </section>
  );
}

/**
 * DataVaultTab — the 5th tab in the Developer Suite. Renders the Data Vault &
 * API Hosting Settings form: environment selector, primary API endpoint URL,
 * AWS region (Cape Town only), AES-256 encryption badge, client API key with
 * generate button, test-connection button, and a save button.
 *
 * Form state lives in the persisted `useDataVaultStore` Zustand store so it
 * survives tab switches. On mount the existing config is loaded via
 * `useDataVaultConfig` and used to hydrate the store (one-shot effect keyed on
 * the query data identity). The client API key is intentionally NOT persisted
 * to localStorage by the store; the masked form from the backend is shown
 * until the user generates or re-enters a plaintext key.
 */
const DEFAULT_ENDPOINT_BY_ENV: Record<DataVaultEnvironment, string> = {
  localKenya: "http://localhost:8000/api/v1",
  awsCapeTown: "https://api.phelp-health.com",
};

const AWS_REGIONS = [
  { value: "af-south-1", label: "af-south-1 (Africa - Cape Town)" },
  { value: "eu-west-1", label: "eu-west-1 (Europe - Dublin)" },
  { value: "us-east-1", label: "us-east-1 (N. Virginia)" },
];

/**
 * Backup region options for the Data Vault. Values use the camelCase form
 * required by the `AwsRegion` type (`afSouth1` etc.) so they can be bound
 * directly to the typed `backupRegion` store field and sent to the backend
 * as Candid variant tags without a snake_case→camelCase mismatch. Labels
 * mirror the primary region labels (hyphen form) for visual consistency.
 */
const BACKUP_REGIONS: Array<{ value: AwsRegion; label: string }> = [
  { value: "afSouth1", label: "af-south-1 (Africa - Cape Town)" },
  { value: "euWest1", label: "eu-west-1 (Europe - Dublin)" },
  { value: "usEast1", label: "us-east-1 (N. Virginia)" },
];

/**
 * Session token expiry options for the Data Vault. Values mirror the
 * `SessionTokenExpiry` plain camelCase string form (matching the backend
 * Motoko variant tags exactly); labels are i18n keys (kept in snake_case
 * as stable display-label identifiers — they are never sent to the backend).
 */
const SESSION_TOKEN_EXPIRY_OPTIONS: Array<{
  value: SessionTokenExpiry;
  labelKey: TranslationKey;
}> = [
  {
    value: "fifteenMinutes",
    labelKey: "dataVault.sessionTokenExpiry.fifteen_minutes",
  },
  {
    value: "thirtyMinutes",
    labelKey: "dataVault.sessionTokenExpiry.thirty_minutes",
  },
  {
    value: "oneHour",
    labelKey: "dataVault.sessionTokenExpiry.one_hour",
  },
  {
    value: "fourHours",
    labelKey: "dataVault.sessionTokenExpiry.four_hours",
  },
  {
    value: "eightHours",
    labelKey: "dataVault.sessionTokenExpiry.eight_hours",
  },
  {
    value: "twentyFourHours",
    labelKey: "dataVault.sessionTokenExpiry.twenty_four_hours",
  },
];

/**
 * Data residency compliance regime options. Values mirror the
 * `DataResidencyRegime` plain string form; labels are i18n keys.
 */
const DATA_RESIDENCY_OPTIONS: Array<{
  value: DataResidencyRegime;
  labelKey: TranslationKey;
}> = [
  { value: "odpc", labelKey: "dataVault.dataResidency.odpc" },
  { value: "popia", labelKey: "dataVault.dataResidency.popia" },
];

/**
 * Database engine options for the AWS RDS / Aurora Configuration section.
 * Values mirror the backend `DataVaultEngine` variant union coerced to its
 * plain string form (`postgresql` / `auroraPostgresql`).
 */
const DB_ENGINES: Array<{ value: DataVaultEngine; labelKey: TranslationKey }> =
  [
    { value: "postgresql", labelKey: "dataVault.engine.postgresql" },
    {
      value: "auroraPostgresql",
      labelKey: "dataVault.engine.auroraPostgresql",
    },
  ];

/**
 * Selectable PostgreSQL 17.x engine versions. The default is the latest
 * stable track (`17.x`); individual point releases are also offered.
 */
const DB_ENGINE_VERSIONS: Array<{ value: string; labelKey: TranslationKey }> = [
  {
    value: "17.x",
    labelKey: "dataVault.engineVersion.17x",
  },
  {
    value: "17.4",
    labelKey: "dataVault.engineVersion.17_4",
  },
  {
    value: "17.2",
    labelKey: "dataVault.engineVersion.17_2",
  },
  {
    value: "17.0",
    labelKey: "dataVault.engineVersion.17_0",
  },
];

function DataVaultTab() {
  const t = useT();
  const config = useDataVaultConfig();
  const saveConfig = useSetDataVaultConfig();
  const generateKey = useGenerateClientApiKey();
  const testConnection = useTestApiGatewayConnection();

  const validateSslMode = useValidateQuerySslMode();

  const environment = useDataVaultStore((s) => s.environment);
  const apiEndpointUrl = useDataVaultStore((s) => s.apiEndpointUrl);
  const databaseHost = useDataVaultStore((s) => s.databaseHost);
  const awsRegion = useDataVaultStore((s) => s.awsRegion);
  const clientApiKey = useDataVaultStore((s) => s.clientApiKey);
  const engine = useDataVaultStore((s) => s.engine);
  const engineVersion = useDataVaultStore((s) => s.engineVersion);
  const dbName = useDataVaultStore((s) => s.dbName);
  const sessionTokenExpiry = useDataVaultStore((s) => s.sessionTokenExpiry);
  const dataResidency = useDataVaultStore((s) => s.dataResidency);
  const backupRegion = useDataVaultStore((s) => s.backupRegion);
  const connectionTestStatus = useDataVaultStore((s) => s.connectionTestStatus);
  const setEnvironment = useDataVaultStore((s) => s.setEnvironment);
  const setApiEndpointUrl = useDataVaultStore((s) => s.setApiEndpointUrl);
  const setDatabaseHost = useDataVaultStore((s) => s.setDatabaseHost);
  const setAwsRegion = useDataVaultStore((s) => s.setAwsRegion);
  const setClientApiKey = useDataVaultStore((s) => s.setClientApiKey);
  const setEngine = useDataVaultStore((s) => s.setEngine);
  const setEngineVersion = useDataVaultStore((s) => s.setEngineVersion);
  const setDbName = useDataVaultStore((s) => s.setDbName);
  const setSessionTokenExpiry = useDataVaultStore(
    (s) => s.setSessionTokenExpiry,
  );
  const setDataResidency = useDataVaultStore((s) => s.setDataResidency);
  const setBackupRegion = useDataVaultStore((s) => s.setBackupRegion);
  const setConnectionTestStatus = useDataVaultStore(
    (s) => s.setConnectionTestStatus,
  );
  // One-time dismissible auto-correction confirmation banner. The banner
  // surfaces when the API Gateway Health URL sanitizer modified the input
  // (urlAutocorrect?.changed) and the user has not yet dismissed it. The
  // dismissed flag persists in the Zustand store (version 7) so the banner
  // does not reappear on subsequent loads once acknowledged.
  const urlAutocorrectBannerDismissed = useDataVaultStore(
    (s) => s.urlAutocorrectBannerDismissed,
  );
  const setUrlAutocorrectBannerDismissed = useDataVaultStore(
    (s) => s.setUrlAutocorrectBannerDismissed,
  );

  const [hydrated, setHydrated] = useState(false);
  const [savedMessageVisible, setSavedMessageVisible] = useState(false);
  // Reveal/hide toggle for the client API key input. Default hidden
  // (type=password). Toggling only changes the input type — it does NOT
  // modify the stored key value.
  const [clientKeyVisible, setClientKeyVisible] = useState(false);
  // Non-blocking inline SSL upgrade notice. Populated when the backend
  // validateQuerySslMode call reports that sslmode was auto-corrected to
  // `require`. Surfaced as an amber inline notice under the Test Connection
  // button — NEVER as an error toast (SSL validation never blocks).
  const [sslWarning, setSslWarning] = useState("");

  // Copy-to-clipboard confirmation state for the two endpoint inputs.
  // Holds the field identifier ("databaseHost" | "apiGateway" |
  // "clientApiKey") of the most recently copied value, or "" when no
  // confirmation is showing. A timeout resets it so the 'Copied' badge is
  // brief.
  const [copiedField, setCopiedField] = useState<
    "" | "databaseHost" | "apiGateway" | "clientApiKey"
  >("");

  // Detailed Test Connection failure diagnosis. Populated only when a test
  // returns a non-success ConnectionTestResult; cleared on a fresh test.
  // Holds the full result so the diagnosis block can show the HTTP status
  // code, a response body snippet, and a plain-language diagnosis derived
  // from the status code + message.
  const [connectionDiagnosis, setConnectionDiagnosis] =
    useState<ConnectionTestResult | null>(null);

  // Autocorrect notice state for the two sanitized inputs. Holds the
  // detailed SanitizeResult returned by sanitizeApiGatewayUrlDetailed /
  // sanitizeDatabaseHostDetailed so the inline indicator can name the
  // specific character categories removed (e.g. "Removed 2 invalid
  // characters: smart quote, non-breaking space") and the count. Cleared on
  // the next clean input. Drives the small inline banner shown adjacent to
  // the existing helper/hint text under each input, plus a brief red border
  // flash on the input when a correction happens.
  const [urlAutocorrect, setUrlAutocorrect] = useState<SanitizeResult | null>(
    null,
  );
  const [hostAutocorrect, setHostAutocorrect] = useState<SanitizeResult | null>(
    null,
  );
  // Red border flash state — true for ~1.2s after a correction, then reverts
  // to the normal input border. Uses the Clinical Crimson theme tokens
  // (red-500 border + red-200 ring) — no new color palette introduced.
  const [urlFlash, setUrlFlash] = useState(false);
  const [hostFlash, setHostFlash] = useState(false);
  const urlFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hostFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Trigger a ~1.2s red border flash on the given field. Clears any pending
  // flash timer first so rapid re-corrections restart the flash cleanly.
  const triggerFlash = useCallback((field: "url" | "host") => {
    const setFlash = field === "url" ? setUrlFlash : setHostFlash;
    const timerRef = field === "url" ? urlFlashTimer : hostFlashTimer;
    if (timerRef.current) clearTimeout(timerRef.current);
    setFlash(true);
    timerRef.current = setTimeout(() => setFlash(false), 1200);
  }, []);

  // Build the localized "Removed N invalid character(s): <categories>"
  // indicator string from a SanitizeResult. Returns null when nothing was
  // removed (the https:// prefix enforcement for the API Gateway URL sets
  // changed=true but removed=[] — in that case we fall back to the generic
  // autocorrectHint so the user still sees that a correction happened).
  const buildAutocorrectDetail = useCallback(
    (
      result: SanitizeResult,
      hintKey: TranslationKey,
      detailKey: TranslationKey,
    ) => {
      if (result.removed.length === 0) {
        // No character categories removed — only a scheme fix (or no change).
        // Use the generic hint if changed, else null.
        return result.changed ? t(hintKey) : null;
      }
      const count = result.removed.reduce((sum, r) => sum + r.count, 0);
      const chars = result.removed
        .map((r) =>
          t(`dataVault.autocorrect.char.${r.category}` as TranslationKey),
        )
        .join(", ");
      return t(detailKey)
        .replace("{count}", String(count))
        .replace("{chars}", chars);
    },
    [t],
  );

  // Re-sync the Zustand form store from a backend DataVaultConfigView. Used
  // only by the one-time mount hydration effect below — it is NOT called
  // after a successful save (handleSave keeps the user's just-typed values
  // and only refreshes clientApiKey per the masked-key rule, see handleSave
  // for the rationale). Calling it after save was the root cause of the
  // stale-endpoint / masked-key bug: it overwrote every store field from
  // the backend view (including clientApiKey = view.clientApiKeyMasked) and,
  // combined with the hydrated=false reset, the subsequent useDataVaultConfig
  // refetch re-ran the hydration effect and overwrote the store a second
  // time, clobbering the user's input.
  // Wrapped in useCallback so the hydration effect's dependency array is
  // stable (Zustand setters are stable references, so the callback never
  // needs to be recreated).
  const rehydrateFromConfig = useCallback(
    (view: DataVaultConfigView) => {
      setEnvironment(view.environment);
      // HARD OVERRIDE the API Gateway Health URL to the canonical constant.
      // If the backend view's apiEndpointUrl does NOT exactly equal
      // CANONICAL_API_ENDPOINT_URL, write the constant to the store. This is
      // the permanent hardwired fix — not another sanitizer. The constant is
      // the frontend's ONE source of truth for the correct URL, so a
      // malformed or non-canonical value from the canister is replaced
      // before it reaches the store. When the override fires, surface it via
      // the inline autocorrect indicator and trigger the red border flash so
      // the user sees the load-time correction (mirrors the onChange/onBlur
      // and handleSave defense-in-depth behaviors). The Database Host is
      // still sanitized (not hard-overridden) because it is a raw TCP
      // hostname with no canonical constant.
      if (view.apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
        setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
        // Surface the correction via the existing autocorrect indicator.
        // Build a SanitizeResult with changed=true so the V167 banner and
        // the inline indicator both fire.
        setUrlAutocorrect({
          value: CANONICAL_API_ENDPOINT_URL,
          changed: true,
          removed: [],
        });
        triggerFlash("url");
      } else {
        // Already canonical — clear the indicator so it does not linger.
        setUrlAutocorrect(null);
      }
      const hostResult = sanitizeDatabaseHostDetailed(view.databaseHost ?? "");
      setDatabaseHost(hostResult.value);
      if (hostResult.changed) {
        setHostAutocorrect(hostResult);
        triggerFlash("host");
      }
      setAwsRegion(view.awsRegion || "af-south-1");
      setEngine(view.engine || "postgresql");
      setEngineVersion(view.engineVersion || "17.x");
      // The plaintext key is never returned by the backend; show the masked
      // form as a placeholder so the user knows a key exists without exposing
      // it. The user can generate a new key or paste a known plaintext key.
      setClientApiKey(view.clientApiKeyMasked || "");
      setDbName(view.dbName ?? "");
      setSessionTokenExpiry(view.sessionTokenExpiry ?? "twentyFourHours");
      setDataResidency(view.dataResidency ?? null);
      setBackupRegion(view.backupRegion ?? null);
    },
    [
      setEnvironment,
      setApiEndpointUrl,
      setDatabaseHost,
      setAwsRegion,
      setEngine,
      setEngineVersion,
      setClientApiKey,
      setDbName,
      setSessionTokenExpiry,
      setDataResidency,
      setBackupRegion,
      triggerFlash,
    ],
  );

  // Hydrate the form from the backend config once it loads. Only run when
  // the query has resolved with a non-null view and we have not yet hydrated
  // (so user edits after hydration are not clobbered on refetch). After a
  // successful save, `hydrated` stays true so this effect does NOT re-run
  // when useDataVaultConfig refetches — the user's just-typed values remain
  // in the store and the active state used by Test Connection already agrees
  // with the persisted backend state (handleSave trimmed apiEndpointUrl into
  // the store before the mutation). See handleSave for the full post-save
  // sync logic.
  useEffect(() => {
    if (hydrated || !config.data) return;
    rehydrateFromConfig(config.data);
    setHydrated(true);
  }, [config.data, hydrated, rehydrateFromConfig]);

  function handleEnvironmentChange(next: DataVaultEnvironment) {
    setEnvironment(next);
    // When switching environments, reset the endpoint to that environment's
    // default unless the user has already customized it to a non-default
    // value for the previous environment.
    const prevDefault = DEFAULT_ENDPOINT_BY_ENV[environment];
    if (!apiEndpointUrl || apiEndpointUrl === prevDefault) {
      setApiEndpointUrl(DEFAULT_ENDPOINT_BY_ENV[next]);
    }
    if (next === "awsCapeTown" && !awsRegion) {
      setAwsRegion("af-south-1");
    }
  }

  async function handleGenerateKey() {
    try {
      const result = await generateKey.mutateAsync();
      setClientApiKey(result.plaintextKey);
      toast.success(t("dataVault.generateKey.button"));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate client key",
      );
    }
  }

  // Inspect the current API endpoint URL for sslmode and surface a non-blocking
  // inline warning when the backend silently upgrades a missing/weak mode to
  // `require`. Never throws, never blocks — only sets the amber notice state.
  async function runSslValidation() {
    if (!apiEndpointUrl) return;
    try {
      const result = await validateSslMode.mutateAsync(apiEndpointUrl);
      if (result.upgraded) {
        setSslWarning(result.warning || t("dataVault.sslmode.warning"));
      } else {
        setSslWarning("");
      }
    } catch {
      // SSL validation is advisory only — swallow errors so the test/save
      // flow is never blocked by a validation failure.
      setSslWarning("");
    }
  }

  async function handleTestConnection() {
    // Permanent hardwired fix: the backend's testApiGatewayConnection now uses
    // its OWN hardcoded CANONICAL_API_ENDPOINT_URL and ignores the persisted
    // cfg.apiEndpointUrl entirely. The frontend therefore no longer needs to
    // sanitize, guard, or save-before-test. The only thing we do here is
    // (a) ensure the displayed field shows the canonical value (so the UI
    // stays in sync with what the backend actually tested), and
    // (b) clear any prior connection error, then
    // (c) fire the no-arg testConnection.mutateAsync() directly.
    if (apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
      setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
    }
    // Clear any prior connection error / diagnosis before a fresh test.
    setConnectionTestStatus("testing");
    setConnectionDiagnosis(null);
    // Run SSL validation alongside the connection test so the inline warning
    // (if any) appears under the Test Connection button. This is non-blocking.
    void runSslValidation();
    try {
      const result = await testConnection.mutateAsync();
      setConnectionTestStatus(result.success ? "success" : "failed");
      // Store the full ConnectionTestResult so the diagnosis block can show
      // the HTTP status code, response body snippet, and a plain-language
      // diagnosis. On a clean success (200 OK) the error message is CLEARED
      // (set to null) so no stale error text lingers in the diagnosis block
      // or anywhere in the UI after a successful connection. We still keep
      // the result for non-clean successes (e.g. 2xx with a warning message)
      // so the diagnosis block can surface the warning. The diagnosis block
      // only renders when success is false OR when a 2xx success carries a
      // non-empty message, so clearing on a clean 200 OK guarantees no error
      // text is shown after a successful connection.
      if (result.success) {
        const isCleanSuccess =
          result.statusCode >= 200 &&
          result.statusCode < 300 &&
          !result.message.trim();
        setConnectionDiagnosis(isCleanSuccess ? null : result);
        toast.success(t("dataVault.testConnection.success"));
      } else {
        setConnectionDiagnosis(result);
        toast.error(t("dataVault.testConnection.failed"));
      }
    } catch (err) {
      setConnectionTestStatus("failed");
      // Synthesize a ConnectionTestResult for network-level / exception
      // failures (e.g. the actor call rejected). statusCode=0 signals a
      // network-level failure to the diagnosis block so it can surface the
      // DNS / connectivity plain-language diagnosis.
      setConnectionDiagnosis({
        success: false,
        statusCode: 0,
        message: err instanceof Error ? err.message : "",
      });
      toast.error(
        err instanceof Error
          ? err.message
          : t("dataVault.testConnection.failed"),
      );
    }
  }

  // Validate the API Gateway Health URL (the `apiEndpointUrl` state variable)
  // as a full absolute URL before persisting. Accepts either `https://` or
  // `http://` schemes as long as the value parses via the URL() constructor.
  // If the user typed a bare host/path with no scheme (e.g.
  // `api.phelp-health.com/v1/health`), `https://` is prepended ONLY at this
  // validation/save boundary — never in the live input field — so the
  // persisted value is always a valid absolute URL. A manually-typed
  // `https://api.phelp-health.com/v1/health` passes through unchanged.
  // Rejects empty or malformed values with a clear error toast. Returns the
  // canonical absolute URL on success, or null when validation fails (the
  // caller bails out).
  function validateApiEndpointUrl(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) {
      toast.error(t("dataVault.apiGatewayHealthUrl.error.empty"));
      return null;
    }
    // If the value has no scheme, prepend https:// ONLY at this save
    // boundary so the persisted value is a valid absolute URL. The live input
    // field is never hard-forced — the user can type a bare host and the
    // scheme is added on save.
    let candidate = trimmed;
    const lower = candidate.toLowerCase();
    if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
      candidate = `https://${candidate}`;
    }
    // Use the URL constructor to confirm the value is well-formed. trim()
    // already stripped leading/trailing whitespace; an invalid URL here means
    // a malformed host or path.
    try {
      // eslint-disable-next-line no-new
      new URL(candidate);
    } catch {
      toast.error(t("dataVault.apiGatewayHealthUrl.error.malformed"));
      return null;
    }
    return candidate;
  }

  async function handleSave() {
    // Permanent hardwired fix: hard-override the API Gateway Health URL to
    // the canonical constant at the very TOP of the save flow, BEFORE any
    // validation or persistence. This prevents a user from reintroducing a
    // malformed value (e.g. the recurring `https://https://[https://host]`
    // form) via the Save form — no matter what the user typed, the value
    // that reaches validateApiEndpointUrl and the save payload is always the
    // canonical constant. The backend's testApiGatewayConnection already
    // ignores the persisted value and uses its own hardcoded constant, so
    // persisting the canonical value here keeps the displayed field, the
    // persisted cfg.apiEndpointUrl, and the backend's test target all in
    // sync. We still run validateApiEndpointUrl and the existing save flow
    // (saveConfig.mutateAsync) below so the rest of the form (databaseHost,
    // awsRegion, clientApiKey, etc.) is validated and persisted as before.
    let apiEndpointUrlToSave = apiEndpointUrl;
    if (apiEndpointUrlToSave !== CANONICAL_API_ENDPOINT_URL) {
      apiEndpointUrlToSave = CANONICAL_API_ENDPOINT_URL;
      setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
    }
    // Validate the API Gateway Health URL before persisting. The trimmed
    // value is what we send to the backend and what we re-sync into the
    // store on success, so the active state used by Test Connection agrees
    // with the persisted backend state immediately after save.
    const trimmedEndpoint = validateApiEndpointUrl(apiEndpointUrlToSave);
    if (trimmedEndpoint === null) return;
    // Mirror the trim into the store so the displayed input also reflects
    // the canonical value being saved (no stale leading/trailing spaces).
    if (trimmedEndpoint !== apiEndpointUrl) {
      setApiEndpointUrl(trimmedEndpoint);
    }
    // Validate SSL mode before persisting so the inline warning reflects the
    // configuration actually being saved. Non-blocking.
    void runSslValidation();
    try {
      const savedView = await saveConfig.mutateAsync({
        environment,
        apiEndpointUrl: trimmedEndpoint,
        databaseHost,
        awsRegion,
        clientApiKey,
        engine,
        engineVersion,
        dbName,
        sessionTokenExpiry,
        dataResidency,
        backupRegion,
      });
      // Post-save store sync — fix for the stale-endpoint / masked-key bug.
      //
      // The previous implementation called rehydrateFromConfig(savedView)
      // (which overwrote EVERY store field from the backend view, including
      // clientApiKey = view.clientApiKeyMasked) and then set hydrated=false,
      // which re-armed the hydration effect so the subsequent useDataVaultConfig
      // refetch (triggered by the mutation's invalidateQueries) re-ran
      // rehydrateFromConfig(config.data) and overwrote the store a SECOND time.
      // That double-overwrite is what made the user's just-typed values appear
      // not to persist and caused Test Connection to hit a stale/wrong URL.
      //
      // The correct post-save behavior:
      //   1. KEEP every form field the user just typed (apiEndpointUrl was
      //      already trimmed into the store above; databaseHost and the rest
      //      are unchanged in the store). Do NOT re-sync them from the backend
      //      view — the user's input is the source of truth immediately after
      //      save, and the backend already persisted exactly these values.
      //   2. The active state used by Test Connection (which calls the backend
      //      with no arg, relying on persisted cfg.apiEndpointUrl) is already
      //      correct because the backend persisted trimmedEndpoint and the
      //      store already holds trimmedEndpoint — no refresh needed.
      //   3. Do NOT reset hydrated=false. Keeping hydrated=true prevents the
      //      hydration effect from re-running when useDataVaultConfig refetches
      //      and clobbering the form a second time. The refetched config.data
      //      is still available for the next mount / explicit re-hydration.
      //   4. Refresh clientApiKey per the rule:
      //      - If the user typed a new plaintext key (the current clientApiKey
      //        differs from the masked placeholder that was shown before save),
      //        clear the field to empty — the plaintext key is now stored
      //        encrypted server-side and must not linger in the form.
      //      - Else if the backend reports hasClientApiKey=true AND the user
      //        did NOT type a new key, set clientApiKey to the masked
      //        placeholder from savedView so the field shows the masked value.
      //      - Else (no key configured and user typed nothing) leave the
      //        field empty.
      if (savedView) {
        const previousMasked = config.data?.clientApiKeyMasked ?? "";
        const userTypedNewKey =
          clientApiKey !== "" && clientApiKey !== previousMasked;
        if (userTypedNewKey) {
          // Plaintext key now persisted encrypted server-side; clear the form
          // so the secret does not linger in the input / Zustand store.
          setClientApiKey("");
        } else if (savedView.hasClientApiKey) {
          // No new key typed but a key exists server-side — show the masked
          // placeholder so the field reflects that a key is configured.
          setClientApiKey(savedView.clientApiKeyMasked || "");
        } else {
          // No key configured and nothing typed — ensure the field is empty.
          setClientApiKey("");
        }
      }
      setSavedMessageVisible(true);
      toast.success(t("dataVault.saved.message"));
      window.setTimeout(() => setSavedMessageVisible(false), 4000);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save configuration",
      );
    }
  }

  const isLoadingConfig = config.isLoading && !config.data;
  const isSaving = saveConfig.isPending;
  const isGenerating = generateKey.isPending;
  const isTesting =
    testConnection.isPending || connectionTestStatus === "testing";

  // Normalize an AWS region identifier to a canonical lowercase-underscore
  // form so the primary region (hyphen form, e.g. "af-south-1") and the
  // backup region (camelCase variant tag, e.g. "afSouth1") can be compared
  // safely. Strips hyphens, lowercases, and inserts underscores before
  // interior capital letters so "afSouth1" → "af_south_1" and
  // "af-south-1" → "af_south_1". Returns "" for falsy input so the equality
  // check below is false when either side is unset.
  function normalizeRegion(region: string | null | undefined): string {
    const raw = (region ?? "").replace(/-/g, "_");
    return raw.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  }

  // True when the selected backup region is the same as the primary region.
  // In that case the Save & Apply button is disabled and an inline warning
  // is shown — a backup must live in a different region to be useful.
  const backupRegionMatchesPrimary =
    !!backupRegion &&
    !!awsRegion &&
    normalizeRegion(backupRegion) === normalizeRegion(awsRegion);

  // Composite connection state for the status card at the top of the form.
  // Derives Connected/Disconnected/Not tested from the existing
  // connectionTestStatus store field. "testing" is treated as Not tested
  // for the status pill since the outcome is not yet known.
  const connectionState: "connected" | "disconnected" | "not_tested" =
    connectionTestStatus === "success"
      ? "connected"
      : connectionTestStatus === "failed"
        ? "disconnected"
        : "not_tested";

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h2
          className="text-foreground font-display text-2xl font-bold tracking-tight"
          data-ocid="data_vault.title"
        >
          {t("dataVault.tab.title")}
        </h2>
        <p className="text-muted-foreground text-sm">
          {t("dataVault.environment.label")} · {t("dataVault.encryption.badge")}
        </p>
      </header>

      {isLoadingConfig ? (
        <div
          className="flex items-center gap-2 rounded-md border border-border bg-card p-4 text-sm text-muted-foreground"
          data-ocid="data_vault.loading_state"
        >
          <Loader2 className="size-4 animate-spin" />
          {t("dataVault.testConnection.testing")}
        </div>
      ) : (
        <Card
          data-ocid="data_vault.card"
          className="bg-card border-border text-card-foreground"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground">
              <ShieldCheck className="size-4 text-primary" />
              {t("dataVault.tab.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Composite status card — connection state, primary region,
             backup region, and AES-256 encryption indicator. Shown at the
             top of the form so the operator gets an at-a-glance read of the
             Data Vault's operational posture before editing any field. */}
            <div
              className="grid grid-cols-1 gap-3 rounded-md border border-border bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-4"
              data-ocid="data_vault.status.card"
            >
              {/* Connection state */}
              <div
                className="space-y-1"
                data-ocid="data_vault.status.connection"
              >
                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                  {t("dataVault.status.connection")}
                </span>
                <div className="flex items-center gap-1.5">
                  {connectionState === "connected" ? (
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  ) : connectionState === "disconnected" ? (
                    <XCircle className="size-4 text-red-600 dark:text-red-400" />
                  ) : (
                    <PlugZap className="text-muted-foreground size-4" />
                  )}
                  <span
                    className="text-foreground text-sm font-medium"
                    data-ocid="data_vault.status.connection.value"
                  >
                    {connectionState === "connected"
                      ? t("dataVault.status.connected")
                      : connectionState === "disconnected"
                        ? t("dataVault.status.disconnected")
                        : t("dataVault.status.notTested")}
                  </span>
                </div>
              </div>

              {/* Primary region */}
              <div
                className="space-y-1"
                data-ocid="data_vault.status.primary_region"
              >
                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                  {t("dataVault.status.primaryRegion")}
                </span>
                <div className="flex items-center gap-1.5">
                  <MapPin className="text-primary size-4 shrink-0" />
                  <span
                    className="text-foreground text-sm font-medium"
                    data-ocid="data_vault.status.primary_region.value"
                  >
                    {awsRegion || t("dataVault.status.none")}
                  </span>
                </div>
              </div>

              {/* Backup region */}
              <div
                className="space-y-1"
                data-ocid="data_vault.status.backup_region"
              >
                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                  {t("dataVault.status.backupRegion")}
                </span>
                <div className="flex items-center gap-1.5">
                  <Globe className="text-muted-foreground size-4 shrink-0" />
                  <span
                    className="text-foreground text-sm font-medium"
                    data-ocid="data_vault.status.backup_region.value"
                  >
                    {backupRegion
                      ? backupRegion.replace(/_/g, "-")
                      : t("dataVault.status.none")}
                  </span>
                </div>
              </div>

              {/* AES-256 encryption indicator */}
              <div
                className="space-y-1"
                data-ocid="data_vault.status.encryption"
              >
                <span className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                  {t("dataVault.status.encryption")}
                </span>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span
                    className="text-foreground text-sm font-medium"
                    data-ocid="data_vault.status.encryption.value"
                  >
                    {t("dataVault.encryption.badge")}
                  </span>
                </div>
              </div>
            </div>

            {/* 1) Environment selector */}
            <div className="space-y-2">
              <Label
                data-ocid="data_vault.environment.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.environment.label")}
              </Label>
              <RadioGroup
                value={environment}
                onValueChange={(v) =>
                  handleEnvironmentChange(v as DataVaultEnvironment)
                }
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                data-ocid="data_vault.environment.radio_group"
              >
                <label
                  htmlFor="data-vault-env-local"
                  className="border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors"
                  data-ocid="data_vault.environment.option.localKenya"
                >
                  <RadioGroupItem
                    id="data-vault-env-local"
                    value="localKenya"
                    data-ocid="data_vault.environment.radio.localKenya"
                  />
                  <span className="text-sm text-foreground">
                    {t("dataVault.environment.localKenya")}
                  </span>
                </label>
                <label
                  htmlFor="data-vault-env-aws"
                  className="border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors"
                  data-ocid="data_vault.environment.option.awsCapeTown"
                >
                  <RadioGroupItem
                    id="data-vault-env-aws"
                    value="awsCapeTown"
                    data-ocid="data_vault.environment.radio.awsCapeTown"
                  />
                  <span className="text-sm text-foreground">
                    {t("dataVault.environment.awsCapeTown")}
                  </span>
                </label>
              </RadioGroup>
            </div>

            {/* 2a) Database Host / Connection Endpoint — the raw RDS/Aurora
             TCP hostname (no http/https scheme enforcement). This is the
             database-level endpoint the Data Vault targets; it is distinct
             from the API Gateway Health URL below, which the Test Connection
             button pings. */}
            <div className="space-y-2">
              <Label
                htmlFor="data-vault-database-host"
                data-ocid="data_vault.database_host.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.databaseHost.label")}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="data-vault-database-host"
                  type="text"
                  value={databaseHost}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const result = sanitizeDatabaseHostDetailed(raw);
                    setDatabaseHost(result.value);
                    // Surface the detailed autocorrect indicator (naming the
                    // removed character categories + count) when the sanitizer
                    // modified the raw input; clear it on the next clean input.
                    if (result.changed) {
                      setHostAutocorrect(result);
                      triggerFlash("host");
                    } else {
                      setHostAutocorrect(null);
                    }
                  }}
                  onBlur={() => {
                    // Defense-in-depth: re-sanitize on blur in case a paste
                    // arrived via a path that bypassed onChange (e.g. some
                    // mobile IME composition events).
                    const result = sanitizeDatabaseHostDetailed(databaseHost);
                    if (result.changed) {
                      setDatabaseHost(result.value);
                      setHostAutocorrect(result);
                      triggerFlash("host");
                    } else {
                      // Value is already clean — clear the hint so it does
                      // not linger after a clean re-edit.
                      setHostAutocorrect(null);
                    }
                  }}
                  placeholder={t("dataVault.databaseHost.placeholder")}
                  data-ocid="data_vault.database_host.input"
                  className={`bg-background border-border text-foreground transition-colors ${
                    hostFlash ? "border-red-500 ring-2 ring-red-200" : ""
                  }`}
                  autoComplete="off"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!databaseHost) return;
                    navigator.clipboard
                      .writeText(databaseHost)
                      .then(() => {
                        setCopiedField("databaseHost");
                        window.setTimeout(() => setCopiedField(""), 2000);
                      })
                      .catch(() => {
                        /* clipboard unavailable — silently ignore */
                      });
                  }}
                  aria-label={t("dataVault.copy.ariaLabel.databaseHost")}
                  data-ocid="data_vault.database_host.copy_button"
                  className="shrink-0 border-red-200 text-red-600 hover:bg-red-50"
                >
                  {copiedField === "databaseHost" ? (
                    <ClipboardCheck className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  <span className="ml-1.5 text-xs">
                    {copiedField === "databaseHost"
                      ? t("dataVault.copy.copied")
                      : t("dataVault.copy.button")}
                  </span>
                </Button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("dataVault.databaseHost.helper")}
              </p>
              <p className="text-xs text-red-600">
                {t("dataVault.databaseHost.hint")}
              </p>
              {hostAutocorrect?.changed &&
                buildAutocorrectDetail(
                  hostAutocorrect,
                  "dataVault.databaseHost.autocorrectHint",
                  "dataVault.databaseHost.autocorrectDetail",
                ) && (
                  <output
                    className="text-xs text-red-700"
                    data-ocid="data_vault.database_host.autocorrect_hint"
                  >
                    {buildAutocorrectDetail(
                      hostAutocorrect,
                      "dataVault.databaseHost.autocorrectHint",
                      "dataVault.databaseHost.autocorrectDetail",
                    )}
                  </output>
                )}
            </div>

            {/* 2b) API Gateway Health URL — the HTTPS-only endpoint the Test
             Connection button targets. This is the public API Gateway in
             front of the database, NOT the raw RDS/Aurora hostname above. */}
            <div className="space-y-2">
              <Label
                htmlFor="data-vault-api-gateway-health-url"
                data-ocid="data_vault.api_gateway_health_url.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.apiGatewayHealthUrl.label")}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="data-vault-api-gateway-health-url"
                  type="text"
                  value={apiEndpointUrl}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const result = sanitizeApiGatewayUrlDetailed(raw);
                    setApiEndpointUrl(result.value);
                    // Surface the detailed autocorrect indicator (naming the
                    // removed character categories + count) when the sanitizer
                    // modified the raw input (stripped invalid chars and/or
                    // enforced the https:// prefix); clear it on the next clean
                    // input.
                    if (result.changed) {
                      setUrlAutocorrect(result);
                      triggerFlash("url");
                    } else {
                      setUrlAutocorrect(null);
                    }
                  }}
                  onBlur={() => {
                    // Defense-in-depth: re-sanitize on blur in case a paste
                    // arrived via a path that bypassed onChange (e.g. some
                    // mobile IME composition events).
                    const result =
                      sanitizeApiGatewayUrlDetailed(apiEndpointUrl);
                    if (result.changed) {
                      setApiEndpointUrl(result.value);
                      setUrlAutocorrect(result);
                      triggerFlash("url");
                    } else {
                      // Value is already clean — clear the hint so it does
                      // not linger after a clean re-edit.
                      setUrlAutocorrect(null);
                    }
                  }}
                  placeholder={t("dataVault.apiGatewayHealthUrl.placeholder")}
                  data-ocid="data_vault.api_gateway_health_url.input"
                  className={`bg-background border-border text-foreground transition-colors ${
                    urlFlash ? "border-red-500 ring-2 ring-red-200" : ""
                  }`}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!apiEndpointUrl) return;
                    navigator.clipboard
                      .writeText(apiEndpointUrl)
                      .then(() => {
                        setCopiedField("apiGateway");
                        window.setTimeout(() => setCopiedField(""), 2000);
                      })
                      .catch(() => {
                        /* clipboard unavailable — silently ignore */
                      });
                  }}
                  aria-label={t("dataVault.copy.ariaLabel.apiGatewayHealthUrl")}
                  data-ocid="data_vault.api_gateway_health_url.copy_button"
                  className="shrink-0 border-red-200 text-red-600 hover:bg-red-50"
                >
                  {copiedField === "apiGateway" ? (
                    <ClipboardCheck className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  <span className="ml-1.5 text-xs">
                    {copiedField === "apiGateway"
                      ? t("dataVault.copy.copied")
                      : t("dataVault.copy.button")}
                  </span>
                </Button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("dataVault.apiGatewayHealthUrl.helper")}
              </p>
              <p className="text-xs text-red-600">
                {t("dataVault.apiGatewayHealthUrl.hint")}
              </p>
              {urlAutocorrect?.changed &&
                buildAutocorrectDetail(
                  urlAutocorrect,
                  "dataVault.apiGatewayHealthUrl.autocorrectHint",
                  "dataVault.apiGatewayHealthUrl.autocorrectDetail",
                ) && (
                  <output
                    className="text-xs text-red-700"
                    data-ocid="data_vault.api_gateway_health_url.autocorrect_hint"
                  >
                    {buildAutocorrectDetail(
                      urlAutocorrect,
                      "dataVault.apiGatewayHealthUrl.autocorrectHint",
                      "dataVault.apiGatewayHealthUrl.autocorrectDetail",
                    )}
                  </output>
                )}
              {urlAutocorrect?.changed && !urlAutocorrectBannerDismissed && (
                <Card
                  className="border-success/30 bg-success/5"
                  data-ocid="data_vault.api_gateway_health_url.autocorrect_banner"
                >
                  <CardContent className="relative flex items-start gap-3 py-4 pr-10">
                    <div className="bg-success/10 text-success flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <CheckCircle2 className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-foreground text-sm font-semibold">
                        {t(
                          "dataVault.apiGatewayHealthUrl.autocorrectBanner.title",
                        )}
                      </p>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {t(
                          "dataVault.apiGatewayHealthUrl.autocorrectBanner.body",
                        )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setUrlAutocorrectBannerDismissed(true)}
                      aria-label={t(
                        "dataVault.apiGatewayHealthUrl.autocorrectBanner.dismiss.ariaLabel",
                      )}
                      data-ocid="data_vault.api_gateway_health_url.autocorrect_banner.dismiss_button"
                      className="absolute right-2 top-2 size-7 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* 2b) Database Name — the logical database name used by the
             Data Vault's RDS/Aurora instance. Optional but recommended so
             the operator can identify which database a config targets. */}
            <div className="space-y-2">
              <Label
                htmlFor="data-vault-db-name"
                data-ocid="data_vault.db_name.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.dbName.label")}
              </Label>
              <Input
                id="data-vault-db-name"
                type="text"
                value={dbName}
                onChange={(e) => setDbName(e.target.value)}
                placeholder={t("dataVault.dbName.placeholder")}
                data-ocid="data_vault.db_name.input"
                className="bg-background border-border text-foreground"
                autoComplete="off"
              />
            </div>

            {/* 3) AWS Region — only when awsCapeTown */}
            {environment === "awsCapeTown" && (
              <div className="space-y-2">
                <Label
                  htmlFor="data-vault-aws-region"
                  data-ocid="data_vault.aws_region.label"
                  className="text-foreground text-sm font-medium"
                >
                  {t("dataVault.awsRegion.label")}
                </Label>
                <Select
                  value={awsRegion || "af-south-1"}
                  onValueChange={setAwsRegion}
                >
                  <SelectTrigger
                    id="data-vault-aws-region"
                    data-ocid="data_vault.aws_region.select"
                    className="bg-background border-border text-foreground"
                  >
                    <SelectValue placeholder="af-south-1" />
                  </SelectTrigger>
                  <SelectContent>
                    {AWS_REGIONS.map((r) => (
                      <SelectItem
                        key={r.value}
                        value={r.value}
                        data-ocid={`data_vault.aws_region.option.${r.value}`}
                      >
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 4) AWS RDS / Aurora Configuration — engine + version */}
            <div
              className="space-y-4 border border-border rounded-md p-4 bg-muted/30"
              data-ocid="data_vault.rds.section"
            >
              <div className="space-y-1">
                <h3
                  className="text-foreground font-display text-sm font-semibold"
                  data-ocid="data_vault.rds.section.title"
                >
                  {t("dataVault.rds.section.title")}
                </h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {t("dataVault.rds.section.description")}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Database Engine */}
                <div className="space-y-2">
                  <Label
                    htmlFor="data-vault-db-engine"
                    data-ocid="data_vault.engine.label"
                    className="text-foreground text-sm font-medium"
                  >
                    {t("dataVault.engine.label")}
                  </Label>
                  <Select
                    value={engine}
                    onValueChange={(v) => setEngine(v as DataVaultEngine)}
                  >
                    <SelectTrigger
                      id="data-vault-db-engine"
                      data-ocid="data_vault.engine.select"
                      className="bg-background border-border text-foreground"
                    >
                      <SelectValue placeholder={t("dataVault.engine.label")} />
                    </SelectTrigger>
                    <SelectContent>
                      {DB_ENGINES.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          data-ocid={`data_vault.engine.option.${opt.value}`}
                        >
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Engine Version */}
                <div className="space-y-2">
                  <Label
                    htmlFor="data-vault-db-engine-version"
                    data-ocid="data_vault.engine_version.label"
                    className="text-foreground text-sm font-medium"
                  >
                    {t("dataVault.engineVersion.label")}
                  </Label>
                  <Select
                    value={engineVersion}
                    onValueChange={setEngineVersion}
                  >
                    <SelectTrigger
                      id="data-vault-db-engine-version"
                      data-ocid="data_vault.engine_version.select"
                      className="bg-background border-border text-foreground"
                    >
                      <SelectValue
                        placeholder={t("dataVault.engineVersion.17x")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {DB_ENGINE_VERSIONS.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          data-ocid={`data_vault.engine_version.option.${opt.value}`}
                        >
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Session Token Expiry — how long an issued session token
                 remains valid before the client must re-authenticate. Placed
                 alongside the engine/version dropdowns since it is another
                 operational knob for the Data Vault. */}
                <div className="space-y-2">
                  <Label
                    htmlFor="data-vault-session-token-expiry"
                    data-ocid="data_vault.session_token_expiry.label"
                    className="text-foreground text-sm font-medium"
                  >
                    {t("dataVault.sessionTokenExpiry.label")}
                  </Label>
                  <Select
                    value={sessionTokenExpiry}
                    onValueChange={(v) =>
                      setSessionTokenExpiry(v as SessionTokenExpiry)
                    }
                  >
                    <SelectTrigger
                      id="data-vault-session-token-expiry"
                      data-ocid="data_vault.session_token_expiry.select"
                      className="bg-background border-border text-foreground"
                    >
                      <SelectValue
                        placeholder={t(
                          "dataVault.sessionTokenExpiry.twenty_four_hours",
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {SESSION_TOKEN_EXPIRY_OPTIONS.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          data-ocid={`data_vault.session_token_expiry.option.${opt.value}`}
                        >
                          {t(opt.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* 5) Database Encryption Standard — static badge */}
            <div className="space-y-2">
              <Label
                data-ocid="data_vault.encryption.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.encryption.badge")}
              </Label>
              <div>
                <Badge
                  variant="secondary"
                  data-ocid="data_vault.encryption.badge"
                  className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <ShieldCheck className="size-3" />
                  {t("dataVault.encryption.badge")}
                </Badge>
              </div>
            </div>

            {/* 5b) Data Residency Compliance — a Switch toggles whether a
             compliance regime is enforced. When on, the operator picks
             between ODPC (Kenya) and POPIA (South Africa). When off,
             dataResidency is null and no regime is enforced. */}
            <div
              className="space-y-3 border border-border rounded-md p-4 bg-muted/30"
              data-ocid="data_vault.data_residency.section"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="data-vault-data-residency-switch"
                    data-ocid="data_vault.data_residency.label"
                    className="text-foreground text-sm font-medium"
                  >
                    {t("dataVault.dataResidency.label")}
                  </Label>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {t("dataVault.dataResidency.description")}
                  </p>
                </div>
                <Switch
                  id="data-vault-data-residency-switch"
                  checked={dataResidency !== null}
                  onCheckedChange={(checked) => {
                    // Turning the switch on defaults to the first regime
                    // (ODPC); turning it off clears the regime entirely.
                    setDataResidency(checked ? "odpc" : null);
                  }}
                  data-ocid="data_vault.data_residency.switch"
                  aria-label={t("dataVault.dataResidency.label")}
                />
              </div>

              {dataResidency !== null && (
                <RadioGroup
                  value={dataResidency}
                  onValueChange={(v) =>
                    setDataResidency(v as DataResidencyRegime)
                  }
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  data-ocid="data_vault.data_residency.radio_group"
                >
                  {DATA_RESIDENCY_OPTIONS.map((opt) => {
                    const optionId = `data-vault-data-residency-${opt.value}`;
                    return (
                      <label
                        key={opt.value}
                        htmlFor={optionId}
                        className="border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors"
                        data-ocid={`data_vault.data_residency.option.${opt.value}`}
                      >
                        <RadioGroupItem
                          id={optionId}
                          value={opt.value}
                          data-ocid={`data_vault.data_residency.radio.${opt.value}`}
                        />
                        <span className="text-sm text-foreground">
                          {t(opt.labelKey)}
                        </span>
                      </label>
                    );
                  })}
                </RadioGroup>
              )}
            </div>

            {/* 5) Client API Authorization Key */}
            <div className="space-y-2">
              <Label
                htmlFor="data-vault-client-key"
                data-ocid="data_vault.client_key.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.clientKey.label")}
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Input
                    id="data-vault-client-key"
                    type={clientKeyVisible ? "text" : "password"}
                    value={clientApiKey}
                    onChange={(e) => setClientApiKey(e.target.value)}
                    placeholder={t("dataVault.clientKey.placeholder")}
                    data-ocid="data_vault.client_key.input"
                    className="bg-background border-border text-foreground font-mono pr-10"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setClientKeyVisible((v) => !v)}
                    data-ocid="data_vault.client_key.reveal_toggle"
                    aria-label={
                      clientKeyVisible
                        ? t("dataVault.clientKey.hide")
                        : t("dataVault.clientKey.reveal")
                    }
                    aria-pressed={clientKeyVisible}
                    className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-10 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {clientKeyVisible ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateKey}
                  disabled={isGenerating}
                  data-ocid="data_vault.client_key.generate_button"
                  className="border-border text-foreground hover:bg-accent hover:text-accent-foreground shrink-0"
                >
                  {isGenerating ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <KeyRound className="mr-2 size-4" />
                  )}
                  {t("dataVault.generateKey.button")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!clientApiKey || !clientKeyVisible) return;
                    navigator.clipboard
                      .writeText(clientApiKey)
                      .then(() => {
                        setCopiedField("clientApiKey");
                        window.setTimeout(() => setCopiedField(""), 2000);
                      })
                      .catch(() => {
                        /* clipboard unavailable — silently ignore */
                      });
                  }}
                  disabled={!clientApiKey || !clientKeyVisible}
                  aria-label={t("dataVault.copy.ariaLabel.clientApiKey")}
                  data-ocid="data_vault.client_key.copy_button"
                  className="shrink-0 border-red-200 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copiedField === "clientApiKey" ? (
                    <ClipboardCheck className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  <span className="ml-1.5 text-xs">
                    {copiedField === "clientApiKey"
                      ? t("dataVault.copy.copied")
                      : t("dataVault.copy.button")}
                  </span>
                </Button>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("dataVault.clientKey.helper")}
              </p>
              <p className="text-xs text-red-600">
                {t("dataVault.clientKey.hint")}
              </p>
            </div>

            {/* 6) Test API Gateway Connection */}
            <div className="space-y-2">
              <Label
                data-ocid="data_vault.test_connection.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.testConnection.button")}
              </Label>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={isTesting}
                  data-ocid="data_vault.test_connection.button"
                  className="border-border text-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  {isTesting ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <PlugZap className="mr-2 size-4" />
                  )}
                  {isTesting
                    ? t("dataVault.testConnection.testing")
                    : t("dataVault.testConnection.button")}
                </Button>
                {connectionTestStatus === "success" &&
                  !(
                    connectionDiagnosis &&
                    connectionDiagnosis.statusCode >= 200 &&
                    connectionDiagnosis.statusCode < 300 &&
                    !connectionDiagnosis.message.trim()
                  ) && (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      data-ocid="data_vault.test_connection.success"
                    >
                      <CheckCircle2 className="size-3.5" />
                      {t("dataVault.testConnection.success")}
                    </span>
                  )}
                {(connectionTestStatus === "failed" ||
                  (connectionTestStatus === "success" &&
                    connectionDiagnosis &&
                    connectionDiagnosis.statusCode >= 200 &&
                    connectionDiagnosis.statusCode < 300 &&
                    !connectionDiagnosis.message.trim())) &&
                  connectionDiagnosis && (
                    <div
                      className="w-full rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-200"
                      data-ocid="data_vault.test_connection.diagnosis"
                    >
                      <div className="mb-2 flex items-center gap-1.5 font-medium">
                        <XCircle className="size-3.5" />
                        {t("dataVault.testConnection.failed")}
                      </div>
                      <dl className="space-y-1.5">
                        <div className="flex gap-2">
                          <dt className="font-medium shrink-0">
                            {t(
                              "dataVault.testConnection.diagnosis.statusCodeLabel",
                            )}
                          </dt>
                          <dd className="font-mono">
                            {connectionDiagnosis.statusCode === 0 &&
                            !connectionDiagnosis.message
                              .toLowerCase()
                              .includes("timeout") &&
                            !connectionDiagnosis.message
                              .toLowerCase()
                              .includes("no x-app-client-key") &&
                            !connectionDiagnosis.message
                              .toLowerCase()
                              .includes("auth invalid")
                              ? "N/A"
                              : connectionDiagnosis.statusCode}
                          </dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="font-medium shrink-0">
                            {t("dataVault.testConnection.diagnosis.bodyLabel")}
                          </dt>
                          <dd className="min-w-0 break-words">
                            {connectionDiagnosis.message
                              ? connectionDiagnosis.message.slice(0, 200)
                              : "—"}
                          </dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="font-medium shrink-0">
                            {t(
                              "dataVault.testConnection.diagnosis.diagnosisLabel",
                            )}
                          </dt>
                          <dd>
                            {(() => {
                              const msg =
                                connectionDiagnosis.message.toLowerCase();
                              const code = connectionDiagnosis.statusCode;
                              // (1) auth-key-missing message -> auth
                              if (
                                msg.includes("no x-app-client-key") ||
                                msg.includes("auth invalid")
                              ) {
                                return t(
                                  "dataVault.testConnection.diagnosis.auth",
                                );
                              }
                              // (2) timeout keyword -> timeout (before non200)
                              if (msg.includes("timeout")) {
                                return t(
                                  "dataVault.testConnection.diagnosis.timeout",
                                );
                              }
                              // (3) statusCode 0 (no timeout, no auth-key) -> dns
                              if (code === 0) {
                                return t(
                                  "dataVault.testConnection.diagnosis.dns",
                                );
                              }
                              // (4) 401/403 -> auth
                              if (code === 401 || code === 403) {
                                return t(
                                  "dataVault.testConnection.diagnosis.auth",
                                );
                              }
                              // (5) other non-200 -> non200
                              if (code !== 200) {
                                return t(
                                  "dataVault.testConnection.diagnosis.non200",
                                );
                              }
                              // (6) empty body on 2xx success -> emptyBody
                              if (!connectionDiagnosis.message.trim()) {
                                return t(
                                  "dataVault.testConnection.diagnosis.emptyBody",
                                );
                              }
                              // (7) else -> generic
                              return t(
                                "dataVault.testConnection.diagnosis.generic",
                              );
                            })()}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
              </div>
              {/* Non-blocking inline SSL upgrade notice. Shown only when the
               backend validateQuerySslMode reports that sslmode was
               auto-corrected to `require`. NEVER an error toast — SSL
               validation never blocks the test/save flow. */}
              {sslWarning && (
                <output
                  className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200"
                  data-ocid="data_vault.sslmode.warning"
                >
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>{sslWarning}</span>
                </output>
              )}
            </div>

            {/* Connection Architecture & Platform Constraints — a non-editable
             info card describing how the Data Vault reaches the database and
             the platform constraints that shape the connection model. Shown
             below the form fields and above the action buttons so operators
             read it before saving. */}
            <div
              className="rounded-md border border-border bg-muted/30 p-4 text-sm text-muted-foreground"
              data-ocid="data_vault.architecture.card"
            >
              <div className="flex items-center gap-2 text-foreground">
                <Info className="size-4 shrink-0" />
                <h4 className="text-sm font-medium">
                  {t("dataVault.architectureCard.title")}
                </h4>
              </div>
              <ul className="mt-3 space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>{t("dataVault.architectureCard.httpsOnly")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>{t("dataVault.architectureCard.getPostOnly")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>{t("dataVault.architectureCard.headersStripped")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>
                    {t("dataVault.architectureCard.databaseHostNote")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>{t("dataVault.architectureCard.apiGatewayNote")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  <span>
                    {t("dataVault.architectureCard.dataResidencyNote")}
                  </span>
                </li>
              </ul>
            </div>

            {/* 7) Backup Region — the AWS region used for the Data Vault's
             backup deployment. Must differ from the primary region; when
             it matches, an inline warning is shown and the Save & Apply
             button is disabled. Values use the underscore form required by
             the `AwsRegion` type. */}
            <div className="space-y-2">
              <Label
                htmlFor="data-vault-backup-region"
                data-ocid="data_vault.backup_region.label"
                className="text-foreground text-sm font-medium"
              >
                {t("dataVault.backupRegion.label")}
              </Label>
              <Select
                value={backupRegion ?? ""}
                onValueChange={(v) => setBackupRegion(v as AwsRegion)}
              >
                <SelectTrigger
                  id="data-vault-backup-region"
                  data-ocid="data_vault.backup_region.select"
                  className="bg-background border-border text-foreground"
                >
                  <SelectValue
                    placeholder={t("dataVault.backupRegion.placeholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {BACKUP_REGIONS.map((r) => (
                    <SelectItem
                      key={r.value}
                      value={r.value}
                      data-ocid={`data_vault.backup_region.option.${r.value}`}
                    >
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {backupRegionMatchesPrimary && (
                <output
                  className="flex items-start gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-800 dark:border-red-700/60 dark:bg-red-950/30 dark:text-red-200"
                  data-ocid="data_vault.backup_region.warning"
                >
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>{t("dataVault.backupRegion.warning")}</span>
                </output>
              )}
            </div>

            {/* Save button + saved confirmation */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <Button
                type="button"
                onClick={handleSave}
                disabled={isSaving || backupRegionMatchesPrimary}
                data-ocid="data_vault.save_button"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-2 size-4" />
                )}
                {t("dataVault.save.button")}
              </Button>
              {savedMessageVisible && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  data-ocid="data_vault.saved_message"
                >
                  <CheckCircle2 className="size-3.5" />
                  {t("dataVault.saved.message")}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
}

export default DeveloperSuitePage;
