import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, c3 as ChartColumn, g as CardContent } from "./index-DYgF3ZOO.js";
const METRICS = [
  { label: "Impressions", value: "—" },
  { label: "Clicks", value: "—" },
  { label: "Engagement", value: "—" },
  { label: "Posts", value: "—" }
];
function BufferAnalyticsPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "bg-background min-h-screen",
      "data-ocid": "buffer.analytics.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-5xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChartColumn, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
          t("nav.admin.analytics") ?? "Analytics"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "py-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-4", children: METRICS.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "bg-card border-border rounded-md border p-4",
            "data-ocid": `buffer.analytics.card.${m.label.toLowerCase()}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-muted-foreground text-xs", children: m.label }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono text-foreground mt-1 text-2xl", children: m.value })
            ]
          },
          m.label
        )) }) })
      ] }) })
    }
  );
}
export {
  BufferAnalyticsPage as default
};
