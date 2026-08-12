import { Camera, CameraOff, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface BiometricScannerProps {
  onCapture: (blob: Blob) => void;
  disabled?: boolean;
}

type CameraStatus =
  | "idle"
  | "requesting"
  | "live"
  | "denied"
  | "error"
  | "unavailable";

const ERROR_MESSAGES: Record<CameraStatus, string> = {
  idle: "",
  requesting: "Requesting camera access...",
  live: "",
  denied:
    "Camera permission denied. Please allow camera access in your browser settings and retry.",
  error:
    "Unable to start the camera. Please ensure no other app is using it and retry.",
  unavailable: "No camera device found on this device.",
};

export default function BiometricScanner({
  onCapture,
  disabled = false,
}: BiometricScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [capturing, setCapturing] = useState<boolean>(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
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
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          /* autoplay may require a user gesture; ignore */
        });
      }
      setStatus("live");
    } catch (err) {
      const name = (err as DOMException)?.name;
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

  useEffect(() => {
    if (!disabled) {
      void startCamera();
    }
    return () => {
      stopStream();
    };
  }, [disabled, startCamera, stopStream]);

  useEffect(() => {
    if (disabled) {
      stopStream();
      setStatus("idle");
    }
  }, [disabled, stopStream]);

  const handleCapture = useCallback(() => {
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
      // Mirror horizontally to match the on-screen viewfinder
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
        0.92,
      );
    } catch {
      setCapturing(false);
    }
  }, [onCapture, status, capturing]);

  const handleRetry = useCallback(() => {
    stopStream();
    void startCamera();
  }, [startCamera, stopStream]);

  const isLive = status === "live";
  const isRequesting = status === "requesting";
  const hasError =
    status === "denied" || status === "error" || status === "unavailable";

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-border bg-card shadow-subtle"
      data-ocid="biometric.scanner"
    >
      <div className="relative aspect-[4/3] w-full bg-black/90">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${isLive ? "scale-x-[-1]" : "opacity-0"}`}
          data-ocid="biometric.scanner.viewfinder"
        />

        {/* Pulse overlay while live */}
        {isLive && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <div className="biometric-pulse-ring" />
            <div className="absolute inset-8 rounded-full border-2 border-biometric-match/70 animate-biometric-pulse" />
            <div className="absolute inset-16 rounded-full border border-biometric-match/40 animate-biometric-pulse [animation-delay:300ms]" />
          </div>
        )}

        {/* Requesting state */}
        {isRequesting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-biometric-pending" />
            <p className="text-sm">Requesting camera access...</p>
          </div>
        )}

        {/* Error state */}
        {hasError && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 p-6 text-center"
            data-ocid="biometric.scanner.error_state"
          >
            <CameraOff className="h-10 w-10 text-biometric-nomatch" />
            <p className="text-sm text-foreground">{errorMsg}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              data-ocid="biometric.scanner.retry_button"
            >
              <RefreshCw className="h-4 w-4" />
              Retry camera
            </button>
          </div>
        )}
      </div>

      {/* Capture control */}
      <div className="flex items-center justify-between gap-3 border-t border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isLive
                ? "bg-biometric-match"
                : isRequesting
                  ? "bg-biometric-pending"
                  : "bg-biometric-nomatch"
            }`}
          />
          <span>
            {isLive ? "Camera live" : isRequesting ? "Starting" : "Camera off"}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCapture}
          disabled={!isLive || disabled || capturing}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          data-ocid="biometric.scanner.capture_button"
        >
          {capturing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          {capturing ? "Capturing..." : "Capture"}
        </button>
      </div>
    </div>
  );
}
