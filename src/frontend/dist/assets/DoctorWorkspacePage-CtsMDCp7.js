import { H as createLucideIcon, u as useT, c4 as useI18nStore, c as useBackend, a as useQueryClient, r as reactExports, d as useQuery, e as useMutation, i as ue, c5 as asDoctorWorkspace, j as jsxRuntimeExports, c6 as FileJson, L as LoaderCircle, F as CircleX, al as Send, p as TriangleAlert, t as ShieldCheck, A as CircleCheck, c7 as Clock, a5 as RefreshCw, c8 as useAuthStore, c9 as useIcd11Search, ca as useInterventionCodes, aB as Stethoscope, c0 as ClipboardList, bN as User, aI as X, cb as Pill, P as Plus, T as Trash2, cc as Brain, a3 as FileText, Y as Save, G as Activity } from "./index-DYgF3ZOO.js";
import { C as ClipboardCopy } from "./clipboard-copy-DZTsDyB-.js";
import { F as FlaskConical } from "./flask-conical-BuWCy-Xe.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$2 = [
  ["path", { d: "M12 20h9", key: "t2du7b" }],
  [
    "path",
    {
      d: "M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z",
      key: "1ykcvy"
    }
  ]
];
const PenLine = createLucideIcon("pen-line", __iconNode$2);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["path", { d: "M3 7V5a2 2 0 0 1 2-2h2", key: "aa7l1z" }],
  ["path", { d: "M17 3h2a2 2 0 0 1 2 2v2", key: "4qcy5o" }],
  ["path", { d: "M21 17v2a2 2 0 0 1-2 2h-2", key: "6vwrx8" }],
  ["path", { d: "M7 21H5a2 2 0 0 1-2-2v-2", key: "ioqczr" }],
  ["path", { d: "M7 12h10", key: "b7w52i" }]
];
const ScanLine = createLucideIcon("scan-line", __iconNode$1);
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
      d: "m21 17-2.156-1.868A.5.5 0 0 0 18 15.5v.5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1c0-2.545-3.991-3.97-8.5-4a1 1 0 0 0 0 5c4.153 0 4.745-11.295 5.708-13.5a2.5 2.5 0 1 1 3.31 3.284",
      key: "y32ogt"
    }
  ],
  ["path", { d: "M3 21h18", key: "itz85i" }]
];
const Signature = createLucideIcon("signature", __iconNode);
const STR$1 = {
  copy: { english: "Copy JSON", swahili: "Nakili JSON" },
  copied: {
    english: "FHIR bundle copied to clipboard",
    swahili: "Furushi la FHIR limenakiliwa"
  },
  submit: {
    english: "Submit Claim to SHA HIE",
    swahili: "Wasilisha Dai kwa SHA HIE"
  },
  submitting: { english: "Submitting…", swahili: "Inawasilisha…" },
  resubmit: { english: "Resubmit Claim", swahili: "Wasilisha Dai Tena" },
  blocked: {
    english: "Submission blocked — both signatures required before SHA transmission.",
    swahili: "Uwasilishaji umefungwa — saini zote mbili zinahitajika kabla ya kutuma kwa SHA."
  },
  loading: {
    english: "Generating FHIR R4 bundle…",
    swahili: "Inatengeneza furushi la FHIR R4…"
  },
  loadError: {
    english: "Failed to generate FHIR bundle.",
    swahili: "Imeshindwa kutengeneza furushi la FHIR."
  },
  submitError: {
    english: "Claim submission failed.",
    swahili: "Uwasilishaji wa dai umeshindwa."
  },
  claimRef: { english: "Claim Reference", swahili: "Rejeleo la Dai" },
  submittedAt: { english: "Submitted At", swahili: "Imewasilishwa" },
  hieResponse: { english: "HIE Response", swahili: "Jibu la HIE" },
  auditTitle: {
    english: "Submitted Claims Audit",
    swahili: "Ukaguzi wa Madai Yaliyowasilishwa"
  },
  auditEmpty: {
    english: "No claims submitted for this SOAP note yet.",
    swahili: "Hakuna madai yaliyowasilishwa kwa SOAP hii bado."
  },
  bundleSnapshot: {
    english: "FHIR Bundle Snapshot",
    swahili: "Picha ya Furushi la FHIR"
  },
  noBundle: {
    english: "Bundle snapshot unavailable",
    swahili: "Picha ya furushi haipatikani"
  },
  viewBundle: { english: "View bundle", swahili: "Tazama furushi" },
  hideBundle: { english: "Hide bundle", swahili: "Ficha furushi" },
  attending: { english: "Attending Doctor", swahili: "Daktari Mkuu" },
  supervisor: { english: "Billing Supervisor", swahili: "Msimamizi wa Bili" },
  signed: { english: "Signed", swahili: "Imesainiwa" },
  awaiting: { english: "Awaiting", swahili: "Inasubiri" }
};
function str$1(key, locale) {
  return STR$1[key][locale];
}
const STATUS_LABEL_KEY = {
  // No i18n keys exist yet for claim-submission statuses; the bilingual
  // `dict` fallback below handles all labels until keys are added.
};
function statusLabel(status, t, locale) {
  const dict = {
    draft: { english: "Draft", swahili: "Rasimu" },
    previewed: { english: "Previewed", swahili: "Imekaguliwa" },
    submitted: { english: "Submitted", swahili: "Imewasilishwa" },
    accepted: { english: "Accepted", swahili: "Imekubaliwa" },
    rejected: { english: "Rejected", swahili: "Imekataliwa" }
  };
  const key = STATUS_LABEL_KEY[status];
  if (key) {
    try {
      return t(key);
    } catch {
    }
  }
  return dict[status][locale];
}
function statusBadgeClass(status) {
  switch (status) {
    case "accepted":
      return "bg-ws-submit-success";
    case "rejected":
      return "bg-destructive text-destructive-foreground";
    case "submitted":
      return "bg-warning text-warning-foreground";
    case "previewed":
      return "bg-info text-info-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}
function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function highlightJson(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return esc(jsonString);
  }
  const pretty = JSON.stringify(parsed, null, 2);
  return pretty.replace(
    /("(?:\\.|[^"\\])*")(\s*:)?|(\b-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\btrue\b|\bfalse\b)|(\bnull\b)/g,
    (match, str2, colon, num, bool, nul) => {
      if (str2 !== void 0) {
        if (colon !== void 0) {
          return `<span class="text-ws-fhir-key">${esc(str2)}</span>${colon}`;
        }
        return `<span class="text-ws-fhir-string">${esc(str2)}</span>`;
      }
      if (num !== void 0)
        return `<span class="text-ws-fhir-number">${esc(num)}</span>`;
      if (bool !== void 0)
        return `<span class="text-ws-fhir-bool">${esc(bool)}</span>`;
      if (nul !== void 0)
        return `<span class="text-ws-fhir-null">${esc(nul)}</span>`;
      return esc(match);
    }
  );
}
function formatTimestamp(ms, locale) {
  if (!ms || ms <= 0) return "—";
  try {
    return new Date(ms).toLocaleString(
      locale === "swahili" ? "sw-KE" : "en-GB",
      {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }
    );
  } catch {
    return new Date(ms).toISOString();
  }
}
const PREVIEW_KEY = (soapNoteId) => ["doctor-workspace", "fhir-preview", soapNoteId];
const SUBMISSION_KEY = (submissionId) => ["doctor-workspace", "claim-submission", submissionId];
function FhirSubmitPanel({
  soapNoteId,
  isFullySigned,
  onSubmissionComplete
}) {
  var _a;
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const { actor } = useBackend();
  const qc = useQueryClient();
  const [copied, setCopied] = reactExports.useState(false);
  const [expandedSnapshots, setExpandedSnapshots] = reactExports.useState(
    /* @__PURE__ */ new Set()
  );
  const [lastResult, setLastResult] = reactExports.useState(
    null
  );
  const previewQuery = useQuery({
    queryKey: PREVIEW_KEY(soapNoteId),
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await asDoctorWorkspace(actor).previewClaimBundle(soapNoteId);
      if (!res.ok) throw new Error(res.error);
      return res.value;
    },
    enabled: !!actor && soapNoteId > 0,
    refetchOnWindowFocus: false
  });
  const preview = previewQuery.data ?? null;
  const submissionId = (preview == null ? void 0 : preview.submissionId) ?? 0;
  const statusQuery = useQuery({
    queryKey: SUBMISSION_KEY(submissionId),
    queryFn: async () => {
      if (!actor || submissionId <= 0) return null;
      return asDoctorWorkspace(actor).getClaimSubmissionStatus(submissionId);
    },
    enabled: !!actor && submissionId > 0,
    refetchInterval: (query) => {
      var _a2;
      const s = (_a2 = query.state.data) == null ? void 0 : _a2.status;
      return s === "submitted" ? 4e3 : false;
    },
    refetchOnWindowFocus: false
  });
  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      if (submissionId <= 0) throw new Error("No submission id from preview");
      const res = await asDoctorWorkspace(actor).submitClaimBundle(submissionId);
      if (!res.ok) throw new Error(res.error);
      return res.value;
    },
    onSuccess: (result) => {
      setLastResult(result);
      void qc.invalidateQueries({ queryKey: SUBMISSION_KEY(submissionId) });
      void qc.invalidateQueries({ queryKey: PREVIEW_KEY(soapNoteId) });
      onSubmissionComplete == null ? void 0 : onSubmissionComplete();
      const accepted = result.submission.status === "accepted";
      if (accepted) {
        ue.success(
          locale === "swahili" ? "Dai limekubaliwa na SHA" : "Claim accepted by SHA"
        );
      } else if (result.submission.status === "rejected") {
        ue.error(
          locale === "swahili" ? "Dai limekataliwa na SHA" : "Claim rejected by SHA"
        );
      }
    },
    onError: (err) => {
      ue.error(str$1("submitError", locale), { description: err.message });
    }
  });
  async function handleCopy() {
    if (!(preview == null ? void 0 : preview.fhirBundleJson)) return;
    try {
      await navigator.clipboard.writeText(preview.fhirBundleJson);
      setCopied(true);
      ue.success(str$1("copied", locale));
      setTimeout(() => setCopied(false), 2e3);
    } catch {
      ue.error(
        locale === "swahili" ? "Imeshindwa kunakili" : "Failed to copy"
      );
    }
  }
  function handleSubmit() {
    if (!isFullySigned || submissionId <= 0 || submitMutation.isPending) return;
    submitMutation.mutate();
  }
  function handleResubmit() {
    if (submissionId <= 0 || submitMutation.isPending) return;
    submitMutation.mutate();
  }
  function toggleSnapshot(id) {
    setExpandedSnapshots((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  reactExports.useEffect(() => {
    setLastResult(null);
    setExpandedSnapshots(/* @__PURE__ */ new Set());
  }, [soapNoteId]);
  const highlightedHtml = reactExports.useMemo(() => {
    if (!(preview == null ? void 0 : preview.fhirBundleJson)) return "";
    return highlightJson(preview.fhirBundleJson);
  }, [preview == null ? void 0 : preview.fhirBundleJson]);
  const isLoading = previewQuery.isLoading;
  const loadError = previewQuery.error;
  const canSubmit = isFullySigned && submissionId > 0 && !submitMutation.isPending;
  const currentStatus = (lastResult == null ? void 0 : lastResult.submission.status) ?? ((_a = statusQuery.data) == null ? void 0 : _a.status) ?? null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "data-ocid": "fhir-submit-panel",
      className: "flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6",
      "aria-labelledby": "fhir-submit-panel-title",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex flex-col gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FileJson, { className: "h-5 w-5 text-primary", "aria-hidden": "true" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "h2",
              {
                id: "fhir-submit-panel-title",
                className: "font-display text-lg font-semibold text-foreground",
                children: t("doctor.workspace.fhirPreview.title")
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("doctor.workspace.fhirPreview.description") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(SignatureStatus, { fullySigned: isFullySigned, locale, t }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-foreground", children: [
              t("doctor.workspace.fhirPreview.resourceCount"),
              ":"
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-ocid": "fhir-submit-panel.copy-button",
                onClick: handleCopy,
                disabled: !(preview == null ? void 0 : preview.fhirBundleJson),
                className: "inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                "aria-label": str$1("copy", locale),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardCopy, { className: "h-4 w-4", "aria-hidden": "true" }),
                  copied ? locale === "swahili" ? "Imenakiliwa" : "Copied" : str$1("copy", locale)
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "section",
            {
              "data-ocid": "fhir-submit-panel.bundle-preview",
              className: "bg-ws-fhir-panel ws-fhir-line-enter max-h-[28rem] overflow-auto rounded-lg p-4 text-xs leading-relaxed sm:text-sm",
              "aria-label": t("doctor.workspace.fhirPreview.title"),
              children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  "data-ocid": "fhir-submit-panel.loading-state",
                  className: "flex items-center gap-2 py-8 text-ws-fhir-panel-foreground",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": "true" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: str$1("loading", locale) })
                  ]
                }
              ) : loadError ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  "data-ocid": "fhir-submit-panel.error-state",
                  className: "flex items-center gap-2 py-8 text-ws-fhir-panel-foreground",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      CircleX,
                      {
                        className: "h-4 w-4 text-destructive",
                        "aria-hidden": "true"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: str$1("loadError", locale) })
                  ]
                }
              ) : !(preview == null ? void 0 : preview.fhirBundleJson) ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "py-8 text-ws-fhir-panel-foreground opacity-70", children: locale === "swahili" ? "Hakuna furushi la FHIR linalopatikana." : "No FHIR bundle available." }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                "pre",
                {
                  className: "whitespace-pre font-mono",
                  dangerouslySetInnerHTML: { __html: highlightedHtml }
                }
              )
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3", children: [
          isFullySigned ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-ocid": "fhir-submit-panel.submit-button",
              onClick: handleSubmit,
              disabled: !canSubmit,
              className: "bg-ws-submit ws-submit-heartbeat inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold shadow-sm transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start",
              "aria-label": str$1("submit", locale),
              children: submitMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": "true" }),
                str$1("submitting", locale)
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4", "aria-hidden": "true" }),
                str$1("submit", locale)
              ] })
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": "fhir-submit-panel.blocked-state",
              className: "flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground",
              role: "alert",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  TriangleAlert,
                  {
                    className: "mt-0.5 h-4 w-4 shrink-0 text-warning",
                    "aria-hidden": "true"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: str$1("blocked", locale) })
              ]
            }
          ),
          lastResult && /* @__PURE__ */ jsxRuntimeExports.jsx(SubmissionFeedback, { result: lastResult, locale, t }),
          !lastResult && currentStatus && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              "data-ocid": "fhir-submit-panel.submission-status",
              className: "flex items-center gap-2 text-sm",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted-foreground", children: [
                  t("doctor.workspace.fhirPreview.signatureStatus"),
                  ":"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(currentStatus)}`,
                    children: statusLabel(currentStatus, t, locale)
                  }
                )
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SubmittedClaimsAudit,
          {
            soapNoteId,
            submissionId,
            statusQuery,
            expandedSnapshots,
            onToggleSnapshot: toggleSnapshot,
            onResubmit: handleResubmit,
            resubmitPending: submitMutation.isPending,
            canResubmit: isFullySigned && submissionId > 0,
            locale,
            t
          }
        )
      ]
    }
  );
}
function SignatureStatus({ fullySigned, locale, t }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": "fhir-submit-panel.signature-status",
      className: "flex flex-col gap-2 rounded-lg border border-border bg-background p-3",
      "aria-label": t("doctor.workspace.fhirPreview.signatureStatus"),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-sm font-medium text-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-4 w-4 text-primary", "aria-hidden": "true" }),
          t("doctor.workspace.fhirPreview.signatureStatus")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            SignerBadge,
            {
              label: str$1("attending", locale),
              signed: fullySigned,
              roleClass: "bg-ws-sig-role-doctor",
              locale
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            SignerBadge,
            {
              label: str$1("supervisor", locale),
              signed: fullySigned,
              roleClass: "bg-ws-sig-role-supervisor",
              locale
            }
          )
        ] }),
        fullySigned ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-xs text-success", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
          t("doctor.workspace.fhirPreview.fullySigned")
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-xs text-warning", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
          t("doctor.workspace.fhirPreview.pendingSignatures")
        ] })
      ]
    }
  );
}
function SignerBadge({ label, signed, roleClass, locale }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${signed ? roleClass : "bg-muted text-muted-foreground"}`,
      children: [
        signed ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5", "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-80", children: signed ? str$1("signed", locale) : str$1("awaiting", locale) })
      ]
    }
  );
}
function SubmissionFeedback({ result, locale, t }) {
  const submission = result.submission;
  const accepted = submission.status === "accepted";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "output",
    {
      "data-ocid": "fhir-submit-panel.success-state",
      className: `flex flex-col gap-2 rounded-lg border p-3 text-sm ${accepted ? "border-success/40 bg-success/10 text-success-foreground" : "border-destructive/40 bg-destructive/10 text-destructive-foreground"}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-medium", children: [
          accepted ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-success", "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-4 w-4 text-destructive", "aria-hidden": "true" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: accepted ? "text-success" : "text-destructive", children: statusLabel(submission.status, t, locale) })
        ] }),
        submission.claimReference && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium", children: [
            str$1("claimRef", locale),
            ":"
          ] }),
          " ",
          submission.claimReference
        ] }),
        submission.hieResponse && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium", children: [
            str$1("hieResponse", locale),
            ":"
          ] }),
          " ",
          submission.hieResponse
        ] })
      ]
    }
  );
}
function SubmittedClaimsAudit({
  soapNoteId,
  submissionId,
  statusQuery,
  expandedSnapshots,
  onToggleSnapshot,
  onResubmit,
  resubmitPending,
  canResubmit,
  locale,
  t
}) {
  const submission = statusQuery.data ?? null;
  const hasSubmission = submission !== null && submissionId > 0;
  const isRejected = (submission == null ? void 0 : submission.status) === "rejected";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": "fhir-submit-panel.audit",
      className: "flex flex-col gap-3 rounded-lg border border-border bg-background p-3",
      "aria-label": str$1("auditTitle", locale),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "flex items-center gap-2 text-sm font-semibold text-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileJson, { className: "h-4 w-4 text-primary", "aria-hidden": "true" }),
          str$1("auditTitle", locale)
        ] }),
        !hasSubmission ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "p",
          {
            "data-ocid": "fhir-submit-panel.audit-empty-state",
            className: "text-sm text-muted-foreground",
            children: str$1("auditEmpty", locale)
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "ul",
          {
            "data-ocid": "fhir-submit-panel.audit-list",
            className: "flex flex-col gap-2",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "li",
              {
                "data-ocid": "fhir-submit-panel.audit-item.1",
                className: "flex flex-col gap-2 rounded-md border border-border bg-card p-3",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                            submission.status
                          )}`,
                          children: statusLabel(submission.status, t, locale)
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs text-muted-foreground", children: [
                        "#",
                        submissionId
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1 text-xs text-muted-foreground", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3 w-3", "aria-hidden": "true" }),
                        formatTimestamp(submission.submittedAt, locale)
                      ] }),
                      isRejected && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          "data-ocid": "fhir-submit-panel.resubmit-button.1",
                          onClick: onResubmit,
                          disabled: !canResubmit || resubmitPending,
                          className: "inline-flex items-center gap-1.5 rounded-md border border-primary bg-primary-foreground px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                          "aria-label": str$1("resubmit", locale),
                          children: [
                            resubmitPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                              LoaderCircle,
                              {
                                className: "h-3.5 w-3.5 animate-spin",
                                "aria-hidden": "true"
                              }
                            ) : /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5", "aria-hidden": "true" }),
                            str$1("resubmit", locale)
                          ]
                        }
                      )
                    ] })
                  ] }),
                  submission.claimReference && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium", children: [
                      str$1("claimRef", locale),
                      ":"
                    ] }),
                    " ",
                    submission.claimReference
                  ] }),
                  submission.hieResponse && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium", children: [
                      str$1("hieResponse", locale),
                      ":"
                    ] }),
                    " ",
                    submission.hieResponse
                  ] }),
                  submission.fhirBundleJson ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        "data-ocid": "fhir-submit-panel.audit-toggle.1",
                        onClick: () => onToggleSnapshot(submissionId),
                        className: "inline-flex w-fit items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        "aria-expanded": expandedSnapshots.has(submissionId),
                        children: expandedSnapshots.has(submissionId) ? str$1("hideBundle", locale) : str$1("viewBundle", locale)
                      }
                    ),
                    expandedSnapshots.has(submissionId) && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "pre",
                      {
                        "data-ocid": "fhir-submit-panel.audit-bundle.1",
                        className: "bg-ws-fhir-panel max-h-64 overflow-auto rounded-md p-3 text-xs",
                        "aria-label": str$1("bundleSnapshot", locale),
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "code",
                          {
                            className: "font-mono",
                            dangerouslySetInnerHTML: {
                              __html: highlightJson(submission.fhirBundleJson)
                            }
                          }
                        )
                      }
                    )
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: str$1("noBundle", locale) })
                ]
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "sr-only", children: `SOAP note ${soapNoteId}` })
      ]
    }
  );
}
const AUX_REQUISITIONS = [
  { id: "ct", kind: "ct", label: "CT Scan", icon: ScanLine },
  { id: "mri", kind: "mri", label: "MRI", icon: Brain },
  { id: "xray", kind: "xray", label: "X-Ray", icon: FileText },
  {
    id: "pathology",
    kind: "pathology",
    label: "Pathology",
    icon: FlaskConical
  }
];
const EMPTY_SECTIONS = {
  subjective: "",
  objective: "",
  assessment: [],
  plan: {
    interventionCodes: [],
    ePrescriptions: []
  }
};
const EMPTY_RX = {
  drug: "",
  dose: "",
  route: "",
  frequency: "",
  duration: "",
  shaInterventionCode: null
};
const STR = {
  queueTitle: { english: "Patient Queue", swahili: "Foleni ya Wagonjwa" },
  queueError: {
    english: "Failed to load the queue.",
    swahili: "Imeshindwa kupakia foleni."
  },
  queueEmpty: {
    english: "No patients in this queue.",
    swahili: "Hakuna wagonjwa kwenye foleni hii."
  },
  soapSelectPrompt: {
    english: "Select a patient from the queue to begin a SOAP note.",
    swahili: "Chagua mgonjwa kwenye foleni kuanza SOAP."
  },
  subjectivePlaceholder: {
    english: "Patient-reported symptoms, history, complaint…",
    swahili: "Dalili zilizoripotiwa na mgonjwa, historia, malalamiko…"
  },
  objectivePlaceholder: {
    english: "Examination findings, vitals, observations…",
    swahili: "Matokeo ya uchunguzi, viashiria vya muhimu, uchunguzi…"
  },
  planPlaceholder: {
    english: "Treatment plan, follow-up, referrals…",
    swahili: "Mpango wa matibabu, ufuatiliaji, rufaa…"
  },
  icd11SearchPlaceholder: {
    english: "Search ICD-11 code or term…",
    swahili: "Tafuta msimbo wa ICD-11 au neno…"
  },
  icd11Searching: { english: "Searching…", swahili: "Inatafuta…" },
  icd11Remove: { english: "Remove tag", swahili: "Ondoa lebo" },
  rxDrug: { english: "Drug name", swahili: "Jina la dawa" },
  rxDose: { english: "Dose", swahili: "Kipimo" },
  rxRoute: { english: "Route", swahili: "Njia" },
  rxFrequency: { english: "Frequency", swahili: "Marudio" },
  rxDuration: { english: "Duration", swahili: "Muda" },
  rxShaIntervention: {
    english: "SHA intervention code",
    swahili: "Msimbo wa uingiliaji wa SHA"
  },
  rxAdd: { english: "Add Prescription", swahili: "Ongeza Dawa" },
  rxRemove: { english: "Remove prescription", swahili: "Ondoa dawa" },
  auxRequisitions: {
    english: "Auxiliary Requisitions",
    swahili: "Maombi ya Ziada"
  },
  actionSave: { english: "Save", swahili: "Hifadhi" },
  actionSign: { english: "Sign", swahili: "Saini" },
  actionSaved: { english: "Saved", swahili: "Imehifadhiwa" },
  actionPreview: { english: "FHIR Preview", swahili: "Muhtasari wa FHIR" },
  fhirSelectPrompt: {
    english: "Save a SOAP note to generate the FHIR bundle.",
    swahili: "Hifadhi SOAP kutengeneza furushi la FHIR."
  },
  timelineTitle: {
    english: "Consultation Timeline",
    swahili: "Mstari wa Muda wa Mashauriano"
  },
  timelineSelectPrompt: {
    english: "Select a patient to view their timeline.",
    swahili: "Chagua mgonjwa kuona mstari wa muda."
  },
  timelineEmpty: {
    english: "No prior consultations recorded.",
    swahili: "Hakuna mashauriano ya awali yaliyo rekodiwa."
  },
  statusPending: { english: "Pending", swahili: "Inasubiri" },
  statusActive: { english: "Active", swahili: "Inaendelea" },
  statusReview: { english: "In Review", swahili: "Inakaguliwa" },
  statusCompleted: { english: "Completed", swahili: "Imekamilika" },
  statusEscalated: { english: "Escalated", swahili: "Imepandishwa" }
};
function str(key, locale) {
  return STR[key][locale];
}
const STATUS_LABEL = {
  pending: "statusPending",
  active: "statusActive",
  review: "statusReview",
  completed: "statusCompleted",
  escalated: "statusEscalated"
};
function unwrap(res) {
  if (res && typeof res === "object" && "ok" in res) {
    if (res.ok) return res.value;
    throw new Error(res.error);
  }
  return res;
}
function DoctorWorkspacePage() {
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const queryClient = useQueryClient();
  const { actor } = useBackend();
  const doctorName = useAuthStore((s) => {
    var _a;
    return ((_a = s.user) == null ? void 0 : _a.name) ?? "Dr. Provider";
  });
  const doctorId = useAuthStore((s) => {
    var _a;
    return ((_a = s.user) == null ? void 0 : _a.principal) ?? doctorName;
  });
  const [activeTab, setActiveTab] = reactExports.useState("inpatient");
  const [selectedItem, setSelectedItem] = reactExports.useState(null);
  const [sections, setSections] = reactExports.useState(EMPTY_SECTIONS);
  const [currentSoapId, setCurrentSoapId] = reactExports.useState(null);
  const [icdQuery, setIcdQuery] = reactExports.useState("");
  const [rxForm, setRxForm] = reactExports.useState(EMPTY_RX);
  const [auxRequested, setAuxRequested] = reactExports.useState({});
  const ws = reactExports.useMemo(
    () => actor ? asDoctorWorkspace(actor) : null,
    [actor]
  );
  const {
    data: queueData,
    isLoading: queueLoading,
    error: queueError
  } = useQuery({
    queryKey: ["doctor-workspace-queue", doctorId],
    queryFn: async () => {
      if (!ws) throw new Error("Actor not ready");
      return ws.listDoctorWorkspaceQueue(doctorId);
    },
    enabled: !!ws
  });
  const { data: icdResults, isLoading: icdSearching } = useIcd11Search(icdQuery);
  const { data: interventionCodes } = useInterventionCodes();
  const { data: currentSoap, isLoading: soapLoading } = useQuery({
    queryKey: ["soap-note", currentSoapId],
    queryFn: async () => {
      if (!ws || currentSoapId === null) return null;
      return ws.getSoapNote(currentSoapId);
    },
    enabled: !!ws && currentSoapId !== null
  });
  const hydratedSoapId = (currentSoap == null ? void 0 : currentSoap.id) ?? null;
  const lastHydratedRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!currentSoap || hydratedSoapId === null) return;
    if (lastHydratedRef.current === hydratedSoapId) return;
    lastHydratedRef.current = hydratedSoapId;
    setSections(currentSoap.sections);
  }, [currentSoap, hydratedSoapId]);
  const saveMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      if (!ws) throw new Error("Actor not ready");
      if (!selectedItem) throw new Error("No patient selected");
      if (id !== null) {
        return unwrap(
          await ws.updateSoapNote(id, payload)
        );
      }
      const createInput = {
        callId: null,
        hospitalizationId: null,
        caseId: null,
        patientId: selectedItem.patientId,
        hospitalId: selectedItem.hospitalId,
        sections: payload.sections
      };
      return unwrap(await ws.createSoapNote(createInput));
    },
    onSuccess: (data) => {
      setCurrentSoapId(data.id);
      queryClient.invalidateQueries({ queryKey: ["soap-note"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-workspace-queue"] });
    }
  });
  const signMutation = useMutation({
    mutationFn: async ({ id, name, role }) => {
      if (!ws) throw new Error("Actor not ready");
      return unwrap(await ws.signSoapNote(id, name, role));
    },
    onSuccess: () => {
      if (currentSoapId !== null) {
        queryClient.invalidateQueries({
          queryKey: ["soap-note", currentSoapId]
        });
      }
      queryClient.invalidateQueries({ queryKey: ["doctor-workspace-queue"] });
    }
  });
  const handleSelectItem = reactExports.useCallback((item) => {
    setSelectedItem(item);
    setSections(EMPTY_SECTIONS);
    setCurrentSoapId(item.referenceId);
    setAuxRequested({});
    lastHydratedRef.current = null;
  }, []);
  const handleSave = () => {
    if (!selectedItem) return;
    const payload = { sections };
    saveMutation.mutate({ id: currentSoapId, payload });
  };
  const handleSign = () => {
    if (currentSoapId === null) return;
    signMutation.mutate({
      id: currentSoapId,
      name: doctorName,
      role: "attendingDoctor"
    });
  };
  const addIcd11Tag = (tag) => {
    setSections((s) => {
      const exists = s.assessment.some((a) => a.code === tag.code);
      if (exists) return s;
      return {
        ...s,
        assessment: [...s.assessment, tag]
      };
    });
    setIcdQuery("");
  };
  const removeIcd11Tag = (code) => {
    setSections((s) => ({
      ...s,
      assessment: s.assessment.filter((a) => a.code !== code)
    }));
  };
  const toggleIntervention = (code) => {
    setSections((s) => {
      const exists = s.plan.interventionCodes.some((c) => c.code === code.code);
      return {
        ...s,
        plan: {
          ...s.plan,
          interventionCodes: exists ? s.plan.interventionCodes.filter((c) => c.code !== code.code) : [...s.plan.interventionCodes, code]
        }
      };
    });
  };
  const addPrescription = () => {
    if (!rxForm.drug.trim()) return;
    setSections((s) => ({
      ...s,
      plan: {
        ...s.plan,
        ePrescriptions: [...s.plan.ePrescriptions, rxForm]
      }
    }));
    setRxForm(EMPTY_RX);
  };
  const removePrescription = (idx) => {
    setSections((s) => ({
      ...s,
      plan: {
        ...s.plan,
        ePrescriptions: s.plan.ePrescriptions.filter((_, i) => i !== idx)
      }
    }));
  };
  const requestAux = (id) => {
    setAuxRequested((m) => ({ ...m, [id]: true }));
  };
  const queueItems = reactExports.useMemo(() => {
    if (!queueData) return [];
    return queueData[activeTab] ?? [];
  }, [queueData, activeTab]);
  const isFullySigned = reactExports.useMemo(() => {
    if (!currentSoap) return false;
    return currentSoap.status === "signed" || currentSoap.status === "amended";
  }, [currentSoap]);
  const tabs = [
    { id: "inpatient", key: "doctor.workspace.queueTabs.inpatients" },
    { id: "telemedicine", key: "doctor.workspace.queueTabs.telemedicine" },
    { id: "emergency", key: "doctor.workspace.queueTabs.emergency" },
    {
      id: "labRadiologyReview",
      key: "doctor.workspace.queueTabs.labRadiologyReview"
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "min-h-screen bg-background",
      "data-ocid": "doctor.workspace.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-[1600px] px-4 py-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "mb-6 flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Stethoscope, { className: "h-7 w-7 text-primary", "aria-hidden": true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-semibold text-foreground", children: t("doctor.workspace.title") })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 gap-6 lg:grid-cols-12", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "aside",
            {
              className: "bg-card border border-border rounded-xl shadow-sm lg:col-span-3 xl:col-span-3",
              "data-ocid": "doctor.workspace.queue.panel",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-border p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "font-display text-lg font-semibold text-foreground flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardList, { className: "h-5 w-5 text-primary", "aria-hidden": true }),
                  str("queueTitle", locale)
                ] }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "flex flex-wrap gap-1 border-b border-border p-2",
                    role: "tablist",
                    children: tabs.map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        type: "button",
                        role: "tab",
                        "aria-selected": activeTab === tab.id,
                        "data-ocid": `doctor.workspace.queue.tab.${tab.id}`,
                        onClick: () => setActiveTab(tab.id),
                        className: `px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`,
                        children: t(tab.key)
                      },
                      tab.id
                    ))
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[70vh] space-y-2 overflow-y-auto p-2", children: [
                  queueLoading && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "flex items-center justify-center py-8",
                      "data-ocid": "doctor.workspace.queue.loading_state",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        LoaderCircle,
                        {
                          className: "h-5 w-5 animate-spin text-muted-foreground",
                          "aria-hidden": true
                        }
                      )
                    }
                  ),
                  queueError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "p-4 text-sm text-destructive",
                      "data-ocid": "doctor.workspace.queue.error_state",
                      children: str("queueError", locale)
                    }
                  ),
                  !queueLoading && !queueError && queueItems.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "p-6 text-center",
                      "data-ocid": "doctor.workspace.queue.empty_state",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          User,
                          {
                            className: "mx-auto mb-2 h-8 w-8 text-muted-foreground",
                            "aria-hidden": true
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: str("queueEmpty", locale) })
                      ]
                    }
                  ),
                  queueItems.map((item, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-ocid": `doctor.workspace.queue.item.${idx}`,
                      onClick: () => handleSelectItem(item),
                      className: `w-full p-3 text-left rounded-lg border transition-colors ${(selectedItem == null ? void 0 : selectedItem.referenceId) === item.referenceId ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`,
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-sm text-foreground truncate", children: item.patientName }),
                          item.priority >= 4 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                            TriangleAlert,
                            {
                              className: "h-4 w-4 shrink-0 text-warning",
                              "aria-hidden": true
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex items-center gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] uppercase",
                              "data-ocid": `doctor.workspace.queue.item.${idx}.status`,
                              children: str(STATUS_LABEL[item.status], locale)
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground truncate", children: item.summary })
                        ] }),
                        item.hospitalName && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 text-[10px] text-muted-foreground", children: item.hospitalName })
                      ]
                    },
                    `${item.kind}-${item.referenceId}`
                  ))
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "section",
            {
              className: "bg-card border border-border rounded-xl shadow-sm lg:col-span-6 xl:col-span-6",
              "data-ocid": "doctor.workspace.soap.panel",
              children: !selectedItem ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex h-96 flex-col items-center justify-center p-8",
                  "data-ocid": "doctor.workspace.soap.empty_state",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Stethoscope,
                      {
                        className: "mb-3 h-10 w-10 text-muted-foreground",
                        "aria-hidden": true
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: str("soapSelectPrompt", locale) })
                  ]
                }
              ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-b border-border p-4 flex items-center justify-between", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-semibold text-foreground truncate", children: selectedItem.patientName }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: selectedItem.summary })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(SignatureStatusBadge, { status: currentSoap == null ? void 0 : currentSoap.status }),
                    soapLoading && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      LoaderCircle,
                      {
                        className: "h-4 w-4 animate-spin text-muted-foreground",
                        "aria-hidden": true
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-h-[70vh] space-y-5 overflow-y-auto p-4", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SoapSection,
                    {
                      label: t("doctor.workspace.soapSections.subjective"),
                      ocid: "doctor.workspace.soap.subjective",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "textarea",
                        {
                          "data-ocid": "doctor.workspace.soap.subjective.input",
                          value: sections.subjective,
                          onChange: (e) => setSections((s) => ({
                            ...s,
                            subjective: e.target.value
                          })),
                          rows: 3,
                          className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                          placeholder: str("subjectivePlaceholder", locale)
                        }
                      )
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SoapSection,
                    {
                      label: t("doctor.workspace.soapSections.objective"),
                      ocid: "doctor.workspace.soap.objective",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "textarea",
                        {
                          "data-ocid": "doctor.workspace.soap.objective.input",
                          value: sections.objective,
                          onChange: (e) => setSections((s) => ({
                            ...s,
                            objective: e.target.value
                          })),
                          rows: 3,
                          className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                          placeholder: str("objectivePlaceholder", locale)
                        }
                      )
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    SoapSection,
                    {
                      label: t("doctor.workspace.soapSections.assessment"),
                      ocid: "doctor.workspace.soap.assessment",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "mb-2 flex flex-wrap gap-1.5",
                            "data-ocid": "doctor.workspace.soap.assessment.chips",
                            children: sections.assessment.map((tag) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "span",
                              {
                                className: "bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                                "data-ocid": `doctor.workspace.soap.assessment.chip.${tag.code}`,
                                children: [
                                  tag.code,
                                  " · ",
                                  tag.display,
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "button",
                                    {
                                      type: "button",
                                      onClick: () => removeIcd11Tag(tag.code),
                                      "aria-label": str("icd11Remove", locale),
                                      "data-ocid": `doctor.workspace.soap.assessment.chip.${tag.code}.remove`,
                                      className: "hover:text-destructive",
                                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-3 w-3", "aria-hidden": true })
                                    }
                                  )
                                ]
                              },
                              tag.code
                            ))
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "input",
                          {
                            type: "text",
                            "data-ocid": "doctor.workspace.soap.assessment.search_input",
                            value: icdQuery,
                            onChange: (e) => setIcdQuery(e.target.value),
                            placeholder: str("icd11SearchPlaceholder", locale),
                            className: "flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          }
                        ) }),
                        icdSearching && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "p",
                          {
                            className: "mt-1 text-xs text-muted-foreground",
                            "data-ocid": "doctor.workspace.soap.assessment.search_loading",
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                LoaderCircle,
                                {
                                  className: "mr-1 inline h-3 w-3 animate-spin",
                                  "aria-hidden": true
                                }
                              ),
                              str("icd11Searching", locale)
                            ]
                          }
                        ),
                        icdResults && icdResults.codes.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "ul",
                          {
                            className: "mt-2 max-h-40 overflow-y-auto rounded-md border border-border",
                            "data-ocid": "doctor.workspace.soap.assessment.results",
                            children: icdResults.codes.slice(0, 8).map((r, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                type: "button",
                                "data-ocid": `doctor.workspace.soap.assessment.result.${i}`,
                                onClick: () => addIcd11Tag({
                                  code: r.code,
                                  display: r.title
                                }),
                                className: "flex w-full justify-between px-3 py-1.5 text-left text-xs hover:bg-muted",
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-primary font-mono", children: r.code }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-2 truncate text-foreground", children: r.title })
                                ]
                              }
                            ) }, r.code))
                          }
                        )
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    SoapSection,
                    {
                      label: t("doctor.workspace.soapSections.plan"),
                      ocid: "doctor.workspace.soap.plan",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-1.5 text-xs font-medium text-foreground", children: t("soap.shaInterventionSelection.title") }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "mb-3 flex flex-wrap gap-1.5",
                            "data-ocid": "doctor.workspace.soap.plan.intervention_chips",
                            children: (interventionCodes ?? []).map((c, i) => {
                              const selection = {
                                code: c.code,
                                display: c.description
                              };
                              const active = sections.plan.interventionCodes.some(
                                (x) => x.code === c.code
                              );
                              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "button",
                                {
                                  type: "button",
                                  "data-ocid": `doctor.workspace.soap.plan.intervention.${i}`,
                                  onClick: () => toggleIntervention(selection),
                                  className: `rounded-md border px-2 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-muted"}`,
                                  children: [
                                    c.code,
                                    " · ",
                                    c.description
                                  ]
                                },
                                c.code
                              );
                            })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mb-1.5 flex items-center gap-1 text-xs font-medium text-foreground", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Pill, { className: "h-3.5 w-3.5", "aria-hidden": true }),
                          t("doctor.workspace.eprescription.title")
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "mb-2 grid grid-cols-2 gap-2 md:grid-cols-3",
                            "data-ocid": "doctor.workspace.soap.plan.rx_form",
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "input",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.drug",
                                  value: rxForm.drug,
                                  onChange: (e) => setRxForm((f) => ({ ...f, drug: e.target.value })),
                                  placeholder: str("rxDrug", locale),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "input",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.dose",
                                  value: rxForm.dose,
                                  onChange: (e) => setRxForm((f) => ({ ...f, dose: e.target.value })),
                                  placeholder: str("rxDose", locale),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "input",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.route",
                                  value: rxForm.route,
                                  onChange: (e) => setRxForm((f) => ({ ...f, route: e.target.value })),
                                  placeholder: str("rxRoute", locale),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "input",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.frequency",
                                  value: rxForm.frequency,
                                  onChange: (e) => setRxForm((f) => ({
                                    ...f,
                                    frequency: e.target.value
                                  })),
                                  placeholder: str("rxFrequency", locale),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "input",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.duration",
                                  value: rxForm.duration,
                                  onChange: (e) => setRxForm((f) => ({ ...f, duration: e.target.value })),
                                  placeholder: str("rxDuration", locale),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs"
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "select",
                                {
                                  "data-ocid": "doctor.workspace.soap.plan.rx.sha_intervention",
                                  value: rxForm.shaInterventionCode ?? "",
                                  onChange: (e) => setRxForm((f) => ({
                                    ...f,
                                    shaInterventionCode: e.target.value === "" ? null : e.target.value
                                  })),
                                  className: "rounded-md border border-input bg-background px-2 py-1 text-xs",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: str("rxShaIntervention", locale) }),
                                    (interventionCodes ?? []).map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: c.code, children: [
                                      c.code,
                                      " · ",
                                      c.description
                                    ] }, c.code))
                                  ]
                                }
                              )
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            type: "button",
                            "data-ocid": "doctor.workspace.soap.plan.rx.add_button",
                            onClick: addPrescription,
                            className: "inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground hover:bg-secondary/80",
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3 w-3", "aria-hidden": true }),
                              str("rxAdd", locale)
                            ]
                          }
                        ),
                        sections.plan.ePrescriptions.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "ul",
                          {
                            className: "mt-2 space-y-1",
                            "data-ocid": "doctor.workspace.soap.plan.rx_list",
                            children: sections.plan.ePrescriptions.map((rx, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "li",
                              {
                                className: "flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1.5 text-xs",
                                "data-ocid": `doctor.workspace.soap.plan.rx_row.${i}`,
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: rx.drug }),
                                    " ",
                                    rx.dose,
                                    " · ",
                                    rx.route,
                                    " ",
                                    "· ",
                                    rx.frequency,
                                    " · ",
                                    rx.duration,
                                    rx.shaInterventionCode ? ` · ${rx.shaInterventionCode}` : ""
                                  ] }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "button",
                                    {
                                      type: "button",
                                      onClick: () => removePrescription(i),
                                      "aria-label": str("rxRemove", locale),
                                      "data-ocid": `doctor.workspace.soap.plan.rx_row.${i}.remove`,
                                      className: "text-muted-foreground hover:text-destructive",
                                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-3 w-3", "aria-hidden": true })
                                    }
                                  )
                                ]
                              },
                              `${rx.drug}-${i}`
                            ))
                          }
                        )
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    SoapSection,
                    {
                      label: str("auxRequisitions", locale),
                      ocid: "doctor.workspace.soap.aux",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-2 md:grid-cols-4", children: AUX_REQUISITIONS.map((req) => {
                        const Icon = req.icon;
                        const done = !!auxRequested[req.id];
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            type: "button",
                            "data-ocid": `doctor.workspace.soap.aux.${req.id}`,
                            onClick: () => requestAux(req.id),
                            disabled: done,
                            className: `flex flex-col items-center gap-1 rounded-md border p-2 text-xs ${done ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground hover:bg-muted"}`,
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-4 w-4", "aria-hidden": true }),
                              req.label
                            ]
                          },
                          req.id
                        );
                      }) })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 border-t border-border p-4", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-ocid": "doctor.workspace.soap.save_button",
                      onClick: handleSave,
                      disabled: saveMutation.isPending,
                      className: "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50",
                      children: [
                        saveMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "h-4 w-4", "aria-hidden": true }),
                        str("actionSave", locale)
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      "data-ocid": "doctor.workspace.soap.sign_button",
                      onClick: handleSign,
                      disabled: signMutation.isPending || currentSoapId === null,
                      className: "inline-flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50",
                      children: [
                        signMutation.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin", "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "h-4 w-4", "aria-hidden": true }),
                        str("actionSign", locale)
                      ]
                    }
                  ),
                  saveMutation.isSuccess && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "text-xs text-primary",
                      "data-ocid": "doctor.workspace.soap.save_success",
                      children: str("actionSaved", locale)
                    }
                  )
                ] })
              ] })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "aside",
            {
              className: "space-y-4 lg:col-span-3 xl:col-span-3",
              "data-ocid": "doctor.workspace.right.panel",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "bg-card border border-border rounded-xl p-4 shadow-sm",
                    "data-ocid": "doctor.workspace.fhir.panel",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "font-display text-base font-semibold text-foreground mb-3 flex items-center gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
                        str("actionPreview", locale)
                      ] }),
                      currentSoapId !== null ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        FhirSubmitPanel,
                        {
                          soapNoteId: currentSoapId,
                          isFullySigned,
                          onSubmissionComplete: () => {
                            queryClient.invalidateQueries({
                              queryKey: ["doctor-workspace-queue"]
                            });
                            if (currentSoapId !== null) {
                              queryClient.invalidateQueries({
                                queryKey: ["soap-note", currentSoapId]
                              });
                            }
                          }
                        }
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "p",
                        {
                          className: "text-xs text-muted-foreground",
                          "data-ocid": "doctor.workspace.fhir.empty_state",
                          children: str("fhirSelectPrompt", locale)
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "bg-card border border-border rounded-xl p-4 shadow-sm",
                    "data-ocid": "doctor.workspace.timeline.panel",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "font-display text-base font-semibold text-foreground mb-3 flex items-center gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { className: "h-4 w-4 text-primary", "aria-hidden": true }),
                        str("timelineTitle", locale)
                      ] }),
                      !selectedItem ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "p",
                        {
                          className: "text-xs text-muted-foreground",
                          "data-ocid": "doctor.workspace.timeline.empty_state",
                          children: str("timelineSelectPrompt", locale)
                        }
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsx(ConsultationTimeline, { patientId: selectedItem.patientId })
                    ]
                  }
                )
              ]
            }
          )
        ] })
      ] })
    }
  );
}
function SoapSection({
  label,
  ocid,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-ocid": ocid,
      className: "rounded-lg border border-primary/20 bg-primary/5 p-3",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-primary mb-2 text-xs font-semibold uppercase tracking-wide", children: label }),
        children
      ]
    }
  );
}
function SignatureStatusBadge({ status }) {
  const t = useT();
  if (!status || status === "draft") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "span",
      {
        className: "bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs",
        "data-ocid": "doctor.workspace.signature.draft",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3 w-3", "aria-hidden": true }),
          t("doctor.workspace.statuses.draft")
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      className: "bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
      "data-ocid": `doctor.workspace.signature.${status}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Signature, { className: "h-3 w-3", "aria-hidden": true }),
        t(`doctor.workspace.statuses.${status}`)
      ]
    }
  );
}
function ConsultationTimeline({ patientId }) {
  const locale = useI18nStore((s) => s.locale);
  const { actor } = useBackend();
  const ws = reactExports.useMemo(() => actor ? asDoctorWorkspace(actor) : null, [actor]);
  const { data, isLoading } = useQuery({
    queryKey: ["consultation-timeline", patientId],
    queryFn: async () => {
      var _a;
      if (!ws) return [];
      try {
        const res = await ((_a = ws.listPatientTimeline) == null ? void 0 : _a.call(ws, patientId));
        if (!res) return [];
        const unwrapped = unwrap(res);
        return Array.isArray(unwrapped) ? unwrapped : [];
      } catch {
        return [];
      }
    },
    enabled: !!ws && !!patientId
  });
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "flex items-center justify-center py-4",
        "data-ocid": "doctor.workspace.timeline.loading_state",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          LoaderCircle,
          {
            className: "h-4 w-4 animate-spin text-muted-foreground",
            "aria-hidden": true
          }
        )
      }
    );
  }
  if (!data || data.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "p",
      {
        className: "text-xs text-muted-foreground",
        "data-ocid": "doctor.workspace.timeline.empty_state",
        children: str("timelineEmpty", locale)
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "space-y-3", "data-ocid": "doctor.workspace.timeline.list", children: data.map((entry, i) => {
    const e = entry;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "li",
      {
        className: "relative pl-5",
        "data-ocid": `doctor.workspace.timeline.item.${i}`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "absolute left-0 top-1 h-2 w-2 rounded-full bg-primary",
              "aria-hidden": true
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "absolute bottom-[-12px] left-[3px] top-3 w-px bg-border",
              "aria-hidden": true
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: e.timestamp ? new Date(e.timestamp).toLocaleString() : "" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-foreground", children: e.summary ?? "" }),
          e.diagnoses && e.diagnoses.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 flex flex-wrap gap-1", children: e.diagnoses.map((d) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px]",
              children: d.code
            },
            d.code
          )) })
        ]
      },
      e.timestamp ?? i
    );
  }) });
}
export {
  DoctorWorkspacePage as default
};
