import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, bV as Monitor, g as CardContent } from "./index-DYgF3ZOO.js";
function SessionManagementPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "bg-background min-h-screen",
      "data-ocid": "session.management.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-3xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
          t("nav.member.sessions") ?? "Active Sessions"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "space-y-4 py-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Active device sessions, last-active timestamps, and revoke controls will appear here." }) })
      ] }) })
    }
  );
}
export {
  SessionManagementPage as default
};
