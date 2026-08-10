import { H as createLucideIcon, u as useT, r as reactExports, cD as useShaClaims, a3 as FileText, A as CircleCheck, F as CircleX, j as jsxRuntimeExports, B as BackButton, cK as TrendingUp, p as TriangleAlert, L as LoaderCircle, m as motion, cL as useShaClaim, cM as useGetAdjudicationBreakdown, aI as X } from "./index-DYgF3ZOO.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["rect", { width: "20", height: "12", x: "2", y: "6", rx: "2", key: "9lu3g6" }],
  ["circle", { cx: "12", cy: "12", r: "2", key: "1c9p78" }],
  ["path", { d: "M6 12h.01M18 12h.01", key: "113zkx" }]
];
const Banknote = createLucideIcon("banknote", __iconNode);
const COLUMN_STATUSES = {
  submitted: ["submitted", "active", "accepted", "sentForPaymentProcessing"],
  approved: ["accepted", "paid", "partial"],
  rejected: ["rejected", "entered-in-error", "sentForSurveillance"],
  disbursed: ["paid", "partial", "sentForPaymentProcessing"]
};
function formatKES(amount) {
  const value = typeof amount === "bigint" ? Number(amount) : amount ?? 0;
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0
  }).format(value ?? 0);
}
function formatDate(date) {
  if (date === void 0 || date === null) return "—";
  const d = new Date(
    typeof date === "bigint" ? Number(date) : date
  );
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}
function statusTone(status) {
  const map = {
    draft: {
      className: "bg-muted text-muted-foreground border-border",
      dot: "bg-muted-foreground"
    },
    active: {
      className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
      dot: "bg-amber-500"
    },
    submitted: {
      className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
      dot: "bg-blue-500"
    },
    accepted: {
      className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
      dot: "bg-emerald-500"
    },
    rejected: {
      className: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
      dot: "bg-red-500"
    },
    paid: {
      className: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900",
      dot: "bg-green-500"
    },
    partial: {
      className: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900",
      dot: "bg-violet-500"
    },
    "entered-in-error": {
      className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900",
      dot: "bg-rose-500"
    },
    sentForPaymentProcessing: {
      className: "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-900",
      dot: "bg-cyan-500"
    },
    sentForSurveillance: {
      className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900",
      dot: "bg-orange-500"
    }
  };
  return map[status] ?? map.draft;
}
function StatusPill({ status }) {
  const tone = statusTone(status);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      className: `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone.className}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `h-1.5 w-1.5 rounded-full ${tone.dot}` }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "capitalize", children: status.replace(/([A-Z])/g, " $1").toLowerCase() })
      ]
    }
  );
}
function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  ocid
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.25 },
      "data-ocid": ocid,
      className: `rounded-xl border bg-card p-4 shadow-subtle ${tone}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium uppercase tracking-wide text-muted-foreground", children: label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4 text-muted-foreground" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 font-display text-2xl font-semibold text-foreground", children: value })
      ]
    }
  );
}
function ClaimCard({
  claim,
  onSelect,
  index
}) {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.button,
    {
      type: "button",
      initial: { opacity: 0, y: 6 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.2, delay: Math.min(index * 0.03, 0.3) },
      onClick: () => onSelect(claim.claimReference),
      "data-ocid": `eclaims.claim.item.${index + 1}`,
      className: "w-full rounded-lg border border-border bg-card p-3 text-left shadow-subtle transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-mono text-xs font-medium text-foreground", children: claim.claimReference }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-0.5 truncate text-xs text-muted-foreground", children: [
              t("sha.eclaims.card.patient"),
              ":",
              " ",
              claim.patientName || claim.patientId
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(StatusPill, { status: claim.status })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase text-muted-foreground", children: t("sha.eclaims.card.amount") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-semibold text-foreground", children: formatKES(claim.totalClaimedKES) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-muted-foreground", children: formatDate(claim.submittedAt ?? claim.createdAt) })
        ] })
      ]
    }
  );
}
function ColumnHeader({
  icon: Icon,
  title,
  count,
  hint,
  tone,
  ocid
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": ocid,
      className: `flex items-center gap-2 rounded-t-lg border-b-2 bg-card px-3 py-2.5 ${tone}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-semibold text-foreground", children: title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-[10px] text-muted-foreground", children: hint })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "rounded-full bg-background px-2 py-0.5 text-xs font-semibold text-foreground", children: count })
      ]
    }
  );
}
function Column({
  columnKey,
  icon,
  title,
  hint,
  tone,
  claims,
  onSelect,
  emptyLabel,
  ocidBase
}) {
  const filtered = claims.filter(
    (c) => COLUMN_STATUSES[columnKey].includes(c.status)
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": `${ocidBase}.column.${columnKey}`,
      className: "flex flex-col rounded-lg border border-border bg-background/40",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ColumnHeader,
          {
            icon,
            title,
            count: filtered.length,
            hint,
            tone,
            ocid: `${ocidBase}.column.${columnKey}.header`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col gap-2 p-2", children: filtered.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            "data-ocid": `${ocidBase}.column.${columnKey}.empty_state`,
            className: "flex flex-1 items-center justify-center rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground",
            children: emptyLabel
          }
        ) : filtered.map((claim, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          ClaimCard,
          {
            claim,
            onSelect,
            index: i
          },
          claim.claimReference
        )) })
      ]
    }
  );
}
function AdjudicationRow({
  label,
  amount,
  tone
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-border py-2 last:border-0", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `font-mono text-sm font-semibold ${tone}`, children: formatKES(amount) })
  ] });
}
function TimelineEvent({
  event,
  index
}) {
  var _a;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": `eclaims.detail.timeline.item.${index + 1}`,
      className: "relative flex gap-3 pb-4 last:pb-0",
      children: [
        index > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute left-[7px] top-4 h-full w-px bg-border" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1 h-3.5 w-3.5 flex-shrink-0 rounded-full border-2 border-primary bg-background" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground capitalize", children: ((_a = event.status) == null ? void 0 : _a.replace(/([A-Z])/g, " $1").toLowerCase()) ?? "—" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-muted-foreground", children: formatDate(event.timestamp) })
          ] }),
          event.detail && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-xs text-muted-foreground", children: event.detail })
        ] })
      ]
    }
  );
}
function ClaimDetailModal({
  claimReference,
  onClose
}) {
  var _a, _b, _c;
  const t = useT();
  const { data: claim, isLoading: claimLoading } = useShaClaim(claimReference);
  const { data: breakdown, isLoading: breakdownLoading } = useGetAdjudicationBreakdown(claimReference);
  const loading = claimLoading || breakdownLoading;
  const claimData = claim;
  const breakdownData = breakdown;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-ocid": "eclaims.detail.modal",
      className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4",
      role: "dialog",
      "aria-modal": "true",
      onClick: onClose,
      onKeyDown: (e) => {
        if (e.key === "Escape") onClose();
      },
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, scale: 0.96 },
          animate: { opacity: 1, scale: 1 },
          transition: { duration: 0.2 },
          onClick: (e) => e.stopPropagation(),
          className: "max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card shadow-lg",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sticky top-0 flex items-center justify-between border-b border-border bg-card px-5 py-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: t("sha.eclaims.detail.title") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-mono text-sm font-semibold text-foreground", children: (claimData == null ? void 0 : claimData.claimReference) ?? claimReference })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  "data-ocid": "eclaims.detail.close_button",
                  "aria-label": t("sha.eclaims.detail.close"),
                  className: "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
                }
              )
            ] }),
            loading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "eclaims.detail.loading_state",
                className: "flex flex-col items-center justify-center gap-2 p-12 text-muted-foreground",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-6 w-6 animate-spin" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("sha.eclaims.loading") })
                ]
              }
            ) : !claimData ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "eclaims.detail.error_state",
                className: "flex flex-col items-center justify-center gap-2 p-12 text-muted-foreground",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-6 w-6" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("sha.eclaims.error") })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase text-muted-foreground", children: t("sha.eclaims.card.patient") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-medium text-foreground", children: claimData.patientName || claimData.patientId })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase text-muted-foreground", children: t("sha.eclaims.columns.status") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-0.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(StatusPill, { status: claimData.status }) })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase text-muted-foreground", children: t("sha.eclaims.detail.subtitle") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: formatDate(claimData.submittedAt ?? claimData.createdAt) })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  "data-ocid": "eclaims.detail.adjudication",
                  className: "rounded-lg border border-border bg-background/40 p-4",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: t("sha.eclaims.detail.adjudication_title") }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-2 text-[10px] text-muted-foreground", children: t("sha.eclaims.detail.adjudication_subtitle") }),
                    breakdownData ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        AdjudicationRow,
                        {
                          label: t("sha.eclaims.detail.total_billed"),
                          amount: breakdownData.totalBilledKES,
                          tone: "text-foreground"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        AdjudicationRow,
                        {
                          label: t("sha.eclaims.detail.sha_approved"),
                          amount: breakdownData.shaApprovedKES,
                          tone: "text-emerald-600 dark:text-emerald-400"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        AdjudicationRow,
                        {
                          label: t("sha.eclaims.detail.patient_copay"),
                          amount: breakdownData.patientCopayKES,
                          tone: "text-amber-600 dark:text-amber-400"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        AdjudicationRow,
                        {
                          label: t("sha.eclaims.detail.funding_gap"),
                          amount: breakdownData.fundingGapKES,
                          tone: "text-red-600 dark:text-red-400"
                        }
                      ),
                      (((_a = breakdownData.rejectionCodes) == null ? void 0 : _a.length) ?? 0) > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 rounded-md border border-red-200 bg-red-50/50 p-2 dark:border-red-900 dark:bg-red-950/30", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-semibold uppercase text-red-700 dark:text-red-300", children: t("sha.eclaims.detail.not_adjudicated") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-1 space-y-0.5", children: (_b = breakdownData.rejectionCodes) == null ? void 0 : _b.map((code, i) => {
                          var _a2;
                          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "li",
                            {
                              className: "font-mono text-xs text-red-700 dark:text-red-300",
                              children: [
                                code,
                                ((_a2 = breakdownData.rejectionReasons) == null ? void 0 : _a2[i]) ? ` — ${breakdownData.rejectionReasons[i]}` : ""
                              ]
                            },
                            code || `rej-${i}`
                          );
                        }) })
                      ] })
                    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "py-2 text-xs text-muted-foreground", children: t("sha.eclaims.detail.not_adjudicated") })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  "data-ocid": "eclaims.detail.timeline",
                  className: "rounded-lg border border-border bg-background/40 p-4",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground", children: t("sha.eclaims.detail.timeline_title") }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-3 text-[10px] text-muted-foreground", children: t("sha.eclaims.detail.timeline_subtitle") }),
                    ((_c = claimData.statusHistory) == null ? void 0 : _c.length) ? claimData.statusHistory.map((event, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TimelineEvent,
                      {
                        event,
                        index: i
                      },
                      event.timestamp || `evt-${i}`
                    )) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: t("sha.eclaims.detail.no_timeline") })
                  ]
                }
              )
            ] })
          ]
        }
      )
    }
  );
}
function EClaimsDashboardPage() {
  const t = useT();
  const [selectedClaimRef, setSelectedClaimRef] = reactExports.useState(null);
  const { data: claims, isLoading, isError } = useShaClaims();
  const stats = reactExports.useMemo(() => {
    const list = claims ?? [];
    const submitted = list.filter(
      (c) => ["submitted", "active", "accepted", "sentForPaymentProcessing"].includes(
        c.status
      )
    ).length;
    const approvedAmount = list.filter((c) => ["paid", "partial", "accepted"].includes(c.status)).reduce(
      (sum, c) => sum + Number(c.approvedKES ?? c.totalClaimedKES ?? 0n),
      0
    );
    const rejectedQueried = list.filter(
      (c) => ["rejected", "entered-in-error", "sentForSurveillance"].includes(
        c.status
      )
    ).length;
    const disbursed = list.filter((c) => ["paid", "partial"].includes(c.status)).reduce((sum, c) => sum + Number(c.approvedKES ?? 0n), 0);
    return { submitted, approvedAmount, rejectedQueried, disbursed };
  }, [claims]);
  const columns = [
    {
      key: "submitted",
      icon: FileText,
      title: t("sha.eclaims.columns.submitted"),
      hint: t("sha.eclaims.columns.submitted_hint"),
      tone: "border-blue-400",
      emptyLabel: t("sha.eclaims.column.empty")
    },
    {
      key: "approved",
      icon: CircleCheck,
      title: t("sha.eclaims.columns.approved"),
      hint: t("sha.eclaims.columns.approved_hint"),
      tone: "border-emerald-400",
      emptyLabel: t("sha.eclaims.column.empty")
    },
    {
      key: "rejected",
      icon: CircleX,
      title: t("sha.eclaims.columns.rejected"),
      hint: t("sha.eclaims.columns.rejected_hint"),
      tone: "border-red-400",
      emptyLabel: t("sha.eclaims.column.empty")
    },
    {
      key: "disbursed",
      icon: Banknote,
      title: t("sha.eclaims.columns.disbursement"),
      hint: t("sha.eclaims.columns.disbursement_hint"),
      tone: "border-green-400",
      emptyLabel: t("sha.eclaims.column.empty")
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { "data-ocid": "eclaims.page", className: "min-h-screen bg-background pb-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-border bg-card", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl px-4 py-4 sm:px-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-xl font-semibold text-foreground sm:text-2xl", children: t("sha.eclaims.title") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground sm:text-sm", children: t("sha.eclaims.subtitle") })
      ] })
    ] }) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "section",
        {
          "data-ocid": "eclaims.section.stats",
          className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              StatCard,
              {
                icon: FileText,
                label: t("sha.eclaims.stats.total_submitted"),
                value: String(stats.submitted),
                tone: "border-blue-200 dark:border-blue-900",
                ocid: "eclaims.stats.total_submitted"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              StatCard,
              {
                icon: TrendingUp,
                label: t("sha.eclaims.stats.total_approved_amount"),
                value: formatKES(stats.approvedAmount),
                tone: "border-emerald-200 dark:border-emerald-900",
                ocid: "eclaims.stats.total_approved_amount"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              StatCard,
              {
                icon: TriangleAlert,
                label: t("sha.eclaims.stats.total_rejected"),
                value: String(stats.rejectedQueried),
                tone: "border-red-200 dark:border-red-900",
                ocid: "eclaims.stats.total_rejected"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              StatCard,
              {
                icon: Banknote,
                label: t("sha.eclaims.stats.total_disbursed"),
                value: formatKES(stats.disbursed),
                tone: "border-green-200 dark:border-green-900",
                ocid: "eclaims.stats.total_disbursed"
              }
            )
          ]
        }
      ),
      isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          "data-ocid": "eclaims.loading_state",
          className: "flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card py-16 text-muted-foreground",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-6 w-6 animate-spin" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("sha.eclaims.loading") })
          ]
        }
      ) : isError ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          "data-ocid": "eclaims.error_state",
          className: "flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card py-16 text-muted-foreground",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-6 w-6" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("sha.eclaims.error") })
          ]
        }
      ) : (claims ?? []).length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          "data-ocid": "eclaims.empty_state",
          className: "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card py-16 text-center",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-8 w-8 text-muted-foreground" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: t("sha.eclaims.empty_title") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-sm text-xs text-muted-foreground", children: t("sha.eclaims.empty_body") })
          ]
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        "section",
        {
          "data-ocid": "eclaims.section.board",
          className: "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4",
          children: columns.map((col) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            Column,
            {
              columnKey: col.key,
              icon: col.icon,
              title: col.title,
              hint: col.hint,
              tone: col.tone,
              emptyLabel: col.emptyLabel,
              claims: claims ?? [],
              onSelect: setSelectedClaimRef,
              ocidBase: "eclaims"
            },
            col.key
          ))
        }
      )
    ] }),
    selectedClaimRef && /* @__PURE__ */ jsxRuntimeExports.jsx(
      ClaimDetailModal,
      {
        claimReference: selectedClaimRef,
        onClose: () => setSelectedClaimRef(null)
      }
    )
  ] });
}
export {
  EClaimsDashboardPage as default
};
