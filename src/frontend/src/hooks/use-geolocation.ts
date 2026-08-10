/**
 * useGeolocation — wraps `navigator.geolocation.getCurrentPosition` with a
 * manual fallback so the Facilities page can request the browser's location
 * (or accept a manually-entered lat/lng) and convert it to the backend's
 * fixed-point `GeoPoint` shape (`latE7` / `lngE7` as bigints).
 *
 * Returns:
 *   - `location`  — the resolved `GeoPoint | null` (null until a request
 *     succeeds).
 *   - `loading`   — true while a browser-geolocation request is in flight.
 *   - `error`     — a human-readable error string when the browser denies or
 *     fails the request; null otherwise.
 *   - `requestLocation(manualLat?, manualLng?)` — kicks off a browser
 *     geolocation request. When `manualLat`/`manualLng` are provided (the
 *     manual fallback path), the hook skips the browser API and converts the
 *     floats directly to a `GeoPoint`.
 *
 * Browser coords (lat/lng floats) are converted to `GeoPoint` by multiplying
 * by 1e7 and rounding, matching the `GeoPoint` fixed-point 1e7 convention used
 * across the backend (lib/pharmacy.mo, lib/hospital.mo).
 */
import type { GeoPoint } from "@/backend";
import { useCallback, useState } from "react";

export interface UseGeolocationResult {
  location: GeoPoint | null;
  loading: boolean;
  error: string | null;
  requestLocation: (manualLat?: number, manualLng?: number) => void;
}

/** Convert a decimal-degree lat/lng pair to the backend GeoPoint (1e7 fixed-point). */
export function toGeoPoint(lat: number, lng: number): GeoPoint {
  return {
    latE7: BigInt(Math.round(lat * 1e7)),
    lngE7: BigInt(Math.round(lng * 1e7)),
  };
}

export function useGeolocation(): UseGeolocationResult {
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(
    (manualLat?: number, manualLng?: number) => {
      // Manual fallback — caller supplied explicit coords (e.g. typed into the
      // location/area input). Skip the browser API entirely.
      if (
        manualLat !== undefined &&
        manualLng !== undefined &&
        Number.isFinite(manualLat) &&
        Number.isFinite(manualLng)
      ) {
        setLocation(toGeoPoint(manualLat, manualLng));
        setError(null);
        setLoading(false);
        return;
      }

      // Browser geolocation path.
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        setError("Geolocation is not supported by this browser.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation(toGeoPoint(pos.coords.latitude, pos.coords.longitude));
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          if (err.code === err.PERMISSION_DENIED) {
            setError(
              "Location permission denied. Enter a location manually below.",
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setError("Location unavailable. Enter a location manually below.");
          } else if (err.code === err.TIMEOUT) {
            setError(
              "Location request timed out. Try again or enter manually.",
            );
          } else {
            setError(err.message || "Failed to get your location.");
          }
        },
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
      );
    },
    [],
  );

  return { location, loading, error, requestLocation };
}
