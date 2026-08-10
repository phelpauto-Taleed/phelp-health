import { useBackend } from "@/hooks/use-backend";
import {
  type Patient,
  type PatientId,
  type PhotoMetadata,
  type StorePhotoInput,
  asNewFeatures,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const photoKey = (patientId: PatientId) =>
  ["patient-photo", patientId] as const;

/** Result of `storePatientPhoto` — the updated patient record or an error. */
type StorePatientPhotoResult =
  | { __kind__: "ok"; ok: Patient }
  | { __kind__: "err"; err: unknown };

/**
 * usePatientPhoto — loads a patient's stored profile photo metadata
 * (blob, content type, captured-at timestamp). Returns null when no
 * photo has been stored yet. The raw blob is carried inline on the
 * metadata so the badge can render it directly via an object URL.
 */
export function usePatientPhoto(patientId: PatientId | null) {
  const { actor } = useBackend();
  return useQuery<PhotoMetadata | null>({
    queryKey: patientId ? photoKey(patientId) : ["patient-photo", "none"],
    queryFn: async () => {
      if (!actor || !patientId) return null;
      return asNewFeatures(actor).getPatientPhoto(patientId);
    },
    enabled: !!actor && patientId !== null,
  });
}

/**
 * useStorePatientPhoto — stores a patient profile photo (blob + embedding +
 * metadata) via the platform object-storage extension. The embedding is
 * later used by `emergencyFacialLookup` to match an unconscious patient
 * against stored photos. Unwraps the `Result<Patient>` return, extracts
 * the `photoMetadata` from the updated patient record, and invalidates the
 * patient's photo query on success.
 */
export function useStorePatientPhoto() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    PhotoMetadata | null,
    Error,
    { patientId: PatientId; input: StorePhotoInput }
  >({
    mutationFn: async ({ patientId, input }) => {
      if (!actor) throw new Error("Backend not ready");
      const result = (await asNewFeatures(actor).storePatientPhoto(
        patientId,
        input,
      )) as StorePatientPhotoResult;
      if (result.__kind__ === "err") {
        throw new Error("Failed to store patient photo. Please try again.");
      }
      return result.ok.photoMetadata ?? null;
    },
    onSuccess: (metadata, { patientId }) => {
      void qc.invalidateQueries({ queryKey: photoKey(patientId) });
      if (metadata) {
        void qc.setQueryData(photoKey(patientId), metadata);
      }
    },
  });
}
