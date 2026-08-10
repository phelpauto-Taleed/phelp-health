import { u as useT, j as jsxRuntimeExports, C as Card, n as CardHeader, o as CardTitle, w as Lock, g as CardContent, v as Label, I as Input, f as Button } from "./index-DYgF3ZOO.js";
function SessionRecoveryPage() {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "bg-background min-h-screen",
      "data-ocid": "session.recovery.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-md px-4 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "border-border border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "font-display text-foreground flex items-center gap-2 text-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "text-primary h-6 w-6", "aria-hidden": "true" }),
          t("nav.member.sessions") ?? "Session Recovery"
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-4 py-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "recovery-email", className: "text-foreground", children: "Email" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Input,
              {
                id: "recovery-email",
                type: "email",
                placeholder: "you@example.com",
                "data-ocid": "session.recovery.email.input"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              type: "button",
              className: "bg-primary text-primary-foreground",
              "data-ocid": "session.recovery.submit.button",
              children: "Send recovery link"
            }
          )
        ] })
      ] }) })
    }
  );
}
export {
  SessionRecoveryPage as default
};
