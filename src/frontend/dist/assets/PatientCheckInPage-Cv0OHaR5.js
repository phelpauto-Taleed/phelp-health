import { H as createLucideIcon, u as useT, G as Activity, aB as Stethoscope, t as ShieldCheck, aF as HeartPulse, cN as CircleHelp, j as jsxRuntimeExports, ao as cn, r as reactExports, cO as useLookupClientRegistry, cP as useCheckEligibility, cQ as useVerifyEligibility, c as useBackend, b as useAuth, cR as useGetEligibilityBadge, B as BackButton, m as motion, cS as UserCheck, C as Card, g as CardContent, cJ as StepProgressBar, n as CardHeader, o as CardTitle, ci as Search, q as CardDescription, I as Input, f as Button, L as LoaderCircle, a6 as CircleAlert, cT as UserRound, cI as ShaStatusBadge, cq as Wallet, a5 as RefreshCw, cU as ScanFace, A as CircleCheck, bM as Fingerprint, cA as CalendarClock, bP as asNewFeatures } from "./index-DYgF3ZOO.js";
import { B as BiometricScanner } from "./BiometricScanner-CISUO61f.js";
import { u as useEmergencyFacialLookup, E as EmergencyScanner } from "./useEmergencyScan-Dl_c90jm.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["path", { d: "M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5", key: "1u7htd" }],
  ["path", { d: "M15 12h.01", key: "1k8ypt" }],
  [
    "path",
    {
      d: "M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1",
      key: "11xh7x"
    }
  ],
  ["path", { d: "M9 12h.01", key: "157uk2" }]
];
const Baby = createLucideIcon("baby", __iconNode);
const fundConfig = {
  PHCF: {
    token: "bg-[var(--sha-fund-phcf)] text-white",
    icon: HeartPulse,
    labelKey: "sha.scheme.phcf"
  },
  SHIF: {
    token: "bg-[var(--sha-fund-shif)] text-white",
    icon: ShieldCheck,
    labelKey: "sha.scheme.shif"
  },
  ECCIF: {
    token: "bg-[var(--sha-fund-eccif)] text-white",
    icon: Baby,
    labelKey: "sha.scheme.eccif"
  },
  POMF: {
    token: "bg-[var(--sha-fund-pomf)] text-white",
    icon: Stethoscope,
    labelKey: "sha.scheme.pomf"
  },
  ECDF: {
    token: "bg-[var(--sha-fund-ecdf)] text-white",
    icon: Activity,
    labelKey: "sha.scheme.ecdf"
  }
};
function BenefitPackageIndicator({
  fund,
  active = true,
  size = "sm",
  className,
  "data-ocid": dataOcid
}) {
  const t = useT();
  const config = fundConfig[fund] ?? {
    token: "bg-muted text-muted-foreground",
    icon: CircleHelp,
    labelKey: "sha.scheme.unknown"
  };
  const Icon = config.icon;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      "data-ocid": dataOcid,
      className: cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        config.token,
        !active && "opacity-50 grayscale",
        className
      ),
      title: t(config.labelKey),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Icon,
          {
            className: size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5",
            "aria-hidden": "true"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t(config.labelKey) }),
        !active && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1 text-[0.625rem] uppercase tracking-wide opacity-80", children: t("sha.scheme.inactive") })
      ]
    }
  );
}
const DEFAULT_ENVIRONMENT = "production";
const MIN_IDENTIFIER_LENGTH = 4;
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(void 0, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}
function statusToBadge(status) {
  if (status === "active") return "verified";
  if (status === "suspended") return "pending";
  if (status === "inactive") return "inactive";
  return "pending";
}
function safeBigInt(value) {
  if (value == null || value.trim() === "") return null;
  const trimmed = value.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) return null;
  try {
    return BigInt(trimmed);
  } catch {
    return null;
  }
}
function PatientCheckInPage() {
  const t = useT();
  const [identifier, setIdentifier] = reactExports.useState("");
  const [client, setClient] = reactExports.useState(null);
  const [lookupError, setLookupError] = reactExports.useState(null);
  const [encounterOpened, setEncounterOpened] = reactExports.useState(false);
  const lookupMutation = useLookupClientRegistry();
  const eligibilityMutation = useCheckEligibility();
  const verifyMutation = useVerifyEligibility();
  const { actor } = useBackend();
  const { user } = useAuth();
  const [practitionerId, setPractitionerId] = reactExports.useState((user == null ? void 0 : user.principal) ?? "");
  const [facilityMflCode, setFacilityMflCode] = reactExports.useState("");
  const [facialPhase, setFacialPhase] = reactExports.useState("idle");
  const [facialConfidence, setFacialConfidence] = reactExports.useState(0);
  const [facialError, setFacialError] = reactExports.useState("");
  const [biometricPhase, setBiometricPhase] = reactExports.useState("idle");
  const [biometricConfidence, setBiometricConfidence] = reactExports.useState(0);
  const [biometricError, setBiometricError] = reactExports.useState("");
  const facialLookup = useEmergencyFacialLookup();
  const CONFIDENCE_THRESHOLD = 85;
  const patientId = (client == null ? void 0 : client.memberNumber) ? safeBigInt(client.memberNumber) : null;
  const badgeQuery = useGetEligibilityBadge(patientId);
  const badgeStatus = badgeQuery.data ?? null;
  const canLookup = identifier.trim().length >= MIN_IDENTIFIER_LENGTH;
  const handleLookup = async () => {
    if (!canLookup) return;
    setLookupError(null);
    setClient(null);
    setEncounterOpened(false);
    try {
      const result = await lookupMutation.mutateAsync({
        environment: DEFAULT_ENVIRONMENT,
        identifier: identifier.trim()
      });
      if (!result.found) {
        setClient(null);
        setLookupError(t("sha.checkin.not_found"));
        return;
      }
      setClient(result);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : t("sha.checkin.not_found")
      );
    }
  };
  const handleReverify = async () => {
    if (!(client == null ? void 0 : client.memberNumber)) return;
    const patientIdBig = safeBigInt(client.memberNumber);
    if (patientIdBig === null) return;
    try {
      await verifyMutation.mutateAsync({
        patientId: patientIdBig,
        memberNumber: client.memberNumber
      });
    } catch {
    }
  };
  const handleCheckEligibility = async () => {
    if (!(client == null ? void 0 : client.memberNumber)) return;
    const patientIdBig = safeBigInt(client.memberNumber);
    if (patientIdBig === null) return;
    try {
      await eligibilityMutation.mutateAsync({
        patientId: patientIdBig,
        memberNumber: client.memberNumber
      });
    } catch {
    }
  };
  const handleFacialCapture = async (_blob) => {
    if (!practitionerId.trim() || !facilityMflCode.trim()) return;
    setFacialPhase("matching");
    setFacialError("");
    try {
      const result = await facialLookup.mutateAsync({
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim()
        }
      });
      if (result.__kind__ === "match") {
        const conf = Number(result.match.confidence);
        setFacialConfidence(conf);
        if (conf > CONFIDENCE_THRESHOLD) {
          setFacialPhase("matched");
          setBiometricPhase("idle");
          setBiometricConfidence(0);
          setBiometricError("");
        } else {
          setFacialPhase("noMatch");
        }
      } else {
        setFacialPhase("noMatch");
      }
    } catch (e) {
      setFacialError(String(e));
      setFacialPhase("error");
    }
  };
  const handleBiometricCapture = async (_blob) => {
    if (patientId === null) return;
    if (!practitionerId.trim() || !facilityMflCode.trim()) return;
    setBiometricPhase("pending");
    setBiometricError("");
    try {
      const result = await asNewFeatures(actor).biometricConfirmation({
        patientId,
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim()
        }
      });
      setBiometricConfidence(Number(result.confidence));
      if (result.verified) {
        setBiometricPhase("confirmed");
      } else {
        setBiometricPhase("failed");
      }
    } catch (e) {
      setBiometricError(String(e));
      setBiometricPhase("failed");
    }
  };
  const handleOpenEncounter = () => {
    if (facialPhase !== "matched" || biometricPhase !== "confirmed") return;
    setEncounterOpened(true);
  };
  const steps = reactExports.useMemo(() => {
    const eligibilityDone = badgeStatus === "verified" || eligibilityMutation.isSuccess;
    const facialDone = facialPhase === "matched";
    const biometricDone = biometricPhase === "confirmed";
    return [
      {
        key: "checkin",
        labelKey: "sha.progress.step_checkin",
        status: client ? "complete" : "current"
      },
      {
        key: "eligibility",
        labelKey: "sha.progress.step_eligibility",
        status: eligibilityDone ? "complete" : client ? "current" : "upcoming"
      },
      {
        key: "crid_confirm",
        labelKey: "sha.progress.step_crid_confirm",
        status: encounterOpened ? "complete" : eligibilityDone ? "current" : "upcoming"
      },
      {
        key: "facial_recognition",
        labelKey: "sha.progress.step_facial_recognition",
        status: facialDone ? "complete" : eligibilityDone ? "current" : "upcoming"
      },
      {
        key: "biometric_confirm",
        labelKey: "sha.progress.step_biometric_confirm",
        status: biometricDone ? "complete" : facialDone ? "current" : "upcoming"
      },
      {
        key: "encounter",
        labelKey: "sha.progress.step_encounter",
        status: encounterOpened ? "complete" : biometricDone ? "current" : "upcoming"
      }
    ];
  }, [
    client,
    badgeStatus,
    eligibilityMutation.isSuccess,
    encounterOpened,
    facialPhase,
    biometricPhase
  ]);
  const isLookingUp = lookupMutation.isPending;
  const isVerifying = verifyMutation.isPending;
  const isCheckingEligibility = eligibilityMutation.isPending;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-7xl px-6 py-10", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(BackButton, { className: "mb-6", fallback: "/provider" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.header,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
        className: "mb-8",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsx(UserCheck, { className: "size-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-bold tracking-tight text-foreground", children: t("sha.checkin.title") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-0.5 text-sm", children: t("sha.checkin.subtitle") })
          ] })
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.section,
      {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, delay: 0.05 },
        className: "mb-8",
        "data-ocid": "checkin.progress.section",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { className: "py-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(StepProgressBar, { steps, "data-ocid": "checkin.progress.bar" }) }) })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6 lg:grid-cols-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.section,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: 0.1 },
          className: "lg:col-span-2",
          "data-ocid": "checkin.lookup.section",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "h-full", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-lg", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "text-primary size-5" }),
                t("sha.checkin.cr_id_lookup")
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.checkin.national_id") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 sm:flex-row", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Input,
                    {
                      type: "text",
                      value: identifier,
                      onChange: (e) => setIdentifier(e.target.value),
                      onKeyDown: (e) => {
                        if (e.key === "Enter" && canLookup && !isLookingUp) {
                          void handleLookup();
                        }
                      },
                      placeholder: t("sha.checkin.national_id"),
                      "aria-label": t("sha.checkin.national_id"),
                      className: "pl-9",
                      "data-ocid": "checkin.lookup.input"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    onClick: () => void handleLookup(),
                    disabled: !canLookup || isLookingUp,
                    className: "gap-1.5 sm:w-auto",
                    "data-ocid": "checkin.lookup.button",
                    children: [
                      isLookingUp ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "size-4" }),
                      t("sha.checkin.lookup_button")
                    ]
                  }
                )
              ] }),
              lookupError && !client && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm",
                  "data-ocid": "checkin.lookup.error_state",
                  role: "alert",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "text-destructive mt-0.5 size-4 shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive min-w-0 flex-1 break-words", children: lookupError })
                  ]
                }
              ),
              isLookingUp && !client && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "flex items-center justify-center py-10",
                  "data-ocid": "checkin.lookup.loading_state",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "text-primary size-6 animate-spin" })
                }
              ),
              client && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex flex-col gap-4 rounded-lg border p-4",
                  "data-ocid": "checkin.client.card",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(UserRound, { className: "size-5" }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-foreground truncate text-base font-semibold", children: client.fullName ?? "—" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground font-mono text-xs", children: client.memberNumber ?? "—" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-muted-foreground mt-0.5 text-xs", children: [
                            formatDate(client.dateOfBirth),
                            client.gender ? ` · ${client.gender}` : ""
                          ] })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        ShaStatusBadge,
                        {
                          kind: "eligibility",
                          status: badgeStatus ?? statusToBadge(client.status),
                          label: badgeStatus === "verified" ? t("sha.checkin.verified") : client.status ?? "pending",
                          size: "md",
                          "data-ocid": "checkin.client.eligibility_badge"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Button,
                        {
                          type: "button",
                          variant: "outline",
                          size: "sm",
                          onClick: () => void handleCheckEligibility(),
                          disabled: isCheckingEligibility,
                          className: "gap-1.5",
                          "data-ocid": "checkin.client.check_eligibility_button",
                          children: [
                            isCheckingEligibility ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Wallet, { className: "size-4" }),
                            t("sha.checkin.lookup_button")
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        Button,
                        {
                          type: "button",
                          variant: "outline",
                          size: "sm",
                          onClick: () => void handleReverify(),
                          disabled: isVerifying,
                          className: "gap-1.5",
                          "data-ocid": "checkin.client.reverify_button",
                          children: [
                            isVerifying ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-4" }),
                            t("sha.checkin.reverify")
                          ]
                        }
                      )
                    ] })
                  ]
                }
              )
            ] })
          ] })
        }
      ),
      client && badgeStatus === "verified" && !encounterOpened && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.section,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: 0.15 },
          className: "lg:col-span-2 flex flex-col gap-6",
          "data-ocid": "checkin.identity.section",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "border-provider/40 bg-provider-soft", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScanFace, { className: "text-provider size-4" }),
                  t("sha.progress.step_facial_recognition")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.checkin.facial_step_instruction") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "label",
                      {
                        htmlFor: "checkin-operator-practitioner-id",
                        className: "text-foreground text-sm font-medium",
                        children: t("sha.checkin.operator_practitioner_id")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Input,
                      {
                        id: "checkin-operator-practitioner-id",
                        type: "text",
                        value: practitionerId,
                        onChange: (e) => setPractitionerId(e.target.value),
                        placeholder: t(
                          "sha.checkin.operator_practitioner_placeholder"
                        ),
                        "aria-label": t("sha.checkin.operator_practitioner_id"),
                        "data-ocid": "checkin.operator.practitioner_id"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "label",
                      {
                        htmlFor: "checkin-operator-facility-mfl",
                        className: "text-foreground text-sm font-medium",
                        children: t("sha.checkin.operator_facility_mfl")
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Input,
                      {
                        id: "checkin-operator-facility-mfl",
                        type: "text",
                        value: facilityMflCode,
                        onChange: (e) => setFacilityMflCode(e.target.value),
                        placeholder: t(
                          "sha.checkin.operator_facility_placeholder"
                        ),
                        "aria-label": t("sha.checkin.operator_facility_mfl"),
                        "data-ocid": "checkin.operator.facility_mfl"
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { "data-ocid": "checkin.facial.scanner", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EmergencyScanner, { onCapture: handleFacialCapture }) }),
                facialPhase === "matching" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "output",
                  {
                    className: "flex items-center gap-2 rounded-xl border border-provider/30 bg-provider-soft p-4 text-sm text-provider",
                    "data-ocid": "checkin.facial.result",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: t("sha.checkin.facial_step_instruction") })
                    ]
                  }
                ),
                facialPhase === "matched" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "output",
                  {
                    className: "flex items-start gap-2 rounded-xl border border-provider/40 bg-provider-soft p-4 text-sm text-provider",
                    "data-ocid": "checkin.facial.result",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium", children: t("sha.checkin.facial_matched") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-80", children: t("sha.checkin.facial_matched_hint") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 text-xs", children: [
                          t("sha.checkin.facial_confidence"),
                          " ",
                          facialConfidence,
                          "%"
                        ] })
                      ] })
                    ]
                  }
                ),
                facialPhase === "noMatch" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm",
                    "data-ocid": "checkin.facial.result",
                    role: "alert",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "text-destructive mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive font-medium", children: t("sha.checkin.facial_no_match") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive text-xs opacity-80", children: t("sha.checkin.facial_no_match_hint") })
                      ] })
                    ]
                  }
                ),
                facialPhase === "error" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm",
                    "data-ocid": "checkin.facial.result",
                    role: "alert",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "text-destructive mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive font-medium", children: t("sha.checkin.facial_error") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive text-xs opacity-80 break-words", children: facialError })
                      ] })
                    ]
                  }
                ),
                (facialPhase === "noMatch" || facialPhase === "error") && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    onClick: () => {
                      setFacialPhase("idle");
                      setFacialConfidence(0);
                      setFacialError("");
                    },
                    className: "gap-1.5 self-start",
                    "data-ocid": "checkin.facial.retry_button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-4" }),
                      t("sha.checkin.facial_retry")
                    ]
                  }
                )
              ] })
            ] }),
            facialPhase === "matched" && /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "border-provider/40 bg-provider-soft", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Fingerprint, { className: "text-provider size-4" }),
                  t("sha.progress.step_biometric_confirm")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.checkin.biometric_verifying") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { "data-ocid": "checkin.biometric.scanner", children: /* @__PURE__ */ jsxRuntimeExports.jsx(BiometricScanner, { onCapture: handleBiometricCapture }) }),
                biometricPhase === "pending" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "output",
                  {
                    className: "flex items-center gap-2 rounded-xl border border-provider/30 bg-provider-soft p-4 text-sm text-provider",
                    "data-ocid": "checkin.biometric.result",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: t("sha.checkin.biometric_verifying") })
                    ]
                  }
                ),
                biometricPhase === "confirmed" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "output",
                  {
                    className: "flex items-start gap-2 rounded-xl border border-provider/40 bg-provider-soft p-4 text-sm text-provider",
                    "data-ocid": "checkin.biometric.result",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium", children: t("sha.checkin.biometric_confirmed") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-80", children: t("sha.checkin.biometric_confirmed_hint") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 text-xs", children: [
                          t("sha.checkin.facial_confidence"),
                          " ",
                          biometricConfidence,
                          "%"
                        ] })
                      ] })
                    ]
                  }
                ),
                biometricPhase === "failed" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm",
                    "data-ocid": "checkin.biometric.result",
                    role: "alert",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "text-destructive mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive font-medium", children: t("sha.checkin.biometric_failed") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive text-xs opacity-80", children: t("sha.checkin.biometric_failed_hint") }),
                        biometricError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-destructive mt-1 text-xs opacity-80 break-words", children: biometricError })
                      ] })
                    ]
                  }
                ),
                biometricPhase === "failed" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    variant: "outline",
                    onClick: () => {
                      setBiometricPhase("idle");
                      setBiometricConfidence(0);
                      setBiometricError("");
                    },
                    className: "gap-1.5 self-start",
                    "data-ocid": "checkin.biometric.retry_button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "size-4" }),
                      t("sha.checkin.biometric_retry")
                    ]
                  }
                )
              ] })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.section,
        {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: 0.2 },
          className: "flex flex-col gap-6",
          "data-ocid": "checkin.benefits.section",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Wallet, { className: "text-primary size-4" }),
                  t("sha.checkin.benefit_package_phcf")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.checkin.benefit_package_shif") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  BenefitPackageIndicator,
                  {
                    fund: "SHIF",
                    active: badgeStatus === "verified",
                    size: "md",
                    "data-ocid": "checkin.benefits.shif"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  BenefitPackageIndicator,
                  {
                    fund: "ECCIF",
                    active: badgeStatus === "verified",
                    size: "md",
                    "data-ocid": "checkin.benefits.eccif"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  BenefitPackageIndicator,
                  {
                    fund: "PHCF",
                    active: badgeStatus === "verified",
                    size: "md",
                    "data-ocid": "checkin.benefits.phcf"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-1 text-xs", children: t("sha.checkin.benefit_package_eccif") })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { className: "pb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(CalendarClock, { className: "text-primary size-4" }),
                  t("sha.progress.step_encounter")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.checkin.encounter_open") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { children: [
                encounterOpened ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "output",
                  {
                    className: "flex items-center gap-2 rounded-lg bg-compliance-ok-soft p-3 text-sm text-compliance-ok",
                    "data-ocid": "checkin.encounter.success_state",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-5 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium", children: t("sha.checkin.verified") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-80", children: t("sha.checkin.encounter_open") })
                      ] })
                    ]
                  }
                ) : facialPhase !== "matched" || biometricPhase !== "confirmed" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-start gap-2 rounded-lg border border-provider/30 bg-provider-soft p-3 text-sm text-provider",
                    "data-ocid": "checkin.encounter.blocked_state",
                    role: "alert",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "mt-0.5 size-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium", children: t("sha.checkin.encounter_blocked") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-80", children: t("sha.checkin.encounter_blocked_hint") })
                      ] })
                    ]
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  Button,
                  {
                    type: "button",
                    onClick: handleOpenEncounter,
                    disabled: !client || badgeStatus !== "verified",
                    className: "w-full gap-1.5",
                    "data-ocid": "checkin.encounter.open_button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CalendarClock, { className: "size-4" }),
                      t("sha.checkin.proceed_to_encounter")
                    ]
                  }
                ),
                !client && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-muted-foreground mt-2 text-center text-xs", children: t("sha.checkin.not_found") })
              ] })
            ] })
          ]
        }
      )
    ] })
  ] });
}
export {
  PatientCheckInPage,
  PatientCheckInPage as default
};
