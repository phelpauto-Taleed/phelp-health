import { c as useBackend, d as useQuery, a as useQueryClient, e as useMutation, k as asDhaAfyalink, b as useAuth, l as UserRole, r as reactExports, j as jsxRuntimeExports, B as BackButton, m as motion, C as Card, n as CardHeader, o as CardTitle, p as TriangleAlert, q as CardDescription, g as CardContent, K as KeyRound, i as ue, L as LoaderCircle, s as Badge, t as ShieldCheck, v as Label, I as Input, w as Lock, x as Textarea, f as Button, E as EyeOff, y as Eye, z as Plug, A as CircleCheck, F as CircleX, G as Activity } from "./index-DYgF3ZOO.js";
const DHA = "dha-afyalink";
const dhaSettingsKey = (revealClientSecret, revealBasicAuthPassword, revealRsaPrivateKey) => [
  DHA,
  "settings",
  { revealClientSecret, revealBasicAuthPassword, revealRsaPrivateKey }
];
const dhaNotificationsKey = [DHA, "notifications"];
function useDhaSettings(revealClientSecret = false, revealBasicAuthPassword = false, revealRsaPrivateKey = false) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: dhaSettingsKey(
      revealClientSecret,
      revealBasicAuthPassword,
      revealRsaPrivateKey
    ),
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asDhaAfyalink(actor).getDhaSettings(
        revealClientSecret,
        revealBasicAuthPassword,
        revealRsaPrivateKey
      );
    },
    enabled: !!actor
  });
}
function useSetDhaSettings() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      const result = await asDhaAfyalink(actor).setDhaSettings(input);
      if (result.__kind__ === "err") {
        throw new Error(result.err);
      }
      return result.ok;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [DHA, "settings"] });
    }
  });
}
function useTestDhaConnection() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asDhaAfyalink(actor).testDhaConnection();
    }
  });
}
function useDhaNotifications() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: dhaNotificationsKey,
    queryFn: async () => {
      if (!actor) return [];
      return asDhaAfyalink(actor).listDhaNotifications();
    },
    enabled: !!actor
  });
}
function formatDateTime(ts) {
  if (ts === void 0) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function authMethodLabel(method) {
  if (method === "tokenAuth") return "Token Auth";
  if (method === "basicAuth") return "Basic Auth";
  return "—";
}
function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}
function DhaConfigPage() {
  const { user } = useAuth();
  const role = (user == null ? void 0 : user.role) ?? UserRole.guest;
  const isAdmin = role === UserRole.admin;
  const [revealClientSecret, setRevealClientSecret] = reactExports.useState(false);
  const [revealBasicAuthPassword, setRevealBasicAuthPassword] = reactExports.useState(false);
  const [revealRsaPrivateKey, setRevealRsaPrivateKey] = reactExports.useState(false);
  const settingsQuery = useDhaSettings(
    revealClientSecret,
    revealBasicAuthPassword,
    revealRsaPrivateKey
  );
  const notificationsQuery = useDhaNotifications();
  const setMutation = useSetDhaSettings();
  const testMutation = useTestDhaConnection();
  const settings = settingsQuery.data ?? null;
  const notifications = notificationsQuery.data ?? [];
  if (!isAdmin) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-4xl px-6 py-10", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { className: "mb-6", fallback: "/compliance" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4 },
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "border-compliance-fail/40 bg-compliance-fail-soft", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg text-compliance-fail", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "size-5" }),
                "Access denied"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "DHA/AfyaLink credential configuration is restricted to admin staff." })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "p",
              {
                className: "text-sm text-muted-foreground",
                "data-ocid": "dha_config.access_denied",
                children: "Your current role does not have permission to view or edit DHA/AfyaLink credentials. Contact an administrator if you believe this is an error."
              }
            ) })
          ] })
        }
      )
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-5xl px-6 py-10", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      BackButton,
      {
        className: "mb-6",
        fallback: "/compliance",
        label: "DHA/AfyaLink Configuration"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.header,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
        className: "mb-8",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "size-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-foreground", children: "DHA/AfyaLink Credential Configuration" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-0.5 text-sm", children: "Enter your DHA/AfyaLink credentials. Secrets are masked and stored securely. No credentials are hardcoded — you enter them here at runtime." })
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: 0.1 },
        className: "mb-6",
        "data-ocid": "dha_config.form.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          CredentialForm,
          {
            existing: settings,
            isLoading: settingsQuery.isLoading,
            isSaving: setMutation.isPending,
            revealClientSecret,
            revealBasicAuthPassword,
            revealRsaPrivateKey,
            onToggleRevealClientSecret: () => setRevealClientSecret((v) => !v),
            onToggleRevealBasicAuthPassword: () => setRevealBasicAuthPassword((v) => !v),
            onToggleRevealRsaPrivateKey: () => setRevealRsaPrivateKey((v) => !v),
            onSave: (input) => setMutation.mutate(input, {
              onSuccess: () => ue.success("DHA/AfyaLink credentials saved"),
              onError: (err) => ue.error(`Failed to save credentials: ${err.message}`)
            })
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: 0.2 },
        className: "mb-6",
        "data-ocid": "dha_config.test_connection.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          TestConnectionCard,
          {
            result: testMutation.data,
            isTesting: testMutation.isPending,
            onTest: () => testMutation.mutate(void 0, {
              onSuccess: (data) => data.success ? ue.success(
                `Connection OK via ${authMethodLabel(data.method)}`
              ) : ue.error(`Connection failed: ${data.message}`),
              onError: (err) => ue.error(`Connection test failed: ${err.message}`)
            })
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.section,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: 0.3 },
        "data-ocid": "dha_config.notifications.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          NotificationsCard,
          {
            notifications,
            isLoading: notificationsQuery.isLoading
          }
        )
      }
    )
  ] });
}
const EMPTY_FORM = {
  clientId: "",
  clientSecret: "",
  basicAuthAgent: "",
  basicAuthUsername: "",
  basicAuthPassword: "",
  rsaPublicKey: "",
  rsaPrivateKey: ""
};
function CredentialForm({
  existing,
  isLoading,
  isSaving,
  revealClientSecret,
  revealBasicAuthPassword,
  revealRsaPrivateKey,
  onToggleRevealClientSecret,
  onToggleRevealBasicAuthPassword,
  onToggleRevealRsaPrivateKey,
  onSave
}) {
  const [form, setForm] = reactExports.useState(EMPTY_FORM);
  reactExports.useEffect(() => {
    if (existing) {
      setForm({
        clientId: existing.clientId,
        clientSecret: revealClientSecret ? existing.clientSecret : "",
        basicAuthAgent: existing.basicAuthAgent,
        basicAuthUsername: existing.basicAuthUsername,
        basicAuthPassword: revealBasicAuthPassword ? existing.basicAuthPassword : "",
        rsaPublicKey: existing.rsaPublicKey,
        rsaPrivateKey: revealRsaPrivateKey ? existing.rsaPrivateKey : ""
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [
    existing,
    revealClientSecret,
    revealBasicAuthPassword,
    revealRsaPrivateKey
  ]);
  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const canSubmit = form.clientId.trim().length > 0 && form.clientSecret.trim().length > 0 && !isSaving;
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      clientId: form.clientId.trim(),
      clientSecret: form.clientSecret.trim(),
      basicAuthAgent: form.basicAuthAgent.trim(),
      basicAuthUsername: form.basicAuthUsername.trim(),
      basicAuthPassword: form.basicAuthPassword.trim(),
      rsaPublicKey: form.rsaPublicKey.trim(),
      rsaPrivateKey: form.rsaPrivateKey.trim()
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "text-primary size-5" }),
        "DHA/AfyaLink Credential Configuration"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Enter your DHA/AfyaLink credentials. Secrets are masked and stored securely. No credentials are hardcoded — you enter them here at runtime." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-12",
        "data-ocid": "dha_config.form.loading_state",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex flex-col gap-8",
        "data-ocid": "dha_config.form",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("fieldset", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("legend", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  className: "bg-primary/10 text-primary border-primary/20 gap-1 text-xs",
                  "data-ocid": "dha_config.form.group.token_auth",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-3" }),
                    "Primary · Token Auth"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs", children: "OAuth2 client credentials" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-client-id", children: "Client ID" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: "dha-client-id",
                  type: "text",
                  value: form.clientId,
                  onChange: (e) => update("clientId", e.target.value),
                  placeholder: "e.g. afyalink-client-xxxx",
                  autoComplete: "off",
                  "data-ocid": "dha_config.form.input.client_id"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-client-secret", children: "Client Secret" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                SecretInput,
                {
                  id: "dha-client-secret",
                  value: form.clientSecret,
                  onChange: (v) => update("clientSecret", v),
                  revealed: revealClientSecret,
                  onToggle: onToggleRevealClientSecret,
                  placeholder: existing && !revealClientSecret ? "•••••••• (reveal to view, or enter a new secret to replace)" : "OAuth2 client secret",
                  marker: "dha_config.form.input.client_secret",
                  toggleMarker: "dha_config.form.toggle.client_secret_visibility"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("fieldset", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("legend", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  variant: "outline",
                  className: "text-muted-foreground gap-1 text-xs",
                  "data-ocid": "dha_config.form.group.basic_auth",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "size-3" }),
                    "Fallback · Basic Auth"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs", children: "Used when Token Auth fails" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-basic-agent", children: "Basic Auth Agent" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: "dha-basic-agent",
                  type: "text",
                  value: form.basicAuthAgent,
                  onChange: (e) => update("basicAuthAgent", e.target.value),
                  placeholder: "e.g. AfyaLink",
                  autoComplete: "off",
                  "data-ocid": "dha_config.form.input.basic_auth_agent"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-basic-username", children: "Basic Auth Username" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: "dha-basic-username",
                  type: "text",
                  value: form.basicAuthUsername,
                  onChange: (e) => update("basicAuthUsername", e.target.value),
                  placeholder: "Basic auth username",
                  autoComplete: "off",
                  "data-ocid": "dha_config.form.input.basic_auth_username"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-basic-password", children: "Basic Auth Password" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                SecretInput,
                {
                  id: "dha-basic-password",
                  value: form.basicAuthPassword,
                  onChange: (v) => update("basicAuthPassword", v),
                  revealed: revealBasicAuthPassword,
                  onToggle: onToggleRevealBasicAuthPassword,
                  placeholder: existing && !revealBasicAuthPassword ? "•••••••• (reveal to view, or enter a new password to replace)" : "Basic auth password",
                  marker: "dha_config.form.input.basic_auth_password",
                  toggleMarker: "dha_config.form.toggle.basic_auth_password_visibility"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("fieldset", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("legend", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                Badge,
                {
                  variant: "outline",
                  className: "text-muted-foreground gap-1 text-xs",
                  "data-ocid": "dha_config.form.group.rsa_keys",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "size-3" }),
                    "Signature Verification · RSA Keys"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground text-xs", children: "Verifies incoming callback signatures" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-rsa-public", children: "RSA Public Key" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Textarea,
                {
                  id: "dha-rsa-public",
                  value: form.rsaPublicKey,
                  onChange: (e) => update("rsaPublicKey", e.target.value),
                  placeholder: "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----",
                  autoComplete: "off",
                  rows: 5,
                  className: "font-mono text-xs",
                  "data-ocid": "dha_config.form.input.rsa_public_key"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: "Used to verify signatures on inbound DHA callback notifications. Always visible." })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "dha-rsa-private", children: "RSA Private Key" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Textarea,
                  {
                    id: "dha-rsa-private",
                    value: form.rsaPrivateKey,
                    onChange: (e) => update("rsaPrivateKey", e.target.value),
                    placeholder: existing && !revealRsaPrivateKey ? "•••••••• (reveal to view, or enter a new key to replace)" : "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----",
                    autoComplete: "off",
                    rows: 5,
                    className: `font-mono text-xs ${revealRsaPrivateKey ? "" : "pr-10"}`,
                    "data-ocid": "dha_config.form.input.rsa_private_key"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    type: "button",
                    variant: "ghost",
                    size: "sm",
                    onClick: onToggleRevealRsaPrivateKey,
                    "aria-label": revealRsaPrivateKey ? "Hide private key" : "Show private key",
                    className: "text-muted-foreground hover:text-foreground absolute right-1 top-1 h-7 px-2",
                    "data-ocid": "dha_config.form.toggle.rsa_private_key_visibility",
                    children: revealRsaPrivateKey ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "size-4" })
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: "Used to sign outbound requests. Masked by default — toggle the eye to reveal (refetches from backend)." })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 pt-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: existing ? "Saving replaces the existing DHA/AfyaLink credentials." : "No credentials configured yet." }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                type: "submit",
                disabled: !canSubmit,
                "data-ocid": "dha_config.form.submit_button",
                className: "gap-1.5",
                children: [
                  isSaving ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-4" }),
                  "Save Credentials"
                ]
              }
            )
          ] })
        ]
      }
    ) })
  ] });
}
function SecretInput({
  id,
  value,
  onChange,
  revealed,
  onToggle,
  placeholder,
  marker,
  toggleMarker
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Input,
      {
        id,
        type: revealed ? "text" : "password",
        value,
        onChange: (e) => onChange(e.target.value),
        placeholder,
        autoComplete: "new-password",
        className: "pr-10",
        "data-ocid": marker
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Button,
      {
        type: "button",
        variant: "ghost",
        size: "sm",
        onClick: onToggle,
        "aria-label": revealed ? "Hide secret" : "Show secret",
        className: "text-muted-foreground hover:text-foreground absolute right-1 top-1/2 h-7 -translate-y-1/2 px-2",
        "data-ocid": toggleMarker,
        children: revealed ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "size-4" })
      }
    )
  ] });
}
function TestConnectionCard({
  result,
  isTesting,
  onTest
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { className: "text-primary size-5" }),
        "Test Connection"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Validates the currently-persisted credentials against DHA/AfyaLink. The backend tries Token Auth first and falls back to Basic Auth." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          type: "button",
          variant: "outline",
          onClick: onTest,
          disabled: isTesting,
          "data-ocid": "dha_config.test_connection.button",
          className: "gap-1.5 self-start",
          children: [
            isTesting ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { className: "size-4" }),
            "Test Connection"
          ]
        }
      ),
      result && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: `flex items-start gap-3 rounded-lg p-4 text-sm ${result.success ? "bg-compliance-ok-soft text-compliance-ok" : "bg-compliance-fail-soft text-compliance-fail"}`,
          "data-ocid": result.success ? "dha_config.test_connection.success_state" : "dha_config.test_connection.error_state",
          children: [
            result.success ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-5 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-5 shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium", children: result.success ? "Connection successful" : "Connection failed" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-80 break-words", children: result.message }),
              result.success && result.method && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs opacity-80", children: [
                "Auth method:",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: authMethodLabel(result.method) })
              ] })
            ] })
          ]
        }
      )
    ] })
  ] });
}
function NotificationsCard({
  notifications,
  isLoading
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { className: "text-primary size-5" }),
        "Recent Notifications"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Inbound DHA/AfyaLink callback notifications that passed signature verification against the configured RSA public key." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-12",
        "data-ocid": "dha_config.notifications.loading_state",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
      }
    ) : notifications.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "flex flex-col items-center gap-2 py-8 text-center",
        "data-ocid": "dha_config.notifications.empty_state",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { className: "size-5" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: "No notifications received yet" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: "Inbound DHA callbacks will appear here once they pass signature verification." })
        ]
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-2", children: notifications.map((n, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "li",
      {
        "data-ocid": `dha_config.notifications.item.${i + 1}`,
        className: "border-border/60 flex items-start gap-3 rounded-lg border p-3",
        children: [
          n.verified ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "text-compliance-ok mt-0.5 size-4 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "text-compliance-fail mt-0.5 size-4 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-foreground text-sm font-medium", children: [
                "Notification #",
                n.id.toString()
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Badge,
                {
                  variant: "outline",
                  className: n.verified ? "text-compliance-ok text-xs" : "text-compliance-fail text-xs",
                  children: n.verified ? "Verified" : "Unverified"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground mt-0.5 text-xs", children: [
              "Received ",
              formatDateTime(n.receivedAt)
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-1 font-mono text-xs break-words", children: truncate(n.payload, 120) })
          ] })
        ]
      },
      n.id.toString()
    )) }) })
  ] });
}
export {
  DhaConfigPage as default
};
