import { useBackend } from "@/hooks/use-backend";
import {
  type FacialLookupInput,
  type FacialLookupResult,
  type FastTrackAdmissionInput,
  type FastTrackAdmissionResult,
  asNewFeatures,
} from "@/types/new-features";
import { useMutation } from "@tanstack/react-query";

/**
 * useEmergencyFacialLookup — matches a captured face embedding against
 * stored patient photo embeddings (http-outcall to a face-matching AI).
 * On a match above the confidence threshold, the critical health file is
 * unlocked for the attending clinician. Returns `#match` with the patient
 * id, confidence, and (when unlocked) the critical health file, or
 * `#noMatch` when no stored embedding is close enough.
 */
export function useEmergencyFacialLookup() {
  const { actor } = useBackend();
  return useMutation<FacialLookupResult, Error, FacialLookupInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).emergencyFacialLookup(input);
    },
  });
}

/**
 * useFastTrackEmergencyAdmission — fast-tracks an emergency admission by
 * generating a FHIR Emergency Encounter bundle on the spot. Called after a
 * positive facial lookup (or when the patient is identified by other
 * means). Returns the encounter id and the composed FHIR Encounter bundle
 * (JSON string).
 */
export function useFastTrackEmergencyAdmission() {
  const { actor } = useBackend();
  return useMutation<FastTrackAdmissionResult, Error, FastTrackAdmissionInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).fastTrackEmergencyAdmission(input);
    },
  });
}
