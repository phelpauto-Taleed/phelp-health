import { usePatientPhoto } from "@/hooks/usePatientPhoto";
import type { PatientId } from "@/types/new-features";
import { UserCircle } from "lucide-react";
import { useEffect, useState } from "react";

export interface PatientPhotoBadgeProps {
  /** Patient identifier (bigint-as-string). */
  patientId: string;
  /** Badge diameter in pixels. Defaults to 56. */
  size?: number;
}

/**
 * PatientPhotoBadge — circular badge rendering the patient's stored profile
 * photo (photo-render-enter animation) or a UserCircle fallback when no photo
 * exists. Uses the photo-badge token for the frame border. Converts the
 * inline `photo.blob` (Uint8Array) to an object URL and revokes it on
 * cleanup / when the photo changes.
 */
export default function PatientPhotoBadge({
  patientId,
  size = 56,
}: PatientPhotoBadgeProps) {
  const pid: PatientId | null =
    patientId && patientId !== "" ? (BigInt(patientId) as PatientId) : null;
  const { data: photo, isLoading } = usePatientPhoto(pid);

  const dimension = { width: size, height: size };
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photo?.blob || photo.blob.length === 0) {
      setPhotoUrl(null);
      return;
    }
    // Copy into a fresh ArrayBuffer so the Blob constructor accepts the
    // Uint8Array view regardless of the underlying buffer type.
    const buffer = new ArrayBuffer(photo.blob.byteLength);
    new Uint8Array(buffer).set(photo.blob);
    const url = URL.createObjectURL(
      new Blob([buffer], { type: photo.contentType }),
    );
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (isLoading) {
    return (
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2"
        style={{
          ...dimension,
          background: "oklch(var(--photo-badge))",
          borderColor: "oklch(var(--photo-badge-border))",
        }}
        data-ocid="patient.photo.badge.loading_state"
        aria-busy="true"
      />
    );
  }

  if (!photo || !photoUrl) {
    return (
      <div
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2"
        style={{
          ...dimension,
          background: "oklch(var(--photo-badge))",
          borderColor: "oklch(var(--photo-badge-border))",
        }}
        data-ocid="patient.photo.badge.placeholder"
      >
        <UserCircle
          className="size-full"
          style={{ color: "oklch(var(--photo-well-foreground))" }}
        />
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2"
      style={{
        ...dimension,
        background: "oklch(var(--photo-badge))",
        borderColor: "oklch(var(--photo-badge-border))",
        animation: "photo-render-enter 0.4s ease both",
      }}
      data-ocid="patient.photo.badge"
    >
      <img
        src={photoUrl}
        alt="Patient profile"
        className="size-full object-cover"
      />
    </div>
  );
}
