import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, bW as Upload, g as CardContent, f as Button } from "./index-DYgF3ZOO.js";
function BulkImportPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-background min-h-screen", "data-ocid": "bulk.import.page", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-3xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
      t("nav.admin.facilityImport") ?? "Bulk Facility Import"
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Upload a CSV or Excel file of facilities for bulk accreditation import. Per-row validation feedback and a progress bar will appear here." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          type: "button",
          variant: "outline",
          className: "border-primary text-primary",
          "data-ocid": "bulk.import.upload.button",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "h-4 w-4", "aria-hidden": "true" }),
            "Choose file"
          ]
        }
      )
    ] })
  ] }) }) });
}
export {
  BulkImportPage as default
};
