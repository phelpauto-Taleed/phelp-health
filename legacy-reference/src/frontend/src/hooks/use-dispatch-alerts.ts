import { useBackend } from "@/hooks/use-backend";
import {
  type AcceptResult,
  type AmbulanceDispatch,
  type AmbulanceDispatchAdminView,
  type AmbulanceDispatchLive,
  type AmbulanceId,
  type CaseSeverity,
  type DispatchStatus,
  type Error_,
  type GeoPoint,
  type HospitalId,
  type IncomingAlert,
  type PatientId,
  type Vitals,
  asNewFeatures,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const ALERTS_KEY = (ambulanceId: bigint) =>
  ["dispatch", "alerts", ambulanceId.toString()] as const;
const LIVE_KEY = (dispatchId: bigint) =>
  ["dispatch", "live", dispatchId.toString()] as const;
const ADMIN_KEY = ["dispatch", "admin"] as const;

/** Input for broadcasting a new evacuation dispatch. */
export interface BroadcastInput {
  patientId: PatientId;
  pickupLocation: GeoPoint;
  destinationHospitalId?: HospitalId;
  severity: CaseSeverity;
  vitals: Vitals;
  treatmentNeeds: string;
  specializedCare: string;
  trigger: "patient" | "caseHandler" | "doctor";
}

/**
 * useIncomingAlerts — polls the broadcast alert queue for a specific ambulance.
 * The 60-second dispatch timeout is enforced server-side; the queue refreshes
 * every 3s so a new broadcast appears within one poll cycle.
 */
export function useIncomingAlerts(ambulanceId: bigint | null) {
  const { actor } = useBackend();
  return useQuery<IncomingAlert[]>({
    queryKey: ambulanceId
      ? ALERTS_KEY(ambulanceId)
      : ["dispatch", "alerts", "none"],
    queryFn: async () => {
      if (!actor || ambulanceId === null) return [];
      return asNewFeatures(actor).getIncomingAlerts(ambulanceId);
    },
    enabled: !!actor && ambulanceId !== null,
    refetchInterval: 3_000,
  });
}

/**
 * useAcceptDispatch — first-respond-wins accept. The first ambulance to call
 * this claims the dispatch; subsequent callers get `alreadyAccepted`.
 */
export function useAcceptDispatch() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    AcceptResult,
    Error,
    { dispatchId: bigint; ambulanceId: AmbulanceId }
  >({
    mutationFn: async ({ dispatchId, ambulanceId }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).acceptDispatch(dispatchId, ambulanceId);
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({
        queryKey: ALERTS_KEY(vars.ambulanceId),
      });
      void qc.invalidateQueries({ queryKey: LIVE_KEY(vars.dispatchId) });
      void qc.invalidateQueries({ queryKey: ADMIN_KEY });
    },
  });
}

/**
 * useDeclineDispatch — explicitly decline a broadcast (removes it from this
 * ambulance's queue without affecting other ambulances).
 */
export function useDeclineDispatch() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    void,
    Error,
    { dispatchId: bigint; ambulanceId: AmbulanceId }
  >({
    mutationFn: async ({ dispatchId, ambulanceId }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).declineDispatch(dispatchId, ambulanceId);
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({
        queryKey: ALERTS_KEY(vars.ambulanceId),
      });
    },
  });
}

/**
 * useDispatchLive — live view of a single dispatch (for the member tracking
 * page). Polls every 3s.
 *
 * Calls the live canister method `getAmbulanceDispatchLive` (the name the
 * generated `backend.d.ts` exposes). The mock backend also defines this
 * method, so the hook works in both mock and live modes. Earlier versions
 * called `getDispatchLive`, which only existed on the mock — on the live
 * canister that call threw "getDispatchLive is not a function" and the
 * member page silently showed a permanent "Waiting for location" overlay.
 *
 * Errors from the canister (network, replica, method trap) are surfaced
 * through React Query's `isError` / `error` state so the page can render a
 * translated EN/SW error banner instead of failing silently. Polling
 * continues on the next 3s tick so a transient replica error self-heals.
 */
export function useDispatchLive(dispatchId: bigint | null) {
  const { actor } = useBackend();
  return useQuery<AmbulanceDispatchLive | null>({
    queryKey: dispatchId ? LIVE_KEY(dispatchId) : ["dispatch", "live", "none"],
    queryFn: async () => {
      if (!actor || dispatchId === null) return null;
      return asNewFeatures(actor).getAmbulanceDispatchLive(dispatchId);
    },
    enabled: !!actor && dispatchId !== null,
    refetchInterval: 3_000,
  });
}

/**
 * useUpdateDispatchLocation — pushes the driver's current GPS to the dispatch.
 */
export function useUpdateDispatchLocation() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<void, Error, { dispatchId: bigint; location: GeoPoint }>({
    mutationFn: async ({ dispatchId, location }) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).updateDispatchLocation(dispatchId, location);
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({ queryKey: LIVE_KEY(vars.dispatchId) });
    },
  });
}

/**
 * useBroadcastDispatch — broadcasts a new evacuation alert to all nearby
 * ambulances. Used by the patient emergency widget and case handlers.
 */
export function useBroadcastDispatch() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<
    | { __kind__: "ok"; ok: AmbulanceDispatch }
    | { __kind__: "err"; err: Error_ },
    Error,
    BroadcastInput
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      return asNewFeatures(actor).broadcastDispatch(input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ADMIN_KEY });
    },
  });
}

/**
 * useAdminDispatchQueue — admin-wide view of all dispatches for the dispatch
 * alert queue. Polls every 5s.
 */
export function useAdminDispatchQueue() {
  const { actor } = useBackend();
  return useQuery<AmbulanceDispatchAdminView[]>({
    queryKey: ADMIN_KEY,
    queryFn: async () => {
      if (!actor) return [];
      return asNewFeatures(actor).listDispatchesAdmin();
    },
    enabled: !!actor,
    refetchInterval: 5_000,
  });
}

/** Status badge variant for a dispatch status. */
export function dispatchStatusVariant(
  status: DispatchStatus,
): "alert" | "warning" | "info" | "success" | "muted" {
  switch (status) {
    case "broadcasting":
      return "alert";
    case "accepted":
    case "enRoute":
      return "info";
    case "autoAssigned":
      return "warning";
    case "transporting":
      return "warning";
    case "arrived":
    case "completed":
      return "success";
    case "canceled":
      return "muted";
    default:
      return "muted";
  }
}
