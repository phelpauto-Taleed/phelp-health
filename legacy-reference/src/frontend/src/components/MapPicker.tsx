import L from "leaflet";
import { MapPin, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";

export interface MapPickerProps {
  initialLat?: number;
  initialLng?: number;
  onChange?: (result: {
    lat: number;
    lng: number;
    region: string;
    address: string;
  }) => void;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [-1.2864, 36.8172]; // Nairobi
const DEFAULT_ZOOM = 13;
const NOMINATIM_HEADERS = { "User-Agent": "PhelpHealth/1.0" };

function buildPinIcon() {
  return L.divIcon({
    className: "map-pin",
    html: '<div class="map-pin-halo"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

interface MapClickHandlerProps {
  onPick: (lat: number, lng: number) => void;
}

function MapClickHandler({ onPick }: MapClickHandlerProps) {
  useMapEvents({
    click: (e) => {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface MapFlyToProps {
  target: [number, number] | null;
}

/**
 * react-leaflet MapContainer reads center/zoom only at mount; later prop
 * changes are ignored. This child uses useMap() + useEffect to pan/fly the map
 * to the marker when it moves significantly (e.g. from a search result).
 */
function MapFlyTo({ target }: MapFlyToProps) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const [lat, lng] = target;
    const c = map.getCenter();
    const dx = Math.abs(c.lat - lat);
    const dy = Math.abs(c.lng - lng);
    if (dx > 0.05 || dy > 0.05) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), DEFAULT_ZOOM), {
        duration: 0.8,
      });
    }
  }, [target, map]);
  return null;
}

function formatCoord(value: number): string {
  const rounded = Math.round(value * 1e6) / 1e6;
  const str = rounded.toString();
  return str === "-0" ? "0" : str;
}

export default function MapPicker({
  initialLat,
  initialLng,
  onChange,
  className,
}: MapPickerProps) {
  const t = useT();
  const [position, setPosition] = useState<[number, number] | null>(
    initialLat != null && initialLng != null ? [initialLat, initialLng] : null,
  );
  const [address, setAddress] = useState<string>("");
  const [region, setRegion] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);

  // Two-way sync: parent form lat/lng → internal pin state.
  useEffect(() => {
    if (initialLat == null || initialLng == null) return;
    const next: [number, number] = [initialLat, initialLng];
    setPosition((prev) => {
      if (prev && prev[0] === next[0] && prev[1] === next[1]) return prev;
      setFlyTarget(next);
      return next;
    });
  }, [initialLat, initialLng]);

  const reverseGeocode = useCallback(
    async (lat: number, lng: number) => {
      setIsGeocoding(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
          { headers: NOMINATIM_HEADERS },
        );
        if (!res.ok) throw new Error("reverse geocode failed");
        const data = await res.json();
        const addr = data?.address ?? {};
        const nextRegion =
          addr.county ?? addr.state ?? addr.region ?? addr.city ?? "";
        const nextAddress = data?.display_name ?? "";
        setRegion(nextRegion);
        setAddress(nextAddress);
        onChange?.({ lat, lng, region: nextRegion, address: nextAddress });
      } catch {
        // Non-blocking: keep coords committed even if reverse-geocode fails.
        onChange?.({ lat, lng, region: "", address: "" });
      } finally {
        setIsGeocoding(false);
      }
    },
    [onChange],
  );

  const handlePick = useCallback(
    (lat: number, lng: number) => {
      setPosition([lat, lng]);
      void reverseGeocode(lat, lng);
    },
    [reverseGeocode],
  );

  const searchInFlight = useRef(false);
  const handleSearch = useCallback(async () => {
    const query = searchQuery.trim();
    if (!query || searchInFlight.current) return;
    searchInFlight.current = true;
    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`,
        { headers: NOMINATIM_HEADERS },
      );
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      const first = Array.isArray(data) ? data[0] : null;
      if (!first) {
        setSearchError(t("map.noResults"));
        return;
      }
      const lat = Number(first.lat);
      const lng = Number(first.lon);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        setSearchError(t("map.searchError"));
        return;
      }
      setPosition([lat, lng]);
      setFlyTarget([lat, lng]);
      void reverseGeocode(lat, lng);
    } catch {
      setSearchError(t("map.searchError"));
    } finally {
      setIsSearching(false);
      searchInFlight.current = false;
    }
  }, [searchQuery, reverseGeocode, t]);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void handleSearch();
      }
    },
    [handleSearch],
  );

  // GPS flow: request browser geolocation, drop pin, reverse-geocode.
  const handleUseGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsDenied(true);
      return;
    }
    if (isLocating) return;
    setIsLocating(true);
    setGpsDenied(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition([lat, lng]);
        setFlyTarget([lat, lng]);
        setIsLocating(false);
        void reverseGeocode(lat, lng);
      },
      () => {
        setIsLocating(false);
        setGpsDenied(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, [isLocating, reverseGeocode]);

  const handleMarkerDragEnd = useCallback(
    (e: L.LeafletEvent) => {
      const m = e.target as L.Marker;
      const ll = m.getLatLng();
      setPosition([ll.lat, ll.lng]);
      void reverseGeocode(ll.lat, ll.lng);
    },
    [reverseGeocode],
  );

  const handleConfirmLocation = useCallback(() => {
    if (!position) return;
    onChange?.({
      lat: position[0],
      lng: position[1],
      region,
      address,
    });
    setMapOpen(false);
  }, [position, region, address, onChange]);

  const handleChangeLocation = useCallback(() => {
    setPosition(null);
    setAddress("");
    setRegion("");
    setMapOpen(false);
    setSearchQuery("");
    setSearchError(null);
  }, []);

  const center: [number, number] =
    position ??
    (initialLat != null && initialLng != null
      ? [initialLat, initialLng]
      : DEFAULT_CENTER);

  const hasPin = position != null;

  return (
    <div className={cn("space-y-3", className)} data-ocid="map-picker">
      {/* Empty-state header: small MapPin + label */}
      {!hasPin && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          data-ocid="map.empty_state"
        >
          <MapPin className="h-4 w-4 text-primary" aria-hidden />
          <span>{t("map.gpsPin")}</span>
        </div>
      )}

      {/* Two-button layout: side by side on desktop, stacked on mobile */}
      {!hasPin && (
        <div
          className="flex flex-col gap-2 sm:flex-row"
          data-ocid="map.actions"
        >
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isLocating}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            data-ocid="map.primary_button"
          >
            {isLocating ? (
              <>
                <span className="loc-picker-spinner" aria-hidden="true" />
                {t("map.locating")}
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4" aria-hidden />
                {t("map.pickGps")}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMapOpen((v) => !v)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-primary bg-transparent px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            data-ocid="map.secondary_button"
          >
            <Search className="h-4 w-4" aria-hidden />
            {t("map.lookupMap")}
          </button>
        </div>
      )}

      {/* Graceful denial: small one-line muted hint */}
      {gpsDenied && !hasPin && (
        <p className="loc-picker-hint" data-ocid="map.denied_hint">
          {t("map.deniedHint")}
        </p>
      )}

      {/* Map panel: slides in below buttons when "Look up on map" tapped */}
      {mapOpen && !hasPin && (
        <div
          className="loc-picker-panel space-y-3 rounded-lg border border-border bg-card p-3 shadow-subtle"
          data-ocid="map.panel"
        >
          <div className="flex gap-2" data-ocid="map.search">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={t("map.searchPlaceholder")}
              disabled={isSearching}
              className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-ocid="map.search.input"
            />
            <button
              type="button"
              onClick={() => void handleSearch()}
              disabled={isSearching}
              className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              data-ocid="map.search.button"
            >
              {isSearching ? t("map.searching") : t("map.searchButton")}
            </button>
          </div>

          {searchError && (
            <p
              className="text-sm text-destructive"
              data-ocid="map.search.error"
            >
              {searchError}
            </p>
          )}

          <div
            className="h-64 w-full overflow-hidden rounded-md border border-border"
            data-ocid="map.canvas_target"
          >
            <MapContainer
              center={center}
              zoom={DEFAULT_ZOOM}
              className="h-full w-full"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <MapClickHandler onPick={handlePick} />
              <MapFlyTo target={flyTarget} />
              {position && (
                <Marker
                  position={position}
                  icon={buildPinIcon()}
                  draggable
                  eventHandlers={{ dragend: handleMarkerDragEnd }}
                  data-ocid="map.map_marker"
                />
              )}
            </MapContainer>
          </div>

          <button
            type="button"
            onClick={handleConfirmLocation}
            disabled={!position || isGeocoding}
            className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            data-ocid="map.confirm_button"
          >
            {t("map.confirmLocation")}
          </button>
        </div>
      )}

      {/* Captured state: read-only confirmation card */}
      {hasPin && (
        <div
          className="loc-picker-card rounded-lg border border-border bg-card p-4 shadow-subtle"
          data-ocid="map.captured_card"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("map.capturedAddress")}
          </p>
          <p
            className="mt-1 font-medium text-foreground"
            data-ocid="map.captured.address"
          >
            {address || t("map.regionAutofilled")}
          </p>
          <p
            className="mt-1 font-mono text-xs text-muted-foreground"
            data-ocid="map.captured.coords"
          >
            {t("map.capturedCoords")}: Lat {formatCoord(position[0])}, Lng{" "}
            {formatCoord(position[1])}
          </p>
          <button
            type="button"
            onClick={handleChangeLocation}
            className="mt-2 inline-flex items-center text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
            data-ocid="map.change_link"
          >
            {t("map.changeLocation")}
          </button>
        </div>
      )}
    </div>
  );
}
