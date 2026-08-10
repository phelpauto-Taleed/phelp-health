import { H as createLucideIcon, c as useBackend, d as useQuery, a as useQueryClient, e as useMutation, u as useT, r as reactExports, j as jsxRuntimeExports, a3 as FileText, L as LoaderCircle, F as CircleX, a5 as RefreshCw, ao as cn, i as ue, cd as DhiFhirBundleSection, ce as ChevronDown, bc as ChevronRight, t as ShieldCheck, A as CircleCheck, p as TriangleAlert, cf as ShaScheme, cg as ClaimStatus, b as useAuth, aB as Stethoscope, T as Trash2, P as Plus, a6 as CircleAlert, ch as ShieldAlert, ci as Search, b0 as Dialog, b1 as DialogContent, b2 as DialogHeader, b3 as DialogTitle, bZ as DialogDescription, bM as Fingerprint, cj as DhiAuthMethod, ck as Smartphone, U as Users, b4 as DialogFooter, cl as DhiRole, l as UserRole, cm as ProviderType } from "./index-DYgF3ZOO.js";
import { W as Wifi } from "./wifi-B1FZSZoN.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$2 = [
  [
    "path",
    {
      d: "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",
      key: "143wyd"
    }
  ],
  ["path", { d: "M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6", key: "1itne7" }],
  ["rect", { x: "6", y: "14", width: "12", height: "8", rx: "1", key: "1ue0tg" }]
];
const Printer = createLucideIcon("printer", __iconNode$2);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["rect", { width: "5", height: "5", x: "3", y: "3", rx: "1", key: "1tu5fj" }],
  ["rect", { width: "5", height: "5", x: "16", y: "3", rx: "1", key: "1v8r4q" }],
  ["rect", { width: "5", height: "5", x: "3", y: "16", rx: "1", key: "1x03jg" }],
  ["path", { d: "M21 16h-3a2 2 0 0 0-2 2v3", key: "177gqh" }],
  ["path", { d: "M21 21v.01", key: "ents32" }],
  ["path", { d: "M12 7v3a2 2 0 0 1-2 2H7", key: "8crl2c" }],
  ["path", { d: "M3 12h.01", key: "nlz23k" }],
  ["path", { d: "M12 3h.01", key: "n36tog" }],
  ["path", { d: "M12 16v.01", key: "133mhm" }],
  ["path", { d: "M16 12h1", key: "1slzba" }],
  ["path", { d: "M21 12v.01", key: "1lwtk9" }],
  ["path", { d: "M12 21v-1", key: "1880an" }]
];
const QrCode = createLucideIcon("qr-code", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["path", { d: "M12 20h.01", key: "zekei9" }],
  ["path", { d: "M8.5 16.429a5 5 0 0 1 7 0", key: "1bycff" }],
  ["path", { d: "M5 12.859a10 10 0 0 1 5.17-2.69", key: "1dl1wf" }],
  ["path", { d: "M19 12.859a10 10 0 0 0-2.007-1.523", key: "4k23kn" }],
  ["path", { d: "M2 8.82a15 15 0 0 1 4.177-2.643", key: "1grhjp" }],
  ["path", { d: "M22 8.82a15 15 0 0 0-11.288-3.764", key: "z3jwby" }],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }]
];
const WifiOff = createLucideIcon("wifi-off", __iconNode);
function unwrap(res) {
  if (res.__kind__ === "ok") return res.ok;
  throw new Error(JSON.stringify(res.err));
}
function useDhiSystemState(role, patientId) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiSystemState", role, patientId ?? null],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getDhiSystemState(role, patientId ?? null);
    }
  });
}
function useDhiDemoSeedStatus() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiDemoSeedStatus"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getDhiDemoSeedStatus();
    }
  });
}
function useSeedDhiDemoData() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["seedDhiDemoData"],
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not available");
      return await actor.seedDhiDemoData();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiDemoSeedStatus"] });
      qc.invalidateQueries({ queryKey: ["dhiClaimLedger"] });
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    }
  });
}
function useSearchDhiIcd11(searchQuery) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiIcd11Search", searchQuery],
    enabled: !!actor && searchQuery.trim().length > 0,
    queryFn: async () => {
      if (!actor) return [];
      return await actor.searchDhiIcd11(searchQuery);
    }
  });
}
function useCalculateDhiTariff() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["calculateDhiTariff"],
    mutationFn: async (lines) => {
      if (!actor) throw new Error("Backend not available");
      return await actor.calculateDhiTariff(lines);
    }
  });
}
function useRequestDhiPreAuth() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["requestDhiPreAuth"],
    mutationFn: async (request) => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.requestDhiPreAuth(request));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    }
  });
}
function useLookupDhiMedicationRequest() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["lookupDhiMedicationRequest"],
    mutationFn: async (lookup) => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.lookupDhiMedicationRequest(lookup));
    }
  });
}
function useVerifyDhiDispense() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["verifyDhiDispense"],
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not available");
      return await actor.verifyDhiDispense(input.method, input.verification);
    }
  });
}
function useGenerateDhiReceipt() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["generateDhiReceipt"],
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not available");
      return await actor.generateDhiReceipt(
        input.verification,
        input.authResult
      );
    }
  });
}
function usePreviewDhiFhirBundle() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["previewDhiFhirBundle"],
    mutationFn: async (claimId) => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.previewDhiFhirBundle(claimId));
    }
  });
}
function useValidateDhiFhirBundle() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["validateDhiFhirBundle"],
    mutationFn: async (claimId) => {
      if (!actor) throw new Error("Backend not available");
      return await actor.validateDhiFhirBundle(claimId);
    }
  });
}
function useDhiClaimLedger() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiClaimLedger"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getDhiClaimLedger();
    }
  });
}
function useResubmitDhiClaim() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["resubmitDhiClaim"],
    mutationFn: async (claimId) => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.resubmitDhiClaim(claimId));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiClaimLedger"] });
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    }
  });
}
function DhiClaimsPanel() {
  var _a;
  const t = useT();
  const ledger = useDhiClaimLedger();
  const preview = usePreviewDhiFhirBundle();
  const validate = useValidateDhiFhirBundle();
  const resubmit = useResubmitDhiClaim();
  const [selectedClaimId, setSelectedClaimId] = reactExports.useState(null);
  const entries = ((_a = ledger.data) == null ? void 0 : _a.entries) ?? [];
  function handleViewDetails(claimId) {
    setSelectedClaimId(claimId);
    preview.mutate(claimId);
    validate.mutate(claimId);
  }
  function handleResubmit(claimId) {
    resubmit.mutate(claimId, {
      onSuccess: () => {
        ue.success(t("dhi.claims.resubmitted"));
        ledger.refetch();
      },
      onError: () => {
        ue.error(t("dhi.claims.resubmitFailed"));
      }
    });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.panel.billingManager",
      className: "bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-12", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "text-dhi-primary h-5 w-5", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h2",
            {
              "data-ocid": "dhi.claims.title",
              className: "text-dhi-primary text-lg font-semibold",
              children: t("dhi.claims.title")
            }
          )
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          ClaimsLedgerTable,
          {
            entries,
            isLoading: ledger.isLoading,
            isError: ledger.isError,
            selectedClaimId,
            onViewDetails: handleViewDetails,
            onResubmit: handleResubmit,
            resubmittingId: resubmit.isPending ? resubmit.variables ?? null : null
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-7", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          FhirBundlePreview,
          {
            claimId: selectedClaimId,
            isPending: preview.isPending,
            isError: preview.isError,
            data: preview.data
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          ValidationEngine,
          {
            claimId: selectedClaimId,
            isPending: validate.isPending,
            isError: validate.isError,
            data: validate.data
          }
        ) })
      ]
    }
  );
}
function ClaimsLedgerTable({
  entries,
  isLoading,
  isError,
  selectedClaimId,
  onViewDetails,
  onResubmit,
  resubmittingId
}) {
  const t = useT();
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "data-ocid": "dhi.claims.ledger.loading_state",
        className: "flex min-h-[120px] items-center justify-center gap-2 rounded-xl border border-dhi p-4",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            LoaderCircle,
            {
              "data-ocid": "dhi.claims.ledger.loading_spinner",
              className: "text-dhi-secondary h-5 w-5 animate-spin",
              "aria-hidden": true
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary text-sm", children: [
            t("dhi.claims.ledger"),
            "…"
          ] })
        ]
      }
    );
  }
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "data-ocid": "dhi.claims.ledger.error_state",
        className: "bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "text-dhi-status-rejected h-6 w-6", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-rejected text-sm font-medium", children: t("dhi.claims.resubmitFailed") })
        ]
      }
    );
  }
  if (entries.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        "data-ocid": "dhi.claims.ledger.empty_state",
        className: "border-dhi flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "text-dhi-secondary h-6 w-6", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-sm", children: t("dhi.claims.noClaims") })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-ocid": "dhi.claims.ledger.table",
      className: "border-dhi overflow-x-auto rounded-xl border",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full border-collapse text-left text-sm", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "bg-dhi-muted/40 sticky top-0 z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-semibold", children: t("dhi.claims.claimId") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-semibold", children: t("dhi.claims.submissionTimestamp") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-semibold", children: t("dhi.claims.fundCategory") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.claims.claimValue") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-semibold", children: t("dhi.claims.adjudicationStatus") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.claims.actions") })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: entries.map((entry, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "tr",
          {
            "data-ocid": `dhi.claims.ledger.row.${idx + 1}`,
            className: cn(
              "border-dhi border-t transition-smooth",
              entry.claimId === selectedClaimId ? "bg-dhi-primary/5" : "hover:bg-dhi-muted/30"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary font-mono text-xs", children: entry.claimId }),
                entry.isDemo && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    "data-ocid": `dhi.claims.ledger.demo.${idx + 1}`,
                    className: "bg-dhi-status-pending/20 text-dhi-status-pending rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    children: t("dhi.claims.demo")
                  }
                )
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "text-dhi-secondary px-3 py-2 font-mono text-xs", children: formatTimestamp$1(entry.submissionTimestamp) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FundCategoryBadge, { scheme: entry.fundCategory }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "text-dhi-primary px-3 py-2 text-right font-mono font-medium", children: formatKes$2(entry.claimValueKes) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AdjudicationStatusBadge, { status: entry.adjudicationStatus }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    "data-ocid": `dhi.claims.ledger.view_details.${idx + 1}`,
                    onClick: () => onViewDetails(entry.claimId),
                    className: "border-dhi text-dhi-primary hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5", "aria-hidden": true }),
                      t("dhi.claims.viewDetails")
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    "data-ocid": `dhi.claims.ledger.resubmit.${idx + 1}`,
                    onClick: () => onResubmit(entry.claimId),
                    disabled: resubmittingId === entry.claimId,
                    className: "border-dhi text-dhi-primary hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
                    children: [
                      resubmittingId === entry.claimId ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        LoaderCircle,
                        {
                          className: "h-3.5 w-3.5 animate-spin",
                          "aria-hidden": true
                        }
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5", "aria-hidden": true }),
                      resubmittingId === entry.claimId ? t("dhi.claims.resubmitting") : t("dhi.claims.resubmit")
                    ]
                  }
                )
              ] }) })
            ]
          },
          entry.claimId
        )) })
      ] })
    }
  );
}
function FundCategoryBadge({ scheme }) {
  const t = useT();
  const label = fundCategoryLabel(scheme, t);
  const className = fundCategoryClass(scheme);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      "data-ocid": `dhi.claims.fund.${scheme.toLowerCase()}`,
      className: cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        className
      ),
      children: label
    }
  );
}
function fundCategoryLabel(scheme, t) {
  switch (scheme) {
    case ShaScheme.PHCF:
      return t("dhi.claims.fund.phcf");
    case ShaScheme.SHIF:
      return t("dhi.claims.fund.shif");
    case ShaScheme.ECCIF:
      return t("dhi.claims.fund.eccif");
    default:
      return scheme;
  }
}
function fundCategoryClass(scheme) {
  switch (scheme) {
    case ShaScheme.PHCF:
      return "bg-dhi-status-covered/15 text-dhi-status-covered";
    case ShaScheme.SHIF:
      return "bg-dhi-status-pending/15 text-dhi-status-pending";
    case ShaScheme.ECCIF:
      return "bg-dhi-status-rejected/15 text-dhi-status-rejected";
    default:
      return "bg-dhi-muted text-dhi-secondary";
  }
}
function AdjudicationStatusBadge({ status }) {
  const t = useT();
  const { label, className } = adjudicationStatus(status, t);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      "data-ocid": `dhi.claims.status.${status}`,
      className: cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        className
      ),
      children: label
    }
  );
}
function adjudicationStatus(status, t) {
  const pending = "bg-dhi-status-pending/20 text-dhi-status-pending";
  const covered = "bg-dhi-status-covered/20 text-dhi-status-covered";
  const rejected = "bg-dhi-status-rejected/20 text-dhi-status-rejected";
  const neutral = "bg-dhi-muted text-dhi-secondary";
  switch (status) {
    case ClaimStatus.submitted:
      return {
        label: t("dhi.claims.status.submitted"),
        className: pending
      };
    case ClaimStatus.inReview:
    case ClaimStatus.clinicalReview:
      return {
        label: t("dhi.claims.status.inReview"),
        className: pending
      };
    case ClaimStatus.approved:
    case ClaimStatus.acknowledged:
      return {
        label: t("dhi.claims.status.approved"),
        className: covered
      };
    case ClaimStatus.paymentCompleted:
    case ClaimStatus.sentForPaymentProcessing:
    case ClaimStatus.sentForPayment:
    case ClaimStatus.queued:
      return {
        label: t("dhi.claims.status.disbursed"),
        className: covered
      };
    case ClaimStatus.rejected:
    case ClaimStatus.paymentDeclined:
      return {
        label: t("dhi.claims.status.flagged"),
        className: rejected
      };
    default:
      return { label: status, className: neutral };
  }
}
const FHIR_SECTIONS = [
  { key: DhiFhirBundleSection.patient, labelKey: "dhi.claims.section.patient" },
  {
    key: DhiFhirBundleSection.encounter,
    labelKey: "dhi.claims.section.encounter"
  },
  {
    key: DhiFhirBundleSection.coverage,
    labelKey: "dhi.claims.section.coverage"
  },
  {
    key: DhiFhirBundleSection.medicationRequest,
    labelKey: "dhi.claims.section.medicationRequest"
  },
  {
    key: DhiFhirBundleSection.medicationDispense,
    labelKey: "dhi.claims.section.medicationDispense"
  },
  { key: DhiFhirBundleSection.claim, labelKey: "dhi.claims.section.claim" }
];
function FhirBundlePreview({
  claimId,
  isPending,
  isError,
  data
}) {
  const t = useT();
  const [openSections, setOpenSections] = reactExports.useState(/* @__PURE__ */ new Set());
  function toggle(section) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": "dhi.claims.fhir_preview",
      className: "border-dhi flex h-full flex-col gap-3 rounded-xl border p-4",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "text-dhi-primary h-4 w-4", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h3",
            {
              "data-ocid": "dhi.claims.fhir_preview.title",
              className: "text-dhi-primary text-sm font-semibold",
              children: t("dhi.claims.fhirPreview")
            }
          )
        ] }),
        !claimId && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.fhir_preview.empty_state",
            className: "border-dhi flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "text-dhi-secondary h-6 w-6", "aria-hidden": true }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-sm", children: t("dhi.claims.selectClaim") })
            ]
          }
        ),
        claimId && isPending && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.fhir_preview.loading_state",
            className: "flex min-h-[160px] items-center justify-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                LoaderCircle,
                {
                  className: "text-dhi-secondary h-5 w-5 animate-spin",
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary text-sm", children: [
                t("dhi.claims.fhirPreview"),
                "…"
              ] })
            ]
          }
        ),
        claimId && isError && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.fhir_preview.error_state",
            className: "bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border p-4 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "text-dhi-status-rejected h-6 w-6", "aria-hidden": true }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-rejected text-sm font-medium", children: t("dhi.claims.invalid") })
            ]
          }
        ),
        claimId && !isPending && !isError && data && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
          FHIR_SECTIONS.map((section) => {
            const entry = data.sections.find((s) => s.section === section.key);
            const isOpen = openSections.has(section.key);
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": `dhi.claims.fhir_preview.section.${section.key}`,
                className: "border-dhi overflow-hidden rounded-lg border",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      "data-ocid": `dhi.claims.fhir_preview.toggle.${section.key}`,
                      onClick: () => toggle(section.key),
                      "aria-expanded": isOpen,
                      className: "bg-dhi-muted/30 hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] text-dhi-primary flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-2", children: [
                        isOpen ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "h-3.5 w-3.5", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-3.5 w-3.5", "aria-hidden": true }),
                        t(section.labelKey)
                      ] })
                    }
                  ),
                  isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "pre",
                    {
                      "data-ocid": `dhi.claims.fhir_preview.json.${section.key}`,
                      className: "bg-dhi-background/50 text-dhi-primary dhi-fade max-h-64 overflow-auto p-3 font-mono text-xs leading-relaxed",
                      children: prettyJson((entry == null ? void 0 : entry.json) ?? "{}")
                    }
                  )
                ]
              },
              section.key
            );
          }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": "dhi.claims.fhir_preview.section.full",
              className: "border-dhi overflow-hidden rounded-lg border",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    "data-ocid": "dhi.claims.fhir_preview.toggle.full",
                    onClick: () => toggle("__full__"),
                    "aria-expanded": openSections.has("__full__"),
                    className: "bg-dhi-muted/30 hover:bg-dhi-muted/50 focus-visible:ring-[oklch(var(--nav-dhi))] text-dhi-primary flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-2", children: [
                      openSections.has("__full__") ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "h-3.5 w-3.5", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-3.5 w-3.5", "aria-hidden": true }),
                      t("dhi.claims.fullBundle")
                    ] })
                  }
                ),
                openSections.has("__full__") && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "pre",
                  {
                    "data-ocid": "dhi.claims.fhir_preview.json.full",
                    className: "bg-dhi-background/50 text-dhi-primary dhi-fade max-h-80 overflow-auto p-3 font-mono text-xs leading-relaxed",
                    children: prettyJson(data.fullBundleJson)
                  }
                )
              ]
            }
          )
        ] })
      ]
    }
  );
}
function ValidationEngine({
  claimId,
  isPending,
  isError,
  data
}) {
  const t = useT();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": "dhi.claims.validation",
      className: "border-dhi flex h-full flex-col gap-3 rounded-xl border p-4",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "text-dhi-primary h-4 w-4", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h3",
            {
              "data-ocid": "dhi.claims.validation.title",
              className: "text-dhi-primary text-sm font-semibold",
              children: t("dhi.claims.validation")
            }
          )
        ] }),
        !claimId && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.validation.empty_state",
            className: "border-dhi flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "text-dhi-secondary h-6 w-6", "aria-hidden": true }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-sm", children: t("dhi.claims.selectClaim") })
            ]
          }
        ),
        claimId && isPending && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.validation.loading_state",
            className: "flex min-h-[160px] items-center justify-center gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                LoaderCircle,
                {
                  className: "text-dhi-secondary h-5 w-5 animate-spin",
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary text-sm", children: [
                t("dhi.claims.validation"),
                "…"
              ] })
            ]
          }
        ),
        claimId && isError && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            "data-ocid": "dhi.claims.validation.error_state",
            className: "bg-dhi-status-rejected/10 border-dhi-status-rejected flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg border p-4 text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "text-dhi-status-rejected h-6 w-6", "aria-hidden": true }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-rejected text-sm font-medium", children: t("dhi.claims.invalid") })
            ]
          }
        ),
        claimId && !isPending && !isError && data && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
          data.valid ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": "dhi.claims.validation.valid_badge",
              className: "bg-dhi-status-covered/15 text-dhi-status-covered flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4", "aria-hidden": true }),
                t("dhi.claims.valid")
              ]
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": "dhi.claims.validation.invalid_badge",
              className: "bg-dhi-status-rejected/15 text-dhi-status-rejected flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-4 w-4", "aria-hidden": true }),
                t("dhi.claims.invalid")
              ]
            }
          ),
          data.issues.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "ul",
            {
              "data-ocid": "dhi.claims.validation.issues",
              className: "flex flex-col gap-2",
              children: data.issues.map((issue, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "li",
                {
                  "data-ocid": `dhi.claims.validation.issue.${idx + 1}`,
                  className: cn(
                    "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
                    issue.severity === "error" ? "bg-dhi-status-rejected/10 border-dhi-status-rejected text-dhi-status-rejected" : "bg-dhi-status-pending/10 border-dhi-status-pending text-dhi-status-pending"
                  ),
                  children: [
                    issue.severity === "error" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                      CircleX,
                      {
                        className: "mt-0.5 h-3.5 w-3.5 shrink-0",
                        "aria-hidden": true
                      }
                    ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TriangleAlert,
                      {
                        className: "mt-0.5 h-3.5 w-3.5 shrink-0",
                        "aria-hidden": true
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono font-semibold", children: issue.field }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary mt-0.5", children: issue.message })
                    ] })
                  ]
                },
                `${issue.field}-${idx}`
              ))
            }
          )
        ] })
      ]
    }
  );
}
function formatTimestamp$1(nanos) {
  try {
    const ms = Number(nanos) / 1e6;
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
  } catch {
    return String(nanos);
  }
}
function formatKes$2(value) {
  try {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString("en-KE", { maximumFractionDigits: 0 });
  } catch {
    return String(value);
  }
}
function prettyJson(raw) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
const ROUTE_OPTIONS = [
  "PO",
  "IV",
  "IM",
  "SC",
  "TOP",
  "INH",
  "PR",
  "SL"
];
const DEBOUNCE_MS = 350;
function formatKes$1(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return "KES 0";
  return `KES ${n.toLocaleString("en-KE")}`;
}
function emptyLine() {
  return {
    drugName: "",
    shaCode: "",
    dosage: "",
    frequency: "",
    duration: "",
    route: "PO",
    shaMruPrice: 0n,
    facilityPrice: 0n,
    requiresPreAuth: false
  };
}
function DhiDoctorPanel() {
  var _a;
  const t = useT();
  const { user } = useAuth();
  const patientId = (user == null ? void 0 : user.patientId) ?? 0n;
  const clinicianId = (user == null ? void 0 : user.principal) ?? "";
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [debouncedQuery, setDebouncedQuery] = reactExports.useState("");
  const [diagnosis, setDiagnosis] = reactExports.useState(null);
  const [dropdownOpen, setDropdownOpen] = reactExports.useState(false);
  const blurTimer = reactExports.useRef(null);
  const [lines, setLines] = reactExports.useState([emptyLine()]);
  const [tariff, setTariff] = reactExports.useState(null);
  const calculate = useCalculateDhiTariff();
  const [justifications, setJustifications] = reactExports.useState(
    {}
  );
  const requestPreAuth = useRequestDhiPreAuth();
  const search = useSearchDhiIcd11(debouncedQuery);
  reactExports.useEffect(() => {
    const handle = setTimeout(
      () => setDebouncedQuery(searchQuery),
      DEBOUNCE_MS
    );
    return () => clearTimeout(handle);
  }, [searchQuery]);
  reactExports.useEffect(() => {
    const hasContent = lines.some(
      (l) => l.drugName.trim() !== "" || l.shaCode.trim() !== ""
    );
    if (!hasContent) {
      setTariff(null);
      return;
    }
    calculate.mutate(lines, {
      onSuccess: (result) => setTariff(result),
      onError: () => setTariff(null)
    });
  }, [lines]);
  reactExports.useEffect(() => {
    if (!tariff || tariff.lines.length === 0) return;
    setLines(
      (prev) => prev.map((line, i) => {
        const computed = tariff.lines[i];
        if (!computed) return line;
        return {
          ...line,
          shaMruPrice: computed.shaMruPrice,
          facilityPrice: computed.facilityPrice,
          requiresPreAuth: computed.requiresPreAuth
        };
      })
    );
  }, [tariff]);
  const runningTotal = reactExports.useMemo(() => {
    if (!tariff) return 0n;
    return tariff.runningTotalKes;
  }, [tariff]);
  function handleSearchFocus() {
    if (blurTimer.current) {
      clearTimeout(blurTimer.current);
      blurTimer.current = null;
    }
    setDropdownOpen(true);
  }
  function handleSearchBlur() {
    blurTimer.current = setTimeout(() => setDropdownOpen(false), 150);
  }
  function selectDiagnosis(result) {
    setDiagnosis(result);
    setSearchQuery(`${result.code} — ${result.description}`);
    setDropdownOpen(false);
  }
  function clearDiagnosis() {
    setDiagnosis(null);
    setSearchQuery("");
  }
  function updateLine(index, patch) {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }
  function addLine() {
    setLines((prev) => [...prev, emptyLine()]);
  }
  function removeLine(index) {
    setLines((prev) => {
      if (prev.length === 1) return [emptyLine()];
      return prev.filter((_, i) => i !== index);
    });
    setJustifications((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        const n = Number(k);
        if (n < index) next[n] = v;
        else if (n > index) next[n - 1] = v;
      }
      return next;
    });
  }
  function handlePreAuth(index, line) {
    var _a2;
    if (!line.shaCode.trim()) {
      ue.error(t("dhi.doctor.preAuthMissingCode"));
      return;
    }
    const justification = (_a2 = justifications[index]) == null ? void 0 : _a2.trim();
    if (!justification) {
      ue.error(t("dhi.doctor.preAuthMissingJustification"));
      return;
    }
    const request = {
      patientId,
      clinicianId,
      procedureCode: line.shaCode,
      clinicalJustification: justification,
      estimatedCostKes: line.facilityPrice
    };
    requestPreAuth.mutate(request, {
      onSuccess: () => {
        ue.success(t("dhi.doctor.preAuthSuccess"));
        setJustifications((prev) => {
          const next = { ...prev };
          delete next[index];
          return next;
        });
      },
      onError: (err) => {
        ue.error(err instanceof Error ? err.message : String(err));
      }
    });
  }
  const showDropdown = dropdownOpen && debouncedQuery.trim().length > 0 && !diagnosis;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.panel.doctor",
      className: "bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:col-span-12", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h2",
            {
              "data-ocid": "dhi.panel.doctor.title",
              className: "text-dhi-primary text-lg font-semibold",
              style: { fontFamily: "var(--dhi-font-display)" },
              children: t("dhi.doctor.title")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary mt-1 text-sm", children: t("dhi.doctor.subtitle") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:col-span-12", "data-ocid": "dhi.doctor.diagnosis.section", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h3",
            {
              className: "text-dhi-primary mb-2 text-sm font-semibold uppercase tracking-wide",
              style: { fontFamily: "var(--dhi-font-display)" },
              children: t("dhi.doctor.diagnosis")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dhi-surface border-dhi rounded-xl border p-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "label",
              {
                htmlFor: "dhi-doctor-icd-search",
                className: "text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide",
                children: t("dhi.doctor.icdSearch")
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Stethoscope,
                {
                  className: "text-dhi-secondary pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2",
                  "aria-hidden": true
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  id: "dhi-doctor-icd-search",
                  type: "text",
                  value: searchQuery,
                  onChange: (e) => {
                    setSearchQuery(e.target.value);
                    if (diagnosis) setDiagnosis(null);
                  },
                  onFocus: handleSearchFocus,
                  onBlur: handleSearchBlur,
                  placeholder: t("dhi.doctor.icdPlaceholder"),
                  "data-ocid": "dhi.doctor.icd.search_input",
                  className: "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border py-2 pr-9 pl-9 text-sm focus-visible:ring-2 focus-visible:outline-none"
                }
              ),
              diagnosis && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: clearDiagnosis,
                  "aria-label": t("dhi.doctor.clearDiagnosis"),
                  "data-ocid": "dhi.doctor.icd.clear_button",
                  className: "text-dhi-secondary hover:text-dhi-primary absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 transition-smooth focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-2 focus-visible:outline-none",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4", "aria-hidden": true })
                }
              )
            ] }),
            showDropdown && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "dhi.doctor.icd.dropdown",
                tabIndex: 0,
                className: "border-dhi bg-dhi-card absolute z-20 mt-1 max-h-72 w-full max-w-md overflow-auto rounded-lg border shadow-lg",
                role: "listbox",
                children: [
                  search.isPending && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      "data-ocid": "dhi.doctor.icd.loading_state",
                      className: "text-dhi-secondary flex items-center gap-2 px-3 py-2 text-sm",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }),
                        t("dhi.doctor.searching")
                      ]
                    }
                  ),
                  !search.isPending && search.isError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      "data-ocid": "dhi.doctor.icd.error_state",
                      className: "text-dhi-status-rejected px-3 py-2 text-sm",
                      role: "alert",
                      children: t("dhi.doctor.searchError")
                    }
                  ),
                  !search.isPending && !search.isError && (((_a = search.data) == null ? void 0 : _a.length) ?? 0) === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      "data-ocid": "dhi.doctor.icd.empty_state",
                      className: "text-dhi-secondary px-3 py-2 text-sm",
                      children: t("dhi.doctor.noResults")
                    }
                  ),
                  !search.isPending && !search.isError && (search.data ?? []).map((result, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => selectDiagnosis(result),
                      "data-ocid": `dhi.doctor.icd.item.${i}`,
                      role: "option",
                      "aria-selected": false,
                      className: "border-dhi hover:bg-dhi-surface flex w-full items-start gap-2 border-b px-3 py-2 text-left text-sm last:border-b-0 transition-smooth focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-2 focus-visible:outline-none",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-status-preauth shrink-0 font-mono text-xs font-semibold", children: result.code }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary min-w-0", children: result.description })
                      ]
                    },
                    `${result.code}-${i}`
                  ))
                ]
              }
            ),
            diagnosis && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "dhi.doctor.diagnosis.selected",
                className: "bg-dhi-status-covered/10 border-dhi mt-3 flex items-center gap-2 rounded-lg border p-3",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    CircleCheck,
                    {
                      className: "text-dhi-status-covered size-4 shrink-0",
                      "aria-hidden": true
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-status-preauth font-mono text-xs font-semibold", children: diagnosis.code }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary text-sm", children: diagnosis.description })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "lg:col-span-12",
            "data-ocid": "dhi.doctor.prescription.section",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "h3",
                  {
                    className: "text-dhi-primary text-sm font-semibold uppercase tracking-wide",
                    style: { fontFamily: "var(--dhi-font-display)" },
                    children: t("dhi.doctor.prescription")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: addLine,
                    "data-ocid": "dhi.doctor.prescription.add_button",
                    className: "border-dhi text-dhi-primary hover:bg-dhi-surface focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "size-4", "aria-hidden": true }),
                      t("dhi.doctor.addLine")
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col gap-3", children: lines.map((line, i) => {
                var _a2;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  PrescriptionLineRow,
                  {
                    line,
                    index: i,
                    tariffLine: (tariff == null ? void 0 : tariff.lines[i]) ?? null,
                    justification: justifications[i] ?? "",
                    onJustificationChange: (v) => setJustifications((prev) => ({ ...prev, [i]: v })),
                    onChange: (patch) => updateLine(i, patch),
                    onRemove: () => removeLine(i),
                    onPreAuth: () => handlePreAuth(i, line),
                    preAuthPending: requestPreAuth.isPending && ((_a2 = requestPreAuth.variables) == null ? void 0 : _a2.procedureCode) === line.shaCode
                  },
                  `${line.shaCode}-${i}`
                );
              }) })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:col-span-12", "data-ocid": "dhi.doctor.tariff.section", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h3",
            {
              className: "text-dhi-primary mb-2 text-sm font-semibold uppercase tracking-wide",
              style: { fontFamily: "var(--dhi-font-display)" },
              children: t("dhi.doctor.tariff")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dhi-surface border-dhi rounded-xl border p-4", children: [
            calculate.isPending && !tariff && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                "data-ocid": "dhi.doctor.tariff.loading_state",
                className: "text-dhi-secondary flex items-center gap-2 text-sm",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }),
                  t("dhi.doctor.calculating")
                ]
              }
            ),
            tariff && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: t("dhi.doctor.runningTotal") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    "data-ocid": "dhi.doctor.tariff.total",
                    className: "text-dhi-primary text-2xl font-semibold tabular-nums",
                    style: { fontFamily: "var(--dhi-font-display)" },
                    children: formatKes$1(runningTotal)
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-3 text-xs", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    "data-ocid": "dhi.doctor.tariff.legend.covered",
                    className: "bg-dhi-status-covered/10 text-dhi-status-covered inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3", "aria-hidden": true }),
                      t("dhi.doctor.covered")
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    "data-ocid": "dhi.doctor.tariff.legend.pending",
                    className: "bg-dhi-status-pending/10 text-dhi-status-pending inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "size-3", "aria-hidden": true }),
                      t("dhi.doctor.pending")
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    "data-ocid": "dhi.doctor.tariff.legend.preauth",
                    className: "bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { className: "size-3", "aria-hidden": true }),
                      t("dhi.doctor.preAuth")
                    ]
                  }
                )
              ] })
            ] }),
            !tariff && !calculate.isPending && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "p",
              {
                "data-ocid": "dhi.doctor.tariff.empty_state",
                className: "text-dhi-secondary text-sm",
                children: t("dhi.doctor.tariffEmpty")
              }
            )
          ] })
        ] })
      ]
    }
  );
}
function PrescriptionLineRow({
  line,
  index,
  tariffLine,
  justification,
  onJustificationChange,
  onChange,
  onRemove,
  onPreAuth,
  preAuthPending
}) {
  const t = useT();
  const requiresPreAuth = (tariffLine == null ? void 0 : tariffLine.requiresPreAuth) ?? line.requiresPreAuth;
  const shaMru = (tariffLine == null ? void 0 : tariffLine.shaMruPrice) ?? line.shaMruPrice;
  const facilityPrice = (tariffLine == null ? void 0 : tariffLine.facilityPrice) ?? line.facilityPrice;
  const inputClass = "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none";
  const labelClass = "text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": `dhi.doctor.prescription.row.${index}`,
      className: cn(
        "bg-dhi-surface border-dhi rounded-xl border p-4",
        requiresPreAuth && "border-dhi-status-preauth"
      ),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-12", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-drug-${index}`, className: labelClass, children: t("dhi.doctor.drugName") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: `dhi-doctor-drug-${index}`,
                type: "text",
                value: line.drugName,
                onChange: (e) => onChange({ drugName: e.target.value }),
                placeholder: t("dhi.doctor.drugNamePlaceholder"),
                "data-ocid": `dhi.doctor.prescription.drug_input.${index}`,
                className: inputClass
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-sha-${index}`, className: labelClass, children: t("dhi.doctor.shaCode") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: `dhi-doctor-sha-${index}`,
                type: "text",
                value: line.shaCode,
                onChange: (e) => onChange({ shaCode: e.target.value }),
                placeholder: "SHA-XXXX",
                "data-ocid": `dhi.doctor.prescription.sha_input.${index}`,
                className: cn(inputClass, "font-mono")
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-dose-${index}`, className: labelClass, children: t("dhi.doctor.dosage") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: `dhi-doctor-dose-${index}`,
                type: "text",
                value: line.dosage,
                onChange: (e) => onChange({ dosage: e.target.value }),
                placeholder: "500 mg",
                "data-ocid": `dhi.doctor.prescription.dosage_input.${index}`,
                className: inputClass
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-freq-${index}`, className: labelClass, children: t("dhi.doctor.frequency") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: `dhi-doctor-freq-${index}`,
                type: "text",
                value: line.frequency,
                onChange: (e) => onChange({ frequency: e.target.value }),
                placeholder: "BD",
                "data-ocid": `dhi.doctor.prescription.frequency_input.${index}`,
                className: inputClass
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-dur-${index}`, className: labelClass, children: t("dhi.doctor.duration") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: `dhi-doctor-dur-${index}`,
                type: "text",
                value: line.duration,
                onChange: (e) => onChange({ duration: e.target.value }),
                placeholder: "5d",
                "data-ocid": `dhi.doctor.prescription.duration_input.${index}`,
                className: inputClass
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: `dhi-doctor-route-${index}`, className: labelClass, children: t("dhi.doctor.route") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                id: `dhi-doctor-route-${index}`,
                value: line.route,
                onChange: (e) => onChange({ route: e.target.value }),
                "data-ocid": `dhi.doctor.prescription.route_select.${index}`,
                className: inputClass,
                children: ROUTE_OPTIONS.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: r, children: r }, r))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-dhi mt-3 grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-12", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "bg-dhi-card border-dhi rounded-lg border p-2 sm:col-span-3",
              "data-ocid": `dhi.doctor.prescription.shaMru.${index}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: t("dhi.doctor.shaMru") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-covered text-sm font-semibold tabular-nums", children: formatKes$1(shaMru) })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "bg-dhi-card border-dhi rounded-lg border p-2 sm:col-span-3",
              "data-ocid": `dhi.doctor.prescription.facilityPrice.${index}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: t("dhi.doctor.facilityPrice") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-primary text-sm font-semibold tabular-nums", children: formatKes$1(facilityPrice) })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "sm:col-span-6", children: requiresPreAuth ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": `dhi.doctor.prescription.preauth.${index}`,
              className: "flex flex-col gap-2",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { className: "size-3", "aria-hidden": true }),
                  t("dhi.doctor.preAuthRequired")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "textarea",
                  {
                    value: justification,
                    onChange: (e) => onJustificationChange(e.target.value),
                    placeholder: t("dhi.doctor.justificationPlaceholder"),
                    "data-ocid": `dhi.doctor.prescription.justification_input.${index}`,
                    "aria-label": t("dhi.doctor.clinicalJustification"),
                    rows: 2,
                    className: "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: onPreAuth,
                      disabled: preAuthPending,
                      "data-ocid": `dhi.doctor.prescription.preauth_button.${index}`,
                      className: "bg-dhi-status-preauth text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                      children: [
                        preAuthPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { className: "size-4", "aria-hidden": true }),
                        t("dhi.doctor.requestPreAuth")
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: onRemove,
                      "data-ocid": `dhi.doctor.prescription.remove_button.${index}`,
                      "aria-label": t("dhi.doctor.removeLine"),
                      className: "border-dhi text-dhi-status-rejected hover:bg-dhi-status-rejected/10 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4", "aria-hidden": true })
                    }
                  )
                ] })
              ]
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                "data-ocid": `dhi.doctor.prescription.status.${index}`,
                className: cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                  facilityPrice > 0n ? "bg-dhi-status-covered/10 text-dhi-status-covered" : "bg-dhi-status-pending/10 text-dhi-status-pending"
                ),
                children: [
                  facilityPrice > 0n ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "size-3", "aria-hidden": true }),
                  facilityPrice > 0n ? t("dhi.doctor.covered") : t("dhi.doctor.pending")
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: onRemove,
                "data-ocid": `dhi.doctor.prescription.remove_button.${index}`,
                "aria-label": t("dhi.doctor.removeLine"),
                className: "border-dhi text-dhi-status-rejected hover:bg-dhi-status-rejected/10 focus-visible:ring-[oklch(var(--nav-dhi))] inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "size-4", "aria-hidden": true })
              }
            )
          ] }) })
        ] })
      ]
    }
  );
}
const AUTH_METHODS = [
  {
    method: DhiAuthMethod.biometric,
    icon: Fingerprint,
    labelKey: "dhi.pharmacy.biometric",
    marker: "dhi.pharmacy.auth.card.biometric"
  },
  {
    method: DhiAuthMethod.mpesaOtp,
    icon: Smartphone,
    labelKey: "dhi.pharmacy.mpesaOtp",
    marker: "dhi.pharmacy.auth.card.mpesaOtp"
  },
  {
    method: DhiAuthMethod.guardian,
    icon: Users,
    labelKey: "dhi.pharmacy.guardian",
    marker: "dhi.pharmacy.auth.card.guardian"
  },
  {
    method: DhiAuthMethod.payerOverride,
    icon: ShieldCheck,
    labelKey: "dhi.pharmacy.payerOverride",
    marker: "dhi.pharmacy.auth.card.payerOverride"
  }
];
function formatKes(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return "KES 0";
  return `KES ${n.toLocaleString("en-KE")}`;
}
function formatTimestamp(nanos) {
  const ms = Number(nanos) / 1e6;
  if (Number.isNaN(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleString();
}
function DhiPharmacyPanel() {
  const t = useT();
  const [qrCode, setQrCode] = reactExports.useState("");
  const [crId, setCrId] = reactExports.useState("");
  const [verification, setVerification] = reactExports.useState(null);
  const [dispensedQtys, setDispensedQtys] = reactExports.useState([]);
  const [authOpen, setAuthOpen] = reactExports.useState(false);
  const [pendingMethod, setPendingMethod] = reactExports.useState(
    null
  );
  const [receipt, setReceipt] = reactExports.useState(null);
  const lookup = useLookupDhiMedicationRequest();
  const verify = useVerifyDhiDispense();
  const generate = useGenerateDhiReceipt();
  reactExports.useEffect(() => {
    if (verification) {
      setDispensedQtys(verification.lines.map((l) => l.dispensedQty));
    }
  }, [verification]);
  const previewTotals = reactExports.useMemo(() => {
    if (!verification || verification.lines.length === 0) {
      return { netSha: 0n, copay: 0n };
    }
    let netSha = 0n;
    let copay = 0n;
    verification.lines.forEach((line, i) => {
      const dispensed = dispensedQtys[i] ?? line.dispensedQty;
      const ratio = line.prescribedQty === 0n ? 1 : Number(dispensed) / Number(line.prescribedQty);
      const lineCoverage = BigInt(
        Math.round(Number(line.shaCoverageKes) * ratio)
      );
      const lineCopay = BigInt(
        Math.round(Number(line.patientCopayKes) * ratio)
      );
      netSha += lineCoverage;
      copay += lineCopay;
    });
    return { netSha, copay };
  }, [verification, dispensedQtys]);
  function handleLookupSubmit(e) {
    e.preventDefault();
    if (!qrCode.trim() && !crId.trim()) {
      ue.error(t("dhi.pharmacy.noPrescription"));
      return;
    }
    lookup.mutate(
      {
        qrCode: qrCode.trim() || void 0,
        crId: crId.trim() || void 0
      },
      {
        onSuccess: (v) => {
          setVerification(v);
          setReceipt(null);
          ue.success(t("dhi.pharmacy.lookup"));
        },
        onError: (err) => {
          ue.error(err instanceof Error ? err.message : String(err));
          setVerification(null);
        }
      }
    );
  }
  function handleDispensedQtyChange(index, raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 0) return;
    setDispensedQtys((prev) => {
      const next = [...prev];
      next[index] = BigInt(parsed);
      return next;
    });
  }
  function openAuthModal() {
    if (!verification) return;
    setAuthOpen(true);
  }
  function handleAuthMethod(method) {
    if (!verification) return;
    setPendingMethod(method);
    verify.mutate(
      { method, verification },
      {
        onSuccess: (authResult) => {
          if (!authResult.verified) {
            ue.error(t("dhi.pharmacy.verificationFailed"));
            setPendingMethod(null);
            return;
          }
          generate.mutate(
            { verification, authResult },
            {
              onSuccess: (digitalReceipt) => {
                setReceipt(digitalReceipt);
                setAuthOpen(false);
                setPendingMethod(null);
                ue.success(t("dhi.pharmacy.receipt"));
              },
              onError: (err) => {
                ue.error(err instanceof Error ? err.message : String(err));
                setPendingMethod(null);
              }
            }
          );
        },
        onError: (err) => {
          ue.error(err instanceof Error ? err.message : String(err));
          setPendingMethod(null);
        }
      }
    );
  }
  function handleDone() {
    setReceipt(null);
    setVerification(null);
    setQrCode("");
    setCrId("");
    setDispensedQtys([]);
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.panel.pharmacist",
      className: "bg-dhi-card border-dhi shadow-dhi grid grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "h2",
          {
            "data-ocid": "dhi.panel.pharmacist.title",
            className: "text-dhi-primary text-lg font-semibold",
            style: { fontFamily: "var(--dhi-font-display)" },
            children: t("dhi.pharmacy.title")
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-12", "data-ocid": "dhi.pharmacy.lookup.section", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "form",
          {
            onSubmit: handleLookupSubmit,
            className: "bg-dhi-surface border-dhi grid grid-cols-1 gap-4 rounded-xl border p-4 sm:grid-cols-12",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "label",
                  {
                    htmlFor: "dhi-pharmacy-qr",
                    className: "text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide",
                    children: t("dhi.pharmacy.qrScan")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    QrCode,
                    {
                      className: "text-dhi-secondary pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2",
                      "aria-hidden": true
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "dhi-pharmacy-qr",
                      type: "text",
                      value: qrCode,
                      onChange: (e) => setQrCode(e.target.value),
                      placeholder: "SHR-QR-XXXX",
                      "data-ocid": "dhi.pharmacy.qr.input",
                      className: "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border py-2 pr-3 pl-9 text-sm focus-visible:ring-2 focus-visible:outline-none"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "label",
                  {
                    htmlFor: "dhi-pharmacy-crid",
                    className: "text-dhi-secondary mb-1 block text-xs font-semibold uppercase tracking-wide",
                    children: t("dhi.pharmacy.crIdEntry")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    id: "dhi-pharmacy-crid",
                    type: "text",
                    value: crId,
                    onChange: (e) => setCrId(e.target.value),
                    placeholder: t("dhi.pharmacy.crIdPlaceholder"),
                    "data-ocid": "dhi.pharmacy.crId.input",
                    className: "border-dhi text-dhi-primary placeholder:text-dhi-secondary/60 focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-full rounded-lg border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-end sm:col-span-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "submit",
                  disabled: lookup.isPending,
                  "data-ocid": "dhi.pharmacy.lookup.button",
                  className: "bg-dhi-status-covered text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  children: [
                    lookup.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "size-4", "aria-hidden": true }),
                    t("dhi.pharmacy.lookupButton")
                  ]
                }
              ) }),
              lookup.isError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "p",
                {
                  role: "alert",
                  "data-ocid": "dhi.pharmacy.lookup.error",
                  className: "text-dhi-status-rejected sm:col-span-12 text-sm",
                  children: lookup.error instanceof Error ? lookup.error.message : t("dhi.pharmacy.noPrescription")
                }
              )
            ]
          }
        ) }),
        verification && !receipt && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "lg:col-span-12",
            "data-ocid": "dhi.pharmacy.dispense.section",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h3",
                {
                  className: "text-dhi-primary mb-3 text-sm font-semibold uppercase tracking-wide",
                  style: { fontFamily: "var(--dhi-font-display)" },
                  children: t("dhi.pharmacy.dispenseTable")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-dhi-surface border-dhi overflow-x-auto rounded-xl border", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full min-w-[860px] border-collapse text-sm", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "text-dhi-secondary border-dhi border-b text-left text-xs uppercase tracking-wide", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 font-semibold", children: t("dhi.pharmacy.itemDescription") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.prescribedQty") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.dispensedQty") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.unitPrice") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.shaCoverage") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.patientCopay") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "px-3 py-2 text-right font-semibold", children: t("dhi.pharmacy.action") })
                ] }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: verification.lines.map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                  DispenseRow,
                  {
                    line,
                    index: i,
                    dispensedQty: dispensedQtys[i] ?? line.dispensedQty,
                    onQtyChange: handleDispensedQtyChange
                  },
                  `${line.itemDescription}-${i}`
                )) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("tfoot", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "text-dhi-primary border-dhi border-t bg-dhi-card font-semibold", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-3", colSpan: 4, children: t("dhi.pharmacy.netShaClaim") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "td",
                    {
                      className: "bg-dhi-status-covered/10 px-3 py-3 text-right text-dhi-status-covered",
                      "data-ocid": "dhi.pharmacy.totals.netSha",
                      children: formatKes(previewTotals.netSha)
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "td",
                    {
                      className: "bg-dhi-status-pending/10 px-3 py-3 text-right text-dhi-status-pending",
                      "data-ocid": "dhi.pharmacy.totals.copay",
                      children: formatKes(previewTotals.copay)
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-3 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-secondary text-xs", children: t("dhi.pharmacy.outOfPocket") }) })
                ] }) })
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: openAuthModal,
                  "data-ocid": "dhi.pharmacy.authenticate.button",
                  className: "bg-dhi-status-preauth text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-4", "aria-hidden": true }),
                    t("dhi.pharmacy.authenticate")
                  ]
                }
              ) })
            ]
          }
        ),
        !verification && !receipt && !lookup.isPending && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-12", "data-ocid": "dhi.pharmacy.empty_state", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dhi-surface border-dhi text-dhi-secondary flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl border p-6 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(QrCode, { className: "text-dhi-secondary/60 size-8", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("dhi.pharmacy.noPrescription") })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Dialog, { open: authOpen, onOpenChange: setAuthOpen, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          DialogContent,
          {
            className: "bg-dhi-card border-dhi text-dhi-primary sm:max-w-2xl",
            "data-ocid": "dhi.pharmacy.auth.modal",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogHeader, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  DialogTitle,
                  {
                    className: "text-dhi-primary",
                    style: { fontFamily: "var(--dhi-font-display)" },
                    children: t("dhi.pharmacy.authenticate")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(DialogDescription, { className: "text-dhi-secondary", children: t("dhi.pharmacy.verifying") })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: AUTH_METHODS.map(({ method, icon: Icon, labelKey, marker }) => {
                const active = pendingMethod === method;
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleAuthMethod(method),
                    disabled: verify.isPending || generate.isPending,
                    "data-ocid": marker,
                    "aria-pressed": active,
                    className: cn(
                      "border-dhi bg-dhi-surface focus-visible:ring-[oklch(var(--nav-dhi))] hover:border-dhi-status-preauth flex min-h-[88px] items-center gap-3 rounded-xl border p-4 text-left transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                      active && "border-dhi-status-preauth"
                    ),
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bg-dhi-status-preauth/10 text-dhi-status-preauth inline-flex size-10 shrink-0 items-center justify-center rounded-lg", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "size-5", "aria-hidden": true }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex flex-col gap-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary text-sm font-semibold", children: t(labelKey) }),
                        active && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary inline-flex items-center gap-1 text-xs", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "size-3 animate-spin", "aria-hidden": true }),
                          t("dhi.pharmacy.verifying")
                        ] })
                      ] })
                    ]
                  },
                  method
                );
              }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(DialogFooter, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setAuthOpen(false),
                  disabled: verify.isPending || generate.isPending,
                  "data-ocid": "dhi.pharmacy.auth.cancel",
                  className: "border-dhi text-dhi-primary focus-visible:ring-[oklch(var(--nav-dhi))] hover:bg-dhi-surface inline-flex min-h-[44px] items-center justify-center rounded-lg border px-4 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60",
                  children: t("dhi.pharmacy.verificationFailed") === "dhi.pharmacy.verificationFailed" ? "Cancel" : "Cancel"
                }
              ) })
            ]
          }
        ) }),
        receipt && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "lg:col-span-12",
            "data-ocid": "dhi.pharmacy.receipt.section",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-dhi-surface border-dhi rounded-xl border p-6", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "h3",
                    {
                      className: "text-dhi-primary text-base font-semibold",
                      style: { fontFamily: "var(--dhi-font-display)" },
                      children: t("dhi.pharmacy.receipt")
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "p",
                    {
                      className: "text-dhi-secondary mt-1 text-xs uppercase tracking-wide",
                      "data-ocid": "dhi.pharmacy.receipt.id",
                      children: [
                        t("dhi.pharmacy.receiptId"),
                        ": ",
                        receipt.receiptId
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "bg-dhi-status-covered/10 text-dhi-status-covered inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                    "data-ocid": "dhi.pharmacy.receipt.verified",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-4", "aria-hidden": true }),
                      t("dhi.pharmacy.verified")
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-dhi mt-4 border-t pt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-2", children: receipt.dispenseVerification.lines.map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "li",
                {
                  "data-ocid": `dhi.pharmacy.receipt.item.${i}`,
                  className: "text-dhi-primary flex items-center justify-between text-sm",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-0 truncate pr-2", children: line.itemDescription }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary shrink-0 text-xs", children: [
                      Number(line.dispensedQty),
                      " ×",
                      " ",
                      formatKes(line.unitPriceKes)
                    ] })
                  ]
                },
                `${line.itemDescription}-${i}`
              )) }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-dhi mt-4 grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "bg-dhi-status-covered/10 rounded-lg p-3",
                    "data-ocid": "dhi.pharmacy.receipt.shaCoverage",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: t("dhi.pharmacy.shaCoverage") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-covered text-lg font-semibold", children: formatKes(receipt.dispenseVerification.netShaClaimAmount) })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "bg-dhi-status-pending/10 rounded-lg p-3",
                    "data-ocid": "dhi.pharmacy.receipt.copay",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-xs uppercase tracking-wide", children: t("dhi.pharmacy.outOfPocket") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-status-pending text-lg font-semibold", children: formatKes(receipt.dispenseVerification.outOfPocketCopay) })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-dhi mt-4 border-t pt-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-sm", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-secondary", children: t("dhi.pharmacy.generatedAt") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary font-medium", children: formatTimestamp(receipt.generatedAt) })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex items-end justify-between gap-4", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-dhi h-8 w-48 border-b", "aria-hidden": true }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-secondary text-xs", children: t("dhi.pharmacy.signature") })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-dhi-secondary inline-flex items-center gap-1 text-xs", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Printer, { className: "size-3", "aria-hidden": true }),
                    receipt.authResult.method
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 flex justify-end gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: handleDone,
                  "data-ocid": "dhi.pharmacy.done.button",
                  className: "bg-dhi-status-covered text-white focus-visible:ring-[oklch(var(--nav-dhi))] hover:opacity-90 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold transition-smooth focus-visible:ring-2 focus-visible:outline-none",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-4", "aria-hidden": true }),
                    t("dhi.pharmacy.done")
                  ]
                }
              ) })
            ] })
          }
        ),
        verify.isError && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "sr-only", "data-ocid": "dhi.pharmacy.auth.error", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "sr-only", "aria-hidden": true }),
          t("dhi.pharmacy.verificationFailed")
        ] })
      ]
    }
  );
}
function DispenseRow({
  line,
  index,
  dispensedQty,
  onQtyChange
}) {
  const t = useT();
  const ratio = line.prescribedQty === 0n ? 1 : Number(dispensedQty) / Number(line.prescribedQty);
  const lineCoverage = BigInt(Math.round(Number(line.shaCoverageKes) * ratio));
  const lineCopay = BigInt(Math.round(Number(line.patientCopayKes) * ratio));
  const fullyCovered = lineCopay === 0n;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "tr",
    {
      className: "text-dhi-primary border-dhi border-b last:border-b-0",
      "data-ocid": `dhi.pharmacy.dispense.row.${index}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2 text-sm", children: line.itemDescription }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2 text-right text-sm tabular-nums", children: Number(line.prescribedQty) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "number",
            min: 0,
            max: Number(line.prescribedQty),
            value: Number(dispensedQty),
            onChange: (e) => onQtyChange(index, e.target.value),
            "aria-label": `${line.itemDescription} ${t("dhi.pharmacy.dispensedQty")}`,
            "data-ocid": `dhi.pharmacy.dispense.qty.${index}`,
            className: "border-dhi text-dhi-primary focus-visible:ring-[oklch(var(--nav-dhi))] min-h-[44px] w-20 rounded-lg border px-2 py-1 text-right text-sm tabular-nums focus-visible:ring-2 focus-visible:outline-none"
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2 text-right text-sm tabular-nums", children: formatKes(line.unitPriceKes) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "td",
          {
            className: cn(
              "px-3 py-2 text-right text-sm tabular-nums",
              "text-dhi-status-covered"
            ),
            children: formatKes(lineCoverage)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "td",
          {
            className: cn(
              "px-3 py-2 text-right text-sm tabular-nums",
              fullyCovered ? "text-dhi-status-covered" : "text-dhi-status-pending"
            ),
            children: formatKes(lineCopay)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "px-3 py-2 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "span",
          {
            className: cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
              fullyCovered ? "bg-dhi-status-covered/10 text-dhi-status-covered" : "bg-dhi-status-pending/10 text-dhi-status-pending"
            ),
            "data-ocid": `dhi.pharmacy.dispense.status.${index}`,
            children: [
              fullyCovered ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "size-3", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "size-3", "aria-hidden": true }),
              t("dhi.pharmacy.dispense")
            ]
          }
        ) })
      ]
    }
  );
}
const STORAGE_KEY = "dhi-selected-role";
const ALL_TABS = [
  {
    role: DhiRole.doctor,
    labelKey: "dhi.role.doctor",
    marker: "dhi.role.tab.doctor"
  },
  {
    role: DhiRole.pharmacist,
    labelKey: "dhi.role.pharmacist",
    marker: "dhi.role.tab.pharmacist"
  },
  {
    role: DhiRole.billingManager,
    labelKey: "dhi.role.billingManager",
    marker: "dhi.role.tab.billingManager"
  }
];
function resolveDefaultRole(user) {
  const stored = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
  if (stored && ALL_TABS.some((t) => t.role === stored)) return stored;
  const isAdmin = user.isMaster === true || user.role === UserRole.admin;
  if (isAdmin) return DhiRole.doctor;
  if (user.providerType === ProviderType.pharmacy) return DhiRole.pharmacist;
  if (user.providerType === ProviderType.doctor) return DhiRole.doctor;
  return DhiRole.billingManager;
}
function canSwitchAll(user) {
  return user.isMaster === true || user.role === UserRole.admin;
}
function DhiRoleTabs({
  selected,
  onSelect
}) {
  const t = useT();
  const { user } = useAuth();
  const isAdmin = canSwitchAll(user ?? {});
  const visibleTabs = isAdmin ? ALL_TABS : ALL_TABS.filter((tab) => tab.role === selected);
  reactExports.useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, selected);
    }
  }, [selected]);
  if (visibleTabs.length <= 1) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-ocid": "dhi.role.tabs",
      role: "tablist",
      "aria-label": "DHI dashboard role",
      className: "bg-dhi-card border-dhi shadow-dhi inline-flex gap-1 rounded-xl border p-1",
      children: visibleTabs.map((tab) => {
        const active = tab.role === selected;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": active,
            "data-ocid": tab.marker,
            onClick: () => onSelect(tab.role),
            className: cn(
              "min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-smooth",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-offset-2",
              active ? "bg-dhi-surface text-dhi-primary shadow-dhi" : "text-dhi-secondary hover:bg-dhi-surface hover:text-dhi-primary"
            ),
            children: t(tab.labelKey)
          },
          tab.role
        );
      })
    }
  );
}
function useInitialDhiRole() {
  const { user } = useAuth();
  const [role, setRole] = reactExports.useState(
    () => resolveDefaultRole(user ?? {})
  );
  return [role, setRole];
}
function DhiSystemStateHeader({
  role,
  patientId
}) {
  const t = useT();
  const { data, isLoading, isError } = useDhiSystemState(role, patientId);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "header",
    {
      "data-ocid": "dhi.header",
      className: "bg-dhi-card border-dhi shadow-dhi rounded-2xl border p-4 sm:p-5",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-4 lg:grid-cols-12", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          PatientContextCard,
          {
            state: data,
            isLoading,
            isError,
            t
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(FundCoverageBadges, { state: data, t }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ConnectivityIndicator, { state: data, t })
      ] })
    }
  );
}
function PatientContextCard({
  state,
  isLoading,
  isError,
  t
}) {
  const ctx = state == null ? void 0 : state.patientContext;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.header.patient_context",
      "aria-label": t("dhi.header.patientContext"),
      className: "bg-dhi-surface border-dhi rounded-xl border p-4 lg:col-span-6",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase", children: t("dhi.header.patientContext") }),
        isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 space-y-2", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-dhi-surface h-4 w-2/3 animate-pulse rounded" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-dhi-surface h-3 w-1/2 animate-pulse rounded" })
        ] }) : isError || !ctx ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-dhi-secondary mt-3 text-sm", children: [
          t("dhi.header.patientName"),
          " —"
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex flex-col gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h2",
            {
              "data-ocid": "dhi.header.patient_name",
              className: "text-dhi-primary text-lg font-semibold leading-tight",
              children: ctx.name
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: "grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.crId"),
                value: ctx.crId ?? ctx.afyaYanguId ?? "—",
                marker: "dhi.header.cr_id"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.nationalId"),
                value: ctx.nationalId ?? "—",
                marker: "dhi.header.national_id"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.age"),
                value: ctx.age != null ? String(ctx.age) : "—",
                marker: "dhi.header.age"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.gender"),
                value: ctx.gender ?? "—",
                marker: "dhi.header.gender"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.shaStatus"),
                value: ctx.shaRegistrationStatus,
                marker: "dhi.header.sha_status"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              DetailRow,
              {
                label: t("dhi.header.patientContext"),
                value: ctx.capitatedFacilityName ?? "—",
                marker: "dhi.header.facility"
              }
            )
          ] })
        ] })
      ]
    }
  );
}
function DetailRow({
  label,
  value,
  marker
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-0.5 min-w-0", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "text-dhi-secondary truncate text-[11px] font-medium tracking-wide uppercase", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "dd",
      {
        "data-ocid": marker,
        className: "text-dhi-primary truncate text-sm font-medium",
        title: value,
        children: value
      }
    )
  ] });
}
function FundCoverageBadges({
  state,
  t
}) {
  const cov = state == null ? void 0 : state.fundCoverage;
  const badges = [
    {
      label: t("dhi.header.phcfActive"),
      on: cov == null ? void 0 : cov.phcfActive,
      cls: "bg-dhi-status-covered",
      marker: "dhi.header.fund.phcf"
    },
    {
      label: t("dhi.header.shifCovered"),
      on: cov == null ? void 0 : cov.shifCovered,
      cls: "bg-dhi-status-covered",
      marker: "dhi.header.fund.shif"
    },
    {
      label: t("dhi.header.eccifPreAuthorized"),
      on: cov == null ? void 0 : cov.eccifPreAuthorized,
      cls: "bg-dhi-status-preauth",
      marker: "dhi.header.fund.eccif"
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.header.fund_coverage",
      "aria-label": t("dhi.header.fundCoverage"),
      className: "bg-dhi-surface border-dhi flex flex-col justify-center gap-2 rounded-xl border p-4 lg:col-span-3",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase", children: t("dhi.header.fundCoverage") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: badges.map((b) => {
          const active = b.on === true;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              "data-ocid": b.marker,
              className: active ? `${b.cls} inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold` : "border-dhi text-dhi-secondary inline-flex items-center rounded-full border border-dashed px-3 py-1 text-xs font-medium",
              "aria-label": `${b.label}: ${active ? "on" : "off"}`,
              children: b.label
            },
            b.marker
          );
        }) })
      ]
    }
  );
}
function ConnectivityIndicator({
  state,
  t
}) {
  const conn = state == null ? void 0 : state.connectivity;
  const endpoints = [
    {
      label: t("dhi.header.dhaIsl"),
      status: conn == null ? void 0 : conn.dhaIsl,
      marker: "dhi.header.connectivity.dha_isl"
    },
    {
      label: t("dhi.header.shaGateway"),
      status: conn == null ? void 0 : conn.shaGateway,
      marker: "dhi.header.connectivity.sha_gateway"
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "dhi.header.connectivity",
      "aria-label": t("dhi.header.connectivity"),
      className: "bg-dhi-surface border-dhi flex flex-col justify-center gap-2 rounded-xl border p-4 lg:col-span-3",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-[11px] font-semibold tracking-wider uppercase", children: t("dhi.header.connectivity") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-1.5", children: endpoints.map((e) => {
          var _a, _b;
          const connected = ((_a = e.status) == null ? void 0 : _a.connected) === true;
          const latency = ((_b = e.status) == null ? void 0 : _b.latencyMs) != null ? `${e.status.latencyMs.toString()} ms` : "—";
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "li",
            {
              "data-ocid": e.marker,
              className: "flex items-center gap-2 text-sm",
              children: [
                connected ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Wifi,
                  {
                    className: "dhi-pulse text-dhi-status-covered size-4 shrink-0",
                    "aria-hidden": "true"
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                  WifiOff,
                  {
                    className: "text-dhi-status-rejected size-4 shrink-0",
                    "aria-hidden": "true"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-dhi-primary font-medium", children: e.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: connected ? "text-dhi-status-covered ml-auto text-xs font-semibold" : "text-dhi-secondary ml-auto text-xs font-medium",
                    children: connected ? `${t("dhi.header.connected")} · ${latency}` : t("dhi.header.disconnected")
                  }
                )
              ]
            },
            e.marker
          );
        }) })
      ]
    }
  );
}
function DhiDashboardPage() {
  const t = useT();
  const [role, setRole] = useInitialDhiRole();
  const seedStatus = useDhiDemoSeedStatus();
  const seedDemo = useSeedDhiDemoData();
  reactExports.useEffect(() => {
    if (seedStatus.data && !seedStatus.data.seeded && !seedDemo.isPending) {
      seedDemo.mutate(void 0);
    }
  }, [seedStatus.data, seedDemo]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      "data-ocid": "dhi.page",
      className: "min-h-screen bg-dhi-card",
      style: { background: "oklch(var(--dhi-background))" },
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "h1",
            {
              "data-ocid": "dhi.page.title",
              className: "text-dhi-primary text-2xl font-bold tracking-tight",
              style: { fontFamily: "var(--dhi-font-display)" },
              children: t("dhi.dashboard.title")
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-dhi-secondary text-sm", children: t("dhi.dashboard.subtitle") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DhiSystemStateHeader, { role }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(DhiRoleTabs, { selected: role, onSelect: setRole }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(RolePanel, { role })
      ] })
    }
  );
}
function RolePanel({ role }) {
  if (role === DhiRole.pharmacist) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(DhiPharmacyPanel, {});
  }
  if (role === DhiRole.doctor) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(DhiDoctorPanel, {});
  }
  if (role === DhiRole.billingManager) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(DhiClaimsPanel, {});
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(RolePanelPlaceholder, { role });
}
function RolePanelPlaceholder({ role }) {
  const labels = {
    [DhiRole.doctor]: "Doctor",
    [DhiRole.pharmacist]: "Pharmacist",
    [DhiRole.billingManager]: "Billing Manager",
    [DhiRole.admin]: "Admin"
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "section",
    {
      "data-ocid": `dhi.panel.${role}`,
      className: "bg-dhi-card border-dhi shadow-dhi grid min-h-[320px] grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:col-span-12", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "h2",
          {
            "data-ocid": `dhi.panel.${role}.title`,
            className: "text-dhi-primary text-lg font-semibold",
            children: [
              labels[role],
              " Panel"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-dhi-secondary mt-2 text-sm", children: [
          "Role-specific tools for ",
          labels[role].toLowerCase(),
          " workflow will render here."
        ] })
      ] })
    }
  );
}
export {
  DhiDashboardPage as default
};
