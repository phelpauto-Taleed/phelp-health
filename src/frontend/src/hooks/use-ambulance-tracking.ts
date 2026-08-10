import type { AmbulanceDispatchLive, GeoPoint } from "@/backend";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useCallback, useEffect, useRef, useState } from "react";

const POLL_INTERVAL_MS = 3_000;

/** Status of the live device-GPS watch. */
export type LiveLocationStatus =
  | "idle"
  | "requesting"
  | "watching"
  | "denied"
  | "unavailable"
  | "error";

/** Status of the most recent backend location push. */
export type PushStatus = "idle" | "pushing" | "ok" | "error";

export interface UseAmbulanceTracking {
  /** Latest dispatch snapshot from the backend (polls every 3s). */
  live: AmbulanceDispatchLive | null;
  /** True until the first poll resolves. */
  loading: boolean;
  /** Polling error message, if any. */
  error: string | null;
  /** Live device-GPS status for the operator's ambulance. */
  locationStatus: LiveLocationStatus;
  /** Human-readable reason when locationStatus is denied/error/unavailable. */
  locationError: string | null;
  /** Most recent device-GPS coordinate captured by the watch. */
  liveCoords: { lat: number; lng: number } | null;
  /** Status of the most recent backend location push. */
  pushStatus: PushStatus;
  /** Raw error detail from the most recent failed push, if any. */
  pushError: string | null;
  /** Imperatively start the geolocation watch (also auto-starts on mount). */
  startWatch: () => void;
  /** Imperatively stop the geolocation watch. */
  stopWatch: () => void;
}

/**
 * useAmbulanceTracking — polls the live ambulance dispatch state every 3s and,
 * for the ambulance operator, continuously reads the device's real GPS
 * position via `navigator.geolocation.watchPosition`. Each captured fix is
 * pushed to the backend as the ambulance's `currentLocation` through the
 * existing `updateAmbulanceLocation(ambulanceId, location)` endpoint.
 *
 * The watch auto-starts on mount and is cleaned up on unmount. If geolocation
 * permission is denied or unavailable, `locationStatus` reflects that so the
 * operator UI can surface a retry affordance.
 *
 * Hospitals and pharmacies keep their static pins — this hook only affects the
 * ambulance's own location.
 */
export function useAmbulanceTracking(dispatchId: bigint): UseAmbulanceTracking {
  const { actor } = useBackend();
  const [live, setLive] = useState<AmbulanceDispatchLive | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [locationStatus, setLocationStatus] =
    useState<LiveLocationStatus>("idle");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [liveCoords, setLiveCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus>("idle");
  const [pushError, setPushError] = useState<string | null>(null);

  // The geolocation watch handle and the ambulanceId we push updates for.
  // Kept in refs so the watch callbacks can read the latest values without
  // re-subscribing on every state change.
  const watchIdRef = useRef<number | null>(null);
  const actorRef = useRef(actor);
  actorRef.current = actor;
  const ambulanceIdRef = useRef<bigint | null>(null);

  /** Push a captured device coordinate to the backend as currentLocation. */
  const pushLocation = useCallback(async (lat: number, lng: number) => {
    const actor = actorRef.current;
    const ambulanceId = ambulanceIdRef.current;
    if (!actor || ambulanceId === null) return;
    const geoPoint: GeoPoint = {
      latE7: BigInt(Math.round(lat * 1e7)),
      lngE7: BigInt(Math.round(lng * 1e7)),
    };
    setPushStatus("pushing");
    try {
      const res = await actor.updateAmbulanceLocation(ambulanceId, geoPoint);
      if (res.__kind__ === "err") {
        // Surface the push error but keep watching — the next fix may succeed.
        setError(errorToString(res.err));
        setPushStatus("error");
        setPushError(errorToString(res.err));
      } else {
        setError(null);
        setPushStatus("ok");
        setPushError(null);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to update location";
      setError(msg);
      setPushStatus("error");
      setPushError(msg);
    }
  }, []);

  /** Start watching device GPS. Idempotent — no-op if already watching. */
  const startWatch = useCallback(() => {
    if (watchIdRef.current !== null) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("unavailable");
      setLocationError("Geolocation is not supported on this device.");
      return;
    }
    setLocationStatus("requesting");
    setLocationError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLiveCoords({ lat, lng });
        setLocationStatus("watching");
        setLocationError(null);
        void pushLocation(lat, lng);
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setLocationStatus("denied");
            setLocationError(
              "Location permission denied. Enable location access to broadcast your position.",
            );
            break;
          case err.POSITION_UNAVAILABLE:
            setLocationStatus("error");
            setLocationError(
              "Device position unavailable. Try moving outdoors.",
            );
            break;
          case err.TIMEOUT:
            // Timeouts are transient — keep the watch alive; the next fix may arrive.
            setLocationStatus("watching");
            break;
          default:
            setLocationStatus("error");
            setLocationError(err.message || "Unknown geolocation error.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }, [pushLocation]);

  /** Stop watching device GPS and clear the handle. */
  const stopWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setLocationStatus("idle");
  }, []);

  // Keep the latest live snapshot in a ref so the poll callback can read it
  // without re-subscribing on every state change.
  const liveRef = useRef<AmbulanceDispatchLive | null>(null);
  liveRef.current = live;

  // Poll the dispatch state every 3s. We no longer interpolate a fake
  // position — the operator's real device GPS drives currentLocation via the
  // watch above. The poll just refreshes the snapshot (status, ETA, route).
  useEffect(() => {
    if (!actor) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const fetched = await actor.getAmbulanceDispatchLive(dispatchId);
        if (cancelled) return;
        if (!fetched) {
          setError("Dispatch not found");
          setLive(null);
          setLoading(false);
          return;
        }
        // Track the assigned ambulance id so the geolocation watch can push
        // updates. assignedAmbulanceId is optional until a unit accepts the
        // broadcast; skip pushing until one is assigned.
        ambulanceIdRef.current = fetched.assignedAmbulanceId ?? null;
        setError(null);
        setLive(fetched);
        setLoading(false);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to track ambulance");
        setLoading(false);
      }
    };

    void tick();
    const id = setInterval(() => void tick(), POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [actor, dispatchId]);

  // Auto-start the geolocation watch on mount; clean up on unmount.
  // startWatch and stopWatch are stable (useCallback) so this effect runs once
  // on mount and tears down on unmount, preserving the live-location behavior.
  useEffect(() => {
    startWatch();
    return () => {
      stopWatch();
    };
  }, [startWatch, stopWatch]);

  return {
    live,
    loading,
    error,
    locationStatus,
    locationError,
    liveCoords,
    pushStatus,
    pushError,
    startWatch,
    stopWatch,
  };
}
