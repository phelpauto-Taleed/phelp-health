import { useCallback, useEffect, useRef, useState } from "react";

/**
 * EmergencyScanner — native getUserMedia camera viewfinder for the
 * Emergency Room facial-lookup flow.
 *
 * Renders a dark viewfinder <video> with crimson corner brackets
 * (scanner-frame-corner-*), a sweeping scan-line (scanner-scanline),
 * and a Capture button that grabs a frame to a canvas and returns the
 * blob via onCapture. Camera permission errors are surfaced inline.
 *
 * No @caffeineai/camera dependency — uses navigator.mediaDevices
 * directly, per the project's verified preinstalled stack.
 */
export interface EmergencyScannerProps {
  /** Called with the captured JPEG blob when the operator taps Capture. */
  onCapture: (blob: Blob) => void;
  /** Disable the Capture button (e.g. while a lookup is in flight). */
  disabled?: boolean;
}

type CameraStatus =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "live" }
  | { kind: "error"; message: string };

export default function EmergencyScanner({
  onCapture,
  disabled = false,
}: EmergencyScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>({ kind: "idle" });

  /** Stop the live camera stream and release the track. */
  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  /** Acquire the user-facing camera and pipe it into the <video> element. */
  const startCamera = useCallback(async () => {
    setStatus({ kind: "starting" });
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus({
          kind: "error",
          message:
            "Camera API is not available in this browser. Use HTTPS and a camera-equipped device.",
        });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          /* autoplay can reject if the element isn't visible yet */
        });
      }
      setStatus({ kind: "live" });
    } catch (err) {
      const e = err as DOMException;
      let message = "Could not access the camera.";
      if (
        e?.name === "NotAllowedError" ||
        e?.name === "PermissionDeniedError"
      ) {
        message =
          "Camera permission was denied. Enable camera access in your browser settings and retry.";
      } else if (
        e?.name === "NotFoundError" ||
        e?.name === "DevicesNotFoundError"
      ) {
        message = "No camera device was found on this machine.";
      } else if (e?.name === "NotReadableError") {
        message = "The camera is in use by another application.";
      } else if (e?.message) {
        message = e.message;
      }
      setStatus({ kind: "error", message });
    }
  }, []);

  // Start on mount, stop on unmount.
  useEffect(() => {
    void startCamera();
    return () => stopStream();
  }, [startCamera, stopStream]);

  /** Capture the current video frame to a canvas and emit a JPEG blob. */
  const handleCapture = useCallback(() => {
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
      0.92,
    );
  }, [disabled, onCapture, status.kind]);

  const isLive = status.kind === "live";
  const isStarting = status.kind === "starting";

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-emergency bg-scanner-surface shadow-crimson-lg"
      data-ocid="emergency.scanner"
    >
      {/* Viewfinder */}
      <div className="relative aspect-[4/3] w-full">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="h-full w-full object-cover"
          aria-label="Emergency patient camera viewfinder"
        />

        {/* Corner brackets — visible once the stream is live */}
        {isLive && (
          <>
            <span className="scanner-frame-corner scanner-frame-corner-tl scanner-frame-pulse" />
            <span className="scanner-frame-corner scanner-frame-corner-tr scanner-frame-pulse" />
            <span className="scanner-frame-corner scanner-frame-corner-bl scanner-frame-pulse" />
            <span className="scanner-frame-corner scanner-frame-corner-br scanner-frame-pulse" />
            <span className="scanner-scanline" />
          </>
        )}

        {/* Starting overlay */}
        {isStarting && (
          <div className="absolute inset-0 flex items-center justify-center bg-scanner-surface">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="h-10 w-10 animate-spin rounded-full border-2 border-scanner-frame border-t-transparent" />
              <p className="font-body text-sm text-scanner-surface-foreground/80">
                Starting camera…
              </p>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {status.kind === "error" && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-scanner-surface p-6"
            data-ocid="emergency.scanner.error_state"
          >
            <div className="max-w-sm text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-nomatch text-nomatch-foreground">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              </div>
              <p className="font-body text-sm text-nomatch-foreground">
                {status.message}
              </p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-emergency px-4 font-body text-sm font-semibold text-emergency-foreground transition-smooth hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                data-ocid="emergency.scanner.retry_button"
              >
                Retry camera
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Capture control */}
      <div className="flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3">
        <p className="font-body text-xs text-muted-foreground">
          {isLive
            ? "Frame the patient's face inside the brackets, then capture."
            : isStarting
              ? "Starting camera…"
              : "Camera offline."}
        </p>
        <button
          type="button"
          onClick={handleCapture}
          disabled={disabled || !isLive}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-emergency px-5 font-body text-sm font-semibold text-emergency-foreground shadow-crimson transition-smooth hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          data-ocid="emergency.scanner.capture_button"
          aria-label="Capture patient photo"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          Capture
        </button>
      </div>
    </div>
  );
}
