import { H as createLucideIcon, r as reactExports, j as jsxRuntimeExports, B as BackButton, m as motion, J as Settings, M as Tabs, N as TabsList, O as TabsTrigger, Q as TabsContent, R as useShaConfig, V as useSetShaConfig, W as useTestShaConnection, X as useRunShaValidationMode, i as ue, C as Card, n as CardHeader, o as CardTitle, q as CardDescription, g as CardContent, t as ShieldCheck, s as Badge, L as LoaderCircle, v as Label, I as Input, f as Button, E as EyeOff, y as Eye, Y as Save, z as Plug, A as CircleCheck, F as CircleX, p as TriangleAlert, Z as useGetDataMappingSuite, _ as useSetDataMappingSuite, T as Trash2, P as Plus } from "./index-DYgF3ZOO.js";
import { F as FlaskConical } from "./flask-conical-BuWCy-Xe.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$2 = [
  ["ellipse", { cx: "12", cy: "5", rx: "9", ry: "3", key: "msslwz" }],
  ["path", { d: "M3 5V19A9 3 0 0 0 21 19V5", key: "1wlel7" }],
  ["path", { d: "M3 12A9 3 0 0 0 21 12", key: "mv7ke4" }]
];
const Database = createLucideIcon("database", __iconNode$2);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2", key: "8i5ue5" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2", key: "1b9ql8" }],
  ["line", { x1: "8", x2: "16", y1: "12", y2: "12", key: "1jonct" }]
];
const Link2 = createLucideIcon("link-2", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  [
    "path",
    {
      d: "M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z",
      key: "169xi5"
    }
  ],
  ["path", { d: "M15 5.764v15", key: "1pn4in" }],
  ["path", { d: "M9 3.236v15", key: "1uimfh" }]
];
const Map = createLucideIcon("map", __iconNode);
const ENVIRONMENTS = [
  { value: "sandbox", label: "Sandbox", hint: "Test environment" },
  { value: "production", label: "Production", hint: "Live SHA HIE" }
];
const ENV_LABEL = {
  sandbox: "Sandbox",
  production: "Production"
};
const ENDPOINT_FIELDS = [
  {
    key: "eligibility",
    label: "Eligibility endpoint",
    placeholder: "/api/v1/eligibility/check"
  },
  {
    key: "facilityProvider",
    label: "Facility / Provider endpoint",
    placeholder: "/api/v1/facility"
  },
  {
    key: "benefitPackage",
    label: "Benefit Package endpoint",
    placeholder: "/api/v1/benefit-package"
  },
  {
    key: "preAuth",
    label: "Pre-Authorization endpoint",
    placeholder: "/api/v1/preauth"
  },
  {
    key: "claimSubmission",
    label: "Claim Submission endpoint",
    placeholder: "/api/v1/claims/submit"
  },
  {
    key: "claimStatus",
    label: "Claim Status endpoint",
    placeholder: "/api/v1/claims/status"
  },
  {
    key: "drugFormulary",
    label: "Drug Formulary endpoint",
    placeholder: "/api/v1/formulary"
  }
];
function formatDateTime(ts) {
  if (ts === void 0 || ts === null) return "—";
  return new Date(Number(ts) / 1e6).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function emptyEndpoints() {
  return {
    eligibility: "",
    facilityProvider: "",
    benefitPackage: "",
    preAuth: "",
    claimSubmission: "",
    claimStatus: "",
    drugFormulary: ""
  };
}
function emptyBaseSettings() {
  return {
    baseUrl: "",
    apiKey: "",
    secretKey: "",
    grantType: "client_credentials",
    clientId: "",
    authEndpoint: "",
    tokenRefreshInterval: BigInt(3600),
    oauthScope: "sha-hie"
  };
}
function ShaConfigPage() {
  const [environment, setEnvironment] = reactExports.useState("sandbox");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-7xl px-6 py-10", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { className: "mb-6", fallback: "/compliance" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.header,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
        className: "mb-8",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { className: "size-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-foreground", children: "SHA Configuration" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-0.5 text-sm", children: "Configure the Social Health Authority integration layer — base OAuth2 settings, the 7-endpoint suite, connection tester, validation mode, eligibility cache, and data mapping. Links into HIE and DHA config as sub-sections." })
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
        "data-ocid": "sha_config.environment.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          Tabs,
          {
            value: environment,
            onValueChange: (v) => setEnvironment(v),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(TabsList, { children: ENVIRONMENTS.map((env) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                TabsTrigger,
                {
                  value: env.value,
                  "data-ocid": `sha_config.environment.tab.${env.value}`,
                  children: env.label
                },
                env.value
              )) }),
              ENVIRONMENTS.map((env) => /* @__PURE__ */ jsxRuntimeExports.jsx(TabsContent, { value: env.value, className: "mt-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EnvironmentPanel, { environment: env.value }) }, env.value))
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.section,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: 0.2 },
        "data-ocid": "sha_config.subsections.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(SubSectionNav, {})
      }
    )
  ] });
}
function EnvironmentPanel({
  environment
}) {
  const configQuery = useShaConfig(environment);
  const setConfigMutation = useSetShaConfig();
  const testConnectionMutation = useTestShaConnection();
  const validationMutation = useRunShaValidationMode();
  const config = configQuery.data ?? null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      BaseSettingsCard,
      {
        environment,
        config,
        isLoading: configQuery.isLoading,
        isSaving: setConfigMutation.isPending,
        onSave: (record) => setConfigMutation.mutate(record, {
          onSuccess: () => ue.success(
            `${ENV_LABEL[environment]} SHA configuration saved`
          ),
          onError: (err) => ue.error(`Failed to save configuration: ${err.message}`)
        })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      EndpointsCard,
      {
        environment,
        config,
        isLoading: configQuery.isLoading,
        isSaving: setConfigMutation.isPending,
        onSave: (record) => setConfigMutation.mutate(record, {
          onSuccess: () => ue.success(`${ENV_LABEL[environment]} endpoints saved`),
          onError: (err) => ue.error(`Failed to save endpoints: ${err.message}`)
        })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ConnectionTesterCard,
      {
        environment,
        isTesting: testConnectionMutation.isPending,
        result: testConnectionMutation.data ?? null,
        onTest: () => testConnectionMutation.mutate(environment, {
          onError: (err) => ue.error(`Connection test failed: ${err.message}`)
        })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ValidationModeCard,
      {
        environment,
        isRunning: validationMutation.isPending,
        result: validationMutation.data ?? null,
        onRun: () => validationMutation.mutate(environment, {
          onSuccess: (data) => data.passed ? ue.success("Validation mode passed all pillars") : ue.warning(
            "Validation mode completed with failures — see pillar results"
          ),
          onError: (err) => ue.error(`Validation mode failed: ${err.message}`)
        })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      EligibilityTtlCard,
      {
        environment,
        config,
        isLoading: configQuery.isLoading,
        isSaving: setConfigMutation.isPending,
        onSave: (record) => setConfigMutation.mutate(record, {
          onSuccess: () => ue.success("Eligibility TTL updated"),
          onError: (err) => ue.error(`Failed to update TTL: ${err.message}`)
        })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DataMappingSuiteCard, {})
  ] });
}
function BaseSettingsCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave
}) {
  const [form, setForm] = reactExports.useState({
    baseUrl: "",
    apiKey: "",
    secretKey: "",
    grantType: "client_credentials",
    clientId: "",
    authEndpoint: "",
    tokenRefreshInterval: "3600",
    oauthScope: "sha-hie"
  });
  const [showSecret, setShowSecret] = reactExports.useState(false);
  reactExports.useEffect(() => {
    if (config) {
      setForm({
        baseUrl: config.baseSettings.baseUrl,
        apiKey: config.baseSettings.apiKey,
        secretKey: "",
        grantType: config.baseSettings.grantType,
        clientId: config.baseSettings.clientId,
        authEndpoint: config.baseSettings.authEndpoint,
        tokenRefreshInterval: String(config.baseSettings.tokenRefreshInterval),
        oauthScope: config.baseSettings.oauthScope
      });
    }
  }, [config]);
  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const canSubmit = form.baseUrl.trim().length > 0 && form.clientId.trim().length > 0 && form.authEndpoint.trim().length > 0 && !isSaving;
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      environment,
      baseSettings: {
        baseUrl: form.baseUrl.trim(),
        apiKey: form.apiKey.trim(),
        secretKey: form.secretKey.trim(),
        grantType: form.grantType.trim(),
        clientId: form.clientId.trim(),
        authEndpoint: form.authEndpoint.trim(),
        tokenRefreshInterval: BigInt(Number(form.tokenRefreshInterval) || 3600),
        oauthScope: form.oauthScope.trim()
      },
      endpoints: (config == null ? void 0 : config.endpoints) ?? emptyEndpoints(),
      eligibilityTtlSeconds: (config == null ? void 0 : config.eligibilityTtlSeconds) ?? BigInt(86400)
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": `sha_config.${environment}.base_settings.card`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { className: "text-primary size-5" }),
        "Base settings — ",
        ENV_LABEL[environment]
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "OAuth2 client credentials and base API settings shared across all 7 SHA endpoints. The secret key is never returned after saving." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-12",
        "data-ocid": `sha_config.${environment}.base_settings.loading_state`,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex flex-col gap-4",
        "data-ocid": `sha_config.${environment}.base_settings.form`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 md:grid-cols-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `base-url-${environment}`, children: "Base URL" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `base-url-${environment}`,
                  type: "url",
                  value: form.baseUrl,
                  onChange: (e) => update("baseUrl", e.target.value),
                  placeholder: "https://api.sha.go.ke",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.base_url`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `client-id-${environment}`, children: "Client ID" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `client-id-${environment}`,
                  type: "text",
                  value: form.clientId,
                  onChange: (e) => update("clientId", e.target.value),
                  placeholder: "sha-hie-client-xxxx",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.client_id`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `api-key-${environment}`, children: "API key" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `api-key-${environment}`,
                  type: "text",
                  value: form.apiKey,
                  onChange: (e) => update("apiKey", e.target.value),
                  placeholder: config ? "•••••••• (enter a new key to replace)" : "API key",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.api_key`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `secret-key-${environment}`, children: "Secret key" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Input,
                  {
                    id: `secret-key-${environment}`,
                    type: showSecret ? "text" : "password",
                    value: form.secretKey,
                    onChange: (e) => update("secretKey", e.target.value),
                    placeholder: config ? "•••••••• (enter a new secret to replace)" : "OAuth2 client secret",
                    autoComplete: "new-password",
                    className: "pr-10",
                    "data-ocid": `sha_config.${environment}.base_settings.input.secret_key`
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    type: "button",
                    variant: "ghost",
                    size: "sm",
                    onClick: () => setShowSecret((s) => !s),
                    "aria-label": showSecret ? "Hide secret" : "Show secret",
                    className: "text-muted-foreground hover:text-foreground absolute right-1 top-1/2 h-7 -translate-y-1/2 px-2",
                    "data-ocid": `sha_config.${environment}.base_settings.toggle.secret_visibility`,
                    children: showSecret ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "size-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "size-4" })
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `grant-type-${environment}`, children: "Grant type" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `grant-type-${environment}`,
                  type: "text",
                  value: form.grantType,
                  onChange: (e) => update("grantType", e.target.value),
                  placeholder: "client_credentials",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.grant_type`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `auth-endpoint-${environment}`, children: "Auth endpoint" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `auth-endpoint-${environment}`,
                  type: "url",
                  value: form.authEndpoint,
                  onChange: (e) => update("authEndpoint", e.target.value),
                  placeholder: "https://auth.sha.go.ke/oauth2/token",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.auth_endpoint`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `refresh-interval-${environment}`, children: "Token refresh interval (seconds)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `refresh-interval-${environment}`,
                  type: "number",
                  min: 60,
                  value: form.tokenRefreshInterval,
                  onChange: (e) => update("tokenRefreshInterval", e.target.value),
                  placeholder: "3600",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.token_refresh_interval`
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `oauth-scope-${environment}`, children: "OAuth scope" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: `oauth-scope-${environment}`,
                  type: "text",
                  value: form.oauthScope,
                  onChange: (e) => update("oauthScope", e.target.value),
                  placeholder: "sha-hie",
                  autoComplete: "off",
                  "data-ocid": `sha_config.${environment}.base_settings.input.oauth_scope`
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-end gap-3 pt-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              type: "submit",
              disabled: !canSubmit,
              "data-ocid": `sha_config.${environment}.base_settings.save_button`,
              className: "gap-1.5",
              children: [
                isSaving ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "size-4" }),
                "Save base settings"
              ]
            }
          ) })
        ]
      }
    ) })
  ] });
}
function EndpointsCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave
}) {
  const [endpoints, setEndpoints] = reactExports.useState(
    emptyEndpoints()
  );
  reactExports.useEffect(() => {
    if (config) {
      setEndpoints(config.endpoints);
    }
  }, [config]);
  const update = (key, value) => setEndpoints((prev) => ({ ...prev, [key]: value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      environment,
      baseSettings: (config == null ? void 0 : config.baseSettings) ?? emptyBaseSettings(),
      endpoints,
      eligibilityTtlSeconds: (config == null ? void 0 : config.eligibilityTtlSeconds) ?? BigInt(86400)
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": `sha_config.${environment}.endpoints.card`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { className: "text-primary size-5" }),
        "Endpoints — ",
        ENV_LABEL[environment]
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Per-endpoint path overrides for the 7 SHA endpoints. Paths are appended to the base URL." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-12",
        "data-ocid": `sha_config.${environment}.endpoints.loading_state`,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex flex-col gap-4",
        "data-ocid": `sha_config.${environment}.endpoints.form`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col gap-3", children: ENDPOINT_FIELDS.map((field) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "border-border/60 flex flex-col gap-2 rounded-lg border p-3",
              "data-ocid": `sha_config.${environment}.endpoints.row.${field.key}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Label,
                  {
                    htmlFor: `endpoint-${field.key}-${environment}`,
                    className: "text-sm font-medium",
                    children: field.label
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Input,
                  {
                    id: `endpoint-${field.key}-${environment}`,
                    type: "text",
                    value: endpoints[field.key],
                    onChange: (e) => update(field.key, e.target.value),
                    placeholder: field.placeholder,
                    autoComplete: "off",
                    className: "font-mono text-sm",
                    "data-ocid": `sha_config.${environment}.endpoints.input.${field.key}`
                  }
                )
              ]
            },
            field.key
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-end gap-3 pt-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              type: "submit",
              disabled: isSaving,
              "data-ocid": `sha_config.${environment}.endpoints.save_button`,
              className: "gap-1.5",
              children: [
                isSaving ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "size-4" }),
                "Save endpoints"
              ]
            }
          ) })
        ]
      }
    ) })
  ] });
}
function ConnectionTesterCard({
  environment,
  isTesting,
  result,
  onTest
}) {
  const status = result == null ? void 0 : result.status;
  const statusClass = status === "connected" ? "bg-sha-conn-connected-soft text-sha-conn-connected" : status === "invalid" ? "bg-sha-conn-invalid-soft text-sha-conn-invalid" : status === "unreachable" ? "bg-sha-conn-unreachable-soft text-sha-conn-unreachable" : "bg-muted text-muted-foreground";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": `sha_config.${environment}.connection_tester.card`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { className: "text-primary size-5" }),
        "Connection tester"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardDescription, { children: [
        "Test the ",
        ENV_LABEL[environment].toLowerCase(),
        " SHA endpoint connection — auth + reachability."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          type: "button",
          onClick: onTest,
          disabled: isTesting,
          "data-ocid": `sha_config.${environment}.connection_tester.test_button`,
          className: "gap-1.5 self-start",
          children: [
            isTesting ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Plug, { className: "size-4" }),
            "Test connection"
          ]
        }
      ),
      result ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: `flex items-start gap-3 rounded-lg p-4 ${statusClass}`,
          "data-ocid": `sha_config.${environment}.connection_tester.result`,
          children: [
            status === "connected" ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-5 shrink-0" }) : status === "invalid" ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-5 shrink-0" }) : status === "unreachable" ? /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "size-5 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "size-5 shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display font-bold", children: status === "connected" ? "Connected" : status === "invalid" ? "Invalid credentials" : status === "unreachable" ? "Endpoint unreachable" : "Unknown status" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm opacity-90", children: result.message }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs opacity-70", children: [
                "Tested at ",
                formatDateTime(result.timestamp)
              ] })
            ] })
          ]
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center",
          "data-ocid": `sha_config.${environment}.connection_tester.empty_state`,
          children: 'No connection test run yet. Click "Test connection" to verify reachability and credentials.'
        }
      )
    ] })
  ] });
}
function ValidationModeCard({
  environment,
  isRunning,
  result,
  onRun
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": `sha_config.${environment}.validation_mode.card`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(FlaskConical, { className: "text-primary size-5" }),
        "Validation mode"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardDescription, { children: [
        "Exercise all 7 integration pillars against a test member + test claim in the ",
        ENV_LABEL[environment].toLowerCase(),
        " environment."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Button,
        {
          type: "button",
          onClick: onRun,
          disabled: isRunning,
          "data-ocid": `sha_config.${environment}.validation_mode.run_button`,
          className: "gap-1.5 self-start",
          children: [
            isRunning ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FlaskConical, { className: "size-4" }),
            "Run validation mode"
          ]
        }
      ),
      result ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex flex-col gap-3",
          "data-ocid": `sha_config.${environment}.validation_mode.result`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: `flex items-center gap-3 rounded-lg p-3 ${result.passed ? "bg-compliance-ok-soft text-compliance-ok" : "bg-compliance-fail-soft text-compliance-fail"}`,
                "data-ocid": `sha_config.${environment}.validation_mode.aggregate`,
                children: [
                  result.passed ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-5 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "size-5 shrink-0" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display font-bold", children: result.passed ? "All pillars passed" : "Validation completed with failures" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs opacity-80", children: [
                      "Test member: ",
                      result.testMemberId,
                      " · Test claim:",
                      " ",
                      result.testClaimReference
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "flex flex-col gap-2",
                "data-ocid": `sha_config.${environment}.validation_mode.pillars`,
                children: result.pillars.map((pillar, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: `border-border/60 flex items-start gap-3 rounded-lg border p-3 ${pillar.passed ? "bg-compliance-ok-soft" : "bg-compliance-fail-soft"}`,
                    "data-ocid": `sha_config.${environment}.validation_mode.pillar.${idx}`,
                    children: [
                      pillar.passed ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "text-compliance-ok size-4 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "text-compliance-fail size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium", children: pillar.name }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: pillar.detail })
                      ] })
                    ]
                  },
                  `${pillar.name}-${idx}`
                ))
              }
            )
          ]
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center",
          "data-ocid": `sha_config.${environment}.validation_mode.empty_state`,
          children: 'No validation run yet. Click "Run validation mode" to exercise all integration pillars.'
        }
      )
    ] })
  ] });
}
function EligibilityTtlCard({
  environment,
  config,
  isLoading,
  isSaving,
  onSave
}) {
  const [ttl, setTtl] = reactExports.useState("86400");
  reactExports.useEffect(() => {
    if (config) {
      setTtl(String(config.eligibilityTtlSeconds));
    }
  }, [config]);
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      environment,
      baseSettings: (config == null ? void 0 : config.baseSettings) ?? emptyBaseSettings(),
      endpoints: (config == null ? void 0 : config.endpoints) ?? emptyEndpoints(),
      eligibilityTtlSeconds: BigInt(Number(ttl) || 86400)
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": `sha_config.${environment}.eligibility_ttl.card`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "text-primary size-5" }),
        "Eligibility cache TTL"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "How long a verified eligibility result stays cached before re-verification is required. Default: 86400 seconds (24 hours)." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-8",
        "data-ocid": `sha_config.${environment}.eligibility_ttl.loading_state`,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-5 animate-spin" })
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex flex-col gap-4",
        "data-ocid": `sha_config.${environment}.eligibility_ttl.form`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `ttl-${environment}`, children: "Cache TTL (seconds)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Input,
              {
                id: `ttl-${environment}`,
                type: "number",
                min: 60,
                value: ttl,
                onChange: (e) => setTtl(e.target.value),
                placeholder: "86400",
                autoComplete: "off",
                "data-ocid": `sha_config.${environment}.eligibility_ttl.input`
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-xs", children: Number(ttl) >= 3600 ? `${Math.floor(Number(ttl) / 3600)} hour(s) ${Math.floor(Number(ttl) % 3600 / 60)} minute(s)` : `${Math.floor(Number(ttl) / 60)} minute(s)` })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-end gap-3 pt-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              type: "submit",
              disabled: isSaving,
              "data-ocid": `sha_config.${environment}.eligibility_ttl.save_button`,
              className: "gap-1.5",
              children: [
                isSaving ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "size-4" }),
                "Save TTL"
              ]
            }
          ) })
        ]
      }
    ) })
  ] });
}
function DataMappingSuiteCard() {
  const suiteQuery = useGetDataMappingSuite();
  const setSuiteMutation = useSetDataMappingSuite();
  const [rules, setRules] = reactExports.useState([]);
  const [updatedBy, setUpdatedBy] = reactExports.useState("");
  reactExports.useEffect(() => {
    if (suiteQuery.data) {
      setRules(suiteQuery.data.rules);
      setUpdatedBy(suiteQuery.data.updatedBy);
    }
  }, [suiteQuery.data]);
  const updateRule = (idx, patch) => setRules(
    (prev) => prev.map((r, i) => i === idx ? { ...r, ...patch } : r)
  );
  const addRule = () => setRules((prev) => [
    ...prev,
    {
      localField: "",
      shaPath: "",
      fhirResource: "",
      required: false,
      transform: ""
    }
  ]);
  const removeRule = (idx) => setRules((prev) => prev.filter((_, i) => i !== idx));
  const handleSubmit = (e) => {
    e.preventDefault();
    const suite = {
      rules,
      updatedAt: BigInt(Date.now() * 1e6),
      updatedBy: updatedBy || "admin"
    };
    setSuiteMutation.mutate(suite, {
      onSuccess: () => ue.success("Data mapping suite saved"),
      onError: (err) => ue.error(`Failed to save mapping suite: ${err.message}`)
    });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": "sha_config.data_mapping.card", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Map, { className: "text-primary size-5" }),
        "Data mapping suite"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "Field-level mapping rules between local records and SHA FHIR resources. Each rule maps a local field to a SHA FHIR path on a target resource." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: suiteQuery.isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-12",
        "data-ocid": "sha_config.data_mapping.loading_state",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex flex-col gap-4",
        "data-ocid": "sha_config.data_mapping.form",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "flex flex-col gap-3",
              "data-ocid": "sha_config.data_mapping.rules",
              children: rules.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "text-muted-foreground rounded-lg border border-dashed p-4 text-sm text-center",
                  "data-ocid": "sha_config.data_mapping.empty_state",
                  children: 'No mapping rules yet. Click "Add rule" to define a field mapping.'
                }
              ) : rules.map((rule, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "border-border/60 grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_1fr_auto]",
                  "data-ocid": `sha_config.data_mapping.rule.${idx}`,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `rule-local-${idx}`, className: "text-xs", children: "Local field" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: `rule-local-${idx}`,
                          type: "text",
                          value: rule.localField,
                          onChange: (e) => updateRule(idx, { localField: e.target.value }),
                          placeholder: "patient.fullName",
                          className: "font-mono text-xs",
                          "data-ocid": `sha_config.data_mapping.rule.${idx}.input.local_field`
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `rule-sha-${idx}`, className: "text-xs", children: "SHA FHIR path" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: `rule-sha-${idx}`,
                          type: "text",
                          value: rule.shaPath,
                          onChange: (e) => updateRule(idx, { shaPath: e.target.value }),
                          placeholder: "Patient.name",
                          className: "font-mono text-xs",
                          "data-ocid": `sha_config.data_mapping.rule.${idx}.input.sha_path`
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: `rule-fhir-${idx}`, className: "text-xs", children: "FHIR resource" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: `rule-fhir-${idx}`,
                          type: "text",
                          value: rule.fhirResource,
                          onChange: (e) => updateRule(idx, { fhirResource: e.target.value }),
                          placeholder: "Patient",
                          className: "font-mono text-xs",
                          "data-ocid": `sha_config.data_mapping.rule.${idx}.input.fhir_resource`
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-end gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Button,
                        {
                          type: "button",
                          variant: "outline",
                          size: "sm",
                          onClick: () => updateRule(idx, { required: !rule.required }),
                          "aria-label": rule.required ? "Mark as optional" : "Mark as required",
                          "data-ocid": `sha_config.data_mapping.rule.${idx}.toggle.required`,
                          className: rule.required ? "border-primary text-primary" : "text-muted-foreground",
                          children: rule.required ? "Required" : "Optional"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Button,
                        {
                          type: "button",
                          variant: "ghost",
                          size: "sm",
                          onClick: () => removeRule(idx),
                          "aria-label": "Remove rule",
                          "data-ocid": `sha_config.data_mapping.rule.${idx}.remove_button`,
                          className: "text-muted-foreground hover:text-destructive",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4" })
                        }
                      )
                    ] })
                  ]
                },
                `${rule.localField}-${rule.shaPath}-${idx}`
              ))
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 pt-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                type: "button",
                variant: "outline",
                onClick: addRule,
                "data-ocid": "sha_config.data_mapping.add_rule_button",
                className: "gap-1.5",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "size-4" }),
                  "Add rule"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                type: "submit",
                disabled: setSuiteMutation.isPending,
                "data-ocid": "sha_config.data_mapping.save_button",
                className: "gap-1.5",
                children: [
                  setSuiteMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "size-4" }),
                  "Save mapping suite"
                ]
              }
            )
          ] })
        ]
      }
    ) })
  ] });
}
function SubSectionNav() {
  const links = [
    {
      href: "/compliance/hie-config",
      title: "HIE Configuration",
      description: "OAuth2 client credentials per environment, token refresh, and HIE integration health.",
      icon: Database,
      marker: "sha_config.subsection.hie_config.link"
    },
    {
      href: "/compliance/dha-config",
      title: "DHA / AfyaLink Configuration",
      description: "DHA credentials, Token/Basic Auth connection test, and inbound notification callbacks.",
      icon: ShieldCheck,
      marker: "sha_config.subsection.dha_config.link"
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { className: "text-primary size-5" }),
        "Sub-sections"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: "The SHA Configuration Panel is the parent page. HIE and DHA configuration live as sub-sections." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 md:grid-cols-2", children: links.map((link) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "a",
      {
        href: link.href,
        "data-ocid": link.marker,
        className: "border-border hover:border-primary/40 hover:bg-primary/5 group flex flex-col gap-2 rounded-lg border p-4 transition-colors",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg", children: /* @__PURE__ */ jsxRuntimeExports.jsx(link.icon, { className: "size-5" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 flex-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-base font-semibold text-foreground", children: link.title }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Badge,
              {
                variant: "outline",
                className: "text-muted-foreground text-xs",
                children: "Sub-section"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground text-sm", children: link.description })
        ]
      },
      link.href
    )) }) })
  ] });
}
export {
  ShaConfigPage,
  ShaConfigPage as default
};
