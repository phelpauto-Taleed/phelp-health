/**
 * useFacilities — React Query hooks for the unified Facilities page
 * (Hospitals + Pharmacies). Wraps the backend's facility directory, count,
 * and nearby-search endpoints.
 *
 * Pattern mirrors `hooks/use-sha-hie.ts`: `useQuery` for reads, `useMutation`
 * for on-demand nearby searches (user-triggered, not background fetches).
 * All methods are already typed on the real `Backend` interface in
 * `backend.d.ts` (getFacilityCounts, listHospitals, listPharmacies,
 * findNearbyHospitals, findNearbyPharmacies), so no cast layer is needed.
 */
import type {
  FacilityCounts,
  GeoPoint,
  Hospital,
  HospitalMatch,
  Pharmacy,
  PharmacyMatch,
} from "@/backend";
import { useBackend } from "@/hooks/use-backend";
import { useMutation, useQuery } from "@tanstack/react-query";

/* ----------------------------- Query keys ----------------------------- */
const FACILITIES = "facilities";
const countsKey = [FACILITIES, "counts"] as const;
const hospitalsKey = [FACILITIES, "hospitals"] as const;
const pharmaciesKey = [FACILITIES, "pharmacies"] as const;

/* ----------------------------- Counts ----------------------------- */

/**
 * useFacilityCounts — live registered-facility counts (hospitals +
 * pharmacies). Powers the three animated stat cards at the top of the
 * Facilities page.
 */
export function useFacilityCounts() {
  const { actor } = useBackend();
  return useQuery<FacilityCounts>({
    queryKey: countsKey,
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return actor.getFacilityCounts();
    },
    enabled: !!actor,
  });
}

/* ----------------------------- Directories ----------------------------- */

/** useHospitalsDirectory — all registered hospitals (for the Hospitals tab grid). */
export function useHospitalsDirectory() {
  const { actor } = useBackend();
  return useQuery<Hospital[]>({
    queryKey: hospitalsKey,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listHospitals();
    },
    enabled: !!actor,
  });
}

/** usePharmaciesDirectory — all registered pharmacies (for the Pharmacies tab grid). */
export function usePharmaciesDirectory() {
  const { actor } = useBackend();
  return useQuery<Pharmacy[]>({
    queryKey: pharmaciesKey,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPharmacies();
    },
    enabled: !!actor,
  });
}

/* ----------------------------- Nearby search ----------------------------- */

/**
 * useNearbyHospitals — on-demand nearby-hospital search (user-triggered via
 * the "Use my location" button). Takes a `GeoPoint` + maxResults and returns
 * hospitals sorted by Haversine distance.
 */
export function useNearbyHospitals() {
  const { actor } = useBackend();
  return useMutation<
    HospitalMatch[],
    Error,
    { location: GeoPoint; maxResults: bigint }
  >({
    mutationFn: async ({ location, maxResults }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.findNearbyHospitals(location, maxResults);
    },
  });
}

/**
 * useNearbyPharmacies — on-demand nearby-pharmacy search with optional
 * hours filters (open24Hours / lateNight). `null` for either filter means
 * "no filter on that dimension".
 */
export function useNearbyPharmacies() {
  const { actor } = useBackend();
  return useMutation<
    PharmacyMatch[],
    Error,
    {
      location: GeoPoint;
      maxResults: bigint;
      open24Hours: boolean | null;
      lateNight: boolean | null;
    }
  >({
    mutationFn: async ({ location, maxResults, open24Hours, lateNight }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.findNearbyPharmacies(
        location,
        maxResults,
        open24Hours,
        lateNight,
      );
    },
  });
}
