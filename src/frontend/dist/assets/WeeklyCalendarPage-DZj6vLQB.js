import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, be as Calendar, g as CardContent } from "./index-DYgF3ZOO.js";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function WeeklyCalendarPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "bg-background min-h-screen",
      "data-ocid": "weekly.calendar.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-5xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
          t("nav.admin.marketingCalendar") ?? "Weekly Calendar"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "py-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-7", children: WEEKDAYS.map((day) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "bg-muted border-border text-muted-foreground min-h-24 rounded-md border p-3 text-xs",
            "data-ocid": `weekly.calendar.day.${day.toLowerCase()}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-foreground font-medium", children: day }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2", children: "—" })
            ]
          },
          day
        )) }) })
      ] }) })
    }
  );
}
export {
  WeeklyCalendarPage as default
};
