import { useT } from "@/hooks/use-t";
import { useStorePatientPhoto } from "@/hooks/usePatientPhoto";
import type { PatientId, PhotoMetadata } from "@/types/new-features";
import { Camera, Loader2, RefreshCw, Upload, UserCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface PhotoUploadProps {
  /** Patient identifier (bigint-as-string). When empty, upload is disabled. */
  patientId: string;
  /** Optional callback fired after a photo is successfully stored. */
  onPhotoStored?: (metadata: PhotoMetadata) => void;
}

/**
 * PhotoUpload — circular avatar well supporting camera capture and file
 * upload. Shows a crimson progress ring during upload (photo-progress-enter
 * animation) and renders the current photo with photo-render-enter. Uses
 * native navigator.mediaDevices.getUserMedia (no @caffeineai/camera dep).
 */
export default function PhotoUpload({
  patientId,
  onPhotoStored,
}: PhotoUploadProps) {
  const t = useT();
  const storePhoto = useStorePatientPhoto();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const disabled = !patientId || patientId === "";
  const uploading = storePhoto.isPending;

  // Stop the camera stream when unmounting or when leaving capture mode.
  useEffect(() => {
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cameraActive) stopCamera();
  }, [cameraActive]);

  function stopCamera() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }

  async function startCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera not supported on this device.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      // Wait for the next tick so the video element is mounted.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError("Could not access the camera. Check permissions.");
    }
  }

  function captureFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const size = Math.min(video.videoWidth, video.videoHeight) || 480;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Center-crop to a square.
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setCameraActive(false);
        handleBlob(blob, "image/jpeg");
      },
      "image/jpeg",
      0.92,
    );
  }

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    // Reset so selecting the same file again still fires onChange.
    e.target.value = "";
    handleBlob(file, file.type);
  }

  async function handleBlob(blob: Blob, contentType: string) {
    if (disabled) return;
    // Local preview.
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    // Simulated progress ring while the mutation runs.
    setProgress(0);
    const interval = window.setInterval(() => {
      setProgress((p) => (p >= 90 ? 90 : p + 10));
    }, 120);
    try {
      const pid = BigInt(patientId) as PatientId;
      const metadata = await storePhoto.mutateAsync({
        patientId: pid,
        input: {
          photo: {
            blob: new Uint8Array(await blob.arrayBuffer()),
            contentType,
            filename: "capture.jpg",
            capturedAt: BigInt(Date.now()),
          },
          embedding: {
            vector: [] as number[],
            generatedAt: BigInt(Date.now()),
          },
        },
      });
      setProgress(100);
      toast.success(t("photo.upload.success"));
      if (metadata) onPhotoStored?.(metadata);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
      setPreviewUrl(null);
    } finally {
      window.clearInterval(interval);
      // Keep the ring full briefly, then reset.
      window.setTimeout(() => setProgress(0), 600);
    }
  }

  function retake() {
    setPreviewUrl(null);
    setProgress(0);
    startCamera();
  }

  const showProgress = uploading || progress > 0;

  return (
    <div
      className="flex flex-col items-center gap-3"
      data-ocid="photo.upload.panel"
    >
      {/* Avatar well */}
      <div
        className="relative flex size-28 items-center justify-center overflow-hidden rounded-full border-2"
        style={{
          background: "oklch(var(--photo-well))",
          borderColor: "oklch(var(--photo-well-border))",
        }}
        data-ocid="photo.upload.well"
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Patient preview"
            className="size-full object-cover"
            style={{ animation: "photo-render-enter 0.4s ease both" }}
          />
        ) : cameraActive ? (
          <video
            ref={videoRef}
            playsInline
            muted
            className="size-full object-cover"
            data-ocid="photo.upload.video"
          />
        ) : (
          <UserCircle
            className="size-12"
            style={{ color: "oklch(var(--photo-well-foreground))" }}
          />
        )}

        {/* Crimson progress ring */}
        {showProgress && (
          <svg
            className="absolute inset-0 size-full -rotate-90"
            viewBox="0 0 100 100"
            data-ocid="photo.upload.progress"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              strokeWidth="4"
              style={{ stroke: "oklch(var(--photo-progress-track))" }}
            />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 46}
              strokeDashoffset={2 * Math.PI * 46 * (1 - progress / 100)}
              style={{
                stroke: "oklch(var(--photo-progress))",
                animation: "photo-progress-enter 0.3s ease both",
                transition: "stroke-dashoffset 0.2s ease",
              }}
            />
          </svg>
        )}

        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Loader2
              className="size-6 animate-spin"
              style={{ color: "oklch(var(--photo-progress-foreground))" }}
            />
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {cameraError && (
        <p
          className="text-destructive text-xs"
          data-ocid="photo.upload.error_state"
          role="alert"
        >
          {cameraError}
        </p>
      )}

      {uploading && (
        <p
          className="text-muted-foreground text-xs"
          data-ocid="photo.upload.progress_label"
        >
          {t("photo.upload.progress")}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {cameraActive ? (
          <button
            type="button"
            onClick={captureFrame}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-white transition-smooth disabled:opacity-50"
            style={{ background: "oklch(var(--photo-capture-accent))" }}
            data-ocid="photo.upload.capture_button"
          >
            <Camera className="size-4" />
            {t("photo.upload.capture")}
          </button>
        ) : previewUrl ? (
          <button
            type="button"
            onClick={retake}
            disabled={uploading}
            className="border-input text-foreground hover:bg-accent inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-smooth disabled:opacity-50"
            data-ocid="photo.upload.retake_button"
          >
            <RefreshCw className="size-4" />
            {t("photo.upload.retake")}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={startCamera}
              disabled={disabled || uploading}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-white transition-smooth disabled:opacity-50"
              style={{ background: "oklch(var(--photo-capture-accent))" }}
              data-ocid="photo.upload.capture_button"
            >
              <Camera className="size-4" />
              {t("photo.upload.capture")}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || uploading}
              className="border-input text-foreground hover:bg-accent inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-smooth disabled:opacity-50"
              data-ocid="photo.upload.file_button"
            >
              <Upload className="size-4" />
              {t("photo.upload.file")}
            </button>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileSelected}
          data-ocid="photo.upload.file_input"
        />
      </div>
    </div>
  );
}
