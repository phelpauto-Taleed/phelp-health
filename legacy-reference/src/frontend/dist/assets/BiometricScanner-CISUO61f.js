import { H as createLucideIcon, r as reactExports, j as jsxRuntimeExports, L as LoaderCircle, a5 as RefreshCw, cV as Camera } from "./index-DYgF3ZOO.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["line", { x1: "2", x2: "22", y1: "2", y2: "22", key: "a6p6uj" }],
  ["path", { d: "M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16", key: "qmtpty" }],
  ["path", { d: "M9.5 4h5L17 7h3a2 2 0 0 1 2 2v7.5", key: "1ufyfc" }],
  ["path", { d: "M14.121 15.121A3 3 0 1 1 9.88 10.88", key: "11zox6" }]
];
const CameraOff = createLucideIcon("camera-off", __iconNode);
const ERROR_MESSAGES = {
  denied: "Camera permission denied. Please allow camera access in your browser settings and retry.",
  error: "Unable to start the camera. Please ensure no other app is using it and retry.",
  unavailable: "No camera device found on this device."
};
function BiometricScanner({
  onCapture,
  disabled = false
}) {
  const videoRef = reactExports.useRef(null);
  const streamRef = reactExports.useRef(null);
  const [status, setStatus] = reactExports.useState("idle");
  const [errorMsg, setErrorMsg] = reactExports.useState("");
  const [capturing, setCapturing] = reactExports.useState(false);
  const stopStream = reactExports.useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);
  const startCamera = reactExports.useCallback(async () => {
    var _a;
    if (typeof navigator === "undefined" || !((_a = navigator.mediaDevices) == null ? void 0 : _a.getUserMedia)) {
      setStatus("unavailable");
      setErrorMsg(ERROR_MESSAGES.unavailable);
      return;
    }
    setStatus("requesting");
    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
        });
      }
      setStatus("live");
    } catch (err) {
      const name = err == null ? void 0 : err.name;
      if (name === "NotAllowedError" || name === "SecurityError") {
        setStatus("denied");
        setErrorMsg(ERROR_MESSAGES.denied);
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setStatus("unavailable");
        setErrorMsg(ERROR_MESSAGES.unavailable);
      } else {
        setStatus("error");
        setErrorMsg(ERROR_MESSAGES.error);
      }
    }
  }, []);
  reactExports.useEffect(() => {
    if (!disabled) {
      void startCamera();
    }
    return () => {
      stopStream();
    };
  }, [disabled, startCamera, stopStream]);
  reactExports.useEffect(() => {
    if (disabled) {
      stopStream();
      setStatus("idle");
    }
  }, [disabled, stopStream]);
  const handleCapture = reactExports.useCallback(() => {
    const video = videoRef.current;
    if (!video || status !== "live" || capturing) return;
    setCapturing(true);
    try {
      const width = video.videoWidth || 640;
      const height = video.videoHeight || 480;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setCapturing(false);
        return;
      }
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          setCapturing(false);
          if (blob) {
            onCapture(blob);
          }
        },
        "image/jpeg",
        0.92
      );
    } catch {
      setCapturing(false);
    }
  }, [onCapture, status, capturing]);
  const handleRetry = reactExports.useCallback(() => {
    stopStream();
    void startCamera();
  }, [startCamera, stopStream]);
  const isLive = status === "live";
  const isRequesting = status === "requesting";
  const hasError = status === "denied" || status === "error" || status === "unavailable";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative w-full overflow-hidden rounded-2xl border border-border bg-card shadow-subtle",
      "data-ocid": "biometric.scanner",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative aspect-[4/3] w-full bg-black/90", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "video",
            {
              ref: videoRef,
              playsInline: true,
              muted: true,
              className: `h-full w-full object-cover ${isLive ? "scale-x-[-1]" : "opacity-0"}`,
              "data-ocid": "biometric.scanner.viewfinder"
            }
          ),
          isLive && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "pointer-events-none absolute inset-0 flex items-center justify-center",
              "aria-hidden": "true",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "biometric-pulse-ring" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-8 rounded-full border-2 border-biometric-match/70 animate-biometric-pulse" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-16 rounded-full border border-biometric-match/40 animate-biometric-pulse [animation-delay:300ms]" })
              ]
            }
          ),
          isRequesting && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-8 w-8 animate-spin text-biometric-pending" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", children: "Requesting camera access..." })
          ] }),
          hasError && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 p-6 text-center",
              "data-ocid": "biometric.scanner.error_state",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CameraOff, { className: "h-10 w-10 text-biometric-nomatch" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-foreground", children: errorMsg }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: handleRetry,
                    className: "inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    "data-ocid": "biometric.scanner.retry_button",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-4 w-4" }),
                      "Retry camera"
                    ]
                  }
                )
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: `inline-block h-2 w-2 rounded-full ${isLive ? "bg-biometric-match" : isRequesting ? "bg-biometric-pending" : "bg-biometric-nomatch"}`
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isLive ? "Camera live" : isRequesting ? "Starting" : "Camera off" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleCapture,
              disabled: !isLive || disabled || capturing,
              className: "inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
              "data-ocid": "biometric.scanner.capture_button",
              children: [
                capturing ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "h-4 w-4" }),
                capturing ? "Capturing..." : "Capture"
              ]
            }
          )
        ] })
      ]
    }
  );
}
export {
  BiometricScanner as B
};
