import type {
  ClaimReference,
  DhiAuthMethod,
  DhiAuthResult,
  DhiClaimLedger,
  DhiDigitalReceipt,
  DhiDispenseVerification,
  DhiFhirBundlePreview,
  DhiIcd11SearchResult,
  DhiMedicationRequestLookup,
  DhiPatientContext,
  DhiPreAuthRequest,
  DhiPrescriptionLine,
  DhiRole,
  DhiSystemState,
  DhiTariffCalculation,
  DhiValidationResult,
  PatientId,
  PreAuthRequest,
} from "@/backend";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

// Unwrap Candid Result variants — mirrors the use-developer.ts pattern.
function unwrap<T>(
  res: { __kind__: "ok"; ok: T } | { __kind__: "err"; err: unknown },
): T {
  if (res.__kind__ === "ok") return res.ok;
  throw new Error(JSON.stringify(res.err));
}

/**
 * useDhiSystemState — fetch the full DHI dashboard state for a role and
 * (optionally) a patient. The header card consumes patientContext,
 * fundCoverage, and connectivity. Refetches when role or patientId change.
 */
export function useDhiSystemState(role: DhiRole, patientId?: PatientId | null) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiSystemState", role, patientId ?? null],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getDhiSystemState(role, patientId ?? null);
    },
  });
}

/** useDhiDemoSeedStatus — whether demo claims have been seeded. */
export function useDhiDemoSeedStatus() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiDemoSeedStatus"],
    enabled: !!actor,
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getDhiDemoSeedStatus();
    },
  });
}

/** useSeedDhiDemoData — seed realistic demo claims for first-load demo. */
export function useSeedDhiDemoData() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["seedDhiDemoData"],
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not available");
      return await actor.seedDhiDemoData();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiDemoSeedStatus"] });
      qc.invalidateQueries({ queryKey: ["dhiClaimLedger"] });
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    },
  });
}

/** useSearchDhiIcd11 — search the ICD-11 code catalog. */
export function useSearchDhiIcd11(searchQuery: string) {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiIcd11Search", searchQuery],
    enabled: !!actor && searchQuery.trim().length > 0,
    queryFn: async (): Promise<DhiIcd11SearchResult[]> => {
      if (!actor) return [];
      return await actor.searchDhiIcd11(searchQuery);
    },
  });
}

/** useCalculateDhiTariff — compute the SHA tariff for prescription lines. */
export function useCalculateDhiTariff() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["calculateDhiTariff"],
    mutationFn: async (
      lines: DhiPrescriptionLine[],
    ): Promise<DhiTariffCalculation> => {
      if (!actor) throw new Error("Backend not available");
      return await actor.calculateDhiTariff(lines);
    },
  });
}

/** useRequestDhiPreAuth — submit a pre-authorization request. */
export function useRequestDhiPreAuth() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["requestDhiPreAuth"],
    mutationFn: async (request: DhiPreAuthRequest): Promise<PreAuthRequest> => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.requestDhiPreAuth(request));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    },
  });
}

/** useLookupDhiMedicationRequest — resolve a medication request by CR-ID/QR. */
export function useLookupDhiMedicationRequest() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["lookupDhiMedicationRequest"],
    mutationFn: async (
      lookup: DhiMedicationRequestLookup,
    ): Promise<DhiDispenseVerification> => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.lookupDhiMedicationRequest(lookup));
    },
  });
}

/** useVerifyDhiDispense — verify a dispense via biometric / OTP / guardian. */
export function useVerifyDhiDispense() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["verifyDhiDispense"],
    mutationFn: async (input: {
      method: DhiAuthMethod;
      verification: DhiDispenseVerification;
    }): Promise<DhiAuthResult> => {
      if (!actor) throw new Error("Backend not available");
      return await actor.verifyDhiDispense(input.method, input.verification);
    },
  });
}

/** useGenerateDhiReceipt — mint a digital receipt after dispense + auth. */
export function useGenerateDhiReceipt() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["generateDhiReceipt"],
    mutationFn: async (input: {
      verification: DhiDispenseVerification;
      authResult: DhiAuthResult;
    }): Promise<DhiDigitalReceipt> => {
      if (!actor) throw new Error("Backend not available");
      return await actor.generateDhiReceipt(
        input.verification,
        input.authResult,
      );
    },
  });
}

/** usePreviewDhiFhirBundle — preview the FHIR bundle for a claim. */
export function usePreviewDhiFhirBundle() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["previewDhiFhirBundle"],
    mutationFn: async (
      claimId: ClaimReference,
    ): Promise<DhiFhirBundlePreview> => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.previewDhiFhirBundle(claimId));
    },
  });
}

/** useValidateDhiFhirBundle — validate a claim's FHIR bundle. */
export function useValidateDhiFhirBundle() {
  const { actor } = useBackend();
  return useMutation({
    mutationKey: ["validateDhiFhirBundle"],
    mutationFn: async (
      claimId: ClaimReference,
    ): Promise<DhiValidationResult> => {
      if (!actor) throw new Error("Backend not available");
      return await actor.validateDhiFhirBundle(claimId);
    },
  });
}

/** useDhiClaimLedger — the claims ledger (live + demo entries). */
export function useDhiClaimLedger() {
  const { actor } = useBackend();
  return useQuery({
    queryKey: ["dhiClaimLedger"],
    enabled: !!actor,
    queryFn: async (): Promise<DhiClaimLedger | null> => {
      if (!actor) return null;
      return await actor.getDhiClaimLedger();
    },
  });
}

/** useResubmitDhiClaim — resubmit a claim to the SHA eClaims gateway. */
export function useResubmitDhiClaim() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ["resubmitDhiClaim"],
    mutationFn: async (claimId: ClaimReference): Promise<ClaimReference> => {
      if (!actor) throw new Error("Backend not available");
      return unwrap(await actor.resubmitDhiClaim(claimId));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dhiClaimLedger"] });
      qc.invalidateQueries({ queryKey: ["dhiSystemState"] });
    },
  });
}

// Re-export the patient-context type for the header card so consumers don't
// need to import directly from the generated backend bindings.
export type { DhiPatientContext };
