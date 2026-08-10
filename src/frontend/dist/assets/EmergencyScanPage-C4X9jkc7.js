import { u as useT, r as reactExports, j as jsxRuntimeExports } from "./index-DYgF3ZOO.js";
import { u as useEmergencyFacialLookup, a as useFastTrackEmergencyAdmission, E as EmergencyScanner } from "./useEmergencyScan-Dl_c90jm.js";
const CONFIDENCE_THRESHOLD = 85;
function EmergencyScanPage() {
  var _a;
  const t = useT();
  const lookup = useEmergencyFacialLookup();
  const fastTrack = useFastTrackEmergencyAdmission();
  const [practitionerId, setPractitionerId] = reactExports.useState("");
  const [facilityMflCode, setFacilityMflCode] = reactExports.useState("");
  const [hospitalId, setHospitalId] = reactExports.useState("");
  const [phase, setPhase] = reactExports.useState("idle");
  const [match, setMatch] = reactExports.useState(null);
  const [healthFile, setHealthFile] = reactExports.useState(null);
  const [confidencePct, setConfidencePct] = reactExports.useState(0);
  const [errorMessage, setErrorMessage] = reactExports.useState("");
  const [encounterId, setEncounterId] = reactExports.useState(null);
  const operator = {
    practitionerId: practitionerId.trim(),
    facilityMflCode: facilityMflCode.trim()
  };
  const handleCapture = async (_blob) => {
    setEncounterId(null);
    setMatch(null);
    setHealthFile(null);
    setConfidencePct(0);
    setErrorMessage("");
    setPhase("matching");
    try {
      const result = await lookup.mutateAsync({
        capturedEmbedding: [],
        operator
      });
      if (result.__kind__ === "match") {
        const m = result.match;
        const pct = Number(m.confidence ?? 0n);
        setMatch(m);
        setConfidencePct(pct);
        if (pct > CONFIDENCE_THRESHOLD && m.healthFile) {
          setHealthFile(m.healthFile);
          setPhase("matched");
        } else {
          setPhase("noMatch");
        }
      } else {
        setPhase("noMatch");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Facial lookup failed."
      );
      setPhase("error");
    }
  };
  const handleFastTrack = async () => {
    if (!match || !hospitalId.trim()) return;
    try {
      const result = await fastTrack.mutateAsync({
        patientId: match.patientId,
        hospitalId: BigInt(hospitalId.trim()),
        operator
      });
      setEncounterId(result.encounterId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Fast-track admission failed."
      );
    }
  };
  const isMatching = phase === "matching";
  const isMatched = phase === "matched" && !!healthFile;
  const isNoMatch = phase === "noMatch";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8",
      "data-ocid": "emergency.scan.page",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "mb-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-emergency text-emergency-foreground shadow-crimson", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "svg",
            {
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "2",
              strokeLinecap: "round",
              strokeLinejoin: "round",
              className: "h-5 w-5",
              "aria-hidden": "true",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M22 12h-4l-3 9L9 3l-3 9H2" })
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-bold text-foreground", children: t("emergency.scan.title") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-muted-foreground", children: t("emergency.scan.matching") })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-2xl border border-border bg-card p-4 shadow-subtle",
                "data-ocid": "emergency.scan.operator_panel",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground", children: "Operator context" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex flex-col gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-body text-xs font-medium text-foreground", children: "Practitioner ID (SHA PUID)" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          type: "text",
                          value: practitionerId,
                          onChange: (e) => setPractitionerId(e.target.value),
                          placeholder: "e.g. SHA-PR-000123",
                          className: "h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          "data-ocid": "emergency.scan.operator.practitioner_input"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex flex-col gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-body text-xs font-medium text-foreground", children: "Facility MFL code" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          type: "text",
                          value: facilityMflCode,
                          onChange: (e) => setFacilityMflCode(e.target.value),
                          placeholder: "e.g. 12345",
                          className: "h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          "data-ocid": "emergency.scan.operator.facility_input"
                        }
                      )
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(EmergencyScanner, { onCapture: handleCapture, disabled: isMatching }),
            isMatching && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-3 rounded-xl border border-emergency bg-emergency-soft px-4 py-3",
                "data-ocid": "emergency.scan.matching_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-frame-pulse h-3 w-3 rounded-full border-2 border-emergency" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm font-medium text-emergency", children: t("emergency.scan.matching") })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "flex flex-col gap-4", children: [
            phase === "idle" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-6 text-center",
                "data-ocid": "emergency.scan.idle_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2",
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                      className: "h-6 w-6",
                      "aria-hidden": "true",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "11", cy: "11", r: "8" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "21", y1: "21", x2: "16.65", y2: "16.65" })
                      ]
                    }
                  ) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-muted-foreground", children: "Capture a patient photo to begin the facial lookup." })
                ]
              }
            ),
            phase === "error" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-2xl border border-nomatch bg-nomatch p-5",
                "data-ocid": "emergency.scan.error_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mb-2 font-display text-base font-semibold text-nomatch-foreground", children: t("common.error") }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-nomatch-foreground/80", children: errorMessage }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setPhase("idle"),
                      className: "mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-nomatch bg-card px-4 font-body text-sm font-semibold text-foreground transition-smooth hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "data-ocid": "emergency.scan.error.dismiss_button",
                      children: t("common.retry")
                    }
                  )
                ]
              }
            ),
            isNoMatch && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-2xl border border-nomatch bg-nomatch p-6",
                "data-ocid": "emergency.scan.nomatch_state",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card text-nomatch-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      strokeWidth: "2",
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                      className: "h-6 w-6",
                      "aria-hidden": "true",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "10" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "4.93", y1: "4.93", x2: "19.07", y2: "19.07" })
                      ]
                    }
                  ) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mb-2 font-display text-lg font-semibold text-nomatch-foreground", children: "No confident match" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-nomatch-foreground/80", children: t("emergency.scan.noMatch") }),
                  match && confidencePct > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1 flex justify-between font-body text-xs text-nomatch-foreground/70", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("emergency.scan.confidence") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        confidencePct,
                        "%"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 w-full overflow-hidden rounded-full bg-confidence-track", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "confidence-fill-grow h-full rounded-full bg-confidence-fill-low",
                        style: {
                          "--confidence-pct": `${confidencePct}%`,
                          width: `${confidencePct}%`
                        }
                      }
                    ) })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setPhase("idle"),
                      className: "mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-nomatch bg-card px-4 font-body text-sm font-semibold text-foreground transition-smooth hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "data-ocid": "emergency.scan.nomatch.reset_button",
                      children: "Scan again"
                    }
                  )
                ]
              }
            ),
            isMatched && healthFile && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "critical-file-unlock rounded-2xl border border-critical-file bg-critical-file p-6 shadow-critical-file",
                "data-ocid": "emergency.scan.match_panel",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1 flex justify-between font-body text-xs text-muted-foreground", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("emergency.scan.confidence") }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono font-semibold text-success", children: [
                        confidencePct,
                        "%"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 w-full overflow-hidden rounded-full bg-confidence-track", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "confidence-fill-grow h-full rounded-full bg-confidence-fill-high",
                        style: {
                          "--confidence-pct": `${confidencePct}%`,
                          width: `${confidencePct}%`
                        }
                      }
                    ) })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-start gap-3 border-b border-border pb-4", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "svg",
                      {
                        viewBox: "0 0 24 24",
                        fill: "none",
                        stroke: "currentColor",
                        strokeWidth: "2",
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                        className: "h-5 w-5",
                        "aria-hidden": "true",
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M20 6L9 17l-5-5" })
                      }
                    ) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "font-display text-lg font-bold text-foreground", children: [
                        t("emergency.criticalFile.fullName"),
                        ":",
                        " ",
                        healthFile.fullName
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-xs text-muted-foreground", children: [
                        t("emergency.criticalFile.crId"),
                        ":",
                        " ",
                        healthFile.crIdOrShaNumber
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: "grid gap-4 sm:grid-cols-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Field,
                      {
                        label: t("emergency.criticalFile.bloodType"),
                        value: healthFile.bloodType ?? "—",
                        accent: true
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Field,
                      {
                        label: t("emergency.criticalFile.nextOfKin"),
                        value: healthFile.nextOfKin ?? "—"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ListField,
                      {
                        label: t("emergency.criticalFile.emergencyContacts"),
                        items: healthFile.emergencyContacts
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ListField,
                      {
                        label: t("emergency.criticalFile.allergies"),
                        items: healthFile.allergies,
                        danger: true
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ListField,
                      {
                        label: t("emergency.criticalFile.chronicConditions"),
                        items: healthFile.chronicConditions
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      ListField,
                      {
                        label: t("emergency.criticalFile.preAuthorizations"),
                        items: healthFile.preAuthorizations
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 border-t border-border pt-5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "mb-2 flex flex-col gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-body text-xs font-medium text-foreground", children: "Destination hospital ID" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          type: "text",
                          value: hospitalId,
                          onChange: (e) => setHospitalId(e.target.value),
                          placeholder: "e.g. HOSP-001",
                          className: "h-10 rounded-lg border border-input bg-background px-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          "data-ocid": "emergency.scan.hospital_input"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        type: "button",
                        onClick: handleFastTrack,
                        disabled: fastTrack.isPending || !hospitalId.trim() || !!encounterId,
                        className: "fast-track-pulse mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-fast-track font-body text-sm font-bold text-emergency-foreground shadow-fast-track transition-smooth hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                        "data-ocid": "emergency.scan.fast_track_button",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "svg",
                            {
                              viewBox: "0 0 24 24",
                              fill: "none",
                              stroke: "currentColor",
                              strokeWidth: "2",
                              strokeLinecap: "round",
                              strokeLinejoin: "round",
                              className: "h-4 w-4",
                              "aria-hidden": "true",
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx("polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" })
                            }
                          ),
                          t("emergency.scan.fastTrack")
                        ]
                      }
                    ),
                    fastTrack.isPending && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 font-body text-xs text-muted-foreground", children: "Generating FHIR Emergency Encounter…" }),
                    encounterId && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "mt-3 rounded-lg border border-success/40 bg-success/10 px-4 py-3",
                        "data-ocid": "emergency.scan.encounter_success",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-xs text-muted-foreground", children: "Encounter created" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-sm font-semibold text-success", children: encounterId })
                        ]
                      }
                    ),
                    fastTrack.isError && !encounterId && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 font-body text-xs text-destructive", children: ((_a = fastTrack.error) == null ? void 0 : _a.message) ?? "Fast-track admission failed." })
                  ] })
                ]
              }
            )
          ] })
        ] })
      ]
    }
  );
}
function Field({
  label,
  value,
  accent = false
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "font-body text-xs font-medium uppercase tracking-wide text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "dd",
      {
        className: `mt-1 font-display text-base font-semibold ${accent ? "text-critical-file-accent" : "text-foreground"}`,
        children: value
      }
    )
  ] });
}
function ListField({
  label,
  items,
  danger = false
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sm:col-span-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "font-body text-xs font-medium uppercase tracking-wide text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "mt-1.5 flex flex-wrap gap-1.5", children: items.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-body text-sm text-muted-foreground", children: "—" }) : items.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: `inline-flex items-center rounded-full border px-2.5 py-0.5 font-body text-xs font-medium ${danger ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-border bg-muted text-foreground"}`,
        children: item
      },
      item
    )) })
  ] });
}
export {
  EmergencyScanPage as default
};
