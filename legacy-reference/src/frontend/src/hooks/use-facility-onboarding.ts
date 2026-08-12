/**
 * React Query hooks for the facility-onboarding domain — MFL registry
 * lookup, handshake preview, onboarding create/list/get, endpoint
 * update, connection test, and endpoint masking.
 *
 * Pattern mirrors `hooks/use-sha-hie.ts`: queryKey arrays, `useQuery`
 * for reads, `useMutation` + `qc.invalidateQueries` for writes, and
 * the actor from `useBackend()`.
 */

import type { Error_, HieEnvironment } from "@/backend";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import type {
  AdapterMode,
  ConnectorPreset,
  FacilityOnboarding,
  FacilityOnboardingEditInput,
  FacilityOnboardingId,
  FacilityOnboardingInput,
  FacilityOnboardingSummary,
  FacilityRegistryLookup,
  HandshakeResult,
  IntegrationEndpointsInput,
  IntegrationEndpointsView,
} from "@/types/facility-onboarding";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/* ----------------------------- Query keys ----------------------------- */
const FO = "facility-onboarding";
const myFacilitiesKey = [FO, "mine"] as const;
const facilityKey = (id: string) => [FO, "facility", id] as const;

/* ------------------------------- Hooks -------------------------------- */

/** Look up a facility in the Master Facility List by MFL code. */
export function useLookupFacilityByMfl() {
  const { actor } = useBackend();
  return useMutation<
    FacilityRegistryLookup,
    Error,
    { environment: HieEnvironment; mflCode: string }
  >({
    mutationFn: async ({ environment, mflCode }) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.lookupFacilityByMfl(environment, mflCode);
      if (res.__kind__ === "err") {
        throw new Error("Facility lookup failed");
      }
      return res.ok;
    },
  });
}

/** Preview a handshake against a set of endpoints before saving. */
export function usePreviewHandshake() {
  const { actor } = useBackend();
  return useMutation<HandshakeResult, Error, IntegrationEndpointsInput>({
    mutationFn: async (endpoints) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.previewHandshake(endpoints);
    },
  });
}

/** Create a new facility onboarding record. */
export function useCreateFacilityOnboarding() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    | { __kind__: "ok"; ok: FacilityOnboarding }
    | { __kind__: "err"; err: Error_ },
    Error,
    FacilityOnboardingInput
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createFacilityOnboarding(input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return { __kind__: "ok" as const, ok: res.ok };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: myFacilitiesKey });
    },
  });
}

/** List the signed-in user's onboarded facilities. */
export function useListMyFacilities() {
  const { actor, isFetching } = useBackend();
  return useQuery<FacilityOnboardingSummary[], Error>({
    queryKey: myFacilitiesKey,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listMyFacilities();
    },
    enabled: !!actor && !isFetching,
  });
}

/** Get a single facility onboarding record by id. */
export function useGetFacilityOnboarding(id: string | undefined) {
  const { actor, isFetching } = useBackend();
  return useQuery<FacilityOnboarding | null, Error>({
    queryKey: id ? facilityKey(id) : ["fo-disabled"],
    queryFn: async () => {
      if (!actor || !id) return null;
      const res = await actor.getFacilityOnboarding(BigInt(id));
      return res ?? null;
    },
    enabled: !!actor && !isFetching && !!id,
  });
}

/** Update a facility's integration endpoints. */
export function useUpdateFacilityEndpoints() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    | { __kind__: "ok"; ok: FacilityOnboarding }
    | { __kind__: "err"; err: Error_ },
    Error,
    { id: FacilityOnboardingId; input: FacilityOnboardingEditInput }
  >({
    mutationFn: async ({ id, input }) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.updateFacilityEndpoints(id, input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return { __kind__: "ok" as const, ok: res.ok };
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: myFacilitiesKey });
      void qc.invalidateQueries({
        queryKey: facilityKey(String(variables.id)),
      });
    },
  });
}

/** Test the connection for an already-onboarded facility. */
export function useTestConnection() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    { __kind__: "ok"; ok: HandshakeResult } | { __kind__: "err"; err: Error_ },
    Error,
    FacilityOnboardingId
  >({
    mutationFn: async (id) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.testConnection(id);
    },
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: facilityKey(String(id)) });
    },
  });
}

/** Mask a set of integration endpoints for safe display. */
export function useMaskEndpoints() {
  const { actor } = useBackend();
  return useMutation<
    IntegrationEndpointsView,
    Error,
    IntegrationEndpointsInput
  >({
    mutationFn: async (endpoints) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.maskEndpoints(endpoints);
    },
  });
}

/** Convenience re-exports for page-level type imports. */
export type {
  AdapterMode,
  ConnectorPreset,
  FacilityOnboarding,
  FacilityOnboardingEditInput,
  FacilityOnboardingId,
  FacilityOnboardingInput,
  FacilityOnboardingSummary,
  FacilityRegistryLookup,
  HandshakeResult,
  IntegrationEndpointsInput,
  IntegrationEndpointsView,
};
