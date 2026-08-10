import { r as reactExports, j as jsxRuntimeExports, c as useBackend, e as useMutation, bP as asNewFeatures } from "./index-DYgF3ZOO.js";
function EmergencyScanner({
  onCapture,
  disabled = false
}) {
  const videoRef = reactExports.useRef(null);
  const streamRef = reactExports.useRef(null);
  const [status, setStatus] = reactExports.useState({ kind: "idle" });
  const stopStream = reactExports.useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);
  const startCamera = reactExports.useCallback(async () => {
    var _a;
    setStatus({ kind: "starting" });
    try {
      if (!((_a = navigator.mediaDevices) == null ? void 0 : _a.getUserMedia)) {
        setStatus({
          kind: "error",
          message: "Camera API is not available in this browser. Use HTTPS and a camera-equipped device."
        });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
        });
      }
      setStatus({ kind: "live" });
    } catch (err) {
      const e = err;
      let message = "Could not access the camera.";
      if ((e == null ? void 0 : e.name) === "NotAllowedError" || (e == null ? void 0 : e.name) === "PermissionDeniedError") {
        message = "Camera permission was denied. Enable camera access in your browser settings and retry.";
      } else if ((e == null ? void 0 : e.name) === "NotFoundError" || (e == null ? void 0 : e.name) === "DevicesNotFoundError") {
        message = "No camera device was found on this machine.";
      } else if ((e == null ? void 0 : e.name) === "NotReadableError") {
        message = "The camera is in use by another application.";
      } else if (e == null ? void 0 : e.message) {
        message = e.message;
      }
      setStatus({ kind: "error", message });
    }
  }, []);
  reactExports.useEffect(() => {
    void startCamera();
    return () => stopStream();
  }, [startCamera, stopStream]);
  const handleCapture = reactExports.useCallback(() => {
    if (disabled) return;
    const video = videoRef.current;
    if (!video || status.kind !== "live") return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(blob);
      },
      "image/jpeg",
      0.92
    );
  }, [disabled, onCapture, status.kind]);
  const isLive = status.kind === "live";
  const isStarting = status.kind === "starting";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative w-full overflow-hidden rounded-2xl border border-emergency bg-scanner-surface shadow-crimson-lg",
      "data-ocid": "emergency.scanner",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative aspect-[4/3] w-full", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "video",
            {
              ref: videoRef,
              playsInline: true,
              muted: true,
              autoPlay: true,
              className: "h-full w-full object-cover",
              "aria-label": "Emergency patient camera viewfinder"
            }
          ),
          isLive && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-frame-corner scanner-frame-corner-tl scanner-frame-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-frame-corner scanner-frame-corner-tr scanner-frame-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-frame-corner scanner-frame-corner-bl scanner-frame-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-frame-corner scanner-frame-corner-br scanner-frame-pulse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "scanner-scanline" })
          ] }),
          isStarting && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-scanner-surface", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-3 text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-10 w-10 animate-spin rounded-full border-2 border-scanner-frame border-t-transparent" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-scanner-surface-foreground/80", children: "Starting camera…" })
          ] }) }),
          status.kind === "error" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "absolute inset-0 flex items-center justify-center bg-scanner-surface p-6",
              "data-ocid": "emergency.scanner.error_state",
              children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-sm text-center", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-nomatch text-nomatch-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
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
                      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "1", y1: "1", x2: "23", y2: "23" })
                    ]
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-sm text-nomatch-foreground", children: status.message }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => void startCamera(),
                    className: "mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-emergency px-4 font-body text-sm font-semibold text-emergency-foreground transition-smooth hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    "data-ocid": "emergency.scanner.retry_button",
                    children: "Retry camera"
                  }
                )
              ] })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-body text-xs text-muted-foreground", children: isLive ? "Frame the patient's face inside the brackets, then capture." : isStarting ? "Starting camera…" : "Camera offline." }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleCapture,
              disabled: disabled || !isLive,
              className: "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-emergency px-5 font-body text-sm font-semibold text-emergency-foreground shadow-crimson transition-smooth hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
              "data-ocid": "emergency.scanner.capture_button",
              "aria-label": "Capture patient photo",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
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
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "13", r: "4" })
                    ]
                  }
                ),
                "Capture"
              ]
            }
          )
        ] })
      ]
    }
  );
}
function useEmergencyFacialLookup() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).emergencyFacialLookup(input);
    }
  });
}
function useFastTrackEmergencyAdmission() {
  const { actor } = useBackend();
  return useMutation({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).fastTrackEmergencyAdmission(input);
    }
  });
}
export {
  EmergencyScanner as E,
  useFastTrackEmergencyAdmission as a,
  useEmergencyFacialLookup as u
};
