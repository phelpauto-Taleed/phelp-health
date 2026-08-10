import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, az as Building2, g as CardContent } from "./index-DYgF3ZOO.js";
function BranchManagementPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "bg-background min-h-screen",
      "data-ocid": "branch.management.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-3xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
          t("nav.admin.branchManagement") ?? "Branch Management"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "space-y-4 py-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Hospital branch list with drag-handle reorder, main-branch marker, and drop indicator will appear here." }) })
      ] }) })
    }
  );
}
export {
  BranchManagementPage as default
};
