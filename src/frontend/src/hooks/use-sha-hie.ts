/**
 * React Query hooks for the SHA HIE compliance domain — consent registry,
 * audit log, DSAR, compliance dashboard, HIE credentials, registry lookups,
 * ICD-11 + intervention codes, eligibility, and the SHA claim lifecycle.
 *
 * Pattern mirrors `hooks/use-billing.ts`: queryKey arrays, `useQuery` for
 * reads, `useMutation` + `qc.invalidateQueries` for writes, and `asShaHie`
 * casts on the live/mock actor until `pnpm bindgen` regenerates
 * `backend.d.ts`.
 */

import type { PatientId } from "@/backend";
import { useBackend } from "@/hooks/use-backend";
import {
  type AdjudicationBreakdown,
  type AuditFilter,
  type AuditLogEntry,
  type BulkDoctorRegistrationInput,
  type BulkDoctorRegistrationResult,
  type CachedEligibility,
  type ClaimFilter,
  type ClaimReference,
  type ClaimStatus,
  type ClaimSummary,
  type ClientRegistryResult,
  type ComplianceSummary,
  type ConnectionTestResult,
  type ConsentHistoryEntry,
  type ConsentPurpose,
  type ConsentRecord,
  type ConsentStatus,
  type DataMappingSuite,
  type DataSubjectAccessRequest,
  type DhiCallbackConfig,
  type DhiCallbackConfigView,
  type EligibilityBadgeStatus,
  type EligibilityResult,
  type FacilityRegistryResult,
  type GapFundingTrigger,
  type HealthWorkerRegistryResult,
  type HieCredentials,
  type HieCredentialsInput,
  type HieEnvironment,
  type HieHealthStatus,
  type Icd11Code,
  type Icd11SearchResult,
  type InterventionCode,
  type InterventionCodeInput,
  type PharmacyBillingInput,
  type PharmacyBillingResult,
  type PharmacyDispense,
  type PreauthInput,
  type ShaClaim,
  type ShaClaimInput,
  type ShaConfigEnvironment,
  type ShaConfigRecord,
  type ShaConfigView,
  type TelemedicineClaimInput,
  type TelemedicineClaimResult,
  type ValidationModeResult,
  asShaHie,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/* ----------------------------- Query keys ----------------------------- */
const SHA = "sha-hie";
const consentsKey = (filter?: {
  patientId?: PatientId;
  purpose?: ConsentPurpose;
  status?: ConsentStatus;
}) => [SHA, "consents", filter] as const;
const myConsentHistoryKey = [SHA, "my-consent-history"] as const;
const auditKey = (filter?: AuditFilter) => [SHA, "audit", filter] as const;
const complianceKey = [SHA, "compliance-summary"] as const;
const hieCredsKey = (env: HieEnvironment) => [SHA, "hie-creds", env] as const;
const hieHealthKey = [SHA, "hie-health"] as const;
const interventionCodesKey = [SHA, "intervention-codes"] as const;
const icd11Key = (query: string) => [SHA, "icd11", query] as const;
const icd11ValidateKey = (code: string) =>
  [SHA, "icd11-validate", code] as const;
const claimsKey = (filter?: ClaimFilter) => [SHA, "claims", filter] as const;
const claimKey = (ref: ClaimReference) => [SHA, "claim", ref] as const;
const myDsarsKey = [SHA, "my-dsars"] as const;
const dhiCallbackConfigKey = [SHA, "dhi-callback-config"] as const;
const pharmacyDispensesKey = (pharmacyId: number) =>
  [SHA, "pharmacy-dispenses", pharmacyId] as const;
const shaConfigKey = (env: ShaConfigEnvironment) =>
  [SHA, "sha-config", env] as const;
const eligibilityBadgeKey = (patientId: PatientId) =>
  [SHA, "eligibility-badge", patientId] as const;
const adjudicationBreakdownKey = (ref: ClaimReference) =>
  [SHA, "adjudication-breakdown", ref] as const;
const dataMappingSuiteKey = [SHA, "data-mapping-suite"] as const;

/* ------------------------------- Consent ------------------------------- */

/** useConsents — lists all consent records, optionally filtered. */
export function useConsents(filter?: {
  patientId?: PatientId;
  purpose?: ConsentPurpose;
  status?: ConsentStatus;
}) {
  const { actor } = useBackend();
  return useQuery<ConsentRecord[]>({
    queryKey: consentsKey(filter),
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).listConsents(filter);
    },
    enabled: !!actor,
  });
}

/** useMyConsentHistory — the signed-in member's consent history + audit events. */
export function useMyConsentHistory() {
  const { actor } = useBackend();
  return useQuery<ConsentHistoryEntry[]>({
    queryKey: myConsentHistoryKey,
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).getMyConsentHistory();
    },
    enabled: !!actor,
  });
}

/** useGrantConsent — grants a per-purpose consent for a patient. */
export function useGrantConsent() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ConsentRecord,
    Error,
    {
      patientId: PatientId;
      purpose: ConsentPurpose;
      expiresAt?: bigint;
      note?: string;
    }
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).grantConsent(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [SHA, "consents"] });
      void qc.invalidateQueries({ queryKey: myConsentHistoryKey });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useRevokeConsent — revokes an active consent grant. */
export function useRevokeConsent() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    ConsentRecord,
    Error,
    { consentId: bigint; note?: string }
  >({
    mutationFn: async ({ consentId, note }) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).revokeConsent(consentId, note);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [SHA, "consents"] });
      void qc.invalidateQueries({ queryKey: myConsentHistoryKey });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/* ------------------------------ Audit log ------------------------------ */

/** useAuditEntries — lists audit entries with optional filter (URL-persisted). */
export function useAuditEntries(filter?: AuditFilter) {
  const { actor } = useBackend();
  return useQuery<AuditLogEntry[]>({
    queryKey: auditKey(filter),
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).listAuditEntries(filter);
    },
    enabled: !!actor,
  });
}

/* ------------------------------- DSAR -------------------------------- */

/** useCreateDsar — a member creates a data-subject access request. */
export function useCreateDsar() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    DataSubjectAccessRequest,
    Error,
    {
      requestType: "consentHistory" | "auditTrail" | "fullRecord";
      detail: string;
    }
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).createDsar(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: myDsarsKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useFulfillDsar — staff marks a DSAR as fulfilled. */
export function useFulfillDsar() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<DataSubjectAccessRequest, Error, { dsarId: bigint }>({
    mutationFn: async ({ dsarId }) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).fulfillDsar(dsarId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: myDsarsKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useMyDsars — the signed-in member's DSAR list. */
export function useMyDsars() {
  const { actor } = useBackend();
  return useQuery<DataSubjectAccessRequest[]>({
    queryKey: myDsarsKey,
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).listMyDsars();
    },
    enabled: !!actor,
  });
}

/* ----------------------- Compliance dashboard ------------------------- */

/** useComplianceSummary — aggregate compliance metrics for the admin dashboard. */
export function useComplianceSummary() {
  const { actor } = useBackend();
  return useQuery<ComplianceSummary>({
    queryKey: complianceKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).getComplianceSummary();
    },
    enabled: !!actor,
  });
}

/* --------------------------- HIE credentials --------------------------- */

/** useHieCredentials — masked HIE credentials for an environment. */
export function useHieCredentials(environment: HieEnvironment | null) {
  const { actor } = useBackend();
  return useQuery<HieCredentials | null>({
    queryKey: environment
      ? hieCredsKey(environment)
      : [SHA, "hie-creds", "none"],
    queryFn: async () => {
      if (!actor || !environment) return null;
      return asShaHie(actor).getHieCredentialsMasked(environment);
    },
    enabled: !!actor && environment !== null,
  });
}

/** useSetHieCredentials — sets/updates HIE credentials for an environment. */
export function useSetHieCredentials() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<HieCredentials, Error, HieCredentialsInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).setHieCredentials(input);
    },
    onSuccess: (creds) => {
      void qc.invalidateQueries({ queryKey: hieCredsKey(creds.environment) });
      void qc.invalidateQueries({ queryKey: hieHealthKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useRefreshHieToken — manually refreshes the cached HIE OAuth2 token. */
export function useRefreshHieToken() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    { refreshedAt: bigint; expiresInSeconds: number },
    Error,
    { environment: HieEnvironment }
  >({
    mutationFn: async ({ environment }) => {
      if (!actor) throw new Error("Backend not ready");
      const data = await asShaHie(actor).refreshToken(environment);
      if (data.__kind__ === "ok") {
        const creds = data.ok;
        const refreshedAt =
          creds.lastRefreshAt ?? BigInt(Date.now() * 1_000_000);
        // Derive seconds remaining from (tokenExpiresAt - lastRefreshAt)
        // when both are present; otherwise fall back to a 1-hour window,
        // matching the backend's typical OAuth2 token lifetime.
        let expiresInSeconds = 3600;
        if (
          creds.tokenExpiresAt !== undefined &&
          creds.lastRefreshAt !== undefined
        ) {
          const diffNs =
            Number(creds.tokenExpiresAt) - Number(creds.lastRefreshAt);
          if (diffNs > 0) expiresInSeconds = Math.floor(diffNs / 1_000_000_000);
        }
        return { refreshedAt, expiresInSeconds };
      }
      // `err` is the backend `Error_` enum; stringify so the message is
      // surfaced to the mutation's `onError` / toast handlers.
      throw new Error(
        typeof data.err === "string"
          ? data.err
          : `Token refresh failed: ${String(data.err)}`,
      );
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: hieCredsKey(variables.environment),
      });
      void qc.invalidateQueries({ queryKey: hieHealthKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useHieHealthStatus — aggregated HIE integration health. */
export function useHieHealthStatus() {
  const { actor } = useBackend();
  return useQuery<HieHealthStatus>({
    queryKey: hieHealthKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).getHieHealthStatus();
    },
    enabled: !!actor,
  });
}

/* --------------------------- Registry lookups ------------------------- */

/**
 * useLookupClientRegistry — SHA client-registry lookup by member number /
 * national ID / UPI. The backend takes the HIE deployment `environment`
 * plus the `identifier` and returns a `Result` variant; this hook unwraps
 * it so callers receive `Promise<ClientRegistryResult>` (or a thrown
 * `Error` carrying the backend's `err` payload), mirroring
 * `useLookupFacilityRegistry`.
 */
export function useLookupClientRegistry() {
  const { actor } = useBackend();
  return useMutation<
    ClientRegistryResult,
    Error,
    { environment: HieEnvironment; identifier: string }
  >({
    mutationFn: async ({ environment, identifier }) => {
      if (!actor) throw new Error("Backend not ready");
      const data = await asShaHie(actor).lookupClientRegistry(
        environment,
        identifier,
      );
      if (data.__kind__ === "ok") return data.ok;
      // `err` is the backend `Error_` enum; stringify so the message is
      // surfaced to the mutation's `onError` / toast handlers.
      throw new Error(
        typeof data.err === "string"
          ? data.err
          : `Client registry lookup failed: ${String(data.err)}`,
      );
    },
  });
}

/**
 * useLookupFacilityRegistry — SHA facility-registry lookup by facility
 * identifier. The backend takes the HIE deployment `environment` plus the
 * facility `fid` and returns a `Result` variant; this hook unwraps it so
 * callers receive `Promise<FacilityRegistryResult>` (or a thrown `Error`
 * carrying the backend's `err` payload).
 */
export function useLookupFacilityRegistry() {
  const { actor } = useBackend();
  return useMutation<
    FacilityRegistryResult,
    Error,
    { environment: HieEnvironment; fid: string }
  >({
    mutationFn: async ({ environment, fid }) => {
      if (!actor) throw new Error("Backend not ready");
      const data = await asShaHie(actor).lookupFacilityRegistry(
        environment,
        fid,
      );
      if (data.__kind__ === "ok") return data.ok;
      // `err` is the backend `Error_` enum; stringify so the message is
      // surfaced to the mutation's `onError` / toast handlers.
      throw new Error(
        typeof data.err === "string"
          ? data.err
          : `Facility registry lookup failed: ${String(data.err)}`,
      );
    },
  });
}

/**
 * useLookupHealthWorkerRegistry — SHA health-worker-registry lookup by
 * health-worker PUID. The backend takes the HIE deployment `environment`
 * plus the worker `puid` and returns a `Result` variant; this hook unwraps
 * it so callers receive `Promise<HealthWorkerRegistryResult>` (or a thrown
 * `Error` carrying the backend's `err` payload), mirroring
 * `useLookupFacilityRegistry`.
 */
export function useLookupHealthWorkerRegistry() {
  const { actor } = useBackend();
  return useMutation<
    HealthWorkerRegistryResult,
    Error,
    { environment: HieEnvironment; puid: string }
  >({
    mutationFn: async ({ environment, puid }) => {
      if (!actor) throw new Error("Backend not ready");
      const data = await asShaHie(actor).lookupHealthWorkerRegistry(
        environment,
        puid,
      );
      if (data.__kind__ === "ok") return data.ok;
      // `err` is the backend `HieError` enum; stringify so the message is
      // surfaced to the mutation's `onError` / toast handlers.
      throw new Error(
        typeof data.err === "string"
          ? data.err
          : `Health worker registry lookup failed: ${String(data.err)}`,
      );
    },
  });
}

/* --------------------------- ICD-11 + codes ---------------------------- */

/** useIcd11Search — debounced ICD-11 code search. */
export function useIcd11Search(query: string, enabled = true) {
  const { actor } = useBackend();
  return useQuery<Icd11SearchResult>({
    queryKey: icd11Key(query),
    queryFn: async () => {
      if (!actor) return { query, total: 0, codes: [] };
      return asShaHie(actor).searchIcd11(query);
    },
    enabled: !!actor && enabled && query.trim().length >= 2,
  });
}

/** useValidateIcd11Code — validates a single ICD-11 code. */
export function useValidateIcd11Code(code: string | null) {
  const { actor } = useBackend();
  return useQuery<Icd11Code | null>({
    queryKey: code ? icd11ValidateKey(code) : [SHA, "icd11-validate", "none"],
    queryFn: async () => {
      if (!actor || !code) return null;
      return asShaHie(actor).validateIcd11Code(code);
    },
    enabled: !!actor && code !== null,
  });
}

/** useInterventionCodes — lists all SHA intervention/procedure codes. */
export function useInterventionCodes() {
  const { actor } = useBackend();
  return useQuery<InterventionCode[]>({
    queryKey: interventionCodesKey,
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).listInterventionCodes();
    },
    enabled: !!actor,
  });
}

/** useAddInterventionCode — adds a new SHA intervention code. */
export function useAddInterventionCode() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<InterventionCode, Error, InterventionCodeInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).addInterventionCode(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: interventionCodesKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/* ----------------------------- Eligibility ---------------------------- */

/** useCheckEligibility — verifies a patient's SHA scheme coverage. */
export function useCheckEligibility() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    EligibilityResult,
    Error,
    { patientId: PatientId; memberNumber: string }
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).checkEligibility(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/* ------------------------------ Claims -------------------------------- */

/** useShaClaims — lists SHA claims with optional filter (URL-persisted). */
export function useShaClaims(filter?: ClaimFilter) {
  const { actor } = useBackend();
  return useQuery<ClaimSummary[]>({
    queryKey: claimsKey(filter),
    queryFn: async () => {
      if (!actor) return [];
      return asShaHie(actor).listShaClaims(filter);
    },
    enabled: !!actor,
  });
}

/** useShaClaim — loads a single SHA claim by reference. */
export function useShaClaim(claimReference: ClaimReference | null) {
  const { actor } = useBackend();
  return useQuery<ShaClaim | null>({
    queryKey: claimReference
      ? claimKey(claimReference)
      : [SHA, "claim", "none"],
    queryFn: async () => {
      if (!actor || !claimReference) return null;
      return asShaHie(actor).getShaClaim(claimReference);
    },
    enabled: !!actor && claimReference !== null,
  });
}

/** useCreateClaim — creates a draft SHA claim (preauth or full). */
export function useCreateClaim() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<ShaClaim, Error, ShaClaimInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).createShaClaim(input);
    },
    onSuccess: (claim) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({ queryKey: claimKey(claim.claimReference) });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useSubmitClaim — submits a full SHA claim to the HIE. */
export function useSubmitClaim() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<ShaClaim, Error, { claimReference: ClaimReference }>({
    mutationFn: async ({ claimReference }) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).submitShaClaim(claimReference);
    },
    onSuccess: (claim) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({ queryKey: claimKey(claim.claimReference) });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useSubmitPreauth — submits a preauthorization request. */
export function useSubmitPreauth() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<ShaClaim, Error, PreauthInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).submitPreauth(input);
    },
    onSuccess: (claim) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({ queryKey: claimKey(claim.claimReference) });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** usePollClaimStatus — polls the HIE for an updated claim status. */
export function usePollClaimStatus() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<ShaClaim, Error, { claimReference: ClaimReference }>({
    mutationFn: async ({ claimReference }) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).pollShaClaimStatus(claimReference);
    },
    onSuccess: (claim) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({ queryKey: claimKey(claim.claimReference) });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/* ----------------------- DHI callback webhook ------------------------ */

/** useSetDhiCallbackConfig — sets the DHI callback Basic Auth + IP whitelist. */
export function useSetDhiCallbackConfig() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<DhiCallbackConfig, Error, DhiCallbackConfig>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).setDhiCallbackConfig(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dhiCallbackConfigKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useDhiCallbackConfigView — masked DHI callback config (no raw password). */
export function useDhiCallbackConfigView() {
  const { actor } = useBackend();
  return useQuery<DhiCallbackConfigView>({
    queryKey: dhiCallbackConfigKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).getDhiCallbackConfigView();
    },
    enabled: !!actor,
  });
}

/* --------------------------- Pharmacy billing ------------------------- */

/** useBillPharmacyDispense — auto-builds a SHA claim from a pharmacy dispense. */
export function useBillPharmacyDispense() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<PharmacyBillingResult, Error, PharmacyBillingInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).billPharmacyDispense(input);
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({
        queryKey: pharmacyDispensesKey(Number(result.dispense.pharmacyId)),
      });
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({
        queryKey: claimKey(result.claimReference),
      });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** usePharmacyDispenses — lists dispenses (with linked SHA claims) for a pharmacy. */
export function usePharmacyDispenses(pharmacyId: number | null) {
  const { actor } = useBackend();
  return useQuery<PharmacyDispense[]>({
    queryKey: pharmacyId
      ? pharmacyDispensesKey(pharmacyId)
      : [SHA, "pharmacy-dispenses", "none"],
    queryFn: async () => {
      if (!actor || pharmacyId === null) return [];
      return asShaHie(actor).listPharmacyDispenses(pharmacyId);
    },
    enabled: !!actor && pharmacyId !== null,
  });
}

/* --------------------- HR bulk doctor registration -------------------- */

/** useBulkRegisterDoctors — bulk-registers doctors attached to a hospital. */
export function useBulkRegisterDoctors() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    BulkDoctorRegistrationResult,
    Error,
    BulkDoctorRegistrationInput
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).bulkRegisterDoctors(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/* ================================================================== */
/* SHA Configuration Panel — admin parent page                         */
/* ================================================================== */
/*
 * Hooks for the SHA Configuration Panel: per-environment config view,
 * set/save, connection tester, validation mode, eligibility cache +
 * badge, gap-funding triggers (auto + manual), adjudication breakdown,
 * data mapping suite, and telemedicine claim submission.
 *
 * Pattern mirrors the rest of this file: queryKey arrays, `useQuery`
 * for reads, `useMutation` + `qc.invalidateQueries` for writes, and
 * `asShaHie(actor)` casts on the live/mock actor.
 */

/** useShaConfig — masked SHA configuration view for an environment. */
export function useShaConfig(env: ShaConfigEnvironment) {
  const { actor } = useBackend();
  return useQuery<ShaConfigView | null>({
    queryKey: shaConfigKey(env),
    queryFn: async () => {
      if (!actor) return null;
      return asShaHie(actor).getShaConfigView(env);
    },
    enabled: !!actor,
  });
}

/** useSetShaConfig — persists the full SHA configuration record for an environment. */
export function useSetShaConfig() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<ShaConfigRecord, Error, ShaConfigRecord>({
    mutationFn: async (config) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).setShaConfig(config);
    },
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: shaConfigKey(saved.environment) });
      void qc.invalidateQueries({ queryKey: [SHA, "sha-config"] });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useTestShaConnection — tests the SHA connection for an environment. */
export function useTestShaConnection() {
  const { actor } = useBackend();
  return useMutation<ConnectionTestResult, Error, ShaConfigEnvironment>({
    mutationFn: async (env) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).testShaConnection(env);
    },
  });
}

/** useRunShaValidationMode — runs the SHA Validation Mode for an environment. */
export function useRunShaValidationMode() {
  const { actor } = useBackend();
  return useMutation<ValidationModeResult, Error, ShaConfigEnvironment>({
    mutationFn: async (env) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).runShaValidationMode(env);
    },
  });
}

/** useVerifyEligibility — verifies member eligibility against the SHA HIE endpoint (with TTL cache). */
export function useVerifyEligibility() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    CachedEligibility,
    Error,
    { patientId: PatientId; memberNumber: string }
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).verifyEligibility(input);
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: eligibilityBadgeKey(variables.patientId),
      });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useGetEligibilityBadge — reads the cached eligibility badge for a member. */
export function useGetEligibilityBadge(patientId: PatientId | null) {
  const { actor } = useBackend();
  return useQuery<EligibilityBadgeStatus | null>({
    queryKey: patientId
      ? eligibilityBadgeKey(patientId)
      : [SHA, "eligibility-badge", "none"],
    queryFn: async () => {
      if (!actor || patientId === null) return null;
      return asShaHie(actor).getEligibilityBadge(patientId);
    },
    enabled: !!actor && patientId !== null,
  });
}

/** useTriggerGapFunding — auto-triggers gap funding on partial adjudication. */
export function useTriggerGapFunding() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<GapFundingTrigger, Error, ClaimReference>({
    mutationFn: async (claimReference) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).triggerGapFunding(claimReference);
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({
        queryKey: adjudicationBreakdownKey(result.claimReference),
      });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useRequestGapFundingManually — manually requests gap funding for a claim. */
export function useRequestGapFundingManually() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<GapFundingTrigger, Error, ClaimReference>({
    mutationFn: async (claimReference) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).requestGapFundingManually(claimReference);
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({
        queryKey: adjudicationBreakdownKey(result.claimReference),
      });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useGetAdjudicationBreakdown — reads the adjudication breakdown for a claim. */
export function useGetAdjudicationBreakdown(
  claimReference: ClaimReference | null,
) {
  const { actor } = useBackend();
  return useQuery<AdjudicationBreakdown | null>({
    queryKey: claimReference
      ? adjudicationBreakdownKey(claimReference)
      : [SHA, "adjudication-breakdown", "none"],
    queryFn: async () => {
      if (!actor || !claimReference) return null;
      return asShaHie(actor).getAdjudicationBreakdown(claimReference);
    },
    enabled: !!actor && claimReference !== null,
  });
}

/** useSetDataMappingSuite — persists the SHA Data Mapping Suite. */
export function useSetDataMappingSuite() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<DataMappingSuite, Error, DataMappingSuite>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).setDataMappingSuite(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dataMappingSuiteKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}

/** useGetDataMappingSuite — reads the SHA Data Mapping Suite. */
export function useGetDataMappingSuite() {
  const { actor } = useBackend();
  return useQuery<DataMappingSuite | null>({
    queryKey: dataMappingSuiteKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).getDataMappingSuite();
    },
    enabled: !!actor,
  });
}

/** useSubmitTelemedicineClaim — submits a telemedicine claim (auto-built from a consultation). */
export function useSubmitTelemedicineClaim() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<TelemedicineClaimResult, Error, TelemedicineClaimInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asShaHie(actor).submitTelemedicineClaim(input);
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: [SHA, "claims"] });
      void qc.invalidateQueries({ queryKey: claimKey(result.claimReference) });
      void qc.invalidateQueries({ queryKey: complianceKey });
      void qc.invalidateQueries({ queryKey: [SHA, "audit"] });
    },
  });
}
