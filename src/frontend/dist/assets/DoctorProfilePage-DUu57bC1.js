import { u as useT, bU as useParams, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, aB as Stethoscope, g as CardContent } from "./index-DYgF3ZOO.js";
function DoctorProfilePage() {
  const t = useT();
  const { id } = useParams({ strict: false });
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-background min-h-screen", "data-ocid": "doctor.profile.page", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-3xl px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Stethoscope,
        {
          className: "text-primary h-6 w-6",
          "aria-hidden": "true"
        }
      ),
      t("nav.member.doctors") ?? "Doctor Profile"
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4 py-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground text-sm", children: [
        "Doctor ID:",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-foreground", children: id ?? "—" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "Doctor profile details, specialties, facility affiliation, and appointment request will appear here." })
    ] })
  ] }) }) });
}
export {
  DoctorProfilePage as default
};
