import { H as createLucideIcon, r as reactExports, j as jsxRuntimeExports, B as BackButton, m as motion, ck as Smartphone, s as Badge, C as Card, n as CardHeader, o as CardTitle, cW as Radio, q as CardDescription, g as CardContent, t as ShieldCheck, bo as useDarajaCredentials, bp as useSetDarajaCredentials, bq as useClearDarajaCredentials, w as Lock, f as Button, L as LoaderCircle, Y as Save, T as Trash2, cX as useTestDarajaConnection, a5 as RefreshCw, cY as useListStandingOrders, bt as Table, bu as TableHeader, bv as TableRow, bw as TableHead, bx as TableBody, i as ue, v as Label, I as Input, E as EyeOff, y as Eye, A as CircleCheck, F as CircleX, aV as ClipboardCheck, cZ as Clipboard, by as TableCell } from "./index-DYgF3ZOO.js";
import { W as Wifi } from "./wifi-B1FZSZoN.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["polygon", { points: "10 8 16 12 10 16 10 8", key: "1cimsy" }]
];
const CirclePlay = createLucideIcon("circle-play", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["rect", { x: "14", y: "4", width: "4", height: "16", rx: "1", key: "zuxfzm" }],
  ["rect", { x: "6", y: "4", width: "4", height: "16", rx: "1", key: "1okwgv" }]
];
const Pause = createLucideIcon("pause", __iconNode);
const ENVIRONMENTS = [
  { value: "sandbox", label: "Sandbox", hint: "Safaricom test environment" },
  { value: "production", label: "Live", hint: "Live M-Pesa payments" }
];
const ENV_LABEL = {
  sandbox: "Sandbox",
  production: "Live"
};
const WEBHOOK_BASE = "https://api.phelp-health.com/v1/mpesa";
const WEBHOOKS = [
  {
    key: "validation",
    label: "Validation URL",
    path: "/validation",
    description: "Safaricom calls this before settling a C2B payment to validate the account."
  },
  {
    key: "confirmation",
    label: "Confirmation URL",
    path: "/confirmation",
    description: "Safaricom calls this once a C2B payment is settled to confirm receipt."
  },
  {
    key: "ratiba-callback",
    label: "Ratiba Callback URL",
    path: "/ratiba-callback",
    description: "Safaricom calls this after a standing-order (Ratiba) STK push completes."
  }
];
const STANDING_ORDER_STATUS_META = {
  active: {
    label: "Active",
    className: "bg-mpesa-stk-success",
    icon: CircleCheck
  },
  paused: {
    label: "Paused",
    className: "bg-mpesa-stk-pending",
    icon: Pause
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-mpesa-conn-failure",
    icon: CircleX
  },
  declined: {
    label: "Declined",
    className: "bg-mpesa-conn-failure",
    icon: CircleX
  },
  fallbackStk: {
    label: "Fallback STK",
    className: "bg-mpesa-stk-pending",
    icon: RefreshCw
  }
};
function maskLast4(value) {
  if (!value) return "";
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(4, trimmed.length - 4)) + trimmed.slice(-4);
}
function maskPhone(phone) {
  if (!phone) return "—";
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(3, trimmed.length - 4)) + trimmed.slice(-4);
}
function formatTimestamp(ts) {
  if (ts === void 0 || ts === null) return "—";
  try {
    return new Date(Number(ts)).toLocaleString();
  } catch {
    return String(ts);
  }
}
function formatKes(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return `KES ${n.toLocaleString()}`;
}
function MpesaSettingsPage() {
  const [environment, setEnvironment] = reactExports.useState("sandbox");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-7xl px-6 py-10", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { className: "mb-6", fallback: "/developer" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.header,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
        className: "mb-8",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "size-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-foreground", children: "M-Pesa & Payment Gateway" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Badge,
                {
                  className: "bg-gradient-master text-white inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-master",
                  "data-ocid": "mpesa_settings.master_pill",
                  children: "Super Admin"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-0.5 text-sm", children: "Configure the Safaricom Daraja 2.0 payment gateway — credential vault, environment toggle, connection tester, webhook endpoints, and the standing-orders overview. In-app receipts only; no email or SMS confirmations." })
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        EnvironmentToggle,
        {
          environment,
          onChange: setEnvironment
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CredentialVaultCard, { environment }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ConnectionTesterCard, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(WebhookUrlsCard, { environment }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(StandingOrdersCard, {})
    ] })
  ] });
}
function EnvironmentToggle({
  environment,
  onChange
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.section,
    {
      initial: { opacity: 0, y: 16 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: 0.05 },
      "data-ocid": "mpesa_settings.environment.section",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-mpesa-config-panel border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Radio, { className: "text-primary size-5" }),
            "Environment"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Switch between the Safaricom sandbox (test) and live (production) M-Pesa environments. Credentials are stored per environment." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            role: "radiogroup",
            "aria-label": "Daraja environment",
            className: "grid gap-3 sm:grid-cols-2",
            children: ENVIRONMENTS.map((env) => {
              const active = environment === env.value;
              const isLive = env.value === "production";
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "aria-pressed": active,
                  "data-ocid": `mpesa_settings.environment.toggle.${env.value}`,
                  onClick: () => onChange(env.value),
                  className: [
                    "group flex items-start gap-3 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    active ? isLive ? "bg-mpesa-env-live border-transparent shadow-subtle" : "bg-mpesa-env-sandbox border-transparent shadow-subtle" : "border-border bg-card hover:border-primary/40 hover:bg-primary/5"
                  ].join(" "),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: [
                          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
                          active ? isLive ? "bg-white/20 text-white" : "bg-white/25 text-white" : "bg-primary/10 text-primary"
                        ].join(" "),
                        children: isLive ? /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Radio, { className: "size-5" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: [
                            "font-display text-base font-semibold",
                            active ? "text-white" : "text-foreground"
                          ].join(" "),
                          children: env.label
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: [
                            "mt-0.5 text-sm",
                            active ? "text-white/85" : "text-muted-foreground"
                          ].join(" "),
                          children: env.hint
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: [
                          "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          active ? "border-white bg-white" : "border-muted-foreground/40 bg-transparent"
                        ].join(" "),
                        children: active && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bg-primary size-2 rounded-full" })
                      }
                    )
                  ]
                },
                env.value
              );
            })
          }
        ) })
      ] })
    }
  );
}
const EMPTY_FORM = {
  shortcode: "",
  consumerKey: "",
  consumerSecret: "",
  passkey: "",
  initiatorName: "",
  securityCredential: ""
};
function CredentialVaultCard({
  environment
}) {
  const { data: creds, isLoading } = useDarajaCredentials();
  const setMutation = useSetDarajaCredentials();
  const clearMutation = useClearDarajaCredentials();
  const [form, setForm] = reactExports.useState(EMPTY_FORM);
  const [show, setShow] = reactExports.useState({
    shortcode: false,
    consumerKey: false,
    consumerSecret: false,
    passkey: false,
    initiatorName: false,
    securityCredential: false
  });
  const configured = !!creds && !!creds.consumerKey && !!creds.consumerSecret && !!creds.shortcode && !!creds.passkey;
  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const toggleShow = (field) => setShow((prev) => ({ ...prev, [field]: !prev[field] }));
  const canSubmit = form.shortcode.trim().length > 0 && form.consumerKey.trim().length > 0 && form.consumerSecret.trim().length > 0 && form.passkey.trim().length > 0 && !setMutation.isPending;
  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) {
      ue.error("Missing required credentials", {
        description: "Business Shortcode, Consumer Key, Consumer Secret, and Lipa Na M-Pesa Passkey are required."
      });
      return;
    }
    setMutation.mutate(
      {
        shortcode: form.shortcode.trim(),
        consumerKey: form.consumerKey.trim(),
        consumerSecret: form.consumerSecret.trim(),
        passkey: form.passkey.trim(),
        environment
      },
      {
        onSuccess: () => {
          ue.success(`${ENV_LABEL[environment]} credentials saved`, {
            description: "The Daraja credential vault has been updated. Initiator and security credential are stored locally for B2B operations."
          });
          setForm((prev) => ({
            ...EMPTY_FORM,
            initiatorName: prev.initiatorName,
            securityCredential: prev.securityCredential
          }));
        },
        onError: (err) => {
          ue.error("Failed to save credentials", {
            description: err instanceof Error ? err.message : "Unknown backend error."
          });
        }
      }
    );
  }
  function handleClear() {
    clearMutation.mutate(void 0, {
      onSuccess: () => {
        ue.success("Credential vault cleared", {
          description: "All stored Daraja credentials have been removed from the canister."
        });
        setForm(EMPTY_FORM);
      },
      onError: (err) => {
        ue.error("Failed to clear credentials", {
          description: err instanceof Error ? err.message : "Unknown backend error."
        });
      }
    });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.section,
    {
      initial: { opacity: 0, y: 16 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: 0.1 },
      "data-ocid": "mpesa_settings.credential_vault.section",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "pb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "text-primary size-5" }),
              "Credential Vault"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardDescription, { children: [
              "Encrypted Daraja credentials for the",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground font-medium", children: ENV_LABEL[environment] }),
              " ",
              "environment. Secrets are masked after saving; toggle the eye icon to reveal while editing."
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Badge,
            {
              className: configured ? "bg-mpesa-conn-success" : "bg-muted text-muted-foreground",
              "data-ocid": "mpesa_settings.credential_vault.status_badge",
              children: isLoading ? "Checking…" : configured ? "Configured" : "Not configured"
            }
          )
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "space-y-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-shortcode",
                label: "Business Shortcode (Paybill / Till Number)",
                placeholder: configured && (creds == null ? void 0 : creds.shortcode) ? maskLast4(creds.shortcode) : "e.g. 174379",
                value: form.shortcode,
                onChange: (v) => update("shortcode", v),
                revealed: show.shortcode,
                onToggleReveal: () => toggleShow("shortcode"),
                required: true,
                marker: "mpesa_settings.credential_vault.shortcode_input"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-consumer-key",
                label: "Consumer Key",
                placeholder: configured && (creds == null ? void 0 : creds.consumerKey) ? maskLast4(creds.consumerKey) : "Daraja app consumer key",
                value: form.consumerKey,
                onChange: (v) => update("consumerKey", v),
                revealed: show.consumerKey,
                onToggleReveal: () => toggleShow("consumerKey"),
                required: true,
                marker: "mpesa_settings.credential_vault.consumer_key_input"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-consumer-secret",
                label: "Consumer Secret",
                placeholder: configured && (creds == null ? void 0 : creds.consumerSecret) ? maskLast4(creds.consumerSecret) : "Daraja app consumer secret",
                value: form.consumerSecret,
                onChange: (v) => update("consumerSecret", v),
                revealed: show.consumerSecret,
                onToggleReveal: () => toggleShow("consumerSecret"),
                required: true,
                marker: "mpesa_settings.credential_vault.consumer_secret_input"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-passkey",
                label: "Lipa Na M-Pesa Passkey",
                placeholder: configured && (creds == null ? void 0 : creds.passkey) ? maskLast4(creds.passkey) : "Lipa Na M-Pesa online passkey",
                value: form.passkey,
                onChange: (v) => update("passkey", v),
                revealed: show.passkey,
                onToggleReveal: () => toggleShow("passkey"),
                required: true,
                marker: "mpesa_settings.credential_vault.passkey_input"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-initiator",
                label: "Initiator Name",
                placeholder: "e.g. phelpapi",
                value: form.initiatorName,
                onChange: (v) => update("initiatorName", v),
                revealed: show.initiatorName,
                onToggleReveal: () => toggleShow("initiatorName"),
                hint: "The B2B/B2C transaction initiator username.",
                marker: "mpesa_settings.credential_vault.initiator_input"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SecretField,
              {
                id: "mpesa-security-credential",
                label: "Security Credential (encrypted)",
                placeholder: "Encrypted initiator password",
                value: form.securityCredential,
                onChange: (v) => update("securityCredential", v),
                revealed: show.securityCredential,
                onToggleReveal: () => toggleShow("securityCredential"),
                hint: "Base64-encoded, encrypted with the Safaricom public key certificate.",
                marker: "mpesa_settings.credential_vault.security_credential_input"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 pt-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                type: "submit",
                disabled: !canSubmit,
                "data-ocid": "mpesa_settings.credential_vault.save_button",
                className: "gap-1.5",
                children: [
                  setMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "size-4" }),
                  "Save credentials"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                type: "button",
                variant: "outline",
                onClick: handleClear,
                disabled: clearMutation.isPending || !configured,
                "data-ocid": "mpesa_settings.credential_vault.clear_button",
                className: "border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5",
                children: [
                  clearMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4" }),
                  "Reset vault"
                ]
              }
            )
          ] })
        ] }) })
      ] })
    }
  );
}
function SecretField({
  id,
  label,
  placeholder,
  value,
  onChange,
  revealed,
  onToggleReveal,
  required,
  hint,
  marker
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Label, { htmlFor: id, className: "text-sm font-medium", children: [
      label,
      required && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-destructive ml-0.5", children: "*" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-mpesa-vault shadow-mpesa-vault flex items-center gap-1.5 rounded-lg border border-input pr-1.5 focus-within:ring-2 focus-within:ring-ring", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Input,
        {
          id,
          type: revealed ? "text" : "password",
          value,
          onChange: (e) => onChange(e.target.value),
          placeholder,
          autoComplete: "off",
          spellCheck: false,
          "data-ocid": marker,
          className: "border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          type: "button",
          variant: "ghost",
          size: "icon",
          onClick: onToggleReveal,
          "aria-label": revealed ? `Hide ${label}` : `Reveal ${label}`,
          "aria-pressed": revealed,
          "data-ocid": `${marker}.reveal_toggle`,
          className: "text-muted-foreground hover:text-foreground size-8 shrink-0",
          children: revealed ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "size-4" })
        }
      )
    ] }),
    hint && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs leading-relaxed", children: hint })
  ] });
}
function ConnectionTesterCard() {
  const testMutation = useTestDarajaConnection();
  const connState = testMutation.isPending ? "testing" : testMutation.isSuccess ? "success" : testMutation.isError ? "failure" : "idle";
  function handleTest() {
    testMutation.mutate(void 0, {
      onSuccess: (result) => {
        if (result && "err" in result && result.err) {
          ue.error("Daraja connection failed", {
            description: result.err
          });
          return;
        }
        ue.success("Daraja connection successful", {
          description: "OAuth token retrieved and cached successfully."
        });
      },
      onError: (err) => {
        ue.error("Daraja connection failed", {
          description: err instanceof Error ? err.message : "Unknown backend error."
        });
      }
    });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.section,
    {
      initial: { opacity: 0, y: 16 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: 0.15 },
      "data-ocid": "mpesa_settings.connection_tester.section",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Wifi, { className: "text-primary size-5" }),
            "Test Connection"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Fires an OAuth token request against the stored Daraja credentials to verify the gateway is reachable and the keys are valid." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ConnectionStatusDot, { state: connState }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm font-medium text-foreground", children: [
                connState === "testing" && "Testing connection…",
                connState === "success" && "Connected",
                connState === "failure" && "Connection failed",
                connState === "idle" && "Not tested yet"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground text-xs", children: [
                connState === "testing" && "Awaiting Safaricom OAuth response.",
                connState === "success" && "OAuth token retrieved and cached successfully.",
                connState === "failure" && (testMutation.error instanceof Error ? testMutation.error.message : "Check credentials and environment, then retry."),
                connState === "idle" && "Run a test to verify the gateway credentials."
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              type: "button",
              onClick: handleTest,
              disabled: testMutation.isPending,
              "data-ocid": "mpesa_settings.connection_tester.test_button",
              className: [
                "gap-1.5",
                connState === "testing" ? "bg-mpesa-conn-testing mpesa-conn-testing" : ""
              ].join(" "),
              children: [
                connState === "testing" ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-4" }),
                connState === "testing" ? "Testing…" : "Test Connection"
              ]
            }
          )
        ] }) })
      ] })
    }
  );
}
function ConnectionStatusDot({ state }) {
  const base = "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors";
  if (state === "testing") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `${base} bg-mpesa-conn-testing mpesa-conn-testing`,
        "data-ocid": "mpesa_settings.connection_tester.status.testing",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-5 animate-spin" })
      }
    );
  }
  if (state === "success") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `${base} bg-mpesa-conn-success`,
        "data-ocid": "mpesa_settings.connection_tester.status.success",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-5" })
      }
    );
  }
  if (state === "failure") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `${base} bg-mpesa-conn-failure`,
        "data-ocid": "mpesa_settings.connection_tester.status.failure",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-5" })
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: `${base} bg-muted text-muted-foreground`,
      "data-ocid": "mpesa_settings.connection_tester.status.idle",
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Wifi, { className: "size-5" })
    }
  );
}
function WebhookUrlsCard({
  environment
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.section,
    {
      initial: { opacity: 0, y: 16 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: 0.2 },
      "data-ocid": "mpesa_settings.webhooks.section",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Radio, { className: "text-primary size-5" }),
            "Webhook URLs"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(CardDescription, { children: [
            "Auto-generated callback endpoints for the",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground font-medium", children: ENV_LABEL[environment] }),
            " ",
            "environment. Register these in the Safaricom Daraja portal under C2B confirmation/validation and the B2B Ratiba callback."
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col gap-3", children: WEBHOOKS.map((hook, idx) => {
          const url = `${WEBHOOK_BASE}${hook.path}`;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            WebhookRow,
            {
              label: hook.label,
              description: hook.description,
              url,
              index: idx
            },
            hook.key
          );
        }) }) })
      ] })
    }
  );
}
function WebhookRow({
  label,
  description,
  url,
  index
}) {
  const [copied, setCopied] = reactExports.useState(false);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      ue.success(`${label} copied`, {
        description: "Paste it into the Safaricom Daraja portal."
      });
      setTimeout(() => setCopied(false), 2e3);
    } catch {
      ue.error("Copy failed", {
        description: "Clipboard access was denied. Copy the URL manually."
      });
    }
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "bg-mpesa-webhook-row flex flex-col gap-2 rounded-lg border border-border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
      "data-ocid": `mpesa_settings.webhooks.row.${index}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-0.5 text-xs leading-relaxed", children: description }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-mpesa-ratiba-active mt-1.5 block truncate font-mono text-xs", children: url })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            type: "button",
            variant: "outline",
            size: "sm",
            onClick: handleCopy,
            "data-ocid": `mpesa_settings.webhooks.copy_button.${index}`,
            "aria-label": `Copy ${label} to clipboard`,
            className: "border-primary/30 text-primary hover:bg-primary/10 hover:text-primary shrink-0 gap-1.5",
            children: copied ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCheck, { className: "size-4" }),
              "Copied"
            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Clipboard, { className: "size-4" }),
              "Copy"
            ] })
          }
        )
      ]
    }
  );
}
function StandingOrdersCard() {
  const { data: orders, isLoading } = useListStandingOrders();
  const summary = reactExports.useMemo(() => {
    const list = orders ?? [];
    return {
      total: list.length,
      active: list.filter((o) => o.status === "active").length,
      paused: list.filter((o) => o.status === "paused").length,
      cancelled: list.filter((o) => o.status === "cancelled").length
    };
  }, [orders]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.section,
    {
      initial: { opacity: 0, y: 16 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: 0.25 },
      "data-ocid": "mpesa_settings.standing_orders.section",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "bg-card border-border shadow-subtle", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "pb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CirclePlay, { className: "text-primary size-5" }),
              "Standing Orders Overview"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Super-admin view of every weekly Ratiba standing order across all members. Status reflects the latest Safaricom callback." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SummaryPill,
              {
                label: "Active",
                value: summary.active,
                className: "bg-mpesa-stk-success"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SummaryPill,
              {
                label: "Paused",
                value: summary.paused,
                className: "bg-mpesa-stk-pending"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              SummaryPill,
              {
                label: "Cancelled",
                value: summary.cancelled,
                className: "bg-mpesa-conn-failure"
              }
            )
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-sm text-muted-foreground",
            "data-ocid": "mpesa_settings.standing_orders.loading_state",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
              "Loading standing orders…"
            ]
          }
        ) : orders && orders.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-x-auto rounded-lg border border-border", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Table, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { className: "bg-muted/60 hover:bg-muted/60", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: "Member Phone" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: "Plan" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground text-right", children: "Amount" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: "Status" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-muted-foreground", children: "Start Date" })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableBody, { children: orders.map((order, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            StandingOrderRow,
            {
              order,
              index: idx
            },
            `${order.phone}-${order.darajaOrderId ?? idx}`
          )) })
        ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-center",
            "data-ocid": "mpesa_settings.standing_orders.empty_state",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CirclePlay, { className: "text-muted-foreground/50 size-8" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: "No standing orders yet" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground max-w-sm text-xs", children: "Weekly Ratiba subscriptions will appear here once members subscribe from the member portal." })
            ]
          }
        ) })
      ] })
    }
  );
}
function StandingOrderRow({
  order,
  index
}) {
  const meta = STANDING_ORDER_STATUS_META[order.status];
  const Icon = meta.icon;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    TableRow,
    {
      className: "bg-mpesa-txn-row hover:bg-muted/40",
      "data-ocid": `mpesa_settings.standing_orders.row.${index}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-mono text-xs", children: maskPhone(order.phone) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-sm text-foreground", children: order.accountReference || "—" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-mono text-right text-xs", children: formatKes(order.amount) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Badge,
          {
            className: `${meta.className} gap-1`,
            "data-ocid": `mpesa_settings.standing_orders.row.${index}.status_badge`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "size-3" }),
              meta.label
            ]
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-xs text-muted-foreground", children: formatTimestamp(order.startDate) })
      ]
    }
  );
}
function SummaryPill({
  label,
  value,
  className
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center rounded-lg border border-border bg-card px-3 py-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-lg font-semibold leading-none text-foreground", children: value }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: `mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`,
        children: label
      }
    )
  ] });
}
export {
  MpesaSettingsPage,
  MpesaSettingsPage as default
};
