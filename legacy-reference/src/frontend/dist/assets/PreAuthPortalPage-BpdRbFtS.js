import { j as jsxRuntimeExports, ao as cn, cC as cva, u as useT, r as reactExports, cD as useShaClaims, ca as useInterventionCodes, cE as useSubmitPreauth, cF as usePollClaimStatus, i as ue, m as motion, f as Button, a5 as RefreshCw, b0 as Dialog, b_ as DialogTrigger, P as Plus, b1 as DialogContent, b2 as DialogHeader, b3 as DialogTitle, bZ as DialogDescription, v as Label, I as Input, cG as Icd11Selector, ag as Select, ah as SelectTrigger, ai as SelectValue, aj as SelectContent, ak as SelectItem, cH as TariffMappingDisplay, p as TriangleAlert, b4 as DialogFooter, L as LoaderCircle, A as CircleCheck, C as Card, g as CardContent, ci as Search, F as CircleX, a3 as FileText, bt as Table, bu as TableHeader, bv as TableRow, bw as TableHead, bx as TableBody, by as TableCell, cI as ShaStatusBadge, n as CardHeader, o as CardTitle, q as CardDescription, cJ as StepProgressBar, c7 as Clock } from "./index-DYgF3ZOO.js";
const alertVariants = cva(
  "relative w-full rounded-lg border px-4 py-3 text-sm grid has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-3 gap-y-0.5 items-start [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive: "text-destructive bg-card [&>svg]:text-current *:data-[slot=alert-description]:text-destructive/90"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);
function Alert({
  className,
  variant,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "alert",
      role: "alert",
      className: cn(alertVariants({ variant }), className),
      ...props
    }
  );
}
function AlertTitle({ className, ...props }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "alert-title",
      className: cn(
        "col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight",
        className
      ),
      ...props
    }
  );
}
function AlertDescription({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-slot": "alert-description",
      className: cn(
        "text-muted-foreground col-start-2 grid justify-items-start gap-1 text-sm [&_p]:leading-relaxed",
        className
      ),
      ...props
    }
  );
}
const PREAUTH_STEPS = [
  {
    key: "submitted",
    labelKey: "sha.preauth.status.submitted",
    status: "upcoming"
  },
  {
    key: "inreview",
    labelKey: "sha.preauth.status.inreview",
    status: "upcoming"
  },
  {
    key: "approved",
    labelKey: "sha.preauth.status.approved",
    status: "upcoming"
  }
];
function statusToStepIndex(status) {
  switch (status) {
    case "accepted":
    case "paid":
      return 2;
    case "active":
    case "sentForSurveillance":
    case "sentForPaymentProcessing":
      return 1;
    case "rejected":
    case "partial":
    case "entered-in-error":
      return 2;
    default:
      return 0;
  }
}
function statusToBadgeVariant(status) {
  if (status === "accepted" || status === "paid") return "approved";
  if (status === "rejected" || status === "entered-in-error") return "declined";
  if (status === "partial") return "query_raised";
  if (status === "active" || status === "sentForSurveillance" || status === "sentForPaymentProcessing")
    return "in_review";
  if (status === "submitted") return "submitted";
  return "submitted";
}
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0
  }).format(amount);
}
function PreAuthPortalPage() {
  const t = useT();
  const [search, setSearch] = reactExports.useState("");
  const [statusFilter, setStatusFilter] = reactExports.useState("all");
  const [createOpen, setCreateOpen] = reactExports.useState(false);
  const [selectedClaimId, setSelectedClaimId] = reactExports.useState(null);
  const [patientName, setPatientName] = reactExports.useState("");
  const [patientId, setPatientId] = reactExports.useState("");
  const [selectedIcd11, setSelectedIcd11] = reactExports.useState(null);
  const [selectedIntervention, setSelectedIntervention] = reactExports.useState(null);
  const [requestedAmount, setRequestedAmount] = reactExports.useState("");
  const [clinicalJustification, setClinicalJustification] = reactExports.useState("");
  const claimsQuery = useShaClaims();
  const interventionsQuery = useInterventionCodes();
  const submitPreauth = useSubmitPreauth();
  const preauthClaims = reactExports.useMemo(() => {
    const all = claimsQuery.data ?? [];
    return all.filter((c) => c.type === "preauth");
  }, [claimsQuery.data]);
  const filteredClaims = reactExports.useMemo(() => {
    const q = search.trim().toLowerCase();
    return preauthClaims.filter((c) => {
      const matchesSearch = !q || (c.patientName ?? "").toLowerCase().includes(q) || (c.facilityName ?? "").toLowerCase().includes(q) || (c.type ?? "").toLowerCase().includes(q);
      const variant = statusToBadgeVariant(c.status);
      const matchesStatus = statusFilter === "all" || statusFilter === "pending" && (variant === "in_review" || variant === "submitted") || statusFilter === "approved" && variant === "approved" || statusFilter === "declined" && variant === "declined";
      return matchesSearch && matchesStatus;
    });
  }, [preauthClaims, search, statusFilter]);
  const pollMutation = usePollClaimStatus();
  reactExports.useEffect(() => {
    if (!selectedClaimId) return;
    pollMutation.mutate({ claimReference: selectedClaimId });
  }, [selectedClaimId, pollMutation]);
  reactExports.useEffect(() => {
    if (pollMutation.data && selectedClaimId) {
      const newStatus = pollMutation.data.status;
      if (newStatus) {
        ue.success(t("sha.preauth.alerts.status_change"), {
          description: `${selectedClaimId} → ${newStatus}`
        });
      }
    }
  }, [pollMutation.data, selectedClaimId, t]);
  const preauthRequired = reactExports.useMemo(() => {
    if (!selectedIntervention) return false;
    return selectedIntervention.preauthRequired === true;
  }, [selectedIntervention]);
  const hasExistingPreauth = reactExports.useMemo(() => {
    if (!preauthRequired) return true;
    return preauthClaims.length > 0;
  }, [preauthRequired, preauthClaims]);
  const blockingWarning = reactExports.useMemo(() => {
    if (!preauthRequired) return null;
    if (hasExistingPreauth) return null;
    return t("sha.preauth.no_preauth_warning");
  }, [preauthRequired, hasExistingPreauth, t]);
  function resetForm() {
    setPatientName("");
    setPatientId("");
    setSelectedIcd11(null);
    setSelectedIntervention(null);
    setRequestedAmount("");
    setClinicalJustification("");
  }
  function handleSubmit() {
    if (!selectedIcd11 || !selectedIntervention || !patientName || !requestedAmount) {
      ue.error(t("common.error"));
      return;
    }
    const payload = {
      claimReference: selectedIcd11.code
    };
    submitPreauth.mutate(payload, {
      onSuccess: (result) => {
        const id = result.claimReference ?? "new-preauth";
        ue.success(t("sha.preauth.alerts.status_change"), {
          description: `${id} → ${t("sha.preauth.status.submitted")}`
        });
        setCreateOpen(false);
        resetForm();
        claimsQuery.refetch();
      },
      onError: (err) => {
        ue.error(t("common.error"), { description: String(err) });
      }
    });
  }
  const isLoading = claimsQuery.isLoading;
  const isError = claimsQuery.isError;
  const isEmpty = !isLoading && filteredClaims.length === 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      "data-ocid": "preauth.page",
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.25 },
      className: "mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-bold text-foreground md:text-3xl", children: t("sha.preauth.title") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: t("sha.preauth.subtitle") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Button,
              {
                variant: "outline",
                size: "sm",
                "data-ocid": "preauth.refresh_button",
                onClick: () => claimsQuery.refetch(),
                disabled: isLoading,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    RefreshCw,
                    {
                      className: `h-4 w-4 ${isLoading ? "animate-spin" : ""}`
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: t("common.retry") })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Dialog, { open: createOpen, onOpenChange: setCreateOpen, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { size: "sm", "data-ocid": "preauth.create_button", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
                t("sha.preauth.create")
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { className: "max-h-[90vh] max-w-2xl overflow-y-auto", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogHeader, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { children: t("sha.preauth.create") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { children: t("sha.preauth.subtitle") })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 py-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-2 sm:grid-cols-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "preauth-patient-name", children: t("sha.preauth.columns.patient") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "preauth-patient-name",
                          "data-ocid": "preauth.form.patient_name_input",
                          value: patientName,
                          onChange: (e) => setPatientName(e.target.value),
                          placeholder: "Jane Wanjiru"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "preauth-patient-id", children: "ID" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "preauth-patient-id",
                          "data-ocid": "preauth.form.patient_id_input",
                          value: patientId,
                          onChange: (e) => setPatientId(e.target.value),
                          placeholder: "SHA-2024-00123"
                        }
                      )
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: t("sha.preauth.columns.icd11") }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Icd11Selector,
                      {
                        value: selectedIcd11 == null ? void 0 : selectedIcd11.code,
                        onChange: setSelectedIcd11,
                        "data-ocid": "preauth.form.icd11_selector"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: t("sha.preauth.columns.procedure") }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      Select,
                      {
                        value: (selectedIntervention == null ? void 0 : selectedIntervention.code) ?? "",
                        onValueChange: (code) => {
                          const found = (interventionsQuery.data ?? []).find(
                            (i) => i.code === code
                          );
                          setSelectedIntervention(found ?? null);
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { "data-ocid": "preauth.form.intervention_select", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "—" }) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(SelectContent, { children: (interventionsQuery.data ?? []).map(
                            (i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectItem, { value: i.code, children: [
                              i.description,
                              " (",
                              i.code,
                              ")"
                            ] }, i.code)
                          ) })
                        ]
                      }
                    )
                  ] }),
                  selectedIntervention && selectedIcd11 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    TariffMappingDisplay,
                    {
                      intervention: selectedIntervention,
                      "data-ocid": "preauth.form.tariff_mapping"
                    }
                  ),
                  blockingWarning && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    Alert,
                    {
                      variant: "destructive",
                      "data-ocid": "preauth.form.blocking_warning",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: t("sha.preauth.status.query") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: blockingWarning })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-2 sm:grid-cols-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(Label, { htmlFor: "preauth-amount", children: [
                        t("sha.preauth.columns.amount"),
                        " (KES)"
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "preauth-amount",
                          type: "number",
                          min: 0,
                          "data-ocid": "preauth.form.amount_input",
                          value: requestedAmount,
                          onChange: (e) => setRequestedAmount(e.target.value),
                          placeholder: "45000"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { htmlFor: "preauth-justification", children: "Clinical justification" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Input,
                        {
                          id: "preauth-justification",
                          "data-ocid": "preauth.form.justification_input",
                          value: clinicalJustification,
                          onChange: (e) => setClinicalJustification(e.target.value),
                          placeholder: "Elective cholecystectomy, symptomatic cholelithiasis"
                        }
                      )
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogFooter, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Button,
                    {
                      variant: "outline",
                      "data-ocid": "preauth.form.cancel_button",
                      onClick: () => {
                        setCreateOpen(false);
                        resetForm();
                      },
                      children: t("common.cancel")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    Button,
                    {
                      "data-ocid": "preauth.form.submit_button",
                      onClick: handleSubmit,
                      disabled: submitPreauth.isPending || !selectedIcd11 || !selectedIntervention || !patientName || !requestedAmount || preauthRequired && !hasExistingPreauth,
                      children: [
                        submitPreauth.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4" }),
                        t("common.save")
                      ]
                    }
                  )
                ] })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { "data-ocid": "preauth.filters_card", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col gap-3 p-4 sm:flex-row sm:items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Input,
              {
                "data-ocid": "preauth.search_input",
                placeholder: t("sha.preauth.columns.patient"),
                value: search,
                onChange: (e) => setSearch(e.target.value),
                className: "pl-9"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Select,
            {
              value: statusFilter,
              onValueChange: (v) => setStatusFilter(v),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  SelectTrigger,
                  {
                    className: "sm:w-48",
                    "data-ocid": "preauth.status_filter_select",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, {})
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectContent, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "all", children: "All" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "pending", children: t("sha.preauth.status.inreview") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "approved", children: t("sha.preauth.status.approved") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "declined", children: "Declined" })
                ] })
              ]
            }
          )
        ] }) }),
        isLoading && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "preauth.loading_state",
            className: "flex items-center justify-center gap-2 py-12 text-muted-foreground",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-5 w-5 animate-spin" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("common.loading") })
            ]
          }
        ),
        isError && !isLoading && /* @__PURE__ */ jsxRuntimeExports.jsxs(Alert, { variant: "destructive", "data-ocid": "preauth.error_state", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AlertTitle, { children: t("common.error") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AlertDescription, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            Button,
            {
              variant: "link",
              className: "h-auto p-0",
              "data-ocid": "preauth.retry_button",
              onClick: () => claimsQuery.refetch(),
              children: t("common.retry")
            }
          ) })
        ] }),
        isEmpty && /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { "data-ocid": "preauth.empty_state", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "flex flex-col items-center justify-center gap-3 py-12 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-10 w-10 text-muted-foreground" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("sha.preauth.subtitle") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Button,
            {
              size: "sm",
              "data-ocid": "preauth.empty_state.create_button",
              onClick: () => setCreateOpen(true),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
                t("sha.preauth.create")
              ]
            }
          )
        ] }) }),
        !isLoading && !isError && filteredClaims.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "hidden md:block", "data-ocid": "preauth.table_card", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Table, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: t("sha.preauth.columns.patient") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: t("sha.preauth.columns.procedure") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: t("sha.preauth.columns.icd11") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "text-right", children: t("sha.preauth.columns.amount") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: t("sha.preauth.columns.status") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { className: "w-10" })
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TableBody, { children: filteredClaims.map((c, idx) => {
              const variant = statusToBadgeVariant(c.status);
              const isSelected = selectedClaimId === c.claimReference;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                TableRow,
                {
                  "data-ocid": `preauth.row.${idx + 1}`,
                  className: isSelected ? "bg-accent/40" : "cursor-pointer hover:bg-muted/50",
                  onClick: () => setSelectedClaimId(isSelected ? null : c.claimReference),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-medium", children: c.patientName }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "min-w-0 truncate", children: c.facilityName }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-mono text-xs", children: c.type }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-right font-mono", children: formatCurrency(Number(c.totalClaimedKES ?? 0n)) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(ShaStatusBadge, { kind: "preauth", status: variant }) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      LoaderCircle,
                      {
                        className: "h-4 w-4 animate-spin text-muted-foreground",
                        "aria-label": t("common.loading")
                      }
                    ) })
                  ]
                },
                c.claimReference
              );
            }) })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3 md:hidden", children: filteredClaims.map((c, idx) => {
            const variant = statusToBadgeVariant(c.status);
            const stepIdx = statusToStepIndex(c.status);
            const isSelected = selectedClaimId === c.claimReference;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Card,
              {
                "data-ocid": `preauth.card.${idx + 1}`,
                className: isSelected ? "border-primary bg-accent/30" : "border-border",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { className: "pb-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CardTitle, { className: "truncate text-base", children: c.patientName }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { className: "truncate", children: c.facilityName })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ShaStatusBadge, { kind: "preauth", status: variant })
                  ] }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(CardContent, { className: "space-y-2 pt-0 text-sm", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: t("sha.preauth.columns.icd11") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-xs", children: c.type })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: t("sha.preauth.columns.amount") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono font-medium", children: formatCurrency(Number(c.totalClaimedKES ?? 0n)) })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      StepProgressBar,
                      {
                        steps: PREAUTH_STEPS.map((s, i) => ({
                          key: s.key,
                          labelKey: s.labelKey,
                          status: i < stepIdx ? "complete" : i === stepIdx ? "current" : "upcoming"
                        })),
                        "data-ocid": `preauth.card.progress.${idx + 1}`
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Button,
                      {
                        variant: isSelected ? "secondary" : "outline",
                        size: "sm",
                        className: "w-full",
                        "data-ocid": `preauth.card.track_button.${idx + 1}`,
                        onClick: () => setSelectedClaimId(isSelected ? null : c.claimReference),
                        children: isSelected ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin" }),
                          t("common.loading")
                        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-4 w-4" }),
                          "Track"
                        ] })
                      }
                    )
                  ] })
                ]
              },
              c.claimReference
            );
          }) }),
          selectedClaimId && /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { "data-ocid": "preauth.tracking_panel", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(CardHeader, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(CardTitle, { className: "flex items-center gap-2 text-base", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-4 w-4 text-primary" }),
                selectedClaimId
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(CardDescription, { children: t("sha.preauth.subtitle") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(CardContent, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              StepProgressBar,
              {
                steps: PREAUTH_STEPS.map((s, i) => {
                  const trackIdx = pollMutation.data ? statusToStepIndex(pollMutation.data.status) : 0;
                  return {
                    key: s.key,
                    labelKey: s.labelKey,
                    status: i < trackIdx ? "complete" : i === trackIdx ? "current" : "upcoming"
                  };
                }),
                "data-ocid": "preauth.tracking.progress"
              }
            ) })
          ] })
        ] })
      ]
    }
  );
}
export {
  PreAuthPortalPage as default
};
