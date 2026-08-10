import { H as createLucideIcon, u as useT, r as reactExports, $ as useCreateFeatureDraft, a0 as useDeleteFeatureDraft, a1 as useListFeatureDrafts, j as jsxRuntimeExports, a2 as Sparkles, a3 as FileText, L as LoaderCircle, a4 as Copy, T as Trash2, i as ue, c as useBackend, a as useQueryClient, d as useQuery, C as Card, n as CardHeader, o as CardTitle, a5 as RefreshCw, g as CardContent, f as Button, A as CircleCheck, a6 as CircleAlert, a7 as useCreateDeveloperNote, a8 as useDeleteDeveloperNote, a9 as useListDeveloperNotes, aa as NoteCategory, ab as Sheet, ac as SheetContent, ad as SheetHeader, ae as SheetTitle, af as SheetDescription, I as Input, ag as Select, ah as SelectTrigger, ai as SelectValue, aj as SelectContent, z as Plug, ak as SelectItem, x as Textarea, al as Send, s as Badge, am as Link, an as React, ao as cn, ap as create, aq as persist, ar as CANONICAL_API_ENDPOINT_URL, as as isMalformedApiGatewayUrl, at as sanitizeDatabaseHost, au as sanitizeApiGatewayUrl, av as Lightbulb, aw as MemberHomePage, ax as LayoutDashboard, ay as ProviderHospitalPage, az as Building2, aA as ProviderDoctorPage, aB as Stethoscope, aC as ProviderAmbulancePage, aD as Ambulance, aE as TriagePage, aF as HeartPulse, aG as CrowdfundingPage, aH as Coins, M as Tabs, N as TabsList, O as TabsTrigger, Q as TabsContent, aI as X, aJ as useIsAiConfigured, F as CircleX, aK as useDataVaultConfig, aL as useSetDataVaultConfig, aM as useGenerateClientApiKey, aN as useTestApiGatewayConnection, aO as useValidateQuerySslMode, aP as sanitizeDatabaseHostDetailed, t as ShieldCheck, aQ as PlugZap, aR as MapPin, aS as Globe, v as Label, aT as RadioGroup, aU as RadioGroupItem, aV as ClipboardCheck, aW as sanitizeApiGatewayUrlDetailed, aX as Switch, E as EyeOff, y as Eye, K as KeyRound, p as TriangleAlert, aY as Info } from "./index-DYgF3ZOO.js";
import { c as compileFeatureRequestToPrompt, a as copyToClipboard, b as compileNoteToPrompt } from "./caffeine-prompt-BcQ15Cr3.js";
import { W as Wrench } from "./wrench-CUAA_1Zj.js";
import { C as ClipboardCopy } from "./clipboard-copy-DZTsDyB-.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$6 = [
  ["path", { d: "m8 2 1.88 1.88", key: "fmnt4t" }],
  ["path", { d: "M14.12 3.88 16 2", key: "qol33r" }],
  ["path", { d: "M9 7.13v-1a3.003 3.003 0 1 1 6 0v1", key: "d7y7pr" }],
  [
    "path",
    {
      d: "M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6",
      key: "xs1cw7"
    }
  ],
  ["path", { d: "M12 20v-9", key: "1qisl0" }],
  ["path", { d: "M6.53 9C4.6 8.8 3 7.1 3 5", key: "32zzws" }],
  ["path", { d: "M6 13H2", key: "82j7cp" }],
  ["path", { d: "M3 21c0-2.1 1.7-3.9 3.8-4", key: "4p0ekp" }],
  ["path", { d: "M20.97 5c0 2.1-1.6 3.8-3.5 4", key: "18gb23" }],
  ["path", { d: "M22 13h-4", key: "1jl80f" }],
  ["path", { d: "M17.2 17c2.1.1 3.8 1.9 3.8 4", key: "k3fwyw" }]
];
const Bug = createLucideIcon("bug", __iconNode$6);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$5 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M12 3v18", key: "108xh3" }]
];
const Columns2 = createLucideIcon("columns-2", __iconNode$5);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$4 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M9 3v18", key: "fh3hqa" }],
  ["path", { d: "M15 3v18", key: "14nvp0" }]
];
const Columns3 = createLucideIcon("columns-3", __iconNode$4);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$3 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M7.5 3v18", key: "w0wo6v" }],
  ["path", { d: "M12 3v18", key: "108xh3" }],
  ["path", { d: "M16.5 3v18", key: "10tjh1" }]
];
const Columns4 = createLucideIcon("columns-4", __iconNode$3);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$2 = [
  ["circle", { cx: "9", cy: "12", r: "1", key: "1vctgf" }],
  ["circle", { cx: "9", cy: "5", r: "1", key: "hp0tcf" }],
  ["circle", { cx: "9", cy: "19", r: "1", key: "fkjjf6" }],
  ["circle", { cx: "15", cy: "12", r: "1", key: "1tmaij" }],
  ["circle", { cx: "15", cy: "5", r: "1", key: "19l28e" }],
  ["circle", { cx: "15", cy: "19", r: "1", key: "f4zoj3" }]
];
const GripVertical = createLucideIcon("grip-vertical", __iconNode$2);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["path", { d: "M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4", key: "re6nr2" }],
  ["path", { d: "M2 6h4", key: "aawbzj" }],
  ["path", { d: "M2 10h4", key: "l0bgd4" }],
  ["path", { d: "M2 14h4", key: "1gsvsf" }],
  ["path", { d: "M2 18h4", key: "1bu2t1" }],
  [
    "path",
    {
      d: "M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z",
      key: "pqwjuv"
    }
  ]
];
const NotebookPen = createLucideIcon("notebook-pen", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["rect", { width: "8", height: "8", x: "3", y: "3", rx: "2", key: "by2w9f" }],
  ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4", key: "xkn7yn" }],
  ["rect", { width: "8", height: "8", x: "13", y: "13", rx: "2", key: "1cgmvn" }]
];
const Workflow = createLucideIcon("workflow", __iconNode);
function AddFeaturePanel() {
  const t = useT();
  const [freeText, setFreeText] = reactExports.useState("");
  const compiledPreview = reactExports.useMemo(
    () => freeText.trim() ? compileFeatureRequestToPrompt(freeText) : "",
    [freeText]
  );
  const createDraft = useCreateFeatureDraft();
  const deleteDraft = useDeleteFeatureDraft();
  const { data: drafts = [], isLoading: draftsLoading } = useListFeatureDrafts();
  const canSubmit = freeText.trim().length > 0 && !createDraft.isPending;
  async function handleCompileAndCopy() {
    const text = freeText.trim();
    if (!text) return;
    const compiled = compileFeatureRequestToPrompt(text);
    const title = text.slice(0, 50).trim() || "Untitled feature request";
    try {
      await copyToClipboard(compiled);
    } catch {
      ue.error("Could not copy prompt to clipboard");
      return;
    }
    try {
      await createDraft.mutateAsync({ title, compiledPrompt: compiled });
      ue.success("Prompt copied to clipboard");
      setFreeText("");
    } catch (err) {
      ue.error("Copied, but draft could not be saved", {
        description: err instanceof Error ? err.message : void 0
      });
    }
  }
  async function handleRecopy(compiledPrompt) {
    try {
      await copyToClipboard(compiledPrompt);
      ue.success("Prompt copied to clipboard");
    } catch {
      ue.error("Could not copy prompt to clipboard");
    }
  }
  async function handleDelete(draftId) {
    try {
      await deleteDraft.mutateAsync(draftId);
      ue.success("Draft deleted");
    } catch (err) {
      ue.error("Could not delete draft", {
        description: err instanceof Error ? err.message : void 0
      });
    }
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "developer.add_feature.panel",
      className: "bg-dev-pane text-dev-pane-foreground border border-dev-pane-border rounded-xl overflow-hidden shadow-sm",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "header",
          {
            "data-ocid": "developer.add_feature.header",
            className: "bg-dev-pane-header text-dev-pane-header-foreground px-5 py-4 border-b border-dev-pane-border flex items-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-semibold tracking-tight", children: t("developer.addFeature.title") })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-5 space-y-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "label",
              {
                htmlFor: "add-feature-textarea",
                className: "text-sm font-medium text-foreground",
                children: t("developer.addFeature.title")
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "textarea",
              {
                id: "add-feature-textarea",
                "data-ocid": "developer.add_feature.textarea",
                value: freeText,
                onChange: (e) => setFreeText(e.target.value),
                placeholder: "Describe the feature you want Caffeine to build...",
                rows: 6,
                className: "w-full min-h-[140px] resize-y rounded-lg border border-input bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring transition-smooth"
              }
            )
          ] }),
          compiledPreview ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("developer.addFeature.compile") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "pre",
              {
                "data-ocid": "developer.add_feature.preview",
                className: "bg-dev-prompt border border-dev-prompt rounded-lg p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-auto shadow-dev-prompt",
                children: compiledPreview
              }
            )
          ] }) : null,
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-ocid": "developer.add_feature.copy_button",
                onClick: handleCompileAndCopy,
                disabled: !canSubmit,
                className: "inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-crimson transition-smooth hover:bg-primary/90 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none",
                children: [
                  createDraft.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-4 w-4", "aria-hidden": "true" }),
                  t("developer.addFeature.copy")
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: "Copies the compiled prompt to your clipboard. You stay in control of sending it to Caffeine." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 pt-2 border-t border-dev-pane-border", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "h3",
              {
                "data-ocid": "developer.add_feature.drafts.heading",
                className: "text-sm font-semibold text-foreground flex items-center gap-2",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-4 w-4 text-primary", "aria-hidden": "true" }),
                  t("developer.addFeature.drafts")
                ]
              }
            ),
            draftsLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "developer.add_feature.drafts.loading_state",
                className: "flex items-center gap-2 text-sm text-muted-foreground py-3",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": "true" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Loading drafts…" })
                ]
              }
            ) : drafts.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                "data-ocid": "developer.add_feature.drafts.empty_state",
                className: "rounded-lg border border-dashed border-dev-pane-border bg-dev-workspace/40 px-4 py-6 text-center",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "No saved drafts yet. Compile a prompt to save your first draft." })
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
              "ul",
              {
                "data-ocid": "developer.add_feature.drafts.list",
                className: "space-y-2",
                children: drafts.map((draft, index) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "li",
                  {
                    "data-ocid": `developer.add_feature.drafts.item.${index}`,
                    className: "rounded-lg border border-dev-pane-border bg-background px-4 py-3 flex items-start gap-3",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "p",
                          {
                            "data-ocid": `developer.add_feature.drafts.title.${index}`,
                            className: "text-sm font-medium text-foreground truncate",
                            children: draft.title
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "p",
                          {
                            "data-ocid": `developer.add_feature.drafts.prompt.${index}`,
                            className: "mt-1 text-xs text-muted-foreground font-mono line-clamp-2 break-words",
                            children: draft.compiledPrompt
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            type: "button",
                            "data-ocid": `developer.add_feature.drafts.recopy_button.${index}`,
                            onClick: () => handleRecopy(draft.compiledPrompt),
                            "aria-label": "Copy draft prompt to clipboard",
                            className: "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-primary hover:bg-dev-pane-active-soft transition-smooth focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-4 w-4", "aria-hidden": "true" })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            type: "button",
                            "data-ocid": `developer.add_feature.drafts.delete_button.${index}`,
                            onClick: () => handleDelete(draft.id),
                            disabled: deleteDraft.isPending,
                            "aria-label": "Delete draft",
                            className: "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-smooth focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive disabled:opacity-50 disabled:cursor-not-allowed",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4", "aria-hidden": "true" })
                          }
                        )
                      ] })
                    ]
                  },
                  draft.id
                ))
              }
            )
          ] })
        ] })
      ]
    }
  );
}
const CACHE_TTL_MS = 24 * 60 * 60 * 1e3;
const CACHE_KEYS = {
  icd11: "phelp-cache-icd11",
  shaTariffs: "phelp-cache-sha-tariffs",
  kmhfl: "phelp-cache-kmhfl"
};
function getCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || typeof parsed.fetchedAt !== "number" || typeof parsed.version !== "number" || !Array.isArray(parsed.entries)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
function setCache(key, entries, version) {
  try {
    const entry = {
      version,
      fetchedAt: Date.now(),
      entries
    };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
  }
}
function isStale(entry) {
  if (entry === null || entry === void 0) return true;
  if (typeof entry.fetchedAt !== "number") return true;
  return Date.now() - entry.fetchedAt > CACHE_TTL_MS;
}
function getIcd11Cache() {
  return getCache(CACHE_KEYS.icd11);
}
function setIcd11Cache(entries, version) {
  setCache(CACHE_KEYS.icd11, entries, version);
}
function getShaTariffCache() {
  return getCache(CACHE_KEYS.shaTariffs);
}
function setShaTariffCache(entries, version) {
  setCache(CACHE_KEYS.shaTariffs, entries, version);
}
function getKmhflCache() {
  return getCache(CACHE_KEYS.kmhfl);
}
function setKmhflCache(entries, version) {
  setCache(CACHE_KEYS.kmhfl, entries, version);
}
const STALE_TIME_24H = 24 * 60 * 60 * 1e3;
const CACHE_VERSION = 1;
function useIcd11Cache() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["dataset-cache", "icd11"],
    queryFn: async () => {
      const cached2 = getIcd11Cache();
      if ((cached2 == null ? void 0 : cached2.entries) && !isStale(cached2)) {
        return cached2.entries;
      }
      const result = await actor.searchIcd11("");
      const entries = Array.isArray(result) ? result : [];
      setIcd11Cache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached2 = getIcd11Cache();
      return (cached2 == null ? void 0 : cached2.entries) ? cached2.entries : void 0;
    }
  });
  const cached = getIcd11Cache();
  const isStaleFlag = isStale(cached);
  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "icd11"] });
    }
  };
}
function useShaTariffCache() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["dataset-cache", "sha-tariffs"],
    queryFn: async () => {
      const cached2 = getShaTariffCache();
      if ((cached2 == null ? void 0 : cached2.entries) && !isStale(cached2)) {
        return cached2.entries;
      }
      const result = await actor.listInterventionCodes();
      const entries = Array.isArray(result) ? result : [];
      setShaTariffCache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached2 = getShaTariffCache();
      return (cached2 == null ? void 0 : cached2.entries) ? cached2.entries : void 0;
    }
  });
  const cached = getShaTariffCache();
  const isStaleFlag = isStale(cached);
  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({
        queryKey: ["dataset-cache", "sha-tariffs"]
      });
    }
  };
}
function useKmhflCache() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["dataset-cache", "kmhfl"],
    queryFn: async () => {
      const cached2 = getKmhflCache();
      if ((cached2 == null ? void 0 : cached2.entries) && !isStale(cached2)) {
        return cached2.entries;
      }
      const result = await actor.listMyFacilities();
      const entries = Array.isArray(result) ? result : [];
      setKmhflCache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached2 = getKmhflCache();
      return (cached2 == null ? void 0 : cached2.entries) ? cached2.entries : void 0;
    }
  });
  const cached = getKmhflCache();
  const isStaleFlag = isStale(cached);
  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "kmhfl"] });
    }
  };
}
function useRefreshAllCaches() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "icd11"] }),
      queryClient.invalidateQueries({
        queryKey: ["dataset-cache", "sha-tariffs"]
      }),
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "kmhfl"] })
    ]);
  };
}
function getStatus(isStale2, data) {
  if (!data || data.length === 0) return "empty";
  return isStale2 ? "stale" : "fresh";
}
function StatusRow({ label, data, isStale: isStale2, marker }) {
  const status = getStatus(isStale2, data);
  const count = data && data.length > 0 ? data.length : 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": marker,
      className: "flex items-center justify-between gap-3 rounded-md border border-border bg-background/40 px-3 py-2.5",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-card-foreground", children: label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: count > 0 ? `${count} entries` : "No entries cached" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          status === "fresh" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5" }),
            "Fresh"
          ] }),
          status === "stale" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "h-3.5 w-3.5" }),
            "Stale"
          ] }),
          status === "empty" && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "h-3.5 w-3.5" }),
            "Empty"
          ] })
        ] })
      ]
    }
  );
}
function CacheSettingsTab() {
  const t = useT();
  const icd11 = useIcd11Cache();
  const sha = useShaTariffCache();
  const kmhfl = useKmhflCache();
  const refreshAll = useRefreshAllCaches();
  const [isRefreshing, setIsRefreshing] = reactExports.useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshAll();
      ue.success(t("admin.cacheRefreshed"));
    } catch (err) {
      ue.error(
        err instanceof Error ? err.message : "Failed to refresh caches"
      );
    } finally {
      setIsRefreshing(false);
    }
  };
  const refreshLabel = t("admin.refreshCache");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Card,
    {
      "data-ocid": "admin.cache.tab",
      className: "bg-card border-border text-card-foreground",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-card-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-4 w-4 text-primary" }),
          refreshLabel
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            StatusRow,
            {
              label: "ICD-11 Codes",
              data: icd11.data,
              isStale: icd11.isStale,
              marker: "admin.cache.status.icd11"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            StatusRow,
            {
              label: "SHA Tariffs",
              data: sha.data,
              isStale: sha.isStale,
              marker: "admin.cache.status.sha"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            StatusRow,
            {
              label: "KMHFL Facilities",
              data: kmhfl.data,
              isStale: kmhfl.isStale,
              marker: "admin.cache.status.kmhfl"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              "data-ocid": "admin.cache.refresh_button",
              onClick: handleRefresh,
              disabled: isRefreshing,
              className: "w-full sm:w-auto",
              children: isRefreshing ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 h-4 w-4 animate-spin" }),
                "Refreshing..."
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "mr-2 h-4 w-4" }),
                refreshLabel
              ] })
            }
          ) })
        ] })
      ]
    }
  );
}
const AFFECTED_VIEWS = [
  "member",
  "hospital",
  "doctor",
  "ambulance",
  "healthAgent",
  "crowdfund"
];
const CATEGORY_OPTIONS = [
  {
    value: NoteCategory.bug,
    labelKey: "developer.drawer.category.bug",
    Icon: Bug
  },
  {
    value: NoteCategory.flowCorrection,
    labelKey: "developer.drawer.category.flow",
    Icon: Workflow
  },
  {
    value: NoteCategory.enhancement,
    labelKey: "developer.drawer.category.enhancement",
    Icon: Wrench
  },
  {
    value: NoteCategory.integration,
    labelKey: "developer.drawer.category.integration",
    Icon: Plug
  }
];
const EMPTY_FORM = {
  title: "",
  category: NoteCategory.bug,
  affectedView: "",
  description: ""
};
function categoryBadgeClass(category) {
  switch (category) {
    case NoteCategory.bug:
      return "bg-destructive/10 text-destructive border-destructive/30";
    case NoteCategory.flowCorrection:
      return "bg-warning/15 text-warning border-warning/30";
    case NoteCategory.enhancement:
      return "bg-primary/10 text-primary border-primary/30";
    case NoteCategory.integration:
      return "bg-info/15 text-info border-info/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
function categoryLabelKey(category) {
  switch (category) {
    case NoteCategory.bug:
      return "developer.drawer.category.bug";
    case NoteCategory.flowCorrection:
      return "developer.drawer.category.flow";
    case NoteCategory.enhancement:
      return "developer.drawer.category.enhancement";
    case NoteCategory.integration:
      return "developer.drawer.category.integration";
  }
}
function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
function formatTimestamp(createdAt) {
  const ms = Number(createdAt);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return new Date(ms).toLocaleString();
}
function DeveloperDrawer({
  open,
  onOpenChange
}) {
  const t = useT();
  const createNote = useCreateDeveloperNote();
  const deleteNote = useDeleteDeveloperNote();
  const notesQuery = useListDeveloperNotes();
  const [form, setForm] = reactExports.useState({ ...EMPTY_FORM });
  reactExports.useEffect(() => {
    if (!open) {
      setForm({ ...EMPTY_FORM });
    }
  }, [open]);
  const notes = reactExports.useMemo(
    () => notesQuery.data ?? [],
    [notesQuery.data]
  );
  const compiledPrompt = reactExports.useMemo(() => {
    const input = {
      title: form.title.trim(),
      category: form.category,
      affectedView: form.affectedView.trim(),
      description: form.description.trim()
    };
    return compileNoteToPrompt(input);
  }, [form]);
  const canPush = form.title.trim().length > 0 && form.affectedView.trim().length > 0 && form.description.trim().length > 0 && !createNote.isPending;
  async function handlePushToCaffeine() {
    if (!canPush) return;
    const prompt = compiledPrompt;
    try {
      await copyToClipboard(prompt);
      await createNote.mutateAsync({
        title: form.title.trim(),
        category: form.category,
        affectedView: form.affectedView.trim(),
        description: form.description.trim(),
        compiledPrompt: prompt
      });
      ue.success("Prompt copied to clipboard");
      setForm({ ...EMPTY_FORM });
    } catch (err) {
      ue.error("Could not save note", {
        description: err instanceof Error ? err.message : "Unexpected error while saving."
      });
    }
  }
  async function handleRecopy(note) {
    try {
      await copyToClipboard(note.compiledPrompt);
      ue.success("Prompt copied to clipboard");
    } catch {
      ue.error("Could not copy prompt to clipboard");
    }
  }
  async function handleDelete(note) {
    try {
      await deleteNote.mutateAsync(note.id);
      ue.success("Note deleted");
    } catch (err) {
      ue.error("Could not delete note", {
        description: err instanceof Error ? err.message : "Unexpected error while deleting."
      });
    }
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Sheet, { open, onOpenChange, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    SheetContent,
    {
      side: "right",
      className: "bg-dev-pane border-dev-pane flex w-full flex-col gap-0 p-0 sm:max-w-md md:max-w-lg",
      "data-ocid": "developer.drawer.sheet",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(SheetHeader, { className: "bg-dev-pane-header border-dev-pane border-b px-5 py-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(SheetTitle, { className: "text-dev-pane-active flex items-center gap-2 text-base font-semibold", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "size-4" }),
            t("developer.drawer.title")
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(SheetDescription, { className: "text-muted-foreground text-xs", children: "Draft a note, preview the compiled Caffeine prompt, and push it to your clipboard." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col overflow-y-auto", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "section",
            {
              className: "flex flex-col gap-4 px-5 py-5",
              "data-ocid": "developer.drawer.form",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "label",
                    {
                      htmlFor: "dev-note-title",
                      className: "text-foreground text-sm font-medium",
                      children: "Title"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Input,
                    {
                      id: "dev-note-title",
                      value: form.title,
                      onChange: (e) => setForm((f) => ({ ...f, title: e.target.value })),
                      placeholder: "e.g. Member dashboard eligibility badge misaligned",
                      "data-ocid": "developer.drawer.title_input"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "label",
                    {
                      htmlFor: "dev-note-category",
                      className: "text-foreground text-sm font-medium",
                      children: "Category"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    Select,
                    {
                      value: form.category,
                      onValueChange: (v) => setForm((f) => ({ ...f, category: v })),
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          SelectTrigger,
                          {
                            id: "dev-note-category",
                            "data-ocid": "developer.drawer.category_select",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {})
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: CATEGORY_OPTIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                          SelectItem,
                          {
                            value: opt.value,
                            "data-ocid": `developer.drawer.category.item.${opt.value}`,
                            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-2", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(opt.Icon, { className: "size-4" }),
                              t(opt.labelKey)
                            ] })
                          },
                          opt.value
                        )) })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "label",
                    {
                      htmlFor: "dev-note-view",
                      className: "text-foreground text-sm font-medium",
                      children: t("developer.drawer.affectedView")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    Select,
                    {
                      value: form.affectedView,
                      onValueChange: (v) => setForm((f) => ({ ...f, affectedView: v })),
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          SelectTrigger,
                          {
                            id: "dev-note-view",
                            "data-ocid": "developer.drawer.affected_view_select",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectValue,
                              {
                                placeholder: t("developer.drawer.affectedView")
                              }
                            )
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: AFFECTED_VIEWS.map((view) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                          SelectItem,
                          {
                            value: view,
                            "data-ocid": `developer.drawer.affected_view.item.${view}`,
                            children: view
                          },
                          view
                        )) })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "label",
                    {
                      htmlFor: "dev-note-description",
                      className: "text-foreground text-sm font-medium",
                      children: t("developer.drawer.description")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Textarea,
                    {
                      id: "dev-note-description",
                      value: form.description,
                      onChange: (e) => setForm((f) => ({ ...f, description: e.target.value })),
                      placeholder: "Describe the observed behavior and what Caffeine should build or fix…",
                      rows: 5,
                      "data-ocid": "developer.drawer.description_input"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground text-sm font-medium", children: "Compiled prompt preview" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "pre",
                    {
                      className: "bg-dev-prompt border-dev-prompt text-dev-prompt-foreground font-mono max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed",
                      "data-ocid": "developer.drawer.prompt_preview",
                      children: compiledPrompt
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    onClick: handlePushToCaffeine,
                    disabled: !canPush,
                    className: "bg-primary text-primary-foreground hover:bg-primary/90 w-full",
                    "data-ocid": "developer.drawer.push_button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "size-4" }),
                      createNote.isPending ? "Saving…" : t("developer.drawer.pushToCaffeine")
                    ]
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "section",
            {
              className: "border-dev-pane border-t px-5 py-5",
              "data-ocid": "developer.drawer.history",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "text-foreground mb-3 flex items-center gap-2 text-sm font-semibold", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCopy, { className: "text-dev-pane-active size-4" }),
                  t("developer.drawer.history")
                ] }),
                notesQuery.isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-muted-foreground text-sm",
                    "data-ocid": "developer.drawer.history.loading_state",
                    children: "Loading saved notes…"
                  }
                ) : notesQuery.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-destructive text-sm",
                    "data-ocid": "developer.drawer.history.error_state",
                    children: "Could not load saved notes."
                  }
                ) : notes.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-muted-foreground text-sm",
                    "data-ocid": "developer.drawer.history.empty_state",
                    children: "No saved notes yet. Push your first prompt above."
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-3", children: notes.map((note, index) => {
                  const labelKey = categoryLabelKey(note.category);
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "li",
                    {
                      className: "bg-card border-dev-pane flex flex-col gap-2 rounded-lg border p-3",
                      "data-ocid": `developer.drawer.history.item.${index + 1}`,
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-foreground truncate text-sm font-medium", children: note.title }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: note.affectedView })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            Badge,
                            {
                              variant: "outline",
                              className: `shrink-0 ${categoryBadgeClass(note.category)}`,
                              children: t(labelKey)
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs leading-relaxed", children: truncate(note.description, 140) }),
                        note.createdAt > 0n && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground/70 text-[11px]", children: formatTimestamp(note.createdAt) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 pt-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            Button,
                            {
                              type: "button",
                              variant: "outline",
                              size: "sm",
                              onClick: () => handleRecopy(note),
                              className: "border-dev-pane text-foreground hover:bg-dev-pane-active-soft h-8",
                              "data-ocid": `developer.drawer.history.recopy_button.${index + 1}`,
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCopy, { className: "size-3.5" }),
                                "Copy prompt"
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            Button,
                            {
                              type: "button",
                              variant: "ghost",
                              size: "sm",
                              onClick: () => handleDelete(note),
                              disabled: deleteNote.isPending,
                              className: "text-destructive hover:bg-destructive/10 h-8",
                              "aria-label": "Delete note",
                              "data-ocid": `developer.drawer.history.delete_button.${index + 1}`,
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-3.5" }),
                                "Delete"
                              ]
                            }
                          )
                        ] })
                      ]
                    },
                    note.id
                  );
                }) })
              ]
            }
          )
        ] })
      ]
    }
  ) });
}
const INTEGRATIONS = [
  {
    key: "sha",
    labelKey: "developer.integrations.sha",
    route: "/compliance/sha-config"
  },
  {
    key: "ai",
    labelKey: "developer.integrations.ai",
    route: "/compliance/ai-config"
  },
  {
    key: "hie",
    labelKey: "developer.integrations.hie",
    route: "/compliance/hie-config"
  },
  {
    key: "dha",
    labelKey: "developer.integrations.dha",
    route: "/compliance/dha-config"
  },
  {
    key: "mpesa",
    labelKey: "developer.integrations.mpesa",
    route: "/developer/mpesa-settings"
  }
];
function IntegrationsTab() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-6", "data-ocid": "developer.integrations.panel", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("header", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-2xl font-semibold text-foreground", children: t("developer.integrations.title") }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4", children: INTEGRATIONS.map((integration) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "data-ocid": `developer.integrations.card.${integration.key}`,
        className: "bg-dev-pane flex flex-col justify-between rounded-lg border border-border p-5 shadow-sm",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-lg font-medium text-foreground", children: t(integration.labelKey) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "default", size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            Link,
            {
              to: integration.route,
              "data-ocid": `developer.integrations.configure.${integration.key}`,
              children: t("developer.integrations.configure")
            }
          ) }) })
        ]
      },
      integration.key
    )) })
  ] });
}
const PanelGroupContext = reactExports.createContext(null);
PanelGroupContext.displayName = "PanelGroupContext";
const DATA_ATTRIBUTES = {
  group: "data-panel-group",
  groupDirection: "data-panel-group-direction",
  groupId: "data-panel-group-id",
  panel: "data-panel",
  panelCollapsible: "data-panel-collapsible",
  panelId: "data-panel-id",
  panelSize: "data-panel-size",
  resizeHandle: "data-resize-handle",
  resizeHandleActive: "data-resize-handle-active",
  resizeHandleEnabled: "data-panel-resize-handle-enabled",
  resizeHandleId: "data-panel-resize-handle-id",
  resizeHandleState: "data-resize-handle-state"
};
const PRECISION = 10;
const useIsomorphicLayoutEffect = reactExports.useLayoutEffect;
const useId = React["useId".toString()];
const wrappedUseId = typeof useId === "function" ? useId : () => null;
let counter = 0;
function useUniqueId(idFromParams = null) {
  const idFromUseId = wrappedUseId();
  const idRef = reactExports.useRef(idFromParams || idFromUseId || null);
  if (idRef.current === null) {
    idRef.current = "" + counter++;
  }
  return idFromParams !== null && idFromParams !== void 0 ? idFromParams : idRef.current;
}
function PanelWithForwardedRef({
  children,
  className: classNameFromProps = "",
  collapsedSize,
  collapsible,
  defaultSize,
  forwardedRef,
  id: idFromProps,
  maxSize,
  minSize,
  onCollapse,
  onExpand,
  onResize,
  order,
  style: styleFromProps,
  tagName: Type = "div",
  ...rest
}) {
  const context = reactExports.useContext(PanelGroupContext);
  if (context === null) {
    throw Error(`Panel components must be rendered within a PanelGroup container`);
  }
  const {
    collapsePanel,
    expandPanel,
    getPanelSize,
    getPanelStyle,
    groupId,
    isPanelCollapsed,
    reevaluatePanelConstraints,
    registerPanel,
    resizePanel: resizePanel2,
    unregisterPanel
  } = context;
  const panelId = useUniqueId(idFromProps);
  const panelDataRef = reactExports.useRef({
    callbacks: {
      onCollapse,
      onExpand,
      onResize
    },
    constraints: {
      collapsedSize,
      collapsible,
      defaultSize,
      maxSize,
      minSize
    },
    id: panelId,
    idIsFromProps: idFromProps !== void 0,
    order
  });
  reactExports.useRef({
    didLogMissingDefaultSizeWarning: false
  });
  useIsomorphicLayoutEffect(() => {
    const {
      callbacks,
      constraints
    } = panelDataRef.current;
    const prevConstraints = {
      ...constraints
    };
    panelDataRef.current.id = panelId;
    panelDataRef.current.idIsFromProps = idFromProps !== void 0;
    panelDataRef.current.order = order;
    callbacks.onCollapse = onCollapse;
    callbacks.onExpand = onExpand;
    callbacks.onResize = onResize;
    constraints.collapsedSize = collapsedSize;
    constraints.collapsible = collapsible;
    constraints.defaultSize = defaultSize;
    constraints.maxSize = maxSize;
    constraints.minSize = minSize;
    if (prevConstraints.collapsedSize !== constraints.collapsedSize || prevConstraints.collapsible !== constraints.collapsible || prevConstraints.maxSize !== constraints.maxSize || prevConstraints.minSize !== constraints.minSize) {
      reevaluatePanelConstraints(panelDataRef.current, prevConstraints);
    }
  });
  useIsomorphicLayoutEffect(() => {
    const panelData = panelDataRef.current;
    registerPanel(panelData);
    return () => {
      unregisterPanel(panelData);
    };
  }, [order, panelId, registerPanel, unregisterPanel]);
  reactExports.useImperativeHandle(forwardedRef, () => ({
    collapse: () => {
      collapsePanel(panelDataRef.current);
    },
    expand: (minSize2) => {
      expandPanel(panelDataRef.current, minSize2);
    },
    getId() {
      return panelId;
    },
    getSize() {
      return getPanelSize(panelDataRef.current);
    },
    isCollapsed() {
      return isPanelCollapsed(panelDataRef.current);
    },
    isExpanded() {
      return !isPanelCollapsed(panelDataRef.current);
    },
    resize: (size) => {
      resizePanel2(panelDataRef.current, size);
    }
  }), [collapsePanel, expandPanel, getPanelSize, isPanelCollapsed, panelId, resizePanel2]);
  const style = getPanelStyle(panelDataRef.current, defaultSize);
  return reactExports.createElement(Type, {
    ...rest,
    children,
    className: classNameFromProps,
    id: panelId,
    style: {
      ...style,
      ...styleFromProps
    },
    // CSS selectors
    [DATA_ATTRIBUTES.groupId]: groupId,
    [DATA_ATTRIBUTES.panel]: "",
    [DATA_ATTRIBUTES.panelCollapsible]: collapsible || void 0,
    [DATA_ATTRIBUTES.panelId]: panelId,
    [DATA_ATTRIBUTES.panelSize]: parseFloat("" + style.flexGrow).toFixed(1)
  });
}
const Panel = reactExports.forwardRef((props2, ref) => reactExports.createElement(PanelWithForwardedRef, {
  ...props2,
  forwardedRef: ref
}));
PanelWithForwardedRef.displayName = "Panel";
Panel.displayName = "forwardRef(Panel)";
let currentCursorStyle = null;
let prevRuleIndex = -1;
let styleElement = null;
function getCursorStyle(state, constraintFlags) {
  if (constraintFlags) {
    const horizontalMin = (constraintFlags & EXCEEDED_HORIZONTAL_MIN) !== 0;
    const horizontalMax = (constraintFlags & EXCEEDED_HORIZONTAL_MAX) !== 0;
    const verticalMin = (constraintFlags & EXCEEDED_VERTICAL_MIN) !== 0;
    const verticalMax = (constraintFlags & EXCEEDED_VERTICAL_MAX) !== 0;
    if (horizontalMin) {
      if (verticalMin) {
        return "se-resize";
      } else if (verticalMax) {
        return "ne-resize";
      } else {
        return "e-resize";
      }
    } else if (horizontalMax) {
      if (verticalMin) {
        return "sw-resize";
      } else if (verticalMax) {
        return "nw-resize";
      } else {
        return "w-resize";
      }
    } else if (verticalMin) {
      return "s-resize";
    } else if (verticalMax) {
      return "n-resize";
    }
  }
  switch (state) {
    case "horizontal":
      return "ew-resize";
    case "intersection":
      return "move";
    case "vertical":
      return "ns-resize";
  }
}
function resetGlobalCursorStyle() {
  if (styleElement !== null) {
    document.head.removeChild(styleElement);
    currentCursorStyle = null;
    styleElement = null;
    prevRuleIndex = -1;
  }
}
function setGlobalCursorStyle(state, constraintFlags) {
  var _styleElement$sheet$i, _styleElement$sheet2;
  const style = getCursorStyle(state, constraintFlags);
  if (currentCursorStyle === style) {
    return;
  }
  currentCursorStyle = style;
  if (styleElement === null) {
    styleElement = document.createElement("style");
    document.head.appendChild(styleElement);
  }
  if (prevRuleIndex >= 0) {
    var _styleElement$sheet;
    (_styleElement$sheet = styleElement.sheet) === null || _styleElement$sheet === void 0 ? void 0 : _styleElement$sheet.removeRule(prevRuleIndex);
  }
  prevRuleIndex = (_styleElement$sheet$i = (_styleElement$sheet2 = styleElement.sheet) === null || _styleElement$sheet2 === void 0 ? void 0 : _styleElement$sheet2.insertRule(`*{cursor: ${style} !important;}`)) !== null && _styleElement$sheet$i !== void 0 ? _styleElement$sheet$i : -1;
}
function isKeyDown(event) {
  return event.type === "keydown";
}
function isPointerEvent(event) {
  return event.type.startsWith("pointer");
}
function isMouseEvent(event) {
  return event.type.startsWith("mouse");
}
function getResizeEventCoordinates(event) {
  if (isPointerEvent(event)) {
    if (event.isPrimary) {
      return {
        x: event.clientX,
        y: event.clientY
      };
    }
  } else if (isMouseEvent(event)) {
    return {
      x: event.clientX,
      y: event.clientY
    };
  }
  return {
    x: Infinity,
    y: Infinity
  };
}
function getInputType() {
  if (typeof matchMedia === "function") {
    return matchMedia("(pointer:coarse)").matches ? "coarse" : "fine";
  }
}
function intersects(rectOne, rectTwo, strict) {
  {
    return rectOne.x < rectTwo.x + rectTwo.width && rectOne.x + rectOne.width > rectTwo.x && rectOne.y < rectTwo.y + rectTwo.height && rectOne.y + rectOne.height > rectTwo.y;
  }
}
function compare(a, b) {
  if (a === b) throw new Error("Cannot compare node with itself");
  const ancestors = {
    a: get_ancestors(a),
    b: get_ancestors(b)
  };
  let common_ancestor;
  while (ancestors.a.at(-1) === ancestors.b.at(-1)) {
    a = ancestors.a.pop();
    b = ancestors.b.pop();
    common_ancestor = a;
  }
  assert(common_ancestor, "Stacking order can only be calculated for elements with a common ancestor");
  const z_indexes = {
    a: get_z_index(find_stacking_context(ancestors.a)),
    b: get_z_index(find_stacking_context(ancestors.b))
  };
  if (z_indexes.a === z_indexes.b) {
    const children = common_ancestor.childNodes;
    const furthest_ancestors = {
      a: ancestors.a.at(-1),
      b: ancestors.b.at(-1)
    };
    let i = children.length;
    while (i--) {
      const child = children[i];
      if (child === furthest_ancestors.a) return 1;
      if (child === furthest_ancestors.b) return -1;
    }
  }
  return Math.sign(z_indexes.a - z_indexes.b);
}
const props = /\b(?:position|zIndex|opacity|transform|webkitTransform|mixBlendMode|filter|webkitFilter|isolation)\b/;
function is_flex_item(node) {
  var _get_parent;
  const display = getComputedStyle((_get_parent = get_parent(node)) !== null && _get_parent !== void 0 ? _get_parent : node).display;
  return display === "flex" || display === "inline-flex";
}
function creates_stacking_context(node) {
  const style = getComputedStyle(node);
  if (style.position === "fixed") return true;
  if (style.zIndex !== "auto" && (style.position !== "static" || is_flex_item(node))) return true;
  if (+style.opacity < 1) return true;
  if ("transform" in style && style.transform !== "none") return true;
  if ("webkitTransform" in style && style.webkitTransform !== "none") return true;
  if ("mixBlendMode" in style && style.mixBlendMode !== "normal") return true;
  if ("filter" in style && style.filter !== "none") return true;
  if ("webkitFilter" in style && style.webkitFilter !== "none") return true;
  if ("isolation" in style && style.isolation === "isolate") return true;
  if (props.test(style.willChange)) return true;
  if (style.webkitOverflowScrolling === "touch") return true;
  return false;
}
function find_stacking_context(nodes) {
  let i = nodes.length;
  while (i--) {
    const node = nodes[i];
    assert(node, "Missing node");
    if (creates_stacking_context(node)) return node;
  }
  return null;
}
function get_z_index(node) {
  return node && Number(getComputedStyle(node).zIndex) || 0;
}
function get_ancestors(node) {
  const ancestors = [];
  while (node) {
    ancestors.push(node);
    node = get_parent(node);
  }
  return ancestors;
}
function get_parent(node) {
  const {
    parentNode
  } = node;
  if (parentNode && parentNode instanceof ShadowRoot) {
    return parentNode.host;
  }
  return parentNode;
}
const EXCEEDED_HORIZONTAL_MIN = 1;
const EXCEEDED_HORIZONTAL_MAX = 2;
const EXCEEDED_VERTICAL_MIN = 4;
const EXCEEDED_VERTICAL_MAX = 8;
const isCoarsePointer = getInputType() === "coarse";
let intersectingHandles = [];
let isPointerDown = false;
let ownerDocumentCounts = /* @__PURE__ */ new Map();
let panelConstraintFlags = /* @__PURE__ */ new Map();
const registeredResizeHandlers = /* @__PURE__ */ new Set();
function registerResizeHandle(resizeHandleId, element, direction, hitAreaMargins, setResizeHandlerState) {
  var _ownerDocumentCounts$;
  const {
    ownerDocument
  } = element;
  const data = {
    direction,
    element,
    hitAreaMargins,
    setResizeHandlerState
  };
  const count = (_ownerDocumentCounts$ = ownerDocumentCounts.get(ownerDocument)) !== null && _ownerDocumentCounts$ !== void 0 ? _ownerDocumentCounts$ : 0;
  ownerDocumentCounts.set(ownerDocument, count + 1);
  registeredResizeHandlers.add(data);
  updateListeners();
  return function unregisterResizeHandle() {
    var _ownerDocumentCounts$2;
    panelConstraintFlags.delete(resizeHandleId);
    registeredResizeHandlers.delete(data);
    const count2 = (_ownerDocumentCounts$2 = ownerDocumentCounts.get(ownerDocument)) !== null && _ownerDocumentCounts$2 !== void 0 ? _ownerDocumentCounts$2 : 1;
    ownerDocumentCounts.set(ownerDocument, count2 - 1);
    updateListeners();
    if (count2 === 1) {
      ownerDocumentCounts.delete(ownerDocument);
    }
    if (intersectingHandles.includes(data)) {
      const index = intersectingHandles.indexOf(data);
      if (index >= 0) {
        intersectingHandles.splice(index, 1);
      }
      updateCursor();
      setResizeHandlerState("up", true, null);
    }
  };
}
function handlePointerDown(event) {
  const {
    target
  } = event;
  const {
    x,
    y
  } = getResizeEventCoordinates(event);
  isPointerDown = true;
  recalculateIntersectingHandles({
    target,
    x,
    y
  });
  updateListeners();
  if (intersectingHandles.length > 0) {
    updateResizeHandlerStates("down", event);
    event.preventDefault();
    if (!isWithinResizeHandle(target)) {
      event.stopImmediatePropagation();
    }
  }
}
function handlePointerMove(event) {
  const {
    x,
    y
  } = getResizeEventCoordinates(event);
  if (isPointerDown && event.buttons === 0) {
    isPointerDown = false;
    updateResizeHandlerStates("up", event);
  }
  if (!isPointerDown) {
    const {
      target
    } = event;
    recalculateIntersectingHandles({
      target,
      x,
      y
    });
  }
  updateResizeHandlerStates("move", event);
  updateCursor();
  if (intersectingHandles.length > 0) {
    event.preventDefault();
  }
}
function handlePointerUp(event) {
  const {
    target
  } = event;
  const {
    x,
    y
  } = getResizeEventCoordinates(event);
  panelConstraintFlags.clear();
  isPointerDown = false;
  if (intersectingHandles.length > 0) {
    event.preventDefault();
    if (!isWithinResizeHandle(target)) {
      event.stopImmediatePropagation();
    }
  }
  updateResizeHandlerStates("up", event);
  recalculateIntersectingHandles({
    target,
    x,
    y
  });
  updateCursor();
  updateListeners();
}
function isWithinResizeHandle(element) {
  let currentElement = element;
  while (currentElement) {
    if (currentElement.hasAttribute(DATA_ATTRIBUTES.resizeHandle)) {
      return true;
    }
    currentElement = currentElement.parentElement;
  }
  return false;
}
function recalculateIntersectingHandles({
  target,
  x,
  y
}) {
  intersectingHandles.splice(0);
  let targetElement = null;
  if (target instanceof HTMLElement || target instanceof SVGElement) {
    targetElement = target;
  }
  registeredResizeHandlers.forEach((data) => {
    const {
      element: dragHandleElement,
      hitAreaMargins
    } = data;
    const dragHandleRect = dragHandleElement.getBoundingClientRect();
    const {
      bottom,
      left,
      right,
      top
    } = dragHandleRect;
    const margin = isCoarsePointer ? hitAreaMargins.coarse : hitAreaMargins.fine;
    const eventIntersects = x >= left - margin && x <= right + margin && y >= top - margin && y <= bottom + margin;
    if (eventIntersects) {
      if (targetElement !== null && document.contains(targetElement) && dragHandleElement !== targetElement && !dragHandleElement.contains(targetElement) && !targetElement.contains(dragHandleElement) && // Calculating stacking order has a cost, so we should avoid it if possible
      // That is why we only check potentially intersecting handles,
      // and why we skip if the event target is within the handle's DOM
      compare(targetElement, dragHandleElement) > 0) {
        let currentElement = targetElement;
        let didIntersect = false;
        while (currentElement) {
          if (currentElement.contains(dragHandleElement)) {
            break;
          } else if (intersects(currentElement.getBoundingClientRect(), dragHandleRect)) {
            didIntersect = true;
            break;
          }
          currentElement = currentElement.parentElement;
        }
        if (didIntersect) {
          return;
        }
      }
      intersectingHandles.push(data);
    }
  });
}
function reportConstraintsViolation(resizeHandleId, flag) {
  panelConstraintFlags.set(resizeHandleId, flag);
}
function updateCursor() {
  let intersectsHorizontal = false;
  let intersectsVertical = false;
  intersectingHandles.forEach((data) => {
    const {
      direction
    } = data;
    if (direction === "horizontal") {
      intersectsHorizontal = true;
    } else {
      intersectsVertical = true;
    }
  });
  let constraintFlags = 0;
  panelConstraintFlags.forEach((flag) => {
    constraintFlags |= flag;
  });
  if (intersectsHorizontal && intersectsVertical) {
    setGlobalCursorStyle("intersection", constraintFlags);
  } else if (intersectsHorizontal) {
    setGlobalCursorStyle("horizontal", constraintFlags);
  } else if (intersectsVertical) {
    setGlobalCursorStyle("vertical", constraintFlags);
  } else {
    resetGlobalCursorStyle();
  }
}
let listenersAbortController = new AbortController();
function updateListeners() {
  listenersAbortController.abort();
  listenersAbortController = new AbortController();
  const options = {
    capture: true,
    signal: listenersAbortController.signal
  };
  if (!registeredResizeHandlers.size) {
    return;
  }
  if (isPointerDown) {
    if (intersectingHandles.length > 0) {
      ownerDocumentCounts.forEach((count, ownerDocument) => {
        const {
          body
        } = ownerDocument;
        if (count > 0) {
          body.addEventListener("contextmenu", handlePointerUp, options);
          body.addEventListener("pointerleave", handlePointerMove, options);
          body.addEventListener("pointermove", handlePointerMove, options);
        }
      });
    }
    window.addEventListener("pointerup", handlePointerUp, options);
    window.addEventListener("pointercancel", handlePointerUp, options);
  } else {
    ownerDocumentCounts.forEach((count, ownerDocument) => {
      const {
        body
      } = ownerDocument;
      if (count > 0) {
        body.addEventListener("pointerdown", handlePointerDown, options);
        body.addEventListener("pointermove", handlePointerMove, options);
      }
    });
  }
}
function updateResizeHandlerStates(action, event) {
  registeredResizeHandlers.forEach((data) => {
    const {
      setResizeHandlerState
    } = data;
    const isActive = intersectingHandles.includes(data);
    setResizeHandlerState(action, isActive, event);
  });
}
function useForceUpdate() {
  const [_, setCount] = reactExports.useState(0);
  return reactExports.useCallback(() => setCount((prevCount) => prevCount + 1), []);
}
function assert(expectedCondition, message) {
  if (!expectedCondition) {
    console.error(message);
    throw Error(message);
  }
}
function fuzzyCompareNumbers(actual, expected, fractionDigits = PRECISION) {
  if (actual.toFixed(fractionDigits) === expected.toFixed(fractionDigits)) {
    return 0;
  } else {
    return actual > expected ? 1 : -1;
  }
}
function fuzzyNumbersEqual$1(actual, expected, fractionDigits = PRECISION) {
  return fuzzyCompareNumbers(actual, expected, fractionDigits) === 0;
}
function fuzzyNumbersEqual(actual, expected, fractionDigits) {
  return fuzzyCompareNumbers(actual, expected, fractionDigits) === 0;
}
function fuzzyLayoutsEqual(actual, expected, fractionDigits) {
  if (actual.length !== expected.length) {
    return false;
  }
  for (let index = 0; index < actual.length; index++) {
    const actualSize = actual[index];
    const expectedSize = expected[index];
    if (!fuzzyNumbersEqual(actualSize, expectedSize, fractionDigits)) {
      return false;
    }
  }
  return true;
}
function resizePanel({
  panelConstraints: panelConstraintsArray,
  panelIndex,
  size
}) {
  const panelConstraints = panelConstraintsArray[panelIndex];
  assert(panelConstraints != null, `Panel constraints not found for index ${panelIndex}`);
  let {
    collapsedSize = 0,
    collapsible,
    maxSize = 100,
    minSize = 0
  } = panelConstraints;
  if (fuzzyCompareNumbers(size, minSize) < 0) {
    if (collapsible) {
      const halfwayPoint = (collapsedSize + minSize) / 2;
      if (fuzzyCompareNumbers(size, halfwayPoint) < 0) {
        size = collapsedSize;
      } else {
        size = minSize;
      }
    } else {
      size = minSize;
    }
  }
  size = Math.min(maxSize, size);
  size = parseFloat(size.toFixed(PRECISION));
  return size;
}
function adjustLayoutByDelta({
  delta,
  initialLayout,
  panelConstraints: panelConstraintsArray,
  pivotIndices,
  prevLayout,
  trigger
}) {
  if (fuzzyNumbersEqual(delta, 0)) {
    return initialLayout;
  }
  const nextLayout = [...initialLayout];
  const [firstPivotIndex, secondPivotIndex] = pivotIndices;
  assert(firstPivotIndex != null, "Invalid first pivot index");
  assert(secondPivotIndex != null, "Invalid second pivot index");
  let deltaApplied = 0;
  {
    if (trigger === "keyboard") {
      {
        const index = delta < 0 ? secondPivotIndex : firstPivotIndex;
        const panelConstraints = panelConstraintsArray[index];
        assert(panelConstraints, `Panel constraints not found for index ${index}`);
        const {
          collapsedSize = 0,
          collapsible,
          minSize = 0
        } = panelConstraints;
        if (collapsible) {
          const prevSize = initialLayout[index];
          assert(prevSize != null, `Previous layout not found for panel index ${index}`);
          if (fuzzyNumbersEqual(prevSize, collapsedSize)) {
            const localDelta = minSize - prevSize;
            if (fuzzyCompareNumbers(localDelta, Math.abs(delta)) > 0) {
              delta = delta < 0 ? 0 - localDelta : localDelta;
            }
          }
        }
      }
      {
        const index = delta < 0 ? firstPivotIndex : secondPivotIndex;
        const panelConstraints = panelConstraintsArray[index];
        assert(panelConstraints, `No panel constraints found for index ${index}`);
        const {
          collapsedSize = 0,
          collapsible,
          minSize = 0
        } = panelConstraints;
        if (collapsible) {
          const prevSize = initialLayout[index];
          assert(prevSize != null, `Previous layout not found for panel index ${index}`);
          if (fuzzyNumbersEqual(prevSize, minSize)) {
            const localDelta = prevSize - collapsedSize;
            if (fuzzyCompareNumbers(localDelta, Math.abs(delta)) > 0) {
              delta = delta < 0 ? 0 - localDelta : localDelta;
            }
          }
        }
      }
    }
  }
  {
    const increment = delta < 0 ? 1 : -1;
    let index = delta < 0 ? secondPivotIndex : firstPivotIndex;
    let maxAvailableDelta = 0;
    while (true) {
      const prevSize = initialLayout[index];
      assert(prevSize != null, `Previous layout not found for panel index ${index}`);
      const maxSafeSize = resizePanel({
        panelConstraints: panelConstraintsArray,
        panelIndex: index,
        size: 100
      });
      const delta2 = maxSafeSize - prevSize;
      maxAvailableDelta += delta2;
      index += increment;
      if (index < 0 || index >= panelConstraintsArray.length) {
        break;
      }
    }
    const minAbsDelta = Math.min(Math.abs(delta), Math.abs(maxAvailableDelta));
    delta = delta < 0 ? 0 - minAbsDelta : minAbsDelta;
  }
  {
    const pivotIndex = delta < 0 ? firstPivotIndex : secondPivotIndex;
    let index = pivotIndex;
    while (index >= 0 && index < panelConstraintsArray.length) {
      const deltaRemaining = Math.abs(delta) - Math.abs(deltaApplied);
      const prevSize = initialLayout[index];
      assert(prevSize != null, `Previous layout not found for panel index ${index}`);
      const unsafeSize = prevSize - deltaRemaining;
      const safeSize = resizePanel({
        panelConstraints: panelConstraintsArray,
        panelIndex: index,
        size: unsafeSize
      });
      if (!fuzzyNumbersEqual(prevSize, safeSize)) {
        deltaApplied += prevSize - safeSize;
        nextLayout[index] = safeSize;
        if (deltaApplied.toPrecision(3).localeCompare(Math.abs(delta).toPrecision(3), void 0, {
          numeric: true
        }) >= 0) {
          break;
        }
      }
      if (delta < 0) {
        index--;
      } else {
        index++;
      }
    }
  }
  if (fuzzyLayoutsEqual(prevLayout, nextLayout)) {
    return prevLayout;
  }
  {
    const pivotIndex = delta < 0 ? secondPivotIndex : firstPivotIndex;
    const prevSize = initialLayout[pivotIndex];
    assert(prevSize != null, `Previous layout not found for panel index ${pivotIndex}`);
    const unsafeSize = prevSize + deltaApplied;
    const safeSize = resizePanel({
      panelConstraints: panelConstraintsArray,
      panelIndex: pivotIndex,
      size: unsafeSize
    });
    nextLayout[pivotIndex] = safeSize;
    if (!fuzzyNumbersEqual(safeSize, unsafeSize)) {
      let deltaRemaining = unsafeSize - safeSize;
      const pivotIndex2 = delta < 0 ? secondPivotIndex : firstPivotIndex;
      let index = pivotIndex2;
      while (index >= 0 && index < panelConstraintsArray.length) {
        const prevSize2 = nextLayout[index];
        assert(prevSize2 != null, `Previous layout not found for panel index ${index}`);
        const unsafeSize2 = prevSize2 + deltaRemaining;
        const safeSize2 = resizePanel({
          panelConstraints: panelConstraintsArray,
          panelIndex: index,
          size: unsafeSize2
        });
        if (!fuzzyNumbersEqual(prevSize2, safeSize2)) {
          deltaRemaining -= safeSize2 - prevSize2;
          nextLayout[index] = safeSize2;
        }
        if (fuzzyNumbersEqual(deltaRemaining, 0)) {
          break;
        }
        if (delta > 0) {
          index--;
        } else {
          index++;
        }
      }
    }
  }
  const totalSize = nextLayout.reduce((total, size) => size + total, 0);
  if (!fuzzyNumbersEqual(totalSize, 100)) {
    return prevLayout;
  }
  return nextLayout;
}
function calculateAriaValues({
  layout,
  panelsArray,
  pivotIndices
}) {
  let currentMinSize = 0;
  let currentMaxSize = 100;
  let totalMinSize = 0;
  let totalMaxSize = 0;
  const firstIndex = pivotIndices[0];
  assert(firstIndex != null, "No pivot index found");
  panelsArray.forEach((panelData, index) => {
    const {
      constraints
    } = panelData;
    const {
      maxSize = 100,
      minSize = 0
    } = constraints;
    if (index === firstIndex) {
      currentMinSize = minSize;
      currentMaxSize = maxSize;
    } else {
      totalMinSize += minSize;
      totalMaxSize += maxSize;
    }
  });
  const valueMax = Math.min(currentMaxSize, 100 - totalMinSize);
  const valueMin = Math.max(currentMinSize, 100 - totalMaxSize);
  const valueNow = layout[firstIndex];
  return {
    valueMax,
    valueMin,
    valueNow
  };
}
function getResizeHandleElementsForGroup(groupId, scope = document) {
  return Array.from(scope.querySelectorAll(`[${DATA_ATTRIBUTES.resizeHandleId}][data-panel-group-id="${groupId}"]`));
}
function getResizeHandleElementIndex(groupId, id, scope = document) {
  const handles = getResizeHandleElementsForGroup(groupId, scope);
  const index = handles.findIndex((handle) => handle.getAttribute(DATA_ATTRIBUTES.resizeHandleId) === id);
  return index !== null && index !== void 0 ? index : null;
}
function determinePivotIndices(groupId, dragHandleId, panelGroupElement) {
  const index = getResizeHandleElementIndex(groupId, dragHandleId, panelGroupElement);
  return index != null ? [index, index + 1] : [-1, -1];
}
function getPanelGroupElement(id, rootElement = document) {
  var _dataset;
  if (rootElement instanceof HTMLElement && (rootElement === null || rootElement === void 0 ? void 0 : (_dataset = rootElement.dataset) === null || _dataset === void 0 ? void 0 : _dataset.panelGroupId) == id) {
    return rootElement;
  }
  const element = rootElement.querySelector(`[data-panel-group][data-panel-group-id="${id}"]`);
  if (element) {
    return element;
  }
  return null;
}
function getResizeHandleElement(id, scope = document) {
  const element = scope.querySelector(`[${DATA_ATTRIBUTES.resizeHandleId}="${id}"]`);
  if (element) {
    return element;
  }
  return null;
}
function getResizeHandlePanelIds(groupId, handleId, panelsArray, scope = document) {
  var _panelsArray$index$id, _panelsArray$index, _panelsArray$id, _panelsArray;
  const handle = getResizeHandleElement(handleId, scope);
  const handles = getResizeHandleElementsForGroup(groupId, scope);
  const index = handle ? handles.indexOf(handle) : -1;
  const idBefore = (_panelsArray$index$id = (_panelsArray$index = panelsArray[index]) === null || _panelsArray$index === void 0 ? void 0 : _panelsArray$index.id) !== null && _panelsArray$index$id !== void 0 ? _panelsArray$index$id : null;
  const idAfter = (_panelsArray$id = (_panelsArray = panelsArray[index + 1]) === null || _panelsArray === void 0 ? void 0 : _panelsArray.id) !== null && _panelsArray$id !== void 0 ? _panelsArray$id : null;
  return [idBefore, idAfter];
}
function useWindowSplitterPanelGroupBehavior({
  committedValuesRef,
  eagerValuesRef,
  groupId,
  layout,
  panelDataArray,
  panelGroupElement,
  setLayout
}) {
  reactExports.useRef({
    didWarnAboutMissingResizeHandle: false
  });
  useIsomorphicLayoutEffect(() => {
    if (!panelGroupElement) {
      return;
    }
    const resizeHandleElements = getResizeHandleElementsForGroup(groupId, panelGroupElement);
    for (let index = 0; index < panelDataArray.length - 1; index++) {
      const {
        valueMax,
        valueMin,
        valueNow
      } = calculateAriaValues({
        layout,
        panelsArray: panelDataArray,
        pivotIndices: [index, index + 1]
      });
      const resizeHandleElement = resizeHandleElements[index];
      if (resizeHandleElement == null) ;
      else {
        const panelData = panelDataArray[index];
        assert(panelData, `No panel data found for index "${index}"`);
        resizeHandleElement.setAttribute("aria-controls", panelData.id);
        resizeHandleElement.setAttribute("aria-valuemax", "" + Math.round(valueMax));
        resizeHandleElement.setAttribute("aria-valuemin", "" + Math.round(valueMin));
        resizeHandleElement.setAttribute("aria-valuenow", valueNow != null ? "" + Math.round(valueNow) : "");
      }
    }
    return () => {
      resizeHandleElements.forEach((resizeHandleElement, index) => {
        resizeHandleElement.removeAttribute("aria-controls");
        resizeHandleElement.removeAttribute("aria-valuemax");
        resizeHandleElement.removeAttribute("aria-valuemin");
        resizeHandleElement.removeAttribute("aria-valuenow");
      });
    };
  }, [groupId, layout, panelDataArray, panelGroupElement]);
  reactExports.useEffect(() => {
    if (!panelGroupElement) {
      return;
    }
    const eagerValues = eagerValuesRef.current;
    assert(eagerValues, `Eager values not found`);
    const {
      panelDataArray: panelDataArray2
    } = eagerValues;
    const groupElement = getPanelGroupElement(groupId, panelGroupElement);
    assert(groupElement != null, `No group found for id "${groupId}"`);
    const handles = getResizeHandleElementsForGroup(groupId, panelGroupElement);
    assert(handles, `No resize handles found for group id "${groupId}"`);
    const cleanupFunctions = handles.map((handle) => {
      const handleId = handle.getAttribute(DATA_ATTRIBUTES.resizeHandleId);
      assert(handleId, `Resize handle element has no handle id attribute`);
      const [idBefore, idAfter] = getResizeHandlePanelIds(groupId, handleId, panelDataArray2, panelGroupElement);
      if (idBefore == null || idAfter == null) {
        return () => {
        };
      }
      const onKeyDown = (event) => {
        if (event.defaultPrevented) {
          return;
        }
        switch (event.key) {
          case "Enter": {
            event.preventDefault();
            const index = panelDataArray2.findIndex((panelData) => panelData.id === idBefore);
            if (index >= 0) {
              const panelData = panelDataArray2[index];
              assert(panelData, `No panel data found for index ${index}`);
              const size = layout[index];
              const {
                collapsedSize = 0,
                collapsible,
                minSize = 0
              } = panelData.constraints;
              if (size != null && collapsible) {
                const nextLayout = adjustLayoutByDelta({
                  delta: fuzzyNumbersEqual(size, collapsedSize) ? minSize - collapsedSize : collapsedSize - size,
                  initialLayout: layout,
                  panelConstraints: panelDataArray2.map((panelData2) => panelData2.constraints),
                  pivotIndices: determinePivotIndices(groupId, handleId, panelGroupElement),
                  prevLayout: layout,
                  trigger: "keyboard"
                });
                if (layout !== nextLayout) {
                  setLayout(nextLayout);
                }
              }
            }
            break;
          }
        }
      };
      handle.addEventListener("keydown", onKeyDown);
      return () => {
        handle.removeEventListener("keydown", onKeyDown);
      };
    });
    return () => {
      cleanupFunctions.forEach((cleanupFunction) => cleanupFunction());
    };
  }, [panelGroupElement, committedValuesRef, eagerValuesRef, groupId, layout, panelDataArray, setLayout]);
}
function areEqual(arrayA, arrayB) {
  if (arrayA.length !== arrayB.length) {
    return false;
  }
  for (let index = 0; index < arrayA.length; index++) {
    if (arrayA[index] !== arrayB[index]) {
      return false;
    }
  }
  return true;
}
function getResizeEventCursorPosition(direction, event) {
  const isHorizontal = direction === "horizontal";
  const {
    x,
    y
  } = getResizeEventCoordinates(event);
  return isHorizontal ? x : y;
}
function calculateDragOffsetPercentage(event, dragHandleId, direction, initialDragState, panelGroupElement) {
  const isHorizontal = direction === "horizontal";
  const handleElement = getResizeHandleElement(dragHandleId, panelGroupElement);
  assert(handleElement, `No resize handle element found for id "${dragHandleId}"`);
  const groupId = handleElement.getAttribute(DATA_ATTRIBUTES.groupId);
  assert(groupId, `Resize handle element has no group id attribute`);
  let {
    initialCursorPosition
  } = initialDragState;
  const cursorPosition = getResizeEventCursorPosition(direction, event);
  const groupElement = getPanelGroupElement(groupId, panelGroupElement);
  assert(groupElement, `No group element found for id "${groupId}"`);
  const groupRect = groupElement.getBoundingClientRect();
  const groupSizeInPixels = isHorizontal ? groupRect.width : groupRect.height;
  const offsetPixels = cursorPosition - initialCursorPosition;
  const offsetPercentage = offsetPixels / groupSizeInPixels * 100;
  return offsetPercentage;
}
function calculateDeltaPercentage(event, dragHandleId, direction, initialDragState, keyboardResizeBy, panelGroupElement) {
  if (isKeyDown(event)) {
    const isHorizontal = direction === "horizontal";
    let delta = 0;
    if (event.shiftKey) {
      delta = 100;
    } else if (keyboardResizeBy != null) {
      delta = keyboardResizeBy;
    } else {
      delta = 10;
    }
    let movement = 0;
    switch (event.key) {
      case "ArrowDown":
        movement = isHorizontal ? 0 : delta;
        break;
      case "ArrowLeft":
        movement = isHorizontal ? -delta : 0;
        break;
      case "ArrowRight":
        movement = isHorizontal ? delta : 0;
        break;
      case "ArrowUp":
        movement = isHorizontal ? 0 : -delta;
        break;
      case "End":
        movement = 100;
        break;
      case "Home":
        movement = -100;
        break;
    }
    return movement;
  } else {
    if (initialDragState == null) {
      return 0;
    }
    return calculateDragOffsetPercentage(event, dragHandleId, direction, initialDragState, panelGroupElement);
  }
}
function calculateUnsafeDefaultLayout({
  panelDataArray
}) {
  const layout = Array(panelDataArray.length);
  const panelConstraintsArray = panelDataArray.map((panelData) => panelData.constraints);
  let numPanelsWithSizes = 0;
  let remainingSize = 100;
  for (let index = 0; index < panelDataArray.length; index++) {
    const panelConstraints = panelConstraintsArray[index];
    assert(panelConstraints, `Panel constraints not found for index ${index}`);
    const {
      defaultSize
    } = panelConstraints;
    if (defaultSize != null) {
      numPanelsWithSizes++;
      layout[index] = defaultSize;
      remainingSize -= defaultSize;
    }
  }
  for (let index = 0; index < panelDataArray.length; index++) {
    const panelConstraints = panelConstraintsArray[index];
    assert(panelConstraints, `Panel constraints not found for index ${index}`);
    const {
      defaultSize
    } = panelConstraints;
    if (defaultSize != null) {
      continue;
    }
    const numRemainingPanels = panelDataArray.length - numPanelsWithSizes;
    const size = remainingSize / numRemainingPanels;
    numPanelsWithSizes++;
    layout[index] = size;
    remainingSize -= size;
  }
  return layout;
}
function callPanelCallbacks(panelsArray, layout, panelIdToLastNotifiedSizeMap) {
  layout.forEach((size, index) => {
    const panelData = panelsArray[index];
    assert(panelData, `Panel data not found for index ${index}`);
    const {
      callbacks,
      constraints,
      id: panelId
    } = panelData;
    const {
      collapsedSize = 0,
      collapsible
    } = constraints;
    const lastNotifiedSize = panelIdToLastNotifiedSizeMap[panelId];
    if (lastNotifiedSize == null || size !== lastNotifiedSize) {
      panelIdToLastNotifiedSizeMap[panelId] = size;
      const {
        onCollapse,
        onExpand,
        onResize
      } = callbacks;
      if (onResize) {
        onResize(size, lastNotifiedSize);
      }
      if (collapsible && (onCollapse || onExpand)) {
        if (onExpand && (lastNotifiedSize == null || fuzzyNumbersEqual$1(lastNotifiedSize, collapsedSize)) && !fuzzyNumbersEqual$1(size, collapsedSize)) {
          onExpand();
        }
        if (onCollapse && (lastNotifiedSize == null || !fuzzyNumbersEqual$1(lastNotifiedSize, collapsedSize)) && fuzzyNumbersEqual$1(size, collapsedSize)) {
          onCollapse();
        }
      }
    }
  });
}
function compareLayouts(a, b) {
  if (a.length !== b.length) {
    return false;
  } else {
    for (let index = 0; index < a.length; index++) {
      if (a[index] != b[index]) {
        return false;
      }
    }
  }
  return true;
}
function computePanelFlexBoxStyle({
  defaultSize,
  dragState,
  layout,
  panelData,
  panelIndex,
  precision = 3
}) {
  const size = layout[panelIndex];
  let flexGrow;
  if (size == null) {
    flexGrow = defaultSize != void 0 ? defaultSize.toPrecision(precision) : "1";
  } else if (panelData.length === 1) {
    flexGrow = "1";
  } else {
    flexGrow = size.toPrecision(precision);
  }
  return {
    flexBasis: 0,
    flexGrow,
    flexShrink: 1,
    // Without this, Panel sizes may be unintentionally overridden by their content
    overflow: "hidden",
    // Disable pointer events inside of a panel during resize
    // This avoid edge cases like nested iframes
    pointerEvents: dragState !== null ? "none" : void 0
  };
}
function debounce(callback, durationMs = 10) {
  let timeoutId = null;
  let callable = (...args) => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      callback(...args);
    }, durationMs);
  };
  return callable;
}
function initializeDefaultStorage(storageObject) {
  try {
    if (typeof localStorage !== "undefined") {
      storageObject.getItem = (name) => {
        return localStorage.getItem(name);
      };
      storageObject.setItem = (name, value) => {
        localStorage.setItem(name, value);
      };
    } else {
      throw new Error("localStorage not supported in this environment");
    }
  } catch (error) {
    console.error(error);
    storageObject.getItem = () => null;
    storageObject.setItem = () => {
    };
  }
}
function getPanelGroupKey(autoSaveId) {
  return `react-resizable-panels:${autoSaveId}`;
}
function getPanelKey(panels) {
  return panels.map((panel) => {
    const {
      constraints,
      id,
      idIsFromProps,
      order
    } = panel;
    if (idIsFromProps) {
      return id;
    } else {
      return order ? `${order}:${JSON.stringify(constraints)}` : JSON.stringify(constraints);
    }
  }).sort((a, b) => a.localeCompare(b)).join(",");
}
function loadSerializedPanelGroupState(autoSaveId, storage) {
  try {
    const panelGroupKey = getPanelGroupKey(autoSaveId);
    const serialized = storage.getItem(panelGroupKey);
    if (serialized) {
      const parsed = JSON.parse(serialized);
      if (typeof parsed === "object" && parsed != null) {
        return parsed;
      }
    }
  } catch (error) {
  }
  return null;
}
function loadPanelGroupState(autoSaveId, panels, storage) {
  var _loadSerializedPanelG, _state$panelKey;
  const state = (_loadSerializedPanelG = loadSerializedPanelGroupState(autoSaveId, storage)) !== null && _loadSerializedPanelG !== void 0 ? _loadSerializedPanelG : {};
  const panelKey = getPanelKey(panels);
  return (_state$panelKey = state[panelKey]) !== null && _state$panelKey !== void 0 ? _state$panelKey : null;
}
function savePanelGroupState(autoSaveId, panels, panelSizesBeforeCollapse, sizes, storage) {
  var _loadSerializedPanelG2;
  const panelGroupKey = getPanelGroupKey(autoSaveId);
  const panelKey = getPanelKey(panels);
  const state = (_loadSerializedPanelG2 = loadSerializedPanelGroupState(autoSaveId, storage)) !== null && _loadSerializedPanelG2 !== void 0 ? _loadSerializedPanelG2 : {};
  state[panelKey] = {
    expandToSizes: Object.fromEntries(panelSizesBeforeCollapse.entries()),
    layout: sizes
  };
  try {
    storage.setItem(panelGroupKey, JSON.stringify(state));
  } catch (error) {
    console.error(error);
  }
}
function validatePanelGroupLayout({
  layout: prevLayout,
  panelConstraints
}) {
  const nextLayout = [...prevLayout];
  const nextLayoutTotalSize = nextLayout.reduce((accumulated, current) => accumulated + current, 0);
  if (nextLayout.length !== panelConstraints.length) {
    throw Error(`Invalid ${panelConstraints.length} panel layout: ${nextLayout.map((size) => `${size}%`).join(", ")}`);
  } else if (!fuzzyNumbersEqual(nextLayoutTotalSize, 100) && nextLayout.length > 0) {
    for (let index = 0; index < panelConstraints.length; index++) {
      const unsafeSize = nextLayout[index];
      assert(unsafeSize != null, `No layout data found for index ${index}`);
      const safeSize = 100 / nextLayoutTotalSize * unsafeSize;
      nextLayout[index] = safeSize;
    }
  }
  let remainingSize = 0;
  for (let index = 0; index < panelConstraints.length; index++) {
    const unsafeSize = nextLayout[index];
    assert(unsafeSize != null, `No layout data found for index ${index}`);
    const safeSize = resizePanel({
      panelConstraints,
      panelIndex: index,
      size: unsafeSize
    });
    if (unsafeSize != safeSize) {
      remainingSize += unsafeSize - safeSize;
      nextLayout[index] = safeSize;
    }
  }
  if (!fuzzyNumbersEqual(remainingSize, 0)) {
    for (let index = 0; index < panelConstraints.length; index++) {
      const prevSize = nextLayout[index];
      assert(prevSize != null, `No layout data found for index ${index}`);
      const unsafeSize = prevSize + remainingSize;
      const safeSize = resizePanel({
        panelConstraints,
        panelIndex: index,
        size: unsafeSize
      });
      if (prevSize !== safeSize) {
        remainingSize -= safeSize - prevSize;
        nextLayout[index] = safeSize;
        if (fuzzyNumbersEqual(remainingSize, 0)) {
          break;
        }
      }
    }
  }
  return nextLayout;
}
const LOCAL_STORAGE_DEBOUNCE_INTERVAL = 100;
const defaultStorage = {
  getItem: (name) => {
    initializeDefaultStorage(defaultStorage);
    return defaultStorage.getItem(name);
  },
  setItem: (name, value) => {
    initializeDefaultStorage(defaultStorage);
    defaultStorage.setItem(name, value);
  }
};
const debounceMap = {};
function PanelGroupWithForwardedRef({
  autoSaveId = null,
  children,
  className: classNameFromProps = "",
  direction,
  forwardedRef,
  id: idFromProps = null,
  onLayout = null,
  keyboardResizeBy = null,
  storage = defaultStorage,
  style: styleFromProps,
  tagName: Type = "div",
  ...rest
}) {
  const groupId = useUniqueId(idFromProps);
  const panelGroupElementRef = reactExports.useRef(null);
  const [dragState, setDragState] = reactExports.useState(null);
  const [layout, setLayout] = reactExports.useState([]);
  const forceUpdate = useForceUpdate();
  const panelIdToLastNotifiedSizeMapRef = reactExports.useRef({});
  const panelSizeBeforeCollapseRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const prevDeltaRef = reactExports.useRef(0);
  const committedValuesRef = reactExports.useRef({
    autoSaveId,
    direction,
    dragState,
    id: groupId,
    keyboardResizeBy,
    onLayout,
    storage
  });
  const eagerValuesRef = reactExports.useRef({
    layout,
    panelDataArray: [],
    panelDataArrayChanged: false
  });
  reactExports.useRef({
    didLogIdAndOrderWarning: false,
    didLogPanelConstraintsWarning: false,
    prevPanelIds: []
  });
  reactExports.useImperativeHandle(forwardedRef, () => ({
    getId: () => committedValuesRef.current.id,
    getLayout: () => {
      const {
        layout: layout2
      } = eagerValuesRef.current;
      return layout2;
    },
    setLayout: (unsafeLayout) => {
      const {
        onLayout: onLayout2
      } = committedValuesRef.current;
      const {
        layout: prevLayout,
        panelDataArray
      } = eagerValuesRef.current;
      const safeLayout = validatePanelGroupLayout({
        layout: unsafeLayout,
        panelConstraints: panelDataArray.map((panelData) => panelData.constraints)
      });
      if (!areEqual(prevLayout, safeLayout)) {
        setLayout(safeLayout);
        eagerValuesRef.current.layout = safeLayout;
        if (onLayout2) {
          onLayout2(safeLayout);
        }
        callPanelCallbacks(panelDataArray, safeLayout, panelIdToLastNotifiedSizeMapRef.current);
      }
    }
  }), []);
  useIsomorphicLayoutEffect(() => {
    committedValuesRef.current.autoSaveId = autoSaveId;
    committedValuesRef.current.direction = direction;
    committedValuesRef.current.dragState = dragState;
    committedValuesRef.current.id = groupId;
    committedValuesRef.current.onLayout = onLayout;
    committedValuesRef.current.storage = storage;
  });
  useWindowSplitterPanelGroupBehavior({
    committedValuesRef,
    eagerValuesRef,
    groupId,
    layout,
    panelDataArray: eagerValuesRef.current.panelDataArray,
    setLayout,
    panelGroupElement: panelGroupElementRef.current
  });
  reactExports.useEffect(() => {
    const {
      panelDataArray
    } = eagerValuesRef.current;
    if (autoSaveId) {
      if (layout.length === 0 || layout.length !== panelDataArray.length) {
        return;
      }
      let debouncedSave = debounceMap[autoSaveId];
      if (debouncedSave == null) {
        debouncedSave = debounce(savePanelGroupState, LOCAL_STORAGE_DEBOUNCE_INTERVAL);
        debounceMap[autoSaveId] = debouncedSave;
      }
      const clonedPanelDataArray = [...panelDataArray];
      const clonedPanelSizesBeforeCollapse = new Map(panelSizeBeforeCollapseRef.current);
      debouncedSave(autoSaveId, clonedPanelDataArray, clonedPanelSizesBeforeCollapse, layout, storage);
    }
  }, [autoSaveId, layout, storage]);
  reactExports.useEffect(() => {
  });
  const collapsePanel = reactExports.useCallback((panelData) => {
    const {
      onLayout: onLayout2
    } = committedValuesRef.current;
    const {
      layout: prevLayout,
      panelDataArray
    } = eagerValuesRef.current;
    if (panelData.constraints.collapsible) {
      const panelConstraintsArray = panelDataArray.map((panelData2) => panelData2.constraints);
      const {
        collapsedSize = 0,
        panelSize,
        pivotIndices
      } = panelDataHelper(panelDataArray, panelData, prevLayout);
      assert(panelSize != null, `Panel size not found for panel "${panelData.id}"`);
      if (!fuzzyNumbersEqual$1(panelSize, collapsedSize)) {
        panelSizeBeforeCollapseRef.current.set(panelData.id, panelSize);
        const isLastPanel = findPanelDataIndex(panelDataArray, panelData) === panelDataArray.length - 1;
        const delta = isLastPanel ? panelSize - collapsedSize : collapsedSize - panelSize;
        const nextLayout = adjustLayoutByDelta({
          delta,
          initialLayout: prevLayout,
          panelConstraints: panelConstraintsArray,
          pivotIndices,
          prevLayout,
          trigger: "imperative-api"
        });
        if (!compareLayouts(prevLayout, nextLayout)) {
          setLayout(nextLayout);
          eagerValuesRef.current.layout = nextLayout;
          if (onLayout2) {
            onLayout2(nextLayout);
          }
          callPanelCallbacks(panelDataArray, nextLayout, panelIdToLastNotifiedSizeMapRef.current);
        }
      }
    }
  }, []);
  const expandPanel = reactExports.useCallback((panelData, minSizeOverride) => {
    const {
      onLayout: onLayout2
    } = committedValuesRef.current;
    const {
      layout: prevLayout,
      panelDataArray
    } = eagerValuesRef.current;
    if (panelData.constraints.collapsible) {
      const panelConstraintsArray = panelDataArray.map((panelData2) => panelData2.constraints);
      const {
        collapsedSize = 0,
        panelSize = 0,
        minSize: minSizeFromProps = 0,
        pivotIndices
      } = panelDataHelper(panelDataArray, panelData, prevLayout);
      const minSize = minSizeOverride !== null && minSizeOverride !== void 0 ? minSizeOverride : minSizeFromProps;
      if (fuzzyNumbersEqual$1(panelSize, collapsedSize)) {
        const prevPanelSize = panelSizeBeforeCollapseRef.current.get(panelData.id);
        const baseSize = prevPanelSize != null && prevPanelSize >= minSize ? prevPanelSize : minSize;
        const isLastPanel = findPanelDataIndex(panelDataArray, panelData) === panelDataArray.length - 1;
        const delta = isLastPanel ? panelSize - baseSize : baseSize - panelSize;
        const nextLayout = adjustLayoutByDelta({
          delta,
          initialLayout: prevLayout,
          panelConstraints: panelConstraintsArray,
          pivotIndices,
          prevLayout,
          trigger: "imperative-api"
        });
        if (!compareLayouts(prevLayout, nextLayout)) {
          setLayout(nextLayout);
          eagerValuesRef.current.layout = nextLayout;
          if (onLayout2) {
            onLayout2(nextLayout);
          }
          callPanelCallbacks(panelDataArray, nextLayout, panelIdToLastNotifiedSizeMapRef.current);
        }
      }
    }
  }, []);
  const getPanelSize = reactExports.useCallback((panelData) => {
    const {
      layout: layout2,
      panelDataArray
    } = eagerValuesRef.current;
    const {
      panelSize
    } = panelDataHelper(panelDataArray, panelData, layout2);
    assert(panelSize != null, `Panel size not found for panel "${panelData.id}"`);
    return panelSize;
  }, []);
  const getPanelStyle = reactExports.useCallback((panelData, defaultSize) => {
    const {
      panelDataArray
    } = eagerValuesRef.current;
    const panelIndex = findPanelDataIndex(panelDataArray, panelData);
    return computePanelFlexBoxStyle({
      defaultSize,
      dragState,
      layout,
      panelData: panelDataArray,
      panelIndex
    });
  }, [dragState, layout]);
  const isPanelCollapsed = reactExports.useCallback((panelData) => {
    const {
      layout: layout2,
      panelDataArray
    } = eagerValuesRef.current;
    const {
      collapsedSize = 0,
      collapsible,
      panelSize
    } = panelDataHelper(panelDataArray, panelData, layout2);
    assert(panelSize != null, `Panel size not found for panel "${panelData.id}"`);
    return collapsible === true && fuzzyNumbersEqual$1(panelSize, collapsedSize);
  }, []);
  const isPanelExpanded = reactExports.useCallback((panelData) => {
    const {
      layout: layout2,
      panelDataArray
    } = eagerValuesRef.current;
    const {
      collapsedSize = 0,
      collapsible,
      panelSize
    } = panelDataHelper(panelDataArray, panelData, layout2);
    assert(panelSize != null, `Panel size not found for panel "${panelData.id}"`);
    return !collapsible || fuzzyCompareNumbers(panelSize, collapsedSize) > 0;
  }, []);
  const registerPanel = reactExports.useCallback((panelData) => {
    const {
      panelDataArray
    } = eagerValuesRef.current;
    panelDataArray.push(panelData);
    panelDataArray.sort((panelA, panelB) => {
      const orderA = panelA.order;
      const orderB = panelB.order;
      if (orderA == null && orderB == null) {
        return 0;
      } else if (orderA == null) {
        return -1;
      } else if (orderB == null) {
        return 1;
      } else {
        return orderA - orderB;
      }
    });
    eagerValuesRef.current.panelDataArrayChanged = true;
    forceUpdate();
  }, [forceUpdate]);
  useIsomorphicLayoutEffect(() => {
    if (eagerValuesRef.current.panelDataArrayChanged) {
      eagerValuesRef.current.panelDataArrayChanged = false;
      const {
        autoSaveId: autoSaveId2,
        onLayout: onLayout2,
        storage: storage2
      } = committedValuesRef.current;
      const {
        layout: prevLayout,
        panelDataArray
      } = eagerValuesRef.current;
      let unsafeLayout = null;
      if (autoSaveId2) {
        const state = loadPanelGroupState(autoSaveId2, panelDataArray, storage2);
        if (state) {
          panelSizeBeforeCollapseRef.current = new Map(Object.entries(state.expandToSizes));
          unsafeLayout = state.layout;
        }
      }
      if (unsafeLayout == null) {
        unsafeLayout = calculateUnsafeDefaultLayout({
          panelDataArray
        });
      }
      const nextLayout = validatePanelGroupLayout({
        layout: unsafeLayout,
        panelConstraints: panelDataArray.map((panelData) => panelData.constraints)
      });
      if (!areEqual(prevLayout, nextLayout)) {
        setLayout(nextLayout);
        eagerValuesRef.current.layout = nextLayout;
        if (onLayout2) {
          onLayout2(nextLayout);
        }
        callPanelCallbacks(panelDataArray, nextLayout, panelIdToLastNotifiedSizeMapRef.current);
      }
    }
  });
  useIsomorphicLayoutEffect(() => {
    const eagerValues = eagerValuesRef.current;
    return () => {
      eagerValues.layout = [];
    };
  }, []);
  const registerResizeHandle2 = reactExports.useCallback((dragHandleId) => {
    let isRTL = false;
    const panelGroupElement = panelGroupElementRef.current;
    if (panelGroupElement) {
      const style2 = window.getComputedStyle(panelGroupElement, null);
      if (style2.getPropertyValue("direction") === "rtl") {
        isRTL = true;
      }
    }
    return function resizeHandler(event) {
      event.preventDefault();
      const panelGroupElement2 = panelGroupElementRef.current;
      if (!panelGroupElement2) {
        return () => null;
      }
      const {
        direction: direction2,
        dragState: dragState2,
        id: groupId2,
        keyboardResizeBy: keyboardResizeBy2,
        onLayout: onLayout2
      } = committedValuesRef.current;
      const {
        layout: prevLayout,
        panelDataArray
      } = eagerValuesRef.current;
      const {
        initialLayout
      } = dragState2 !== null && dragState2 !== void 0 ? dragState2 : {};
      const pivotIndices = determinePivotIndices(groupId2, dragHandleId, panelGroupElement2);
      let delta = calculateDeltaPercentage(event, dragHandleId, direction2, dragState2, keyboardResizeBy2, panelGroupElement2);
      const isHorizontal = direction2 === "horizontal";
      if (isHorizontal && isRTL) {
        delta = -delta;
      }
      const panelConstraints = panelDataArray.map((panelData) => panelData.constraints);
      const nextLayout = adjustLayoutByDelta({
        delta,
        initialLayout: initialLayout !== null && initialLayout !== void 0 ? initialLayout : prevLayout,
        panelConstraints,
        pivotIndices,
        prevLayout,
        trigger: isKeyDown(event) ? "keyboard" : "mouse-or-touch"
      });
      const layoutChanged = !compareLayouts(prevLayout, nextLayout);
      if (isPointerEvent(event) || isMouseEvent(event)) {
        if (prevDeltaRef.current != delta) {
          prevDeltaRef.current = delta;
          if (!layoutChanged && delta !== 0) {
            if (isHorizontal) {
              reportConstraintsViolation(dragHandleId, delta < 0 ? EXCEEDED_HORIZONTAL_MIN : EXCEEDED_HORIZONTAL_MAX);
            } else {
              reportConstraintsViolation(dragHandleId, delta < 0 ? EXCEEDED_VERTICAL_MIN : EXCEEDED_VERTICAL_MAX);
            }
          } else {
            reportConstraintsViolation(dragHandleId, 0);
          }
        }
      }
      if (layoutChanged) {
        setLayout(nextLayout);
        eagerValuesRef.current.layout = nextLayout;
        if (onLayout2) {
          onLayout2(nextLayout);
        }
        callPanelCallbacks(panelDataArray, nextLayout, panelIdToLastNotifiedSizeMapRef.current);
      }
    };
  }, []);
  const resizePanel2 = reactExports.useCallback((panelData, unsafePanelSize) => {
    const {
      onLayout: onLayout2
    } = committedValuesRef.current;
    const {
      layout: prevLayout,
      panelDataArray
    } = eagerValuesRef.current;
    const panelConstraintsArray = panelDataArray.map((panelData2) => panelData2.constraints);
    const {
      panelSize,
      pivotIndices
    } = panelDataHelper(panelDataArray, panelData, prevLayout);
    assert(panelSize != null, `Panel size not found for panel "${panelData.id}"`);
    const isLastPanel = findPanelDataIndex(panelDataArray, panelData) === panelDataArray.length - 1;
    const delta = isLastPanel ? panelSize - unsafePanelSize : unsafePanelSize - panelSize;
    const nextLayout = adjustLayoutByDelta({
      delta,
      initialLayout: prevLayout,
      panelConstraints: panelConstraintsArray,
      pivotIndices,
      prevLayout,
      trigger: "imperative-api"
    });
    if (!compareLayouts(prevLayout, nextLayout)) {
      setLayout(nextLayout);
      eagerValuesRef.current.layout = nextLayout;
      if (onLayout2) {
        onLayout2(nextLayout);
      }
      callPanelCallbacks(panelDataArray, nextLayout, panelIdToLastNotifiedSizeMapRef.current);
    }
  }, []);
  const reevaluatePanelConstraints = reactExports.useCallback((panelData, prevConstraints) => {
    const {
      layout: layout2,
      panelDataArray
    } = eagerValuesRef.current;
    const {
      collapsedSize: prevCollapsedSize = 0,
      collapsible: prevCollapsible
    } = prevConstraints;
    const {
      collapsedSize: nextCollapsedSize = 0,
      collapsible: nextCollapsible,
      maxSize: nextMaxSize = 100,
      minSize: nextMinSize = 0
    } = panelData.constraints;
    const {
      panelSize: prevPanelSize
    } = panelDataHelper(panelDataArray, panelData, layout2);
    if (prevPanelSize == null) {
      return;
    }
    if (prevCollapsible && nextCollapsible && fuzzyNumbersEqual$1(prevPanelSize, prevCollapsedSize)) {
      if (!fuzzyNumbersEqual$1(prevCollapsedSize, nextCollapsedSize)) {
        resizePanel2(panelData, nextCollapsedSize);
      }
    } else if (prevPanelSize < nextMinSize) {
      resizePanel2(panelData, nextMinSize);
    } else if (prevPanelSize > nextMaxSize) {
      resizePanel2(panelData, nextMaxSize);
    }
  }, [resizePanel2]);
  const startDragging = reactExports.useCallback((dragHandleId, event) => {
    const {
      direction: direction2
    } = committedValuesRef.current;
    const {
      layout: layout2
    } = eagerValuesRef.current;
    if (!panelGroupElementRef.current) {
      return;
    }
    const handleElement = getResizeHandleElement(dragHandleId, panelGroupElementRef.current);
    assert(handleElement, `Drag handle element not found for id "${dragHandleId}"`);
    const initialCursorPosition = getResizeEventCursorPosition(direction2, event);
    setDragState({
      dragHandleId,
      dragHandleRect: handleElement.getBoundingClientRect(),
      initialCursorPosition,
      initialLayout: layout2
    });
  }, []);
  const stopDragging = reactExports.useCallback(() => {
    setDragState(null);
  }, []);
  const unregisterPanel = reactExports.useCallback((panelData) => {
    const {
      panelDataArray
    } = eagerValuesRef.current;
    const index = findPanelDataIndex(panelDataArray, panelData);
    if (index >= 0) {
      panelDataArray.splice(index, 1);
      delete panelIdToLastNotifiedSizeMapRef.current[panelData.id];
      eagerValuesRef.current.panelDataArrayChanged = true;
      forceUpdate();
    }
  }, [forceUpdate]);
  const context = reactExports.useMemo(() => ({
    collapsePanel,
    direction,
    dragState,
    expandPanel,
    getPanelSize,
    getPanelStyle,
    groupId,
    isPanelCollapsed,
    isPanelExpanded,
    reevaluatePanelConstraints,
    registerPanel,
    registerResizeHandle: registerResizeHandle2,
    resizePanel: resizePanel2,
    startDragging,
    stopDragging,
    unregisterPanel,
    panelGroupElement: panelGroupElementRef.current
  }), [collapsePanel, dragState, direction, expandPanel, getPanelSize, getPanelStyle, groupId, isPanelCollapsed, isPanelExpanded, reevaluatePanelConstraints, registerPanel, registerResizeHandle2, resizePanel2, startDragging, stopDragging, unregisterPanel]);
  const style = {
    display: "flex",
    flexDirection: direction === "horizontal" ? "row" : "column",
    height: "100%",
    overflow: "hidden",
    width: "100%"
  };
  return reactExports.createElement(PanelGroupContext.Provider, {
    value: context
  }, reactExports.createElement(Type, {
    ...rest,
    children,
    className: classNameFromProps,
    id: idFromProps,
    ref: panelGroupElementRef,
    style: {
      ...style,
      ...styleFromProps
    },
    // CSS selectors
    [DATA_ATTRIBUTES.group]: "",
    [DATA_ATTRIBUTES.groupDirection]: direction,
    [DATA_ATTRIBUTES.groupId]: groupId
  }));
}
const PanelGroup = reactExports.forwardRef((props2, ref) => reactExports.createElement(PanelGroupWithForwardedRef, {
  ...props2,
  forwardedRef: ref
}));
PanelGroupWithForwardedRef.displayName = "PanelGroup";
PanelGroup.displayName = "forwardRef(PanelGroup)";
function findPanelDataIndex(panelDataArray, panelData) {
  return panelDataArray.findIndex((prevPanelData) => prevPanelData === panelData || prevPanelData.id === panelData.id);
}
function panelDataHelper(panelDataArray, panelData, layout) {
  const panelIndex = findPanelDataIndex(panelDataArray, panelData);
  const isLastPanel = panelIndex === panelDataArray.length - 1;
  const pivotIndices = isLastPanel ? [panelIndex - 1, panelIndex] : [panelIndex, panelIndex + 1];
  const panelSize = layout[panelIndex];
  return {
    ...panelData.constraints,
    panelSize,
    pivotIndices
  };
}
function useWindowSplitterResizeHandlerBehavior({
  disabled,
  handleId,
  resizeHandler,
  panelGroupElement
}) {
  reactExports.useEffect(() => {
    if (disabled || resizeHandler == null || panelGroupElement == null) {
      return;
    }
    const handleElement = getResizeHandleElement(handleId, panelGroupElement);
    if (handleElement == null) {
      return;
    }
    const onKeyDown = (event) => {
      if (event.defaultPrevented) {
        return;
      }
      switch (event.key) {
        case "ArrowDown":
        case "ArrowLeft":
        case "ArrowRight":
        case "ArrowUp":
        case "End":
        case "Home": {
          event.preventDefault();
          resizeHandler(event);
          break;
        }
        case "F6": {
          event.preventDefault();
          const groupId = handleElement.getAttribute(DATA_ATTRIBUTES.groupId);
          assert(groupId, `No group element found for id "${groupId}"`);
          const handles = getResizeHandleElementsForGroup(groupId, panelGroupElement);
          const index = getResizeHandleElementIndex(groupId, handleId, panelGroupElement);
          assert(index !== null, `No resize element found for id "${handleId}"`);
          const nextIndex = event.shiftKey ? index > 0 ? index - 1 : handles.length - 1 : index + 1 < handles.length ? index + 1 : 0;
          const nextHandle = handles[nextIndex];
          nextHandle.focus();
          break;
        }
      }
    };
    handleElement.addEventListener("keydown", onKeyDown);
    return () => {
      handleElement.removeEventListener("keydown", onKeyDown);
    };
  }, [panelGroupElement, disabled, handleId, resizeHandler]);
}
function PanelResizeHandle({
  children = null,
  className: classNameFromProps = "",
  disabled = false,
  hitAreaMargins,
  id: idFromProps,
  onBlur,
  onClick,
  onDragging,
  onFocus,
  onPointerDown,
  onPointerUp,
  style: styleFromProps = {},
  tabIndex = 0,
  tagName: Type = "div",
  ...rest
}) {
  var _hitAreaMargins$coars, _hitAreaMargins$fine;
  const elementRef = reactExports.useRef(null);
  const callbacksRef = reactExports.useRef({
    onClick,
    onDragging,
    onPointerDown,
    onPointerUp
  });
  reactExports.useEffect(() => {
    callbacksRef.current.onClick = onClick;
    callbacksRef.current.onDragging = onDragging;
    callbacksRef.current.onPointerDown = onPointerDown;
    callbacksRef.current.onPointerUp = onPointerUp;
  });
  const panelGroupContext = reactExports.useContext(PanelGroupContext);
  if (panelGroupContext === null) {
    throw Error(`PanelResizeHandle components must be rendered within a PanelGroup container`);
  }
  const {
    direction,
    groupId,
    registerResizeHandle: registerResizeHandleWithParentGroup,
    startDragging,
    stopDragging,
    panelGroupElement
  } = panelGroupContext;
  const resizeHandleId = useUniqueId(idFromProps);
  const [state, setState] = reactExports.useState("inactive");
  const [isFocused, setIsFocused] = reactExports.useState(false);
  const [resizeHandler, setResizeHandler] = reactExports.useState(null);
  const committedValuesRef = reactExports.useRef({
    state
  });
  useIsomorphicLayoutEffect(() => {
    committedValuesRef.current.state = state;
  });
  reactExports.useEffect(() => {
    if (disabled) {
      setResizeHandler(null);
    } else {
      const resizeHandler2 = registerResizeHandleWithParentGroup(resizeHandleId);
      setResizeHandler(() => resizeHandler2);
    }
  }, [disabled, resizeHandleId, registerResizeHandleWithParentGroup]);
  const coarseHitAreaMargins = (_hitAreaMargins$coars = hitAreaMargins === null || hitAreaMargins === void 0 ? void 0 : hitAreaMargins.coarse) !== null && _hitAreaMargins$coars !== void 0 ? _hitAreaMargins$coars : 15;
  const fineHitAreaMargins = (_hitAreaMargins$fine = hitAreaMargins === null || hitAreaMargins === void 0 ? void 0 : hitAreaMargins.fine) !== null && _hitAreaMargins$fine !== void 0 ? _hitAreaMargins$fine : 5;
  reactExports.useEffect(() => {
    if (disabled || resizeHandler == null) {
      return;
    }
    const element = elementRef.current;
    assert(element, "Element ref not attached");
    let didMove = false;
    const setResizeHandlerState = (action, isActive, event) => {
      if (!isActive) {
        setState("inactive");
        return;
      }
      switch (action) {
        case "down": {
          setState("drag");
          didMove = false;
          assert(event, 'Expected event to be defined for "down" action');
          startDragging(resizeHandleId, event);
          const {
            onDragging: onDragging2,
            onPointerDown: onPointerDown2
          } = callbacksRef.current;
          onDragging2 === null || onDragging2 === void 0 ? void 0 : onDragging2(true);
          onPointerDown2 === null || onPointerDown2 === void 0 ? void 0 : onPointerDown2();
          break;
        }
        case "move": {
          const {
            state: state2
          } = committedValuesRef.current;
          didMove = true;
          if (state2 !== "drag") {
            setState("hover");
          }
          assert(event, 'Expected event to be defined for "move" action');
          resizeHandler(event);
          break;
        }
        case "up": {
          setState("hover");
          stopDragging();
          const {
            onClick: onClick2,
            onDragging: onDragging2,
            onPointerUp: onPointerUp2
          } = callbacksRef.current;
          onDragging2 === null || onDragging2 === void 0 ? void 0 : onDragging2(false);
          onPointerUp2 === null || onPointerUp2 === void 0 ? void 0 : onPointerUp2();
          if (!didMove) {
            onClick2 === null || onClick2 === void 0 ? void 0 : onClick2();
          }
          break;
        }
      }
    };
    return registerResizeHandle(resizeHandleId, element, direction, {
      coarse: coarseHitAreaMargins,
      fine: fineHitAreaMargins
    }, setResizeHandlerState);
  }, [coarseHitAreaMargins, direction, disabled, fineHitAreaMargins, registerResizeHandleWithParentGroup, resizeHandleId, resizeHandler, startDragging, stopDragging]);
  useWindowSplitterResizeHandlerBehavior({
    disabled,
    handleId: resizeHandleId,
    resizeHandler,
    panelGroupElement
  });
  const style = {
    touchAction: "none",
    userSelect: "none"
  };
  return reactExports.createElement(Type, {
    ...rest,
    children,
    className: classNameFromProps,
    id: idFromProps,
    onBlur: () => {
      setIsFocused(false);
      onBlur === null || onBlur === void 0 ? void 0 : onBlur();
    },
    onFocus: () => {
      setIsFocused(true);
      onFocus === null || onFocus === void 0 ? void 0 : onFocus();
    },
    ref: elementRef,
    role: "separator",
    style: {
      ...style,
      ...styleFromProps
    },
    tabIndex,
    // CSS selectors
    [DATA_ATTRIBUTES.groupDirection]: direction,
    [DATA_ATTRIBUTES.groupId]: groupId,
    [DATA_ATTRIBUTES.resizeHandle]: "",
    [DATA_ATTRIBUTES.resizeHandleActive]: state === "drag" ? "pointer" : isFocused ? "keyboard" : void 0,
    [DATA_ATTRIBUTES.resizeHandleEnabled]: !disabled,
    [DATA_ATTRIBUTES.resizeHandleId]: resizeHandleId,
    [DATA_ATTRIBUTES.resizeHandleState]: state
  });
}
PanelResizeHandle.displayName = "PanelResizeHandle";
function ResizablePanelGroup({
  className,
  ...props2
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    PanelGroup,
    {
      "data-slot": "resizable-panel-group",
      className: cn(
        "flex h-full w-full data-[panel-group-direction=vertical]:flex-col",
        className
      ),
      ...props2
    }
  );
}
function ResizablePanel({
  ...props2
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Panel, { "data-slot": "resizable-panel", ...props2 });
}
function ResizableHandle({
  withHandle,
  className,
  ...props2
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    PanelResizeHandle,
    {
      "data-slot": "resizable-handle",
      className: cn(
        "bg-border focus-visible:ring-ring relative flex w-px items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:outline-hidden data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:left-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:translate-x-0 data-[panel-group-direction=vertical]:after:-translate-y-1/2 [&[data-panel-group-direction=vertical]>div]:rotate-90",
        className
      ),
      ...props2,
      children: withHandle && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-border z-10 flex h-4 w-3 items-center justify-center rounded-xs border", children: /* @__PURE__ */ jsxRuntimeExports.jsx(GripVertical, { className: "size-2.5" }) })
    }
  );
}
const initialState = {
  environment: "localKenya",
  apiEndpointUrl: "",
  databaseHost: "",
  awsRegion: "",
  clientApiKey: "",
  engine: "postgresql",
  engineVersion: "17.x",
  dbName: "",
  sessionTokenExpiry: "twentyFourHours",
  dataResidency: null,
  backupRegion: null,
  connectionTestStatus: "idle",
  urlAutocorrectBannerDismissed: false
};
const useDataVaultStore = create()(
  persist(
    (set) => ({
      ...initialState,
      setEnvironment: (environment) => set({ environment }),
      setApiEndpointUrl: (apiEndpointUrl) => set({ apiEndpointUrl }),
      setDatabaseHost: (databaseHost) => set({ databaseHost }),
      setAwsRegion: (awsRegion) => set({ awsRegion }),
      setClientApiKey: (clientApiKey) => set({ clientApiKey }),
      setEngine: (engine) => set({ engine }),
      setEngineVersion: (engineVersion) => set({ engineVersion }),
      setDbName: (dbName) => set({ dbName }),
      setSessionTokenExpiry: (sessionTokenExpiry) => set({ sessionTokenExpiry }),
      setDataResidency: (dataResidency) => set({ dataResidency }),
      setBackupRegion: (backupRegion) => set({ backupRegion }),
      setConnectionTestStatus: (connectionTestStatus) => set({ connectionTestStatus }),
      setUrlAutocorrectBannerDismissed: (urlAutocorrectBannerDismissed) => set({ urlAutocorrectBannerDismissed }),
      reset: () => set({ ...initialState })
    }),
    {
      name: "phelp-data-vault",
      // Bumped to 6 to FORCE the migrate function to run for every existing
      // user on their next load. The root cause of the persistent malformed
      // API Gateway Health URL (https://https://[https://host](https://host))
      // was that the v5 migration only ran for users whose localStorage was at
      // version < 5. Once a user's cache reached version 5 (either via the v5
      // migration or via a fresh install), the migrate function NEVER ran again
      // — even if the malformed value was re-polluted into localStorage AFTER
      // the v5 migration (by the canister fetch writing the raw malformed
      // value back into the store, which then persisted back to localStorage
      // at version 5). So the stale malformed value survived every subsequent
      // same-version load because Zustand persist skips migrate() when
      // fromVersion === version.
      //
      // The v6 migration fixes this by running an UNCONDITIONAL
      // sanitizeApiGatewayUrl pass on apiEndpointUrl for ANY fromVersion < 6
      // — including fromVersion === 5. This guarantees the stale malformed
      // value in localStorage is cleaned on the very next page load for every
      // user, regardless of which version their cache is at. The
      // onRehydrateStorage hook below provides a same-version safety net for
      // any future re-pollution.
      //
      // The migrate function:
      //   - fromVersion < 3: resets the five variant fields to their camelCase
      //     defaults AND sanitizes apiEndpointUrl / databaseHost via the
      //     bare-string sanitizers from @/lib/sanitize-url so stale
      //     pre-sanitizer values (stray invisible chars, smart quotes,
      //     duplicated https:// prefixes, markdown link syntax) are cleaned
      //     eagerly on load.
      //   - fromVersion < 4: re-sanitizes apiEndpointUrl only. The variant
      //     fields are left untouched (they were already canonicalized by the
      //     v3 migration) and databaseHost is left untouched (its
      //     onRehydrateStorage hook was already working). This branch existed
      //     solely to flush the malformed apiEndpointUrl values that the v3
      //     onRehydrateStorage hook failed to persist.
      //   - fromVersion < 5: re-sanitizes apiEndpointUrl only. Same shape as
      //     the v4 branch — a fresh sanitization pass on the upgrade so any
      //     malformed value that slipped in via the re-pollution gap (canister
      //     fetch writing the raw malformed value back into the store AFTER
      //     the v4 migration cleaned localStorage) is flushed on the next
      //     load. The variant fields and databaseHost are left untouched.
      //   - fromVersion < 6 (covers fromVersion === 5): UNCONDITIONALLY
      //     re-sanitizes apiEndpointUrl. This is the definitive root-cause
      //     fix — it runs for every user whose cache is at version 5 (the
      //     population that was NOT being cleaned because migrate() was
      //     skipped when fromVersion === version === 5). The variant fields
      //     and databaseHost are left untouched (already canonical from the
      //     v3 migration / their own onRehydrateStorage hook).
      //   - fromVersion < 7 (covers fromVersion === 6): UNCONDITIONALLY
      //     hard-overrides apiEndpointUrl to CANONICAL_API_ENDPOINT_URL AND
      //     initializes the new `urlAutocorrectBannerDismissed` flag to false.
      //     The flag is a one-time dismissible confirmation banner shown on the
      //     Developer Suite page when the API Gateway Health URL has been
      //     auto-corrected from a malformed value to the clean URL. Because
      //     the flag did not exist in v6 caches, an existing user upgrading
      //     to v7 would otherwise hydrate with `undefined` for the flag,
      //     which falsy-coerces correctly in the banner visibility check
      //     (`!dismissed`), but we set it explicitly to `false` here so the
      //     persisted shape is canonical and the banner shows once for every
      //     existing user (matching the requirement that the banner appears
      //     once per user). The unconditional apiEndpointUrl hard-override
      //     mirrors the v6 branch per the known migrate() pitfall: bumping
      //     the persist version forces migrate() to run on every existing
      //     user's next load, and the override must NOT be gated on
      //     fromVersion (it runs for fromVersion === 6 too) so any stale
      //     malformed value that slipped back into a v6 cache is replaced
      //     with the canonical constant on the upgrade to v7. The variant
      //     fields and databaseHost are left untouched (already canonical
      //     from the v3 migration / their own onRehydrateStorage hook).
      //   - fromVersion < 8 (covers fromVersion === 7): UNCONDITIONALLY
      //     hard-overrides apiEndpointUrl to CANONICAL_API_ENDPOINT_URL. This
      //     is the permanent hardwired fix — not another sanitizer. The v7
      //     branch only re-sanitized, which left a non-canonical-but-clean
      //     value (e.g. a wrong host or path) in place. The v8 branch forces
      //     the constant regardless of the prior value's shape, so every
      //     existing user's migrate() runs on the upgrade to v8 and writes
      //     the constant into localStorage. The variant fields and
      //     databaseHost are left untouched (already canonical from the v3
      //     migration / their own onRehydrateStorage hook).
      // Non-URL fields are preserved verbatim from ...prev in all branches.
      version: 8,
      migrate: (persistedState, fromVersion) => {
        if (persistedState && typeof persistedState === "object") {
          const prev = persistedState;
          if (fromVersion < 3) {
            const prevApiEndpointUrl = typeof prev.apiEndpointUrl === "string" ? prev.apiEndpointUrl : "";
            const prevDatabaseHost = typeof prev.databaseHost === "string" ? prev.databaseHost : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl),
              databaseHost: sanitizeDatabaseHost(prevDatabaseHost),
              // Reset the five variant fields to their camelCase defaults
              // from `initialState`. Non-variant fields (awsRegion,
              // clientApiKey, engineVersion, dbName, connectionTestStatus)
              // are preserved across the migration via the ...prev spread
              // above.
              environment: initialState.environment,
              engine: initialState.engine,
              sessionTokenExpiry: initialState.sessionTokenExpiry,
              dataResidency: initialState.dataResidency,
              backupRegion: initialState.backupRegion
            };
          }
          if (fromVersion < 4) {
            const prevApiEndpointUrl = typeof prev.apiEndpointUrl === "string" ? prev.apiEndpointUrl : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl)
            };
          }
          if (fromVersion < 5) {
            const prevApiEndpointUrl = typeof prev.apiEndpointUrl === "string" ? prev.apiEndpointUrl : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl)
            };
          }
          if (fromVersion < 6) {
            const prevApiEndpointUrl = typeof prev.apiEndpointUrl === "string" ? prev.apiEndpointUrl : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl)
            };
          }
          if (fromVersion < 7) {
            return {
              ...prev,
              apiEndpointUrl: CANONICAL_API_ENDPOINT_URL,
              urlAutocorrectBannerDismissed: false
            };
          }
          if (fromVersion < 8) {
            return {
              ...prev,
              apiEndpointUrl: CANONICAL_API_ENDPOINT_URL
            };
          }
        }
        return persistedState;
      },
      // Persist only the form fields and connection-test status. The client
      // API key is intentionally excluded so a plaintext secret is never
      // written to localStorage; callers re-enter or regenerate it after a
      // reload. databaseHost is a non-sensitive raw TCP hostname (no scheme)
      // and is persisted alongside the other form fields.
      partialize: (state) => ({
        environment: state.environment,
        apiEndpointUrl: state.apiEndpointUrl,
        databaseHost: state.databaseHost,
        awsRegion: state.awsRegion,
        engine: state.engine,
        engineVersion: state.engineVersion,
        dbName: state.dbName,
        sessionTokenExpiry: state.sessionTokenExpiry,
        dataResidency: state.dataResidency,
        backupRegion: state.backupRegion,
        connectionTestStatus: state.connectionTestStatus,
        urlAutocorrectBannerDismissed: state.urlAutocorrectBannerDismissed
      }),
      // onRehydrateStorage runs AFTER the persisted state is merged into the
      // store. We use it to hard-override apiEndpointUrl to
      // CANONICAL_API_ENDPOINT_URL on every load so any stale malformed value
      // (stray invisible chars, smart quotes, duplicated https:// prefixes,
      // Markdown link syntax such as `https://https://[url](url)`, OR simply
      // a non-canonical-but-clean value such as a wrong host or path) that
      // was written to localStorage by an older build is replaced with the
      // canonical constant eagerly on initial hydration — not only when the
      // user opens the Data Vault tab. This complements the version-bumped
      // migrate function (which only runs once on a version bump) by covering
      // same-version rehydrations of already-stale values. databaseHost is
      // still re-sanitized (not hard-overridden) because it is a raw TCP
      // hostname with no canonical constant.
      //
      // IMPLEMENTATION NOTE: the previous implementation mutated
      // `state.apiEndpointUrl` in place. Zustand's persist middleware does
      // NOT observe in-place mutations of the rehydrated state object — it
      // only persists values that flow through `set()`. So the cleaned value
      // was visible in memory for the session but was never written back to
      // localStorage, and the same malformed value was rehydrated on every
      // subsequent load. The fix is to call `useDataVaultStore.setState()`
      // with the constant when it differs from the rehydrated value. This
      // both updates the in-memory state AND triggers the persist middleware
      // to flush the canonical value to localStorage on the next write, so
      // the constant survives across reloads. We only call setState when the
      // rehydrated value actually differs, to avoid a redundant persist
      // write on every load when the value is already the constant.
      //
      // MALFORMATION GUARD: in addition to the `!== CANONICAL` check, we
      // explicitly guard with `isMalformedApiGatewayUrl` so that even a
      // value the sanitizer could not fully clean (e.g. a pathological form
      // that survives sanitization) is still replaced with the constant via
      // setState. This is the same predicate the Test Connection guard uses,
      // applied here at the persist-cache boundary so a malformed value
      // never reaches the form on a same-version rehydrate.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const next = {};
        if (typeof state.apiEndpointUrl === "string") {
          if (state.apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
            next.apiEndpointUrl = CANONICAL_API_ENDPOINT_URL;
          } else if (isMalformedApiGatewayUrl(state.apiEndpointUrl)) {
            next.apiEndpointUrl = CANONICAL_API_ENDPOINT_URL;
          }
        }
        if (typeof state.databaseHost === "string") {
          const cleaned = sanitizeDatabaseHost(state.databaseHost);
          if (cleaned !== state.databaseHost) {
            next.databaseHost = cleaned;
          }
        }
        if (Object.keys(next).length > 0) {
          useDataVaultStore.setState(next);
        }
      }
    }
  )
);
const DEFAULT_DOCKED_VIEWS = ["member", "doctor"];
const useDeveloperStore = create()(
  persist(
    (set) => ({
      paneCount: 2,
      dockedViews: DEFAULT_DOCKED_VIEWS,
      notes: [],
      featureDrafts: [],
      feedbackSubmissions: [],
      myFeedback: [],
      setPaneCount: (n) => set((state) => {
        const paneCount = Math.max(1, Math.min(4, Math.floor(n)));
        const next = [...state.dockedViews];
        while (next.length < paneCount) {
          next.push(DEFAULT_DOCKED_VIEWS[next.length] ?? "member");
        }
        if (next.length > paneCount) {
          next.length = paneCount;
        }
        return { paneCount, dockedViews: next };
      }),
      setDockedView: (paneIndex, viewKey) => set((state) => {
        if (paneIndex < 0 || paneIndex >= state.dockedViews.length)
          return state;
        const dockedViews = [...state.dockedViews];
        dockedViews[paneIndex] = viewKey;
        return { dockedViews };
      }),
      removePane: (paneIndex) => set((state) => {
        if (state.dockedViews.length <= 1)
          return { paneCount: 1, dockedViews: [state.dockedViews[0]] };
        const dockedViews = state.dockedViews.filter(
          (_, i) => i !== paneIndex
        );
        return { paneCount: dockedViews.length, dockedViews };
      }),
      addNote: (note) => set((state) => ({ notes: [note, ...state.notes] })),
      deleteNote: (id) => set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),
      addFeatureDraft: (draft) => set((state) => ({ featureDrafts: [draft, ...state.featureDrafts] })),
      deleteFeatureDraft: (id) => set((state) => ({
        featureDrafts: state.featureDrafts.filter((d) => d.id !== id)
      })),
      setFeedbackSubmissions: (list) => set({ feedbackSubmissions: list }),
      setMyFeedback: (list) => set({ myFeedback: list }),
      updateFeedbackStatus: (id, status, dismissReason) => set((state) => ({
        feedbackSubmissions: state.feedbackSubmissions.map(
          (f) => f.id === id ? { ...f, status, dismissReason } : f
        ),
        myFeedback: state.myFeedback.map(
          (f) => f.id === id ? { ...f, status, dismissReason } : f
        )
      }))
    }),
    {
      name: "phelp-developer-layout",
      // Only persist the layout; notes, drafts, and feedback are backend-owned.
      partialize: (state) => ({
        paneCount: state.paneCount,
        dockedViews: state.dockedViews
      })
    }
  )
);
const VIEWS = [
  {
    key: "member",
    labelKey: "developer.suite.views.member",
    role: "Member",
    icon: LayoutDashboard,
    Component: MemberHomePage
  },
  {
    key: "hospital",
    labelKey: "developer.suite.views.hospital",
    role: "Hospital",
    icon: Building2,
    Component: ProviderHospitalPage
  },
  {
    key: "doctor",
    labelKey: "developer.suite.views.doctor",
    role: "Doctor",
    icon: Stethoscope,
    Component: ProviderDoctorPage
  },
  {
    key: "ambulance",
    labelKey: "developer.suite.views.ambulance",
    role: "Ambulance",
    icon: Ambulance,
    Component: ProviderAmbulancePage
  },
  {
    key: "healthAgent",
    labelKey: "developer.suite.views.healthAgent",
    role: "Health Agent",
    icon: HeartPulse,
    Component: TriagePage
  },
  {
    key: "crowdfund",
    labelKey: "developer.suite.views.crowdfund",
    role: "Crowdfund",
    icon: Coins,
    Component: CrowdfundingPage
  }
];
const VIEW_BY_KEY = Object.fromEntries(
  VIEWS.map((v) => [v.key, v])
);
const LAYOUT_OPTIONS = [
  { count: 2, labelKey: "developer.suite.layout.2panes", Icon: Columns2 },
  { count: 3, labelKey: "developer.suite.layout.3panes", Icon: Columns3 },
  { count: 4, labelKey: "developer.suite.layout.4panes", Icon: Columns4 }
];
function DeveloperSuitePage() {
  const t = useT();
  const paneCount = useDeveloperStore((s) => s.paneCount);
  const dockedViews = useDeveloperStore((s) => s.dockedViews);
  const setPaneCount = useDeveloperStore((s) => s.setPaneCount);
  const setDockedView = useDeveloperStore((s) => s.setDockedView);
  const removePane = useDeveloperStore((s) => s.removePane);
  const [drawerOpen, setDrawerOpen] = reactExports.useState(false);
  const [activeTab, setActiveTab] = reactExports.useState("workspace");
  function dockView(viewKey) {
    const idx = dockedViews.indexOf(viewKey);
    if (idx !== -1) return;
    setDockedView(0, viewKey);
  }
  function handleReplace(paneIndex, viewKey) {
    setDockedView(paneIndex, viewKey);
  }
  function handleRemove(paneIndex) {
    removePane(paneIndex);
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-background flex min-h-screen flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "bg-background sticky top-0 z-30", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-[1600px] px-4 pt-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card rounded-lg border p-4",
          "data-ocid": "developer.suite.header_card",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h1",
                {
                  className: "text-foreground font-display text-xl font-bold tracking-tight",
                  "data-ocid": "developer.suite.title",
                  children: t("developer.suite.title")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: "bg-gradient-master text-white inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-master",
                  "data-ocid": "developer.suite.master_pill",
                  children: t("developer.suite.superAdmin")
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ml-auto flex items-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "fieldset",
                {
                  className: "bg-dev-seg border-dev-seg inline-flex items-center gap-1 rounded-lg border p-1",
                  "aria-label": t("developer.suite.layout.2panes"),
                  "data-ocid": "developer.suite.layout_selector",
                  children: LAYOUT_OPTIONS.map(({ count, labelKey, Icon }) => {
                    const active = paneCount === count;
                    return /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setPaneCount(count),
                        "aria-pressed": active,
                        title: t(labelKey),
                        "aria-label": t(labelKey),
                        "data-ocid": `developer.suite.layout.${count}panes`,
                        className: `inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "bg-dev-seg-active text-dev-tab-active border-dev-seg shadow-sm" : "text-dev-seg bg-dev-tab-hover hover:text-dev-tab-active"}`,
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "size-4" })
                      },
                      count
                    );
                  })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "bg-dev-tool border-dev-tool inline-flex items-center gap-1 rounded-lg border p-1",
                  "data-ocid": "developer.suite.tool_group",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: () => setDrawerOpen((v) => !v),
                        "data-ocid": "developer.suite.notes_button",
                        "aria-expanded": drawerOpen,
                        title: t("developer.suite.developerNotes"),
                        "aria-label": t("developer.suite.developerNotes"),
                        className: "text-dev-tool bg-dev-tool-hover inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(NotebookPen, { className: "size-4" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: t("developer.suite.developerNotes") })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      Link,
                      {
                        to: "/developer/improvement-hub",
                        "data-ocid": "developer.suite.improvement_hub_link",
                        title: t("developer.suite.improvementHub"),
                        "aria-label": t("developer.suite.improvementHub"),
                        className: "text-dev-tool bg-dev-tool-hover inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Lightbulb, { className: "size-4" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: t("developer.suite.improvementHub") })
                        ]
                      }
                    )
                  ]
                }
              )
            ] })
          ] })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card mt-6 rounded-lg border p-4",
          "data-ocid": "developer.suite.role_context_card",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "text-foreground text-sm font-semibold",
                "data-ocid": "developer.suite.view_context_label",
                children: t("developer.suite.viewContext")
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Select,
              {
                value: dockedViews[0] ?? "",
                onValueChange: (value) => dockView(value),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SelectTrigger,
                    {
                      "data-ocid": "developer.suite.view_context_select",
                      "aria-label": t("developer.suite.viewContext"),
                      className: "bg-dev-dropdown-trigger border-dev-dropdown-trigger bg-dev-dropdown-trigger-hover text-dev-dropdown-trigger-accent h-9 w-56 border font-medium",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        SelectValue,
                        {
                          placeholder: t("developer.suite.viewContextPlaceholder")
                        }
                      )
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: VIEWS.map(({ key, labelKey, icon: Icon }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SelectItem,
                    {
                      value: key,
                      "data-ocid": `developer.suite.view.${key}`,
                      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "size-3.5" }),
                        t(labelKey)
                      ] })
                    },
                    key
                  )) })
                ]
              }
            )
          ] })
        }
      )
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "bg-background flex-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-[1600px] px-4 pb-4 pt-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "bg-dev-suite-card border-dev-suite-card shadow-dev-suite-card rounded-lg border p-4",
        "data-ocid": "developer.suite.tabs_card",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Tabs,
          {
            value: activeTab,
            onValueChange: setActiveTab,
            className: "flex flex-col gap-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                TabsList,
                {
                  "data-ocid": "developer.suite.tabs",
                  className: "bg-dev-tab-strip h-auto w-full justify-start gap-6 rounded-none border-0 bg-transparent p-0 shadow-none",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TabsTrigger,
                      {
                        value: "workspace",
                        "data-ocid": "developer.suite.tab.workspace",
                        className: "text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none",
                        children: t("developer.suite.tab.workspace")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TabsTrigger,
                      {
                        value: "add-feature",
                        "data-ocid": "developer.suite.tab.add_feature",
                        className: "text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none",
                        children: t("developer.suite.tab.addFeature")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TabsTrigger,
                      {
                        value: "integrations",
                        "data-ocid": "developer.suite.tab.integrations",
                        className: "text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none",
                        children: t("developer.suite.tab.integrations")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TabsTrigger,
                      {
                        value: "cache",
                        "data-ocid": "developer.suite.tab.cache",
                        className: "text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none",
                        children: t("developer.suite.tab.cache")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TabsTrigger,
                      {
                        value: "data-vault",
                        "data-ocid": "developer.suite.tab.data_vault",
                        className: "text-dev-tab data-[state=active]:text-dev-tab-active data-[state=active]:border-dev-tab-active bg-dev-tab-hover rounded-none border-b-2 border-transparent bg-transparent px-1 py-2 text-sm font-medium shadow-none transition-colors data-[state=active]:shadow-none",
                        children: t("developer.suite.tab.dataVault")
                      }
                    )
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsContent,
                {
                  value: "workspace",
                  className: "bg-dev-workspace min-h-0 flex-1 p-3",
                  "data-ocid": "developer.suite.workspace",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ResizablePanelGroup,
                    {
                      direction: "horizontal",
                      className: "h-[calc(100vh-220px)] min-h-[480px] gap-2",
                      children: dockedViews.map((viewKey, paneIndex) => {
                        const meta = VIEW_BY_KEY[viewKey] ?? VIEWS[0];
                        const PaneComponent = meta.Component;
                        const PaneIcon = meta.icon;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "contents", children: [
                          paneIndex > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ResizableHandle,
                            {
                              withHandle: true,
                              className: "bg-dev-divider w-1.5"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ResizablePanel,
                            {
                              defaultSize: 100 / paneCount,
                              minSize: 20,
                              className: "dev-pane-enter",
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                Pane,
                                {
                                  paneIndex,
                                  meta,
                                  label: t(meta.labelKey),
                                  role: meta.role,
                                  Icon: PaneIcon,
                                  onRemove: handleRemove,
                                  onReplace: handleReplace,
                                  dockedViews,
                                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(PaneComponent, {})
                                }
                              )
                            }
                          )
                        ] }, viewKey);
                      })
                    }
                  )
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsContent,
                {
                  value: "add-feature",
                  className: "bg-background min-h-0 flex-1 p-4",
                  "data-ocid": "developer.suite.add_feature",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(AddFeaturePanel, {})
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsContent,
                {
                  value: "integrations",
                  className: "bg-background min-h-0 flex-1 p-4",
                  "data-ocid": "developer.suite.integrations",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(AiStatusRow, {}),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationsTab, {})
                  ] })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsContent,
                {
                  value: "cache",
                  className: "bg-background min-h-0 flex-1 p-4",
                  "data-ocid": "developer.suite.cache",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(CacheSettingsTab, {})
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsContent,
                {
                  value: "data-vault",
                  className: "bg-background min-h-0 flex-1 p-4",
                  "data-ocid": "developer.suite.data_vault",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(DataVaultTab, {})
                }
              )
            ]
          }
        )
      }
    ) }) }),
    drawerOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "fixed inset-0 z-40 flex justify-end",
        "data-ocid": "developer.suite.drawer",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "bg-dev-backdrop absolute inset-0",
              onClick: () => setDrawerOpen(false),
              onKeyDown: (e) => {
                if (e.key === "Escape") setDrawerOpen(false);
              },
              tabIndex: -1,
              "aria-hidden": "true"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "aside",
            {
              className: "bg-card border-dev-pane relative h-full w-full max-w-md overflow-y-auto border-l shadow-master",
              "aria-label": "Developer Notes",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dev-pane-header border-dev-pane sticky top-0 flex items-center justify-between border-b px-4 py-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-foreground font-display text-base font-semibold", children: "Developer Notes" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setDrawerOpen(false),
                      "aria-label": "Close developer notes",
                      "data-ocid": "developer.suite.drawer.close_button",
                      className: "text-muted-foreground hover:text-foreground rounded-md p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(DeveloperDrawer, { open: drawerOpen, onOpenChange: setDrawerOpen }) })
              ]
            }
          )
        ]
      }
    )
  ] });
}
function Pane({
  paneIndex,
  label,
  role,
  Icon,
  onRemove,
  onReplace,
  dockedViews
}) {
  const t = useT();
  const [replaceOpen, setReplaceOpen] = reactExports.useState(false);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "bg-dev-pane border-dev-pane flex h-full flex-col overflow-hidden rounded-lg border shadow-subtle",
      "data-ocid": `developer.suite.pane.${paneIndex}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dev-pane-header border-dev-pane flex items-center gap-2 border-b px-3 py-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "text-dev-pane-active size-4 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "text-foreground font-display text-sm font-semibold",
              "data-ocid": `developer.suite.pane.${paneIndex}.label`,
              children: label
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bg-dev-pane-active-soft text-dev-pane-active rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", children: role }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ml-auto flex items-center gap-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setReplaceOpen((v) => !v),
                  "aria-haspopup": "menu",
                  "aria-expanded": replaceOpen,
                  "aria-label": t("developer.suite.pane.replace"),
                  "data-ocid": `developer.suite.pane.${paneIndex}.replace_button`,
                  className: "text-muted-foreground hover:text-foreground hover:bg-background inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-3.5" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: t("developer.suite.pane.replace") })
                  ]
                }
              ),
              replaceOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "fixed inset-0 z-10",
                    onClick: () => setReplaceOpen(false),
                    onKeyDown: (e) => {
                      if (e.key === "Escape") setReplaceOpen(false);
                    },
                    tabIndex: -1,
                    "aria-hidden": "true"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    role: "menu",
                    className: "bg-popover text-popover-foreground border-border absolute right-0 z-20 mt-1 min-w-[180px] rounded-md border p-1 shadow-md",
                    "data-ocid": `developer.suite.pane.${paneIndex}.replace_menu`,
                    children: VIEWS.map((v) => {
                      const isCurrent = dockedViews[paneIndex] === v.key;
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          role: "menuitem",
                          disabled: isCurrent,
                          onClick: () => {
                            onReplace(paneIndex, v.key);
                            setReplaceOpen(false);
                          },
                          "data-ocid": `developer.suite.pane.${paneIndex}.replace.${v.key}`,
                          className: "hover:bg-accent hover:text-accent-foreground flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors disabled:opacity-50",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(v.icon, { className: "size-3.5" }),
                            t(v.labelKey)
                          ]
                        },
                        v.key
                      );
                    })
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => onRemove(paneIndex),
                "aria-label": t("developer.suite.pane.remove"),
                "data-ocid": `developer.suite.pane.${paneIndex}.remove_button`,
                className: "text-muted-foreground hover:text-destructive hover:bg-destructive/10 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: t("developer.suite.pane.remove") })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "min-h-0 flex-1 overflow-auto",
            "data-ocid": `developer.suite.pane.${paneIndex}.body`,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(PaneBody, { paneIndex })
          }
        )
      ]
    }
  );
}
function PaneBody({ paneIndex }) {
  const dockedViews = useDeveloperStore((s) => s.dockedViews);
  const viewKey = dockedViews[paneIndex] ?? "member";
  const meta = VIEW_BY_KEY[viewKey] ?? VIEWS[0];
  const PaneComponent = meta.Component;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PaneComponent, {});
}
function AiStatusRow() {
  const t = useT();
  const { data: configured, isLoading } = useIsAiConfigured();
  const isConfigured = configured === true;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      className: "bg-card border-border text-foreground shadow-subtle rounded-lg border p-4",
      "data-ocid": "developer.suite.ai_status.row",
      "aria-labelledby": "developer-suite-ai-status-title",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h2",
            {
              id: "developer-suite-ai-status-title",
              className: "text-foreground font-display text-sm font-semibold",
              "data-ocid": "developer.suite.ai_status.title",
              children: t("developer.suite.aiStatus.title")
            }
          ),
          isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            Badge,
            {
              variant: "secondary",
              "data-ocid": "developer.suite.ai_status.loading",
              className: "bg-muted text-muted-foreground inline-flex items-center gap-1.5",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-3.5 animate-spin" })
            }
          ) : isConfigured ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Badge,
            {
              variant: "secondary",
              "data-ocid": "developer.suite.ai_status.configured",
              className: "bg-emerald-100 text-emerald-700 inline-flex items-center gap-1.5 dark:bg-emerald-950/40 dark:text-emerald-300",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3.5" }),
                t("developer.suite.aiStatus.configured")
              ]
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Badge,
            {
              variant: "secondary",
              "data-ocid": "developer.suite.ai_status.not_configured",
              className: "bg-red-100 text-red-700 inline-flex items-center gap-1.5 dark:bg-red-950/40 dark:text-red-300",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-3.5" }),
                t("developer.suite.aiStatus.notConfigured")
              ]
            }
          )
        ] }),
        !isLoading && !isConfigured && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "p",
          {
            className: "text-muted-foreground mt-3 text-sm leading-relaxed",
            "data-ocid": "developer.suite.ai_status.hint",
            children: t("developer.suite.aiStatus.notConfiguredHint")
          }
        )
      ]
    }
  );
}
const DEFAULT_ENDPOINT_BY_ENV = {
  localKenya: "http://localhost:8000/api/v1",
  awsCapeTown: "https://api.phelp-health.com"
};
const AWS_REGIONS = [
  { value: "af-south-1", label: "af-south-1 (Africa - Cape Town)" },
  { value: "eu-west-1", label: "eu-west-1 (Europe - Dublin)" },
  { value: "us-east-1", label: "us-east-1 (N. Virginia)" }
];
const BACKUP_REGIONS = [
  { value: "afSouth1", label: "af-south-1 (Africa - Cape Town)" },
  { value: "euWest1", label: "eu-west-1 (Europe - Dublin)" },
  { value: "usEast1", label: "us-east-1 (N. Virginia)" }
];
const SESSION_TOKEN_EXPIRY_OPTIONS = [
  {
    value: "fifteenMinutes",
    labelKey: "dataVault.sessionTokenExpiry.fifteen_minutes"
  },
  {
    value: "thirtyMinutes",
    labelKey: "dataVault.sessionTokenExpiry.thirty_minutes"
  },
  {
    value: "oneHour",
    labelKey: "dataVault.sessionTokenExpiry.one_hour"
  },
  {
    value: "fourHours",
    labelKey: "dataVault.sessionTokenExpiry.four_hours"
  },
  {
    value: "eightHours",
    labelKey: "dataVault.sessionTokenExpiry.eight_hours"
  },
  {
    value: "twentyFourHours",
    labelKey: "dataVault.sessionTokenExpiry.twenty_four_hours"
  }
];
const DATA_RESIDENCY_OPTIONS = [
  { value: "odpc", labelKey: "dataVault.dataResidency.odpc" },
  { value: "popia", labelKey: "dataVault.dataResidency.popia" }
];
const DB_ENGINES = [
  { value: "postgresql", labelKey: "dataVault.engine.postgresql" },
  {
    value: "auroraPostgresql",
    labelKey: "dataVault.engine.auroraPostgresql"
  }
];
const DB_ENGINE_VERSIONS = [
  {
    value: "17.x",
    labelKey: "dataVault.engineVersion.17x"
  },
  {
    value: "17.4",
    labelKey: "dataVault.engineVersion.17_4"
  },
  {
    value: "17.2",
    labelKey: "dataVault.engineVersion.17_2"
  },
  {
    value: "17.0",
    labelKey: "dataVault.engineVersion.17_0"
  }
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
    (s) => s.setSessionTokenExpiry
  );
  const setDataResidency = useDataVaultStore((s) => s.setDataResidency);
  const setBackupRegion = useDataVaultStore((s) => s.setBackupRegion);
  const setConnectionTestStatus = useDataVaultStore(
    (s) => s.setConnectionTestStatus
  );
  const urlAutocorrectBannerDismissed = useDataVaultStore(
    (s) => s.urlAutocorrectBannerDismissed
  );
  const setUrlAutocorrectBannerDismissed = useDataVaultStore(
    (s) => s.setUrlAutocorrectBannerDismissed
  );
  const [hydrated, setHydrated] = reactExports.useState(false);
  const [savedMessageVisible, setSavedMessageVisible] = reactExports.useState(false);
  const [clientKeyVisible, setClientKeyVisible] = reactExports.useState(false);
  const [sslWarning, setSslWarning] = reactExports.useState("");
  const [copiedField, setCopiedField] = reactExports.useState("");
  const [connectionDiagnosis, setConnectionDiagnosis] = reactExports.useState(null);
  const [urlAutocorrect, setUrlAutocorrect] = reactExports.useState(
    null
  );
  const [hostAutocorrect, setHostAutocorrect] = reactExports.useState(
    null
  );
  const [urlFlash, setUrlFlash] = reactExports.useState(false);
  const [hostFlash, setHostFlash] = reactExports.useState(false);
  const urlFlashTimer = reactExports.useRef(null);
  const hostFlashTimer = reactExports.useRef(null);
  const triggerFlash = reactExports.useCallback((field) => {
    const setFlash = field === "url" ? setUrlFlash : setHostFlash;
    const timerRef = field === "url" ? urlFlashTimer : hostFlashTimer;
    if (timerRef.current) clearTimeout(timerRef.current);
    setFlash(true);
    timerRef.current = setTimeout(() => setFlash(false), 1200);
  }, []);
  const buildAutocorrectDetail = reactExports.useCallback(
    (result, hintKey, detailKey) => {
      if (result.removed.length === 0) {
        return result.changed ? t(hintKey) : null;
      }
      const count = result.removed.reduce((sum, r) => sum + r.count, 0);
      const chars = result.removed.map(
        (r) => t(`dataVault.autocorrect.char.${r.category}`)
      ).join(", ");
      return t(detailKey).replace("{count}", String(count)).replace("{chars}", chars);
    },
    [t]
  );
  const rehydrateFromConfig = reactExports.useCallback(
    (view) => {
      setEnvironment(view.environment);
      if (view.apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
        setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
        setUrlAutocorrect({
          value: CANONICAL_API_ENDPOINT_URL,
          changed: true,
          removed: []
        });
        triggerFlash("url");
      } else {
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
      triggerFlash
    ]
  );
  reactExports.useEffect(() => {
    if (hydrated || !config.data) return;
    rehydrateFromConfig(config.data);
    setHydrated(true);
  }, [config.data, hydrated, rehydrateFromConfig]);
  function handleEnvironmentChange(next) {
    setEnvironment(next);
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
      ue.success(t("dataVault.generateKey.button"));
    } catch (err) {
      ue.error(
        err instanceof Error ? err.message : "Failed to generate client key"
      );
    }
  }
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
      setSslWarning("");
    }
  }
  async function handleTestConnection() {
    if (apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
      setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
    }
    setConnectionTestStatus("testing");
    setConnectionDiagnosis(null);
    void runSslValidation();
    try {
      const result = await testConnection.mutateAsync();
      setConnectionTestStatus(result.success ? "success" : "failed");
      if (result.success) {
        const isCleanSuccess = result.statusCode >= 200 && result.statusCode < 300 && !result.message.trim();
        setConnectionDiagnosis(isCleanSuccess ? null : result);
        ue.success(t("dataVault.testConnection.success"));
      } else {
        setConnectionDiagnosis(result);
        ue.error(t("dataVault.testConnection.failed"));
      }
    } catch (err) {
      setConnectionTestStatus("failed");
      setConnectionDiagnosis({
        success: false,
        statusCode: 0,
        message: err instanceof Error ? err.message : ""
      });
      ue.error(
        err instanceof Error ? err.message : t("dataVault.testConnection.failed")
      );
    }
  }
  function validateApiEndpointUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) {
      ue.error(t("dataVault.apiGatewayHealthUrl.error.empty"));
      return null;
    }
    let candidate = trimmed;
    const lower = candidate.toLowerCase();
    if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
      candidate = `https://${candidate}`;
    }
    try {
      new URL(candidate);
    } catch {
      ue.error(t("dataVault.apiGatewayHealthUrl.error.malformed"));
      return null;
    }
    return candidate;
  }
  async function handleSave() {
    var _a;
    let apiEndpointUrlToSave = apiEndpointUrl;
    if (apiEndpointUrlToSave !== CANONICAL_API_ENDPOINT_URL) {
      apiEndpointUrlToSave = CANONICAL_API_ENDPOINT_URL;
      setApiEndpointUrl(CANONICAL_API_ENDPOINT_URL);
    }
    const trimmedEndpoint = validateApiEndpointUrl(apiEndpointUrlToSave);
    if (trimmedEndpoint === null) return;
    if (trimmedEndpoint !== apiEndpointUrl) {
      setApiEndpointUrl(trimmedEndpoint);
    }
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
        backupRegion
      });
      if (savedView) {
        const previousMasked = ((_a = config.data) == null ? void 0 : _a.clientApiKeyMasked) ?? "";
        const userTypedNewKey = clientApiKey !== "" && clientApiKey !== previousMasked;
        if (userTypedNewKey) {
          setClientApiKey("");
        } else if (savedView.hasClientApiKey) {
          setClientApiKey(savedView.clientApiKeyMasked || "");
        } else {
          setClientApiKey("");
        }
      }
      setSavedMessageVisible(true);
      ue.success(t("dataVault.saved.message"));
      window.setTimeout(() => setSavedMessageVisible(false), 4e3);
    } catch (err) {
      ue.error(
        err instanceof Error ? err.message : "Failed to save configuration"
      );
    }
  }
  const isLoadingConfig = config.isLoading && !config.data;
  const isSaving = saveConfig.isPending;
  const isGenerating = generateKey.isPending;
  const isTesting = testConnection.isPending || connectionTestStatus === "testing";
  function normalizeRegion(region) {
    const raw = (region ?? "").replace(/-/g, "_");
    return raw.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  }
  const backupRegionMatchesPrimary = !!backupRegion && !!awsRegion && normalizeRegion(backupRegion) === normalizeRegion(awsRegion);
  const connectionState = connectionTestStatus === "success" ? "connected" : connectionTestStatus === "failed" ? "disconnected" : "not_tested";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "mx-auto max-w-3xl space-y-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "space-y-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "h2",
        {
          className: "text-foreground font-display text-2xl font-bold tracking-tight",
          "data-ocid": "data_vault.title",
          children: t("dataVault.tab.title")
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground text-sm", children: [
        t("dataVault.environment.label"),
        " · ",
        t("dataVault.encryption.badge")
      ] })
    ] }),
    isLoadingConfig ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "flex items-center gap-2 rounded-md border border-border bg-card p-4 text-sm text-muted-foreground",
        "data-ocid": "data_vault.loading_state",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
          t("dataVault.testConnection.testing")
        ]
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Card,
      {
        "data-ocid": "data_vault.card",
        className: "bg-card border-border text-card-foreground",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-card-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-4 text-primary" }),
            t("dataVault.tab.title")
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-6", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "grid grid-cols-1 gap-3 rounded-md border border-border bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-4",
                "data-ocid": "data_vault.status.card",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "space-y-1",
                      "data-ocid": "data_vault.status.connection",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs font-semibold uppercase tracking-wider", children: t("dataVault.status.connection") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                          connectionState === "connected" ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-4 text-emerald-600 dark:text-emerald-400" }) : connectionState === "disconnected" ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-4 text-red-600 dark:text-red-400" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(PlugZap, { className: "text-muted-foreground size-4" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-foreground text-sm font-medium",
                              "data-ocid": "data_vault.status.connection.value",
                              children: connectionState === "connected" ? t("dataVault.status.connected") : connectionState === "disconnected" ? t("dataVault.status.disconnected") : t("dataVault.status.notTested")
                            }
                          )
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "space-y-1",
                      "data-ocid": "data_vault.status.primary_region",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs font-semibold uppercase tracking-wider", children: t("dataVault.status.primaryRegion") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(MapPin, { className: "text-primary size-4 shrink-0" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-foreground text-sm font-medium",
                              "data-ocid": "data_vault.status.primary_region.value",
                              children: awsRegion || t("dataVault.status.none")
                            }
                          )
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "space-y-1",
                      "data-ocid": "data_vault.status.backup_region",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs font-semibold uppercase tracking-wider", children: t("dataVault.status.backupRegion") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "text-muted-foreground size-4 shrink-0" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-foreground text-sm font-medium",
                              "data-ocid": "data_vault.status.backup_region.value",
                              children: backupRegion ? backupRegion.replace(/_/g, "-") : t("dataVault.status.none")
                            }
                          )
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "space-y-1",
                      "data-ocid": "data_vault.status.encryption",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs font-semibold uppercase tracking-wider", children: t("dataVault.status.encryption") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-4 text-emerald-600 dark:text-emerald-400" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-foreground text-sm font-medium",
                              "data-ocid": "data_vault.status.encryption.value",
                              children: t("dataVault.encryption.badge")
                            }
                          )
                        ] })
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  "data-ocid": "data_vault.environment.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.environment.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                RadioGroup,
                {
                  value: environment,
                  onValueChange: (v) => handleEnvironmentChange(v),
                  className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                  "data-ocid": "data_vault.environment.radio_group",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "label",
                      {
                        htmlFor: "data-vault-env-local",
                        className: "border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors",
                        "data-ocid": "data_vault.environment.option.localKenya",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            RadioGroupItem,
                            {
                              id: "data-vault-env-local",
                              value: "localKenya",
                              "data-ocid": "data_vault.environment.radio.localKenya"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-foreground", children: t("dataVault.environment.localKenya") })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "label",
                      {
                        htmlFor: "data-vault-env-aws",
                        className: "border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors",
                        "data-ocid": "data_vault.environment.option.awsCapeTown",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            RadioGroupItem,
                            {
                              id: "data-vault-env-aws",
                              value: "awsCapeTown",
                              "data-ocid": "data_vault.environment.radio.awsCapeTown"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-foreground", children: t("dataVault.environment.awsCapeTown") })
                        ]
                      }
                    )
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-database-host",
                  "data-ocid": "data_vault.database_host.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.databaseHost.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Input,
                  {
                    id: "data-vault-database-host",
                    type: "text",
                    value: databaseHost,
                    onChange: (e) => {
                      const raw = e.target.value;
                      const result = sanitizeDatabaseHostDetailed(raw);
                      setDatabaseHost(result.value);
                      if (result.changed) {
                        setHostAutocorrect(result);
                        triggerFlash("host");
                      } else {
                        setHostAutocorrect(null);
                      }
                    },
                    onBlur: () => {
                      const result = sanitizeDatabaseHostDetailed(databaseHost);
                      if (result.changed) {
                        setDatabaseHost(result.value);
                        setHostAutocorrect(result);
                        triggerFlash("host");
                      } else {
                        setHostAutocorrect(null);
                      }
                    },
                    placeholder: t("dataVault.databaseHost.placeholder"),
                    "data-ocid": "data_vault.database_host.input",
                    className: `bg-background border-border text-foreground transition-colors ${hostFlash ? "border-red-500 ring-2 ring-red-200" : ""}`,
                    autoComplete: "off"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    size: "sm",
                    onClick: () => {
                      if (!databaseHost) return;
                      navigator.clipboard.writeText(databaseHost).then(() => {
                        setCopiedField("databaseHost");
                        window.setTimeout(() => setCopiedField(""), 2e3);
                      }).catch(() => {
                      });
                    },
                    "aria-label": t("dataVault.copy.ariaLabel.databaseHost"),
                    "data-ocid": "data_vault.database_host.copy_button",
                    className: "shrink-0 border-red-200 text-red-600 hover:bg-red-50",
                    children: [
                      copiedField === "databaseHost" ? /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCheck, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "size-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1.5 text-xs", children: copiedField === "databaseHost" ? t("dataVault.copy.copied") : t("dataVault.copy.button") })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-muted-foreground", children: t("dataVault.databaseHost.helper") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-red-600", children: t("dataVault.databaseHost.hint") }),
              (hostAutocorrect == null ? void 0 : hostAutocorrect.changed) && buildAutocorrectDetail(
                hostAutocorrect,
                "dataVault.databaseHost.autocorrectHint",
                "dataVault.databaseHost.autocorrectDetail"
              ) && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "output",
                {
                  className: "text-xs text-red-700",
                  "data-ocid": "data_vault.database_host.autocorrect_hint",
                  children: buildAutocorrectDetail(
                    hostAutocorrect,
                    "dataVault.databaseHost.autocorrectHint",
                    "dataVault.databaseHost.autocorrectDetail"
                  )
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-api-gateway-health-url",
                  "data-ocid": "data_vault.api_gateway_health_url.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.apiGatewayHealthUrl.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Input,
                  {
                    id: "data-vault-api-gateway-health-url",
                    type: "text",
                    value: apiEndpointUrl,
                    onChange: (e) => {
                      const raw = e.target.value;
                      const result = sanitizeApiGatewayUrlDetailed(raw);
                      setApiEndpointUrl(result.value);
                      if (result.changed) {
                        setUrlAutocorrect(result);
                        triggerFlash("url");
                      } else {
                        setUrlAutocorrect(null);
                      }
                    },
                    onBlur: () => {
                      const result = sanitizeApiGatewayUrlDetailed(apiEndpointUrl);
                      if (result.changed) {
                        setApiEndpointUrl(result.value);
                        setUrlAutocorrect(result);
                        triggerFlash("url");
                      } else {
                        setUrlAutocorrect(null);
                      }
                    },
                    placeholder: t("dataVault.apiGatewayHealthUrl.placeholder"),
                    "data-ocid": "data_vault.api_gateway_health_url.input",
                    className: `bg-background border-border text-foreground transition-colors ${urlFlash ? "border-red-500 ring-2 ring-red-200" : ""}`
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    size: "sm",
                    onClick: () => {
                      if (!apiEndpointUrl) return;
                      navigator.clipboard.writeText(apiEndpointUrl).then(() => {
                        setCopiedField("apiGateway");
                        window.setTimeout(() => setCopiedField(""), 2e3);
                      }).catch(() => {
                      });
                    },
                    "aria-label": t("dataVault.copy.ariaLabel.apiGatewayHealthUrl"),
                    "data-ocid": "data_vault.api_gateway_health_url.copy_button",
                    className: "shrink-0 border-red-200 text-red-600 hover:bg-red-50",
                    children: [
                      copiedField === "apiGateway" ? /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCheck, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "size-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1.5 text-xs", children: copiedField === "apiGateway" ? t("dataVault.copy.copied") : t("dataVault.copy.button") })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-muted-foreground", children: t("dataVault.apiGatewayHealthUrl.helper") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-red-600", children: t("dataVault.apiGatewayHealthUrl.hint") }),
              (urlAutocorrect == null ? void 0 : urlAutocorrect.changed) && buildAutocorrectDetail(
                urlAutocorrect,
                "dataVault.apiGatewayHealthUrl.autocorrectHint",
                "dataVault.apiGatewayHealthUrl.autocorrectDetail"
              ) && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "output",
                {
                  className: "text-xs text-red-700",
                  "data-ocid": "data_vault.api_gateway_health_url.autocorrect_hint",
                  children: buildAutocorrectDetail(
                    urlAutocorrect,
                    "dataVault.apiGatewayHealthUrl.autocorrectHint",
                    "dataVault.apiGatewayHealthUrl.autocorrectDetail"
                  )
                }
              ),
              (urlAutocorrect == null ? void 0 : urlAutocorrect.changed) && !urlAutocorrectBannerDismissed && /* @__PURE__ */ jsxRuntimeExports.jsx(
                Card,
                {
                  className: "border-success/30 bg-success/5",
                  "data-ocid": "data_vault.api_gateway_health_url.autocorrect_banner",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "relative flex items-start gap-3 py-4 pr-10", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-success/10 text-success flex size-9 shrink-0 items-center justify-center rounded-lg", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-4" }) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-foreground text-sm font-semibold", children: t(
                        "dataVault.apiGatewayHealthUrl.autocorrectBanner.title"
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs leading-relaxed", children: t(
                        "dataVault.apiGatewayHealthUrl.autocorrectBanner.body"
                      ) })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Button,
                      {
                        type: "button",
                        variant: "ghost",
                        size: "icon",
                        onClick: () => setUrlAutocorrectBannerDismissed(true),
                        "aria-label": t(
                          "dataVault.apiGatewayHealthUrl.autocorrectBanner.dismiss.ariaLabel"
                        ),
                        "data-ocid": "data_vault.api_gateway_health_url.autocorrect_banner.dismiss_button",
                        className: "absolute right-2 top-2 size-7 text-muted-foreground hover:text-foreground",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "size-4" })
                      }
                    )
                  ] })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-db-name",
                  "data-ocid": "data_vault.db_name.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.dbName.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: "data-vault-db-name",
                  type: "text",
                  value: dbName,
                  onChange: (e) => setDbName(e.target.value),
                  placeholder: t("dataVault.dbName.placeholder"),
                  "data-ocid": "data_vault.db_name.input",
                  className: "bg-background border-border text-foreground",
                  autoComplete: "off"
                }
              )
            ] }),
            environment === "awsCapeTown" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-aws-region",
                  "data-ocid": "data_vault.aws_region.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.awsRegion.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Select,
                {
                  value: awsRegion || "af-south-1",
                  onValueChange: setAwsRegion,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectTrigger,
                      {
                        id: "data-vault-aws-region",
                        "data-ocid": "data_vault.aws_region.select",
                        className: "bg-background border-border text-foreground",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "af-south-1" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: AWS_REGIONS.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectItem,
                      {
                        value: r.value,
                        "data-ocid": `data_vault.aws_region.option.${r.value}`,
                        children: r.label
                      },
                      r.value
                    )) })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "space-y-4 border border-border rounded-md p-4 bg-muted/30",
                "data-ocid": "data_vault.rds.section",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "h3",
                      {
                        className: "text-foreground font-display text-sm font-semibold",
                        "data-ocid": "data_vault.rds.section.title",
                        children: t("dataVault.rds.section.title")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs leading-relaxed", children: t("dataVault.rds.section.description") })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Label,
                        {
                          htmlFor: "data-vault-db-engine",
                          "data-ocid": "data_vault.engine.label",
                          className: "text-foreground text-sm font-medium",
                          children: t("dataVault.engine.label")
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Select,
                        {
                          value: engine,
                          onValueChange: (v) => setEngine(v),
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectTrigger,
                              {
                                id: "data-vault-db-engine",
                                "data-ocid": "data_vault.engine.select",
                                className: "bg-background border-border text-foreground",
                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: t("dataVault.engine.label") })
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: DB_ENGINES.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectItem,
                              {
                                value: opt.value,
                                "data-ocid": `data_vault.engine.option.${opt.value}`,
                                children: t(opt.labelKey)
                              },
                              opt.value
                            )) })
                          ]
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Label,
                        {
                          htmlFor: "data-vault-db-engine-version",
                          "data-ocid": "data_vault.engine_version.label",
                          className: "text-foreground text-sm font-medium",
                          children: t("dataVault.engineVersion.label")
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Select,
                        {
                          value: engineVersion,
                          onValueChange: setEngineVersion,
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectTrigger,
                              {
                                id: "data-vault-db-engine-version",
                                "data-ocid": "data_vault.engine_version.select",
                                className: "bg-background border-border text-foreground",
                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  SelectValue,
                                  {
                                    placeholder: t("dataVault.engineVersion.17x")
                                  }
                                )
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: DB_ENGINE_VERSIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectItem,
                              {
                                value: opt.value,
                                "data-ocid": `data_vault.engine_version.option.${opt.value}`,
                                children: t(opt.labelKey)
                              },
                              opt.value
                            )) })
                          ]
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Label,
                        {
                          htmlFor: "data-vault-session-token-expiry",
                          "data-ocid": "data_vault.session_token_expiry.label",
                          className: "text-foreground text-sm font-medium",
                          children: t("dataVault.sessionTokenExpiry.label")
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Select,
                        {
                          value: sessionTokenExpiry,
                          onValueChange: (v) => setSessionTokenExpiry(v),
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectTrigger,
                              {
                                id: "data-vault-session-token-expiry",
                                "data-ocid": "data_vault.session_token_expiry.select",
                                className: "bg-background border-border text-foreground",
                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  SelectValue,
                                  {
                                    placeholder: t(
                                      "dataVault.sessionTokenExpiry.twenty_four_hours"
                                    )
                                  }
                                )
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: SESSION_TOKEN_EXPIRY_OPTIONS.map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                              SelectItem,
                              {
                                value: opt.value,
                                "data-ocid": `data_vault.session_token_expiry.option.${opt.value}`,
                                children: t(opt.labelKey)
                              },
                              opt.value
                            )) })
                          ]
                        }
                      )
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  "data-ocid": "data_vault.encryption.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.encryption.badge")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  variant: "secondary",
                  "data-ocid": "data_vault.encryption.badge",
                  className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-3" }),
                    t("dataVault.encryption.badge")
                  ]
                }
              ) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "space-y-3 border border-border rounded-md p-4 bg-muted/30",
                "data-ocid": "data_vault.data_residency.section",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Label,
                        {
                          htmlFor: "data-vault-data-residency-switch",
                          "data-ocid": "data_vault.data_residency.label",
                          className: "text-foreground text-sm font-medium",
                          children: t("dataVault.dataResidency.label")
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs leading-relaxed", children: t("dataVault.dataResidency.description") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Switch,
                      {
                        id: "data-vault-data-residency-switch",
                        checked: dataResidency !== null,
                        onCheckedChange: (checked) => {
                          setDataResidency(checked ? "odpc" : null);
                        },
                        "data-ocid": "data_vault.data_residency.switch",
                        "aria-label": t("dataVault.dataResidency.label")
                      }
                    )
                  ] }),
                  dataResidency !== null && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    RadioGroup,
                    {
                      value: dataResidency,
                      onValueChange: (v) => setDataResidency(v),
                      className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
                      "data-ocid": "data_vault.data_residency.radio_group",
                      children: DATA_RESIDENCY_OPTIONS.map((opt) => {
                        const optionId = `data-vault-data-residency-${opt.value}`;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "label",
                          {
                            htmlFor: optionId,
                            className: "border-border hover:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors",
                            "data-ocid": `data_vault.data_residency.option.${opt.value}`,
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                RadioGroupItem,
                                {
                                  id: optionId,
                                  value: opt.value,
                                  "data-ocid": `data_vault.data_residency.radio.${opt.value}`
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-foreground", children: t(opt.labelKey) })
                            ]
                          },
                          opt.value
                        );
                      })
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-client-key",
                  "data-ocid": "data_vault.client_key.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.clientKey.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Input,
                    {
                      id: "data-vault-client-key",
                      type: clientKeyVisible ? "text" : "password",
                      value: clientApiKey,
                      onChange: (e) => setClientApiKey(e.target.value),
                      placeholder: t("dataVault.clientKey.placeholder"),
                      "data-ocid": "data_vault.client_key.input",
                      className: "bg-background border-border text-foreground font-mono pr-10",
                      autoComplete: "off"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setClientKeyVisible((v) => !v),
                      "data-ocid": "data_vault.client_key.reveal_toggle",
                      "aria-label": clientKeyVisible ? t("dataVault.clientKey.hide") : t("dataVault.clientKey.reveal"),
                      "aria-pressed": clientKeyVisible,
                      className: "text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-10 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      children: clientKeyVisible ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "size-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    onClick: handleGenerateKey,
                    disabled: isGenerating,
                    "data-ocid": "data_vault.client_key.generate_button",
                    className: "border-border text-foreground hover:bg-accent hover:text-accent-foreground shrink-0",
                    children: [
                      isGenerating ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "mr-2 size-4" }),
                      t("dataVault.generateKey.button")
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    size: "sm",
                    onClick: () => {
                      if (!clientApiKey || !clientKeyVisible) return;
                      navigator.clipboard.writeText(clientApiKey).then(() => {
                        setCopiedField("clientApiKey");
                        window.setTimeout(() => setCopiedField(""), 2e3);
                      }).catch(() => {
                      });
                    },
                    disabled: !clientApiKey || !clientKeyVisible,
                    "aria-label": t("dataVault.copy.ariaLabel.clientApiKey"),
                    "data-ocid": "data_vault.client_key.copy_button",
                    className: "shrink-0 border-red-200 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50",
                    children: [
                      copiedField === "clientApiKey" ? /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCheck, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "size-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1.5 text-xs", children: copiedField === "clientApiKey" ? t("dataVault.copy.copied") : t("dataVault.copy.button") })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-muted-foreground", children: t("dataVault.clientKey.helper") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-red-600", children: t("dataVault.clientKey.hint") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  "data-ocid": "data_vault.test_connection.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.testConnection.button")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    onClick: handleTestConnection,
                    disabled: isTesting,
                    "data-ocid": "data_vault.test_connection.button",
                    className: "border-border text-foreground hover:bg-accent hover:text-accent-foreground",
                    children: [
                      isTesting ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(PlugZap, { className: "mr-2 size-4" }),
                      isTesting ? t("dataVault.testConnection.testing") : t("dataVault.testConnection.button")
                    ]
                  }
                ),
                connectionTestStatus === "success" && !(connectionDiagnosis && connectionDiagnosis.statusCode >= 200 && connectionDiagnosis.statusCode < 300 && !connectionDiagnosis.message.trim()) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
                    "data-ocid": "data_vault.test_connection.success",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3.5" }),
                      t("dataVault.testConnection.success")
                    ]
                  }
                ),
                (connectionTestStatus === "failed" || connectionTestStatus === "success" && connectionDiagnosis && connectionDiagnosis.statusCode >= 200 && connectionDiagnosis.statusCode < 300 && !connectionDiagnosis.message.trim()) && connectionDiagnosis && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "w-full rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-200",
                    "data-ocid": "data_vault.test_connection.diagnosis",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center gap-1.5 font-medium", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-3.5" }),
                        t("dataVault.testConnection.failed")
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: "space-y-1.5", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "font-medium shrink-0", children: t(
                            "dataVault.testConnection.diagnosis.statusCodeLabel"
                          ) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "font-mono", children: connectionDiagnosis.statusCode === 0 && !connectionDiagnosis.message.toLowerCase().includes("timeout") && !connectionDiagnosis.message.toLowerCase().includes("no x-app-client-key") && !connectionDiagnosis.message.toLowerCase().includes("auth invalid") ? "N/A" : connectionDiagnosis.statusCode })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "font-medium shrink-0", children: t("dataVault.testConnection.diagnosis.bodyLabel") }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "min-w-0 break-words", children: connectionDiagnosis.message ? connectionDiagnosis.message.slice(0, 200) : "—" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "font-medium shrink-0", children: t(
                            "dataVault.testConnection.diagnosis.diagnosisLabel"
                          ) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { children: (() => {
                            const msg = connectionDiagnosis.message.toLowerCase();
                            const code = connectionDiagnosis.statusCode;
                            if (msg.includes("no x-app-client-key") || msg.includes("auth invalid")) {
                              return t(
                                "dataVault.testConnection.diagnosis.auth"
                              );
                            }
                            if (msg.includes("timeout")) {
                              return t(
                                "dataVault.testConnection.diagnosis.timeout"
                              );
                            }
                            if (code === 0) {
                              return t(
                                "dataVault.testConnection.diagnosis.dns"
                              );
                            }
                            if (code === 401 || code === 403) {
                              return t(
                                "dataVault.testConnection.diagnosis.auth"
                              );
                            }
                            if (code !== 200) {
                              return t(
                                "dataVault.testConnection.diagnosis.non200"
                              );
                            }
                            if (!connectionDiagnosis.message.trim()) {
                              return t(
                                "dataVault.testConnection.diagnosis.emptyBody"
                              );
                            }
                            return t(
                              "dataVault.testConnection.diagnosis.generic"
                            );
                          })() })
                        ] })
                      ] })
                    ]
                  }
                )
              ] }),
              sslWarning && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "output",
                {
                  className: "flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200",
                  "data-ocid": "data_vault.sslmode.warning",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "mt-0.5 size-3.5 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: sslWarning })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-md border border-border bg-muted/30 p-4 text-sm text-muted-foreground",
                "data-ocid": "data_vault.architecture.card",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-foreground", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { className: "size-4 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-sm font-medium", children: t("dataVault.architectureCard.title") })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "mt-3 space-y-2 leading-relaxed", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.httpsOnly") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.getPostOnly") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.headersStripped") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.databaseHostNote") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.apiGatewayNote") })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.architectureCard.dataResidencyNote") })
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "data-vault-backup-region",
                  "data-ocid": "data_vault.backup_region.label",
                  className: "text-foreground text-sm font-medium",
                  children: t("dataVault.backupRegion.label")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Select,
                {
                  value: backupRegion ?? "",
                  onValueChange: (v) => setBackupRegion(v),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectTrigger,
                      {
                        id: "data-vault-backup-region",
                        "data-ocid": "data_vault.backup_region.select",
                        className: "bg-background border-border text-foreground",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                          SelectValue,
                          {
                            placeholder: t("dataVault.backupRegion.placeholder")
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: BACKUP_REGIONS.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      SelectItem,
                      {
                        value: r.value,
                        "data-ocid": `data_vault.backup_region.option.${r.value}`,
                        children: r.label
                      },
                      r.value
                    )) })
                  ]
                }
              ),
              backupRegionMatchesPrimary && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "output",
                {
                  className: "flex items-start gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-800 dark:border-red-700/60 dark:bg-red-950/30 dark:text-red-200",
                  "data-ocid": "data_vault.backup_region.warning",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "mt-0.5 size-3.5 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("dataVault.backupRegion.warning") })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3 border-t border-border pt-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Button,
                {
                  type: "button",
                  onClick: handleSave,
                  disabled: isSaving || backupRegionMatchesPrimary,
                  "data-ocid": "data_vault.save_button",
                  className: "bg-primary text-primary-foreground hover:bg-primary/90",
                  children: [
                    isSaving ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "mr-2 size-4" }),
                    t("dataVault.save.button")
                  ]
                }
              ),
              savedMessageVisible && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: "inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
                  "data-ocid": "data_vault.saved_message",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3.5" }),
                    t("dataVault.saved.message")
                  ]
                }
              )
            ] })
          ] })
        ]
      }
    )
  ] });
}
export {
  DeveloperSuitePage,
  DeveloperSuitePage as default
};
