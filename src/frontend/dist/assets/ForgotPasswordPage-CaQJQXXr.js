import { u as useT, bQ as useNavigate, c as useBackend, r as reactExports, j as jsxRuntimeExports, B as BackButton, m as motion, C as Card, n as CardHeader, K as KeyRound, o as CardTitle, q as CardDescription, g as CardContent, A as CircleCheck, f as Button, v as Label, bR as Phone, I as Input, L as LoaderCircle, w as Lock, bS as requestPasswordReset, i as ue, bT as resetPassword } from "./index-DYgF3ZOO.js";
import { C as ClipboardCopy } from "./clipboard-copy-DZTsDyB-.js";
function ForgotPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const { actor } = useBackend();
  const [step, setStep] = reactExports.useState(1);
  const [phone, setPhone] = reactExports.useState("");
  const [token, setToken] = reactExports.useState("");
  const [newPassword, setNewPassword] = reactExports.useState("");
  const [issuedToken, setIssuedToken] = reactExports.useState(null);
  const [isRequesting, setIsRequesting] = reactExports.useState(false);
  const [requestError, setRequestError] = reactExports.useState(null);
  const [isResetting, setIsResetting] = reactExports.useState(false);
  const [resetError, setResetError] = reactExports.useState(null);
  const [isComplete, setIsComplete] = reactExports.useState(false);
  const mapResetError = (err) => {
    switch (err.__kind__) {
      case "memberNotFound":
        return t("forgotPassword.error.memberNotFound");
      case "tokenInvalid":
        return t("forgotPassword.error.tokenInvalid");
      case "tokenExpired":
        return t("forgotPassword.error.tokenExpired");
      default:
        return t("forgotPassword.error.generic");
    }
  };
  const handleRequestToken = async () => {
    setRequestError(null);
    if (!phone.trim()) {
      setRequestError(t("forgotPassword.error.memberNotFound"));
      return;
    }
    setIsRequesting(true);
    try {
      const result = await requestPasswordReset(phone.trim(), actor);
      if (result.error) {
        setRequestError(mapResetError(result.error));
        return;
      }
      if (result.token) {
        setIssuedToken(result.token.token);
        setToken(result.token.token);
        setStep(2);
      }
    } catch {
      setRequestError(t("forgotPassword.error.generic"));
    } finally {
      setIsRequesting(false);
    }
  };
  const handleResetPassword = async () => {
    setResetError(null);
    if (!token.trim() || !newPassword) {
      setResetError(t("forgotPassword.error.tokenInvalid"));
      return;
    }
    setIsResetting(true);
    try {
      const err = await resetPassword(token.trim(), newPassword, actor);
      if (err) {
        setResetError(mapResetError(err));
        return;
      }
      setIsComplete(true);
      ue.success(t("forgotPassword.success"));
    } catch {
      setResetError(t("forgotPassword.error.generic"));
    } finally {
      setIsResetting(false);
    }
  };
  const handleCopyToken = async () => {
    if (!issuedToken) return;
    try {
      await navigator.clipboard.writeText(issuedToken);
      ue.success(t("forgotPassword.tokenLabel"));
    } catch {
    }
  };
  const accentSoft = "bg-member-soft text-member border-member";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-gradient-subtle relative min-h-svh overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/5 absolute -top-24 -right-24 size-96 rounded-full blur-3xl" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/5 absolute -bottom-32 -left-24 size-96 rounded-full blur-3xl" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto flex min-h-svh max-w-md flex-col items-center justify-center px-6 py-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute top-6 left-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        BackButton,
        {
          fallback: "/signin",
          label: t("register.back"),
          marker: "forgot_password.back_button"
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5 },
          className: "w-full",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-gateway-card border-gateway shadow-gateway border", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "text-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: `mx-auto flex size-14 items-center justify-center rounded-2xl border ${accentSoft}`,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "size-7" })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { className: "mt-4 text-2xl", children: t("forgotPassword.title") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { className: "leading-relaxed", children: t("forgotPassword.desc") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "flex flex-col gap-5", children: isComplete ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex flex-col gap-4",
                "data-ocid": "forgot_password.success_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("output", { className: "border-primary/30 bg-primary/5 flex items-start gap-3 rounded-xl border px-4 py-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "text-primary mt-0.5 size-5 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-foreground text-sm leading-relaxed", children: t("forgotPassword.success") })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Button,
                    {
                      onClick: () => navigate({ to: "/signin" }),
                      className: "shadow-crimson w-full",
                      "data-ocid": "forgot_password.back_to_signin.button",
                      children: t("forgotPassword.backToSignIn")
                    }
                  )
                ]
              }
            ) : step === 1 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex flex-col gap-5",
                "data-ocid": "forgot_password.step1.section",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Label,
                      {
                        htmlFor: "forgot-phone",
                        className: "mb-1.5 block text-sm font-medium",
                        children: t("forgotPassword.phone")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { className: "text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "forgot-phone",
                          type: "tel",
                          value: phone,
                          onChange: (e) => setPhone(e.target.value),
                          placeholder: t("forgotPassword.phonePlaceholder"),
                          className: "pl-9",
                          "data-ocid": "forgot_password.phone.input"
                        }
                      )
                    ] })
                  ] }),
                  requestError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "p",
                    {
                      className: "text-destructive text-sm leading-relaxed",
                      role: "alert",
                      "data-ocid": "forgot_password.request.error_state",
                      children: requestError
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Button,
                    {
                      onClick: handleRequestToken,
                      disabled: isRequesting,
                      className: "shadow-crimson w-full",
                      "data-ocid": "forgot_password.request_token.primary_button",
                      children: isRequesting ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
                        t("forgotPassword.requesting")
                      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "size-4" }),
                        t("forgotPassword.requestToken")
                      ] })
                    }
                  )
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex flex-col gap-5",
                "data-ocid": "forgot_password.step2.section",
                children: [
                  issuedToken && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "border-primary/30 bg-primary/5 flex flex-col gap-2 rounded-xl border px-4 py-3",
                      "data-ocid": "forgot_password.token.panel",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground text-xs font-semibold uppercase tracking-wide", children: t("forgotPassword.tokenLabel") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-foreground bg-muted/60 flex-1 truncate rounded-md px-2 py-1.5 font-mono text-sm", children: issuedToken }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            Button,
                            {
                              type: "button",
                              variant: "outline",
                              size: "sm",
                              onClick: handleCopyToken,
                              "aria-label": t("forgotPassword.tokenLabel"),
                              "data-ocid": "forgot_password.copy_token.button",
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCopy, { className: "size-4" })
                            }
                          )
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Label,
                      {
                        htmlFor: "forgot-token",
                        className: "mb-1.5 block text-sm font-medium",
                        children: t("forgotPassword.tokenLabel")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Input,
                      {
                        id: "forgot-token",
                        value: token,
                        onChange: (e) => setToken(e.target.value),
                        placeholder: t("forgotPassword.tokenPlaceholder"),
                        "data-ocid": "forgot_password.token.input"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Label,
                      {
                        htmlFor: "forgot-new-password",
                        className: "mb-1.5 block text-sm font-medium",
                        children: t("forgotPassword.newPassword")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "forgot-new-password",
                          type: "password",
                          value: newPassword,
                          onChange: (e) => setNewPassword(e.target.value),
                          placeholder: t("forgotPassword.newPasswordPlaceholder"),
                          className: "pl-9",
                          "data-ocid": "forgot_password.new_password.input"
                        }
                      )
                    ] })
                  ] }),
                  resetError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "p",
                    {
                      className: "text-destructive text-sm leading-relaxed",
                      role: "alert",
                      "data-ocid": "forgot_password.reset.error_state",
                      children: resetError
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Button,
                      {
                        onClick: handleResetPassword,
                        disabled: isResetting,
                        className: "shadow-crimson w-full",
                        "data-ocid": "forgot_password.submit.primary_button",
                        children: isResetting ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
                          t("forgotPassword.submitting")
                        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "size-4" }),
                          t("forgotPassword.submit")
                        ] })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Button,
                      {
                        type: "button",
                        variant: "outline",
                        onClick: () => {
                          setStep(1);
                          setToken("");
                          setNewPassword("");
                          setResetError(null);
                        },
                        className: "border-primary/40 text-primary hover:bg-primary/5 w-full",
                        "data-ocid": "forgot_password.back_to_step1.secondary_button",
                        children: t("register.back")
                      }
                    )
                  ] })
                ]
              }
            ) })
          ] })
        }
      )
    ] })
  ] });
}
export {
  ForgotPasswordPage,
  ForgotPasswordPage as default
};
