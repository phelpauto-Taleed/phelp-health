import type { AmbulanceDispatchLive, GeoPoint } from "@/backend";
import { DispatchStatus } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  type LiveLocationStatus,
  type PushStatus,
  useAmbulanceTracking,
} from "@/hooks/use-ambulance-tracking";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import L from "leaflet";
import {
  AlertCircle,
  Ambulance as AmbulanceIcon,
  Building2,
  CircleDot,
  Clock,
  Hash,
  HeartPulse,
  IdCard,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  SatelliteDish,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useParams } from "@tanstack/react-router";

const DEFAULT_ZOOM = 13;

/** Convert a backend GeoPoint (latE7/lngE7 Int) to leaflet [lat, lng]. */
function toLatLng(p: GeoPoint): [number, number] {
  return [Number(p.latE7) / 1e7, Number(p.lngE7) / 1e7];
}

/** Build the crimson ambulance marker icon. */
function ambulanceIcon(): L.DivIcon {
  return L.divIcon({
    className: "map-pin",
    html: '<div class="map-pin-halo"></div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

/** Build a small crimson dot marker for pickup / destination. */
function dotIcon(): L.DivIcon {
  return L.divIcon({
    className: "map-dot",
    html: '<span class="map-dot-inner"></span>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

/** Build a hospital-flag marker for the destination. */
function hospitalIcon(): L.DivIcon {
  return L.divIcon({
    className: "map-hospital",
    html: '<span class="map-hospital-inner"></span>',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

/**
 * Recenter — pans the map to follow the ambulance when it moves a meaningful
 * distance. react-leaflet reads center only at mount, so this child uses
 * useMap() to imperatively fly.
 */
function Recenter({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const c = map.getCenter();
    const dx = Math.abs(c.lat - target[0]);
    const dy = Math.abs(c.lng - target[1]);
    if (dx > 0.01 || dy > 0.01) {
      map.panTo(target, { animate: true, duration: 0.8 });
    }
  }, [target, map]);
  return null;
}

/**
 * FitBounds — on first load, fit the map to show the whole route (pickup →
 * route points → destination) so the user sees the full journey at a glance.
 */
function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  const [fitted, setFitted] = useState(false);
  useEffect(() => {
    if (fitted || points.length < 2) return;
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [60, 60] });
    setFitted(true);
  }, [points, fitted, map]);
  return null;
}

export function AmbulanceTrackingPage() {
  const params = useParams({ strict: false });
  const dispatchId = BigInt(params.dispatchId as string);
  const {
    live,
    loading,
    error,
    locationStatus,
    locationError,
    liveCoords,
    pushStatus,
    pushError,
    startWatch,
  } = useAmbulanceTracking(dispatchId);

  if (loading && !live) {
    return <TrackingSkeleton />;
  }
  if (error && !live) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <BackButton fallback="/ambulances" className="mb-6" />
        <Card className="border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
              <AlertCircle className="size-6" />
            </div>
            <p className="text-foreground font-semibold">
              Could not load dispatch
            </p>
            <p
              className="text-muted-foreground text-sm"
              data-ocid="ambulance_tracking.error_state"
            >
              {error}
            </p>
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              data-ocid="ambulance_tracking.retry_button"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!live) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <BackButton fallback="/ambulances" className="mb-6" />
        <Card>
          <CardContent
            className="text-muted-foreground py-16 text-center text-sm"
            data-ocid="ambulance_tracking.empty_state"
          >
            Dispatch not found.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TrackingView
      live={live}
      loading={loading}
      error={error}
      locationStatus={locationStatus}
      locationError={locationError}
      liveCoords={liveCoords}
      pushStatus={pushStatus}
      pushError={pushError}
      onRetryLocation={startWatch}
    />
  );
}

function TrackingView({
  live,
  loading,
  error,
  locationStatus,
  locationError,
  liveCoords,
  pushStatus,
  pushError,
  onRetryLocation,
}: {
  live: AmbulanceDispatchLive;
  loading: boolean;
  error: string | null;
  locationStatus: LiveLocationStatus;
  locationError: string | null;
  liveCoords: { lat: number; lng: number } | null;
  pushStatus: PushStatus;
  pushError: string | null;
  onRetryLocation: () => void;
}) {
  const t = useT();
  // currentLocation is now ?GeoPoint — null until the operator's device
  // reports its first GPS fix. Fall back to the live device coordinate when
  // available so the map can render immediately on first fix.
  const current: [number, number] | null = live.currentLocation
    ? toLatLng(live.currentLocation)
    : liveCoords
      ? [liveCoords.lat, liveCoords.lng]
      : null;
  const pickup = toLatLng(live.pickupLocation);
  const routeLatLngs = useMemo(
    () => (live.routePoints ?? []).map(toLatLng),
    [live.routePoints],
  );
  // Full path: pickup → route points → current (for the drawn polyline).
  // When current is null (no fix yet), we still draw pickup → route points.
  const polylinePoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [pickup, ...routeLatLngs];
    if (current) {
      // Avoid duplicating current if it's already the last route point.
      const last = pts[pts.length - 1];
      if (!last || last[0] !== current[0] || last[1] !== current[1]) {
        pts.push(current);
      }
    }
    return pts;
  }, [pickup, routeLatLngs, current]);

  // live.status is a DispatchStatus (broadcasting | accepted | enRoute |
  // arrived | transporting | completed | autoAssigned | canceled). "Arrived"
  // means the unit is on scene; "completed" means the trip is done.
  const hasArrived =
    live.status === DispatchStatus.arrived ||
    live.status === DispatchStatus.completed;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/ambulances" className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <AmbulanceIcon className="size-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Live Ambulance Tracking
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Unit {live.unitId} · Dispatch #{live.dispatchId.toString()}
            </p>
          </div>
        </div>
      </motion.header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Map column */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="overflow-hidden p-0">
            <div
              className="map-container h-[480px] min-h-[480px] rounded-none border-0"
              data-ocid="ambulance_tracking.map"
            >
              <MapContainer
                center={current ?? pickup}
                zoom={DEFAULT_ZOOM}
                className="h-full w-full"
                data-ocid="ambulance_tracking.canvas_target"
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {current && <Recenter target={current} />}
                <FitBounds points={polylinePoints} />
                {/* Route path */}
                {polylinePoints.length >= 2 && (
                  <Polyline
                    positions={polylinePoints}
                    pathOptions={{
                      color: "#dc2626",
                      weight: 4,
                      opacity: 0.85,
                      dashArray: "8 6",
                    }}
                  />
                )}
                {/* Pickup marker */}
                <Marker
                  position={pickup}
                  icon={dotIcon()}
                  data-ocid="ambulance_tracking.pickup_marker"
                />
                {/* Destination marker (if route has a final point beyond pickup) */}
                {routeLatLngs.length > 0 && (
                  <Marker
                    position={routeLatLngs[routeLatLngs.length - 1]}
                    icon={hospitalIcon()}
                    data-ocid="ambulance_tracking.destination_marker"
                  />
                )}
                {/* Ambulance current location marker — only once we have a fix */}
                {current && (
                  <Marker
                    position={current}
                    icon={ambulanceIcon()}
                    data-ocid="ambulance_tracking.ambulance_marker"
                  />
                )}
              </MapContainer>
            </div>
          </Card>
        </motion.div>

        {/* Details panel column */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="flex flex-col gap-4"
        >
          {/* Push status banner — surfaces backend location-push success/error */}
          <PushStatusBanner
            pushStatus={pushStatus}
            pushError={pushError}
            t={t}
          />

          {/* Live location status card — waiting / denied / error */}
          <LiveLocationCard
            status={locationStatus}
            error={locationError}
            hasFix={!!current}
            onRetry={onRetryLocation}
          />

          {/* Status + ETA card */}
          <Card className="border-primary/30 shadow-crimson">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Navigation className="text-primary size-4" />
                  Status
                </span>
                {loading && (
                  <Loader2 className="text-primary size-4 animate-spin" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                {hasArrived ? (
                  <Badge
                    className="bg-success/15 text-success gap-1.5"
                    data-ocid="ambulance_tracking.status_arrived"
                  >
                    <CircleDot className="size-3" />
                    Arrived
                  </Badge>
                ) : (
                  <Badge
                    className="bg-primary/15 text-primary gap-1.5"
                    data-ocid="ambulance_tracking.status_enroute"
                  >
                    <Navigation className="size-3 animate-pulse" />
                    On its way
                  </Badge>
                )}
              </div>
              <EtaCountdown
                etaMinutes={live.etaMinutes}
                hasArrived={hasArrived}
              />
              {error && (
                <p
                  className="text-destructive text-xs"
                  data-ocid="ambulance_tracking.polling_error"
                >
                  {error}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Crew & vehicle details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Crew &amp; Vehicle</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <DetailRow
                icon={<User className="size-4" />}
                label="Driver"
                value={live.driverName}
              />
              <Separator className="my-2" />
              <DetailRow
                icon={<HeartPulse className="size-4" />}
                label="Attendant"
                value={live.attendantName}
              />
              <Separator className="my-2" />
              <DetailRow
                icon={<IdCard className="size-4" />}
                label="Reg. Plate"
                value={live.registrationPlate}
              />
              <Separator className="my-2" />
              <DetailRow
                icon={<Hash className="size-4" />}
                label="Unit ID"
                value={live.unitId}
              />
            </CardContent>
          </Card>

          {/* Trip details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Trip Details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <DetailRow
                icon={<MapPin className="size-4" />}
                label="Patient"
                value={`#${live.patientId.toString()}`}
              />
              <Separator className="my-2" />
              <DetailRow
                icon={<Building2 className="size-4" />}
                label="Destination"
                value={
                  live.destinationHospitalId
                    ? `Hospital #${live.destinationHospitalId.toString()}`
                    : "—"
                }
              />
              {live.lastUpdatedAt && (
                <>
                  <Separator className="my-2" />
                  <DetailRow
                    icon={<Clock className="size-4" />}
                    label="Last update"
                    value={new Date(
                      Number(live.lastUpdatedAt) / 1e6,
                    ).toLocaleTimeString()}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * PushStatusBanner — surfaces the status of the most recent backend
 * location push. Renders a green "live" banner when pushStatus='ok' and a
 * destructive error banner (with the raw pushError detail) when
 * pushStatus='error'. Stays silent while idle/pushing to avoid noise.
 */
function PushStatusBanner({
  pushStatus,
  pushError,
  t,
}: {
  pushStatus: PushStatus;
  pushError: string | null;
  t: (key: import("@/lib/i18n").TranslationKey) => string;
}) {
  if (pushStatus === "ok") {
    return (
      <Card
        className="border-success/30 bg-success/5"
        data-ocid="ambulance_tracking.push_active"
      >
        <CardContent className="flex items-center gap-3 py-4">
          <div className="bg-success/10 text-success flex size-9 items-center justify-center rounded-lg">
            <SatelliteDish className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-foreground text-sm font-semibold">
              {t("ambulance.tracking.push.activeTitle")}
            </p>
            <p className="text-muted-foreground text-xs">
              {t("ambulance.tracking.push.activeHint")}
            </p>
          </div>
          <span
            className="bg-success/15 text-success size-2.5 rounded-full animate-pulse"
            aria-hidden
          />
        </CardContent>
      </Card>
    );
  }

  if (pushStatus === "error") {
    return (
      <Card
        className="border-destructive/40 bg-destructive/5"
        data-ocid="ambulance_tracking.push_error"
      >
        <CardContent className="flex flex-col gap-2 py-4">
          <div className="flex items-start gap-3">
            <div className="bg-destructive/10 text-destructive flex size-9 shrink-0 items-center justify-center rounded-lg">
              <AlertCircle className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-foreground text-sm font-semibold">
                {t("ambulance.tracking.push.errorTitle")}
              </p>
              <p className="text-muted-foreground text-xs break-words">
                {t("ambulance.tracking.push.errorHint")}
              </p>
              {pushError && (
                <p
                  className="text-destructive mt-1 text-xs break-words"
                  data-ocid="ambulance_tracking.push_error_detail"
                >
                  {pushError}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // idle / pushing — nothing to surface yet.
  return null;
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground flex items-center gap-2 text-sm">
        <span className="text-primary/70">{icon}</span>
        {label}
      </span>
      <span className="text-foreground text-sm font-medium break-words text-right">
        {value}
      </span>
    </div>
  );
}

/**
 * LiveLocationCard — surfaces the operator's device-GPS watch state. Shows a
 * "waiting for location" state before the first fix, a denied/error state with
 * a retry button when permission is missing, and a compact live badge once the
 * device is broadcasting.
 */
function LiveLocationCard({
  status,
  error,
  hasFix,
  onRetry,
}: {
  status: LiveLocationStatus;
  error: string | null;
  hasFix: boolean;
  onRetry: () => void;
}) {
  // Broadcasting — compact success card.
  if (status === "watching" && hasFix) {
    return (
      <Card
        className="border-success/30"
        data-ocid="ambulance_tracking.location_card"
      >
        <CardContent className="flex items-center gap-3 py-4">
          <div className="bg-success/10 text-success flex size-9 items-center justify-center rounded-lg">
            <LocateFixed className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-foreground text-sm font-semibold">
              Broadcasting live location
            </p>
            <p className="text-muted-foreground text-xs">
              Device GPS is updating your position on the map.
            </p>
          </div>
          <span
            className="bg-success/15 text-success size-2.5 rounded-full animate-pulse"
            aria-hidden
          />
        </CardContent>
      </Card>
    );
  }

  // Requesting — neutral waiting state.
  if (status === "requesting" || (status === "watching" && !hasFix)) {
    return (
      <Card
        className="border-primary/30"
        data-ocid="ambulance_tracking.location_waiting"
      >
        <CardContent className="flex items-center gap-3 py-4">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <Loader2 className="size-4 animate-spin" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-foreground text-sm font-semibold">
              Waiting for location
            </p>
            <p className="text-muted-foreground text-xs">
              Awaiting the first GPS fix from this device…
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Denied / unavailable / error — show the reason and a retry affordance.
  if (status === "denied" || status === "unavailable" || status === "error") {
    return (
      <Card
        className="border-warning/40"
        data-ocid="ambulance_tracking.location_error"
      >
        <CardContent className="flex flex-col gap-3 py-4">
          <div className="flex items-start gap-3">
            <div className="bg-warning/10 text-warning flex size-9 shrink-0 items-center justify-center rounded-lg">
              <AlertCircle className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-foreground text-sm font-semibold">
                {status === "denied"
                  ? "Location permission denied"
                  : status === "unavailable"
                    ? "Location unavailable"
                    : "Location error"}
              </p>
              <p className="text-muted-foreground text-xs break-words">
                {error ??
                  "Enable location access to broadcast your live position."}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            data-ocid="ambulance_tracking.location_retry_button"
            className="self-start"
          >
            <LocateFixed className="size-4" />
            Retry location
          </Button>
        </CardContent>
      </Card>
    );
  }

  // idle — nothing to show yet (the watch auto-starts on mount, so this is
  // a brief transitional state).
  return null;
}

/**
 * EtaCountdown — shows the ETA in minutes and a live seconds countdown that
 * ticks down between polls. When the ambulance has arrived, shows "On scene".
 */
function EtaCountdown({
  etaMinutes,
  hasArrived,
}: {
  etaMinutes?: bigint;
  hasArrived: boolean;
}) {
  const totalSeconds = etaMinutes ? Number(etaMinutes) * 60 : 0;
  const [remaining, setRemaining] = useState(totalSeconds);

  // Reset the countdown whenever the backend reports a new ETA.
  useEffect(() => {
    setRemaining(totalSeconds);
  }, [totalSeconds]);

  // Tick down once per second.
  useEffect(() => {
    if (hasArrived || remaining <= 0) return;
    const id = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [hasArrived, remaining]);

  if (hasArrived) {
    return (
      <div
        className="bg-success/10 flex items-center gap-3 rounded-lg p-3"
        data-ocid="ambulance_tracking.eta_arrived"
      >
        <CircleDot className="text-success size-5" />
        <div>
          <p className="text-success text-lg font-bold">On scene</p>
          <p className="text-muted-foreground text-xs">
            Ambulance has arrived at the destination.
          </p>
        </div>
      </div>
    );
  }

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const display = `${mins}:${secs.toString().padStart(2, "0")}`;

  return (
    <div
      className={cn("bg-primary/10 flex items-center gap-3 rounded-lg p-3")}
      data-ocid="ambulance_tracking.eta_countdown"
    >
      <Clock className="text-primary size-5" />
      <div>
        <p className="text-primary font-display text-2xl font-bold tabular-nums">
          {display}
        </p>
        <p className="text-muted-foreground text-xs">
          Estimated time to arrival
        </p>
      </div>
    </div>
  );
}

function TrackingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/ambulances" className="mb-6" />
      <div className="mb-6 flex items-center gap-3">
        <div className="bg-muted size-12 animate-pulse rounded-xl" />
        <div className="flex flex-col gap-2">
          <div className="bg-muted h-7 w-64 animate-pulse rounded" />
          <div className="bg-muted h-4 w-40 animate-pulse rounded" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="bg-muted h-[480px] animate-pulse rounded-xl" />
        <div className="flex flex-col gap-4">
          <div className="bg-muted h-32 animate-pulse rounded-xl" />
          <div className="bg-muted h-48 animate-pulse rounded-xl" />
          <div className="bg-muted h-40 animate-pulse rounded-xl" />
        </div>
      </div>
    </div>
  );
}
