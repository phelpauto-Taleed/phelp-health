import { H as createLucideIcon, c as useBackend, e as useMutation, d as useQuery, u as useT, r as reactExports, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, t as ShieldCheck, g as CardContent, s as Badge, A as CircleCheck, F as CircleX, f as Button, ao as cn, bX as History, bd as Inbox, bt as Table, bu as TableHeader, bv as TableRow, bw as TableHead, bx as TableBody, by as TableCell, bY as CodeXml, b0 as Dialog, b1 as DialogContent, b2 as DialogHeader, b3 as DialogTitle, bZ as DialogDescription, bO as RotateCcw, b_ as DialogTrigger, b4 as DialogFooter, bQ as useNavigate, a as useQueryClient, b$ as useSearch, B as BackButton, m as motion, aF as HeartPulse, L as LoaderCircle, aB as Stethoscope, M as Tabs, N as TabsList, O as TabsTrigger, G as Activity, c0 as ClipboardList, Q as TabsContent, q as CardDescription, p as TriangleAlert, c1 as Zap, c2 as AnimatePresence, aI as X } from "./index-DYgF3ZOO.js";
import { W as Wrench } from "./wrench-CUAA_1Zj.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["path", { d: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z", key: "sobvz5" }],
  ["path", { d: "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", key: "11i496" }],
  ["path", { d: "M12 2v2", key: "tus03m" }],
  ["path", { d: "M12 22v-2", key: "1osdcq" }],
  ["path", { d: "m17 20.66-1-1.73", key: "eq3orb" }],
  ["path", { d: "M11 10.27 7 3.34", key: "16pf9h" }],
  ["path", { d: "m20.66 17-1.73-1", key: "sg0v6f" }],
  ["path", { d: "m3.34 7 1.73 1", key: "1ulond" }],
  ["path", { d: "M14 12h8", key: "4f43i9" }],
  ["path", { d: "M2 12h2", key: "1t8f8n" }],
  ["path", { d: "m20.66 7-1.73 1", key: "1ow05n" }],
  ["path", { d: "m3.34 17 1.73-1", key: "nuk764" }],
  ["path", { d: "m17 3.34-1 1.73", key: "2wel8s" }],
  ["path", { d: "m11 13.73-4 6.93", key: "794ttg" }]
];
const Cog = createLucideIcon("cog", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["path", { d: "M12 16h.01", key: "1drbdi" }],
  ["path", { d: "M12 8v4", key: "1got3b" }],
  [
    "path",
    {
      d: "M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z",
      key: "1fd625"
    }
  ]
];
const OctagonAlert = createLucideIcon("octagon-alert", __iconNode);
function unwrap(result) {
  if ("ok" in result && result.ok) return result.value;
  throw new Error(result.err || "Backend error");
}
function useSystemHealthCheck() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async () => {
      const typed = actor;
      if (typeof typed.runSystemHealthCheck !== "function")
        throw new Error("runSystemHealthCheck not available");
      const result = await typed.runSystemHealthCheck();
      return unwrap(result);
    }
  });
}
function useRecordSystemHealthRepair() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async (params) => {
      const typed = actor;
      if (typeof typed.recordSystemHealthRepair !== "function")
        throw new Error("recordSystemHealthRepair not available");
      const result = await typed.recordSystemHealthRepair(
        params.outcome,
        params.repairDescription
      );
      unwrap(result);
    }
  });
}
function useSystemHealthRepairHistory(limit = 50) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["system-health-repair-history", limit],
    queryFn: async () => {
      const typed = actor;
      if (typeof typed.getSystemHealthRepairHistory !== "function")
        throw new Error("getSystemHealthRepairHistory not available");
      const result = await typed.getSystemHealthRepairHistory(limit);
      return unwrap(result);
    },
    enabled: !!actor
  });
}
function ManualOverride({
  issueId = "default",
  className
}) {
  const t = useT();
  const [acknowledged, setAcknowledged] = reactExports.useState(/* @__PURE__ */ new Set());
  const [wontFix, setWontFix] = reactExports.useState(/* @__PURE__ */ new Set());
  const isAcknowledged = acknowledged.has(issueId);
  const isWontFix = wontFix.has(issueId);
  const isResolved = isAcknowledged || isWontFix;
  const handleAcknowledge = () => {
    setAcknowledged((prev) => {
      const next = new Set(prev);
      next.add(issueId);
      return next;
    });
    setWontFix((prev) => {
      const next = new Set(prev);
      next.delete(issueId);
      return next;
    });
  };
  const handleWontFix = () => {
    setWontFix((prev) => {
      const next = new Set(prev);
      next.add(issueId);
      return next;
    });
    setAcknowledged((prev) => {
      const next = new Set(prev);
      next.delete(issueId);
      return next;
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Card,
    {
      "data-ocid": "system-health.override.card",
      className: cn("border-border bg-card shadow-subtle", className),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 font-display text-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
          t("systemHealth.override.acknowledge")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "flex flex-wrap items-center gap-3", children: isResolved ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "system-health.override.resolved_state",
            className: "flex items-center gap-2",
            children: [
              isAcknowledged ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  variant: "outline",
                  className: "inline-flex items-center gap-1.5 border-transparent bg-[var(--health-step-complete)] px-2.5 py-1 text-xs font-medium text-white",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                    t("systemHealth.override.acknowledged")
                  ]
                }
              ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  variant: "outline",
                  className: "inline-flex items-center gap-1.5 border-transparent bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                    t("systemHealth.override.wontFix")
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  "data-ocid": "system-health.override.reset_button",
                  variant: "ghost",
                  size: "sm",
                  onClick: () => {
                    setAcknowledged((prev) => {
                      const next = new Set(prev);
                      next.delete(issueId);
                      return next;
                    });
                    setWontFix((prev) => {
                      const next = new Set(prev);
                      next.delete(issueId);
                      return next;
                    });
                  },
                  children: t("systemHealth.override.acknowledge")
                }
              )
            ]
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "system-health.override.actions",
            className: "flex flex-wrap items-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Button,
                {
                  "data-ocid": "system-health.override.acknowledge_button",
                  variant: "outline",
                  size: "sm",
                  onClick: handleAcknowledge,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                    t("systemHealth.override.acknowledge")
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Button,
                {
                  "data-ocid": "system-health.override.wont_fix_button",
                  variant: "ghost",
                  size: "sm",
                  onClick: handleWontFix,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                    t("systemHealth.override.wontFix")
                  ]
                }
              )
            ]
          }
        ) })
      ]
    }
  );
}
const EMPTY_DETAIL = {
  issue: "",
  patch: "",
  buildVersion: null,
  before: null,
  after: null
};
function parseDetail(detail) {
  if (!detail || detail.trim().length === 0) return { ...EMPTY_DETAIL };
  const raw = detail.trim();
  const body = raw.startsWith("system-health:") ? raw.slice("system-health:".length).trim() : raw;
  const segments = body.split("|").map((s) => s.trim());
  if (segments.length === 0) return { ...EMPTY_DETAIL, issue: raw };
  const issue = segments[0] || raw;
  const find = (key) => {
    const match = segments.find((s) => s.toLowerCase().startsWith(`${key}:`));
    if (!match) return null;
    return match.slice(key.length + 1).trim() || null;
  };
  return {
    issue,
    patch: find("patch") ?? "",
    buildVersion: find("build"),
    before: find("before"),
    after: find("after")
  };
}
const outcomeConfig = {
  success: {
    token: "bg-[var(--health-step-complete)] text-white",
    icon: CircleCheck,
    label: "Success"
  },
  failure: {
    token: "bg-[var(--health-badge-critical-bg)] text-[var(--health-badge-critical-text)]",
    icon: CircleX,
    label: "Failure"
  },
  denied: {
    token: "bg-[var(--health-badge-warning-bg)] text-[var(--health-badge-warning-text)]",
    icon: History,
    label: "Denied"
  }
};
function OutcomeBadge({ outcome }) {
  const config = outcomeConfig[outcome];
  const Icon = config.icon;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Badge,
    {
      variant: "outline",
      className: cn(
        "inline-flex items-center gap-1.5 border-transparent px-2 py-0.5 text-xs font-medium",
        config.token
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-3 w-3", "aria-hidden": "true" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: config.label })
      ]
    }
  );
}
function formatTimestamp(ts) {
  if (!ts || ts <= 0) return "—";
  try {
    return new Date(ts).toLocaleString(void 0, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return String(ts);
  }
}
function DiffViewer({ entry }) {
  const parsed = parseDetail(entry.detail);
  const hasDiff = parsed.before !== null || parsed.after !== null;
  if (!hasDiff) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "data-ocid": "system-health.ledger.diff.placeholder",
        className: "rounded-md border border-border bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { className: "mx-auto mb-2 h-6 w-6 opacity-60", "aria-hidden": "true" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: parsed.patch || parsed.issue || entry.detail || "—" })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": "system-health.ledger.diff.blocks",
      className: "grid gap-3 sm:grid-cols-2",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 rounded-md border border-destructive/30 bg-destructive/5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-destructive/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-destructive", children: "Before" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: parsed.before ?? "" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 rounded-md border border-[var(--health-step-complete)]/30 bg-[var(--health-step-complete)]/5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-[var(--health-step-complete)]/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--health-step-complete)]", children: "After" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: parsed.after ?? "" }) })
        ] })
      ]
    }
  );
}
function RepairLedger() {
  const t = useT();
  const { data, isLoading, isError } = useSystemHealthRepairHistory(50);
  const [diffEntry, setDiffEntry] = reactExports.useState(null);
  const entries = data ?? [];
  const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Card,
    {
      "data-ocid": "system-health.ledger.card",
      className: "border-border bg-card shadow-subtle",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 font-display text-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(History, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
          t("systemHealth.ledger.title")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "data-ocid": "system-health.ledger.loading_state",
            className: "flex items-center justify-center px-4 py-10 text-sm text-muted-foreground",
            children: t("systemHealth.loading")
          }
        ) : isError ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "data-ocid": "system-health.ledger.error_state",
            className: "rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive",
            children: t("systemHealth.ledger.empty")
          }
        ) : sorted.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "system-health.ledger.empty_state",
            className: "flex flex-col items-center justify-center px-4 py-10 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Inbox,
                {
                  className: "mb-3 h-10 w-10 text-muted-foreground/60",
                  "aria-hidden": "true"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("systemHealth.ledger.empty") })
            ]
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "data-ocid": "system-health.ledger.table",
            className: "overflow-x-auto",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Table, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { className: "border-border hover:bg-transparent", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: t("systemHealth.ledger.timestamp") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: t("systemHealth.ledger.issue") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: t("systemHealth.ledger.patch") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: t("systemHealth.ledger.buildVersion") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: t("systemHealth.ledger.outcome") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-right text-muted-foreground", children: t("systemHealth.ledger.viewDiff") })
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableBody, { children: sorted.map((entry, index) => {
                const parsed = parseDetail(entry.detail);
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  TableRow,
                  {
                    "data-ocid": `system-health.ledger.row.${index + 1}`,
                    className: "border-border",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "whitespace-nowrap font-mono text-xs text-muted-foreground", children: formatTimestamp(entry.timestamp) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "max-w-[18rem] min-w-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "block truncate text-sm text-foreground",
                          title: parsed.issue,
                          children: parsed.issue || "—"
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "max-w-[18rem] min-w-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "block truncate text-sm text-foreground",
                          title: parsed.patch,
                          children: parsed.patch || "—"
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "whitespace-nowrap font-mono text-xs text-muted-foreground", children: parsed.buildVersion ?? "—" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(OutcomeBadge, { outcome: entry.outcome }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Button,
                        {
                          "data-ocid": `system-health.ledger.view_diff_button.${index + 1}`,
                          variant: "outline",
                          size: "sm",
                          onClick: () => setDiffEntry(entry),
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                            t("systemHealth.ledger.viewDiff")
                          ]
                        }
                      ) })
                    ]
                  },
                  entry.id
                );
              }) })
            ] })
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Dialog,
          {
            open: diffEntry !== null,
            onOpenChange: (open) => !open && setDiffEntry(null),
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              DialogContent,
              {
                "data-ocid": "system-health.ledger.diff_dialog",
                className: "max-w-3xl bg-card",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogHeader, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogTitle, { className: "flex items-center gap-2 font-display text-foreground", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
                      t("systemHealth.ledger.viewDiff")
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "text-muted-foreground", children: diffEntry ? parseDetail(diffEntry.detail).issue || diffEntry.detail || "—" : "" })
                  ] }),
                  diffEntry && /* @__PURE__ */ jsxRuntimeExports.jsx(DiffViewer, { entry: diffEntry })
                ]
              }
            )
          }
        )
      ]
    }
  );
}
function RollbackControl() {
  const t = useT();
  const recordRepair = useRecordSystemHealthRepair();
  const [open, setOpen] = reactExports.useState(false);
  const handleConfirm = () => {
    recordRepair.mutate({
      outcome: "denied",
      repairDescription: "system-health: rollback to prior stable build checkpoint"
    });
    setOpen(false);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    Card,
    {
      "data-ocid": "system-health.rollback.card",
      className: "border-border bg-card shadow-subtle",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 font-display text-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
          t("systemHealth.rollback.title")
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Dialog, { open, onOpenChange: setOpen, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              "data-ocid": "system-health.rollback.open_button",
              variant: "outline",
              disabled: recordRepair.isPending,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-4 w-4", "aria-hidden": "true" }),
                t("systemHealth.rollback.title")
              ]
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            DialogContent,
            {
              "data-ocid": "system-health.rollback.confirm_dialog",
              className: "max-w-md bg-card",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogHeader, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogTitle, { className: "flex items-center gap-2 font-display text-foreground", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      RotateCcw,
                      {
                        className: "h-5 w-5 text-primary",
                        "aria-hidden": "true"
                      }
                    ),
                    t("systemHealth.rollback.title")
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "text-muted-foreground", children: t("systemHealth.rollback.confirm") })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogFooter, { className: "gap-2 sm:gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Button,
                    {
                      "data-ocid": "system-health.rollback.cancel_button",
                      variant: "outline",
                      onClick: () => setOpen(false),
                      disabled: recordRepair.isPending,
                      children: t("systemHealth.rollback.cancel")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Button,
                    {
                      "data-ocid": "system-health.rollback.confirm_button",
                      variant: "destructive",
                      onClick: handleConfirm,
                      disabled: recordRepair.isPending,
                      children: t("systemHealth.rollback.confirmBtn")
                    }
                  )
                ] })
              ]
            }
          )
        ] }) })
      ]
    }
  );
}
const SEVERITY_FILTERS = [
  "all",
  "critical",
  "warning",
  "optional"
];
const CATEGORY_FILTERS = [
  "all",
  "route",
  "api",
  "state",
  "integration"
];
const REPAIR_STEP_KEYS = [
  "systemHealth.repair.steps.1",
  "systemHealth.repair.steps.2",
  "systemHealth.repair.steps.3",
  "systemHealth.repair.steps.4",
  "systemHealth.repair.steps.5"
];
const REPAIR_STEP_DURATION_MS = 1400;
function scoreTier(score) {
  if (score >= 80) return { label: "green", fillVar: "0.6 0.14 145" };
  if (score >= 50) return { label: "amber", fillVar: "0.75 0.16 70" };
  return { label: "red", fillVar: "0.55 0.24 27" };
}
function severityBadgeClass(sev) {
  if (sev === "critical") return "severity-badge-critical";
  if (sev === "warning") return "severity-badge-warning";
  return "severity-badge-optional";
}
function severityIcon(sev) {
  if (sev === "critical")
    return /* @__PURE__ */ jsxRuntimeExports.jsx(OctagonAlert, { className: "h-3.5 w-3.5", "aria-hidden": true });
  if (sev === "warning")
    return /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-3.5 w-3.5", "aria-hidden": true });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Cog, { className: "h-3.5 w-3.5", "aria-hidden": true });
}
function severityFilterKey(sev) {
  if (sev === "all") return "systemHealth.filter.all";
  if (sev === "critical") return "systemHealth.filter.critical";
  if (sev === "warning") return "systemHealth.filter.warning";
  return "systemHealth.filter.optional";
}
function severityLabelKey(sev) {
  if (sev === "critical") return "systemHealth.severity.critical";
  if (sev === "warning") return "systemHealth.severity.warning";
  return "systemHealth.severity.optional";
}
function categoryLabel(cat) {
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}
function SystemHealthPage() {
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = useSearch({ strict: false });
  const severityFilter = search.severity ?? "all";
  const categoryFilter = search.category ?? "all";
  const updateSearch = reactExports.useCallback(
    (patch) => {
      const next = { ...search, ...patch };
      for (const key of Object.keys(next)) {
        if (!next[key] || next[key] === "all") delete next[key];
      }
      void navigate({
        to: "/admin/system-health",
        search: next,
        replace: true
      });
    },
    [navigate, search]
  );
  const [activeTab, setActiveTab] = reactExports.useState("dashboard");
  const [report, setReport] = reactExports.useState(null);
  const [checkError, setCheckError] = reactExports.useState(null);
  const healthCheck = useSystemHealthCheck();
  const recordRepair = useRecordSystemHealthRepair();
  const [repairModalOpen, setRepairModalOpen] = reactExports.useState(false);
  const [repairStep, setRepairStep] = reactExports.useState(0);
  const [repairCancelled, setRepairCancelled] = reactExports.useState(false);
  const [repairCompleted, setRepairCompleted] = reactExports.useState(false);
  const [repairScope, setRepairScope] = reactExports.useState(
    null
  );
  const stepTimerRef = reactExports.useRef(null);
  const runDiagnostics = reactExports.useCallback(() => {
    setCheckError(null);
    healthCheck.mutate(void 0, {
      onSuccess: (data) => {
        setReport(data);
        setActiveTab("dashboard");
      },
      onError: (err) => {
        setCheckError(err instanceof Error ? err.message : String(err));
      }
    });
  }, [healthCheck]);
  const filteredIssues = reactExports.useMemo(() => {
    if (!report) return [];
    return report.issues.filter((issue) => {
      if (severityFilter !== "all" && issue.severity !== severityFilter)
        return false;
      if (categoryFilter !== "all" && issue.category !== categoryFilter)
        return false;
      return true;
    });
  }, [report, severityFilter, categoryFilter]);
  const issueCounts = reactExports.useMemo(() => {
    if (!report) return { critical: 0, warning: 0, optional: 0, total: 0 };
    const counts = {
      critical: 0,
      warning: 0,
      optional: 0,
      total: report.issues.length
    };
    for (const issue of report.issues) {
      counts[issue.severity] += 1;
    }
    return counts;
  }, [report]);
  const clearStepTimer = reactExports.useCallback(() => {
    if (stepTimerRef.current !== null) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  }, []);
  reactExports.useEffect(() => {
    return clearStepTimer;
  }, [clearStepTimer]);
  const advanceRepairStep = reactExports.useCallback(
    (step) => {
      setRepairStep(step);
      if (step >= 5) {
        const scopeDesc = repairScope === "all" ? "Auto-Fix All Identified Bugs" : repairScope ? `Repair Issue: ${repairScope.errorMessage}` : "System health repair";
        const outcome = "success";
        recordRepair.mutate(
          { outcome, repairDescription: `system-health:${scopeDesc}` },
          {
            onSuccess: () => {
              setRepairCompleted(true);
              void queryClient.invalidateQueries({
                queryKey: ["system-health-repair-history"]
              });
              runDiagnostics();
            },
            onError: () => {
              setRepairCompleted(true);
              runDiagnostics();
            }
          }
        );
        return;
      }
      stepTimerRef.current = setTimeout(() => {
        advanceRepairStep(step + 1);
      }, REPAIR_STEP_DURATION_MS);
    },
    [recordRepair, repairScope, queryClient, runDiagnostics]
  );
  const startRepair = reactExports.useCallback(
    (scope) => {
      clearStepTimer();
      setRepairScope(scope);
      setRepairCancelled(false);
      setRepairCompleted(false);
      setRepairStep(0);
      setRepairModalOpen(true);
      stepTimerRef.current = setTimeout(() => advanceRepairStep(1), 120);
    },
    [advanceRepairStep, clearStepTimer]
  );
  const cancelRepair = reactExports.useCallback(() => {
    clearStepTimer();
    setRepairCancelled(true);
    setRepairStep(0);
    const scopeDesc = repairScope === "all" ? "Auto-Fix All (cancelled)" : repairScope ? `Repair Issue (cancelled): ${repairScope.errorMessage}` : "System health repair (cancelled)";
    recordRepair.mutate({
      outcome: "denied",
      repairDescription: `system-health:${scopeDesc}`
    });
  }, [clearStepTimer, recordRepair, repairScope]);
  const closeRepairModal = reactExports.useCallback(() => {
    clearStepTimer();
    setRepairModalOpen(false);
    setRepairStep(0);
    setRepairCompleted(false);
    setRepairCancelled(false);
    setRepairScope(null);
  }, [clearStepTimer]);
  reactExports.useEffect(() => {
    if (!repairModalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && repairCompleted) closeRepairModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [repairModalOpen, repairCompleted, closeRepairModal]);
  const score = (report == null ? void 0 : report.overallHealthScore) ?? 0;
  const tier = scoreTier(score);
  const isChecking = healthCheck.isPending;
  const hasIssues = ((report == null ? void 0 : report.issues.length) ?? 0) > 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-background", "data-ocid": "systemHealth.page", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container mx-auto max-w-7xl px-4 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { fallback: "/admin" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.header,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          className: "mt-4 mb-6 flex items-center justify-between",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(HeartPulse, { className: "h-6 w-6 text-primary" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-2xl font-bold tracking-tight", children: t("systemHealth.title") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("systemHealth.healthScore") })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                size: "lg",
                className: "shadow-crimson",
                onClick: runDiagnostics,
                disabled: isChecking,
                "data-ocid": "systemHealth.run_check_button",
                children: [
                  isChecking ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "mr-2 h-5 w-5 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Stethoscope, { className: "mr-2 h-5 w-5", "aria-hidden": true }),
                  t("systemHealth.runCheck")
                ]
              }
            )
          ]
        }
      ),
      checkError && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          role: "alert",
          className: "severity-badge-critical mb-4 inline-flex px-3 py-2 text-sm",
          "data-ocid": "systemHealth.error_state",
          children: checkError
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Tabs, { value: activeTab, onValueChange: setActiveTab, className: "w-full", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsList, { className: "grid w-full grid-cols-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            TabsTrigger,
            {
              value: "dashboard",
              "data-ocid": "systemHealth.tab.dashboard",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { className: "mr-2 h-4 w-4", "aria-hidden": true }),
                t("systemHealth.healthScore")
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "issues", "data-ocid": "systemHealth.tab.issues", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardList, { className: "mr-2 h-4 w-4", "aria-hidden": true }),
            t("systemHealth.issueLog.title")
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsTrigger, { value: "ledger", "data-ocid": "systemHealth.tab.ledger", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(History, { className: "mr-2 h-4 w-4", "aria-hidden": true }),
            t("systemHealth.ledger.title")
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "dashboard", className: "mt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": "systemHealth.health_score.section", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { children: t("systemHealth.healthScore") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: isChecking ? t("systemHealth.loading") : report ? `${t("systemHealth.issueLog.title")}: ${issueCounts.total}` : t("systemHealth.emptyState") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isChecking ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex flex-col items-center justify-center gap-3 py-12",
              "data-ocid": "systemHealth.loading_state",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  LoaderCircle,
                  {
                    className: "h-10 w-10 animate-spin text-primary",
                    "aria-hidden": true
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("systemHealth.loading") })
              ]
            }
          ) : report ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-around", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "health-score-meter relative h-56 w-56",
                style: {
                  "--health-score-pct": `${score}`,
                  "--health-score-fill": tier.fillVar
                },
                "data-ocid": "systemHealth.health_score.meter",
                role: "meter",
                "aria-valuenow": score,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
                "aria-label": t("systemHealth.healthScore"),
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 flex flex-col items-center justify-center", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "font-mono text-5xl font-bold tabular-nums text-foreground",
                      "data-ocid": "systemHealth.health_score.value",
                      children: score
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1 font-mono text-lg font-semibold text-muted-foreground", children: "/ 100" })
                ] })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-3",
                "data-ocid": "systemHealth.health_score.summary",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SummaryTile,
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(OctagonAlert, { className: "h-4 w-4", "aria-hidden": true }),
                      label: t("systemHealth.severity.critical"),
                      count: issueCounts.critical,
                      tone: "critical",
                      dataOcid: "systemHealth.health_score.critical_count"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SummaryTile,
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4", "aria-hidden": true }),
                      label: t("systemHealth.severity.warning"),
                      count: issueCounts.warning,
                      tone: "warning",
                      dataOcid: "systemHealth.health_score.warning_count"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SummaryTile,
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Cog, { className: "h-4 w-4", "aria-hidden": true }),
                      label: t("systemHealth.severity.optional"),
                      count: issueCounts.optional,
                      tone: "optional",
                      dataOcid: "systemHealth.health_score.optional_count"
                    }
                  )
                ]
              }
            )
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex flex-col items-center justify-center gap-3 py-12 text-center",
              "data-ocid": "systemHealth.empty_state",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  CircleCheck,
                  {
                    className: "h-12 w-12 text-muted-foreground/50",
                    "aria-hidden": true
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("systemHealth.emptyState") })
              ]
            }
          ) })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: "issues", className: "mt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": "systemHealth.issue_log.section", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { children: t("systemHealth.issueLog.title") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: hasIssues ? `${filteredIssues.length} / ${issueCounts.total}` : t("systemHealth.noIssues") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "mb-3 flex flex-wrap items-center gap-2",
                "data-ocid": "systemHealth.issue_log.severity_filters",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: [
                    t("systemHealth.filter.all"),
                    ":"
                  ] }),
                  SEVERITY_FILTERS.map((sev) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      className: "filter-chip",
                      "data-active": severityFilter === sev,
                      onClick: () => updateSearch({ severity: sev }),
                      "data-ocid": `systemHealth.issue_log.severity_filter.${sev}`,
                      children: t(severityFilterKey(sev))
                    },
                    sev
                  ))
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "mb-4 flex flex-wrap items-center gap-2",
                "data-ocid": "systemHealth.issue_log.category_filters",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: [
                    t("systemHealth.filter.category"),
                    ":"
                  ] }),
                  CATEGORY_FILTERS.map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      className: "filter-chip",
                      "data-active": categoryFilter === cat,
                      onClick: () => updateSearch({ category: cat }),
                      "data-ocid": `systemHealth.issue_log.category_filter.${cat}`,
                      children: cat === "all" ? t("systemHealth.filter.all") : categoryLabel(cat)
                    },
                    cat
                  ))
                ]
              }
            ),
            filteredIssues.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex flex-col items-center justify-center gap-3 py-12 text-center",
                "data-ocid": "systemHealth.issue_log.empty_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    CircleCheck,
                    {
                      className: "h-12 w-12 text-muted-foreground/50",
                      "aria-hidden": true
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("systemHealth.emptyState") })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "overflow-x-auto",
                "data-ocid": "systemHealth.issue_log.table_wrap",
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "table",
                  {
                    className: "issue-log-table",
                    "data-ocid": "systemHealth.issue_log.table",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.severity.critical") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.filter.category") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.issueLog.file") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.issueLog.component") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.issueLog.error") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.issueLog.impact") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "text-right", children: t("systemHealth.repair.repairIssue") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { children: t("systemHealth.override.acknowledge") })
                      ] }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: filteredIssues.map((issue, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "tr",
                        {
                          "data-ocid": `systemHealth.issue_log.row.${idx}`,
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "span",
                              {
                                className: severityBadgeClass(issue.severity),
                                "data-ocid": `systemHealth.issue_log.severity.${idx}`,
                                children: [
                                  severityIcon(issue.severity),
                                  t(severityLabelKey(issue.severity))
                                ]
                              }
                            ) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: categoryLabel(issue.category) }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-xs text-muted-foreground", children: issue.fileReference ?? "—" }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-xs text-muted-foreground", children: issue.lineOrComponent ?? "—" }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-foreground", children: issue.errorMessage }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: issue.impactAssessment }) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              Button,
                              {
                                size: "sm",
                                variant: "outline",
                                onClick: () => startRepair(issue),
                                disabled: recordRepair.isPending,
                                "data-ocid": `systemHealth.issue_log.repair_button.${idx}`,
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    Wrench,
                                    {
                                      className: "mr-1.5 h-3.5 w-3.5",
                                      "aria-hidden": true
                                    }
                                  ),
                                  t("systemHealth.repair.repairIssue")
                                ]
                              }
                            ) }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                              ManualOverride,
                              {
                                issueId: `${issue.fileReference ?? "f"}-${issue.errorMessage}`
                              }
                            ) })
                          ]
                        },
                        `${issue.fileReference ?? "f"}-${idx}`
                      )) })
                    ]
                  }
                )
              }
            ),
            hasIssues && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "mt-6 flex justify-end",
                "data-ocid": "systemHealth.auto_fix_all.section",
                children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    size: "lg",
                    className: "shadow-crimson",
                    onClick: () => startRepair("all"),
                    disabled: recordRepair.isPending,
                    "data-ocid": "systemHealth.auto_fix_all.button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { className: "mr-2 h-5 w-5", "aria-hidden": true }),
                      t("systemHealth.repair.autoFixAll")
                    ]
                  }
                )
              }
            )
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(TabsContent, { value: "ledger", className: "mt-4 space-y-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(RepairLedger, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx(RollbackControl, {})
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: repairModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
      RepairProgressModal,
      {
        step: repairStep,
        completed: repairCompleted,
        cancelled: repairCancelled,
        stepLabels: REPAIR_STEP_KEYS.map((k) => t(k)),
        inProgressLabel: t("systemHealth.repair.inProgress"),
        cancelLabel: t("systemHealth.repair.cancel"),
        closeLabel: t("systemHealth.repair.close"),
        onCancel: cancelRepair,
        onClose: closeRepairModal
      }
    ) })
  ] });
}
function SummaryTile({
  icon,
  label,
  count,
  tone,
  dataOcid
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex items-center gap-3 rounded-lg border border-border bg-card p-3",
      "data-ocid": dataOcid,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: severityBadgeClass(tone), children: icon }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-2xl font-bold tabular-nums text-foreground", children: count }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-muted-foreground", children: label })
        ] })
      ]
    }
  );
}
function RepairProgressModal({
  step,
  completed,
  cancelled,
  stepLabels,
  inProgressLabel,
  cancelLabel,
  closeLabel,
  onCancel,
  onClose
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.div,
    {
      className: "repair-progress-modal",
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.2 },
      role: "dialog",
      "aria-modal": "true",
      "aria-label": inProgressLabel,
      "data-ocid": "systemHealth.repair.modal",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          className: "w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-crimson-lg",
          initial: { scale: 0.95, y: 12 },
          animate: { scale: 1, y: 0 },
          exit: { scale: 0.95, y: 12 },
          transition: { duration: 0.25 },
          "data-ocid": "systemHealth.repair.modal.panel",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { className: "h-5 w-5 text-primary", "aria-hidden": true }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg font-semibold text-foreground", children: inProgressLabel })
              ] }),
              completed && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  className: "rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "aria-label": closeLabel,
                  "data-ocid": "systemHealth.repair.close_button",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-5 w-5", "aria-hidden": true })
                }
              )
            ] }),
            !completed && !cancelled && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted",
                "data-ocid": "systemHealth.repair.progress_bar",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.div,
                  {
                    className: "h-full rounded-full bg-primary",
                    animate: { x: ["-100%", "100%"] },
                    transition: {
                      duration: 1.4,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "easeInOut"
                    },
                    style: { width: "50%" }
                  }
                )
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "space-y-3", "data-ocid": "systemHealth.repair.steps", children: stepLabels.map((label, idx) => {
              const stepNum = idx + 1;
              const isComplete = completed || stepNum < step;
              const isActive = !completed && !cancelled && stepNum === step;
              const isPending = !isComplete && !isActive;
              const stepClass = isComplete ? "repair-progress-modal-step-complete" : isActive ? "repair-progress-modal-step-active" : "repair-progress-modal-step-pending";
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "li",
                {
                  className: "flex items-start gap-3",
                  "data-ocid": `systemHealth.repair.step.${stepNum}`,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: `mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground ${stepClass}`,
                        children: isComplete ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4", "aria-hidden": true }) : isActive ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : stepNum
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 flex-1 pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "p",
                      {
                        className: `text-sm ${isPending ? "text-muted-foreground" : "text-foreground"}`,
                        children: label
                      }
                    ) })
                  ]
                },
                stepNum
              );
            }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex justify-end gap-2", children: [
              !completed && !cancelled && /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  variant: "outline",
                  onClick: onCancel,
                  "data-ocid": "systemHealth.repair.cancel_button",
                  children: cancelLabel
                }
              ),
              cancelled && /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  variant: "outline",
                  onClick: onClose,
                  "data-ocid": "systemHealth.repair.close_button",
                  children: closeLabel
                }
              ),
              completed && /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  onClick: onClose,
                  className: "shadow-crimson",
                  "data-ocid": "systemHealth.repair.close_button",
                  children: closeLabel
                }
              )
            ] })
          ]
        }
      )
    }
  );
}
export {
  SystemHealthPage as default
};
