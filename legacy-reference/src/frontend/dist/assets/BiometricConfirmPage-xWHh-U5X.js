import { u as useT, c as useBackend, r as reactExports, j as jsxRuntimeExports, bM as Fingerprint, bN as User, t as ShieldCheck, az as Building2, L as LoaderCircle, A as CircleCheck, F as CircleX, bO as RotateCcw, bP as asNewFeatures } from "./index-DYgF3ZOO.js";
import { B as BiometricScanner } from "./BiometricScanner-CISUO61f.js";
function BiometricConfirmPage() {
  const t = useT();
  const { actor } = useBackend();
  const [patientId, setPatientId] = reactExports.useState("");
  const [practitionerId, setPractitionerId] = reactExports.useState("");
  const [facilityMflCode, setFacilityMflCode] = reactExports.useState("");
  const [capturedBlob, setCapturedBlob] = reactExports.useState(null);
  const [capturedUrl, setCapturedUrl] = reactExports.useState("");
  const [verifyState, setVerifyState] = reactExports.useState("idle");
  const [confidence, setConfidence] = reactExports.useState(0);
  const [errorMsg, setErrorMsg] = reactExports.useState("");
  const handleCapture = (blob) => {
    setCapturedBlob(blob);
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(URL.createObjectURL(blob));
    setVerifyState("idle");
    setConfidence(0);
    setErrorMsg("");
  };
  const canSubmit = !!actor && patientId.trim().length > 0 && practitionerId.trim().length > 0 && facilityMflCode.trim().length > 0 && !!capturedBlob && verifyState !== "pending";
  const handleVerify = async () => {
    if (!actor || !canSubmit) return;
    setVerifyState("pending");
    setErrorMsg("");
    setConfidence(0);
    try {
      const newFeatures = asNewFeatures(actor);
      const result = await newFeatures.biometricConfirmation({
        patientId: BigInt(patientId.trim()),
        capturedEmbedding: [],
        operator: {
          practitionerId: practitionerId.trim(),
          facilityMflCode: facilityMflCode.trim()
        }
      });
      const conf = Number(result.confidence ?? 0n);
      setConfidence(conf);
      setVerifyState(result.verified ? "confirmed" : "failed");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verification request failed."
      );
      setVerifyState("failed");
    }
  };
  const handleRetry = () => {
    setVerifyState("idle");
    setConfidence(0);
    setErrorMsg("");
  };
  const confidencePct = Math.min(100, Math.max(0, Math.round(confidence)));
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "min-h-screen bg-background",
      "data-ocid": "biometric_confirm.page",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-10", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "mb-8", "data-ocid": "biometric_confirm.header", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Fingerprint, { className: "h-6 w-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-semibold text-foreground", children: t("biometric.verify") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: t("biometric.verify_subtitle") ?? "Camera-based facial identity confirmation" })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6 lg:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "section",
            {
              className: "space-y-5 rounded-2xl border border-border bg-card p-5 shadow-subtle",
              "data-ocid": "biometric_confirm.form_section",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "label",
                    {
                      htmlFor: "patient-id",
                      className: "flex items-center gap-1.5 text-sm font-medium text-foreground",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(User, { className: "h-3.5 w-3.5 text-muted-foreground" }),
                        t("biometric.patient_id") ?? "Patient ID"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      id: "patient-id",
                      type: "text",
                      value: patientId,
                      onChange: (e) => setPatientId(e.target.value),
                      disabled: verifyState === "pending",
                      placeholder: "e.g. PAT-001234",
                      className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60",
                      "data-ocid": "biometric_confirm.patient_id_input"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "label",
                      {
                        htmlFor: "practitioner-id",
                        className: "flex items-center gap-1.5 text-sm font-medium text-foreground",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-3.5 w-3.5 text-muted-foreground" }),
                          t("biometric.practitioner_id") ?? "Practitioner PUID"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        id: "practitioner-id",
                        type: "text",
                        value: practitionerId,
                        onChange: (e) => setPractitionerId(e.target.value),
                        disabled: verifyState === "pending",
                        placeholder: "e.g. PRAC-789",
                        className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60",
                        "data-ocid": "biometric_confirm.practitioner_id_input"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "label",
                      {
                        htmlFor: "facility-mfl",
                        className: "flex items-center gap-1.5 text-sm font-medium text-foreground",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { className: "h-3.5 w-3.5 text-muted-foreground" }),
                          t("biometric.facility_mfl") ?? "Facility MFL Code"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        id: "facility-mfl",
                        type: "text",
                        value: facilityMflCode,
                        onChange: (e) => setFacilityMflCode(e.target.value),
                        disabled: verifyState === "pending",
                        placeholder: "e.g. 20456",
                        className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60",
                        "data-ocid": "biometric_confirm.facility_mfl_input"
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-medium text-foreground", children: t("biometric.capture_label") ?? "Capture facial image" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    BiometricScanner,
                    {
                      onCapture: handleCapture,
                      disabled: verifyState === "pending"
                    }
                  ),
                  capturedUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 rounded-md border border-border bg-muted/40 p-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "img",
                      {
                        src: capturedUrl,
                        alt: t("biometric.captured_image_alt") ?? "Captured facial preview",
                        className: "h-14 w-14 rounded-md object-cover"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: t("biometric.captured_ready") ?? "Image captured and ready for verification." })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: handleVerify,
                    disabled: !canSubmit,
                    className: "inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                    "data-ocid": "biometric_confirm.verify_button",
                    children: [
                      verifyState === "pending" ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-4 w-4" }),
                      verifyState === "pending" ? t("biometric.verifying") ?? "Verifying..." : t("biometric.verify")
                    ]
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "aside",
            {
              className: "rounded-2xl border border-border bg-card p-5 shadow-subtle",
              "data-ocid": "biometric_confirm.result_panel",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mb-4 font-display text-lg font-semibold text-foreground", children: t("biometric.result_title") ?? "Verification result" }),
                verifyState === "idle" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex h-64 flex-col items-center justify-center gap-3 text-center text-muted-foreground",
                    "data-ocid": "biometric_confirm.result_idle",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Fingerprint, { className: "h-10 w-10 opacity-50" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: t("biometric.result_idle_hint") ?? "Complete the form and capture a facial image to begin verification." })
                    ]
                  }
                ),
                verifyState === "pending" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-pending/40 bg-biometric-pending-soft/30 p-6 text-center",
                    "data-ocid": "biometric_confirm.result_pending",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-10 w-10 animate-spin text-biometric-pending" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium text-biometric-pending-foreground", children: t("biometric.pending") ?? "Verifying identity..." }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: t("biometric.pending_hint") ?? "Matching facial biometrics against patient record." })
                    ]
                  }
                ),
                verifyState === "confirmed" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-match/50 bg-biometric-match-soft/30 p-6 text-center",
                    "data-ocid": "biometric_confirm.result_confirmed",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-12 w-12 text-biometric-match" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-xl font-semibold text-biometric-match-foreground", children: t("biometric.confirmed") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-full bg-biometric-match/15 px-4 py-1.5 text-sm font-medium text-biometric-match-foreground", children: [
                        t("biometric.confidence"),
                        ": ",
                        confidencePct,
                        "%"
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: t("biometric.confirmed_hint") ?? "Patient identity confirmed. Proceed with the clinical workflow." })
                    ]
                  }
                ),
                verifyState === "failed" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-biometric-nomatch/50 bg-biometric-nomatch-soft/30 p-6 text-center",
                    "data-ocid": "biometric_confirm.result_failed",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-12 w-12 text-biometric-nomatch" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-xl font-semibold text-biometric-nomatch-foreground", children: t("biometric.failed") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-full bg-biometric-nomatch/15 px-4 py-1.5 text-sm font-medium text-biometric-nomatch-foreground", children: [
                        t("biometric.confidence"),
                        ": ",
                        confidencePct,
                        "%"
                      ] }),
                      errorMsg ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-biometric-nomatch-foreground", children: errorMsg }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: t("biometric.failed_hint") ?? "Identity could not be confirmed. Recapture and retry." }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          onClick: handleRetry,
                          className: "inline-flex items-center gap-2 rounded-md border border-biometric-nomatch/40 bg-background px-4 py-2 text-sm font-medium text-biometric-nomatch-foreground transition hover:bg-biometric-nomatch-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          "data-ocid": "biometric_confirm.retry_button",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-4 w-4" }),
                            t("biometric.retry") ?? "Retry"
                          ]
                        }
                      )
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
export {
  BiometricConfirmPage as default
};
