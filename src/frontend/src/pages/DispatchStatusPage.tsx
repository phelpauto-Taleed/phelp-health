import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDispatchLive } from "@/hooks/use-dispatch-alerts";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
/**
 * DispatchStatusPage — the patient's live dispatch status view at
 * /dispatch/status/$dispatchId. Shows the assigned ambulance's details
 * (driver name, plate, unit ID), live ETA, an interactive Leaflet map
 * tracking the ambulance in real time, and a status timeline
 * (accepted → en route → on scene → transporting → arrived → completed).
 *
 * The map mirrors the operator's AmbulanceTrackingPage approach: a crimson
 * dashed route polyline, pickup + hospital + live ambulance markers,
 * auto-recenter on each 3s poll, and an initial fit-bounds so the whole
 * journey is visible at a glance. Reuses the existing useDispatchLive
 * polling hook (3s refetchInterval) — no new polling or backend endpoints.
 *
 * Uses the alert design tokens (alert, alert-soft, alert-critical) and the
 * countdown-ring utility to mirror the broadcast alert queue's visual
 * language, plus the --live-map-* tokens for the live map surface.
 */
import type {
  AmbulanceDispatchLive,
  DispatchStatus,
  GeoPoint,
} from "@/types/new-features";
import { useParams } from "@tanstack/react-router";
import L from "leaflet";
import {
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Building2,
  Check,
  CircleDot,
  Clock,
  HeartPulse,
  IdCard,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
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

const DEFAULT_ZOOM = 13;

/** Timeline step definition — derived from the live dispatch status. */
interface TimelineStep {
  key: DispatchStatus;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}

const TIMELINE: TimelineStep[] = [
  {
    key: "broadcasting",
    labelKey: "dispatch.status.broadcasting",
    descriptionKey: "dispatch.status.broadcastingDesc",
  },
  {
    key: "autoAssigned",
    labelKey: "dispatch.status.autoAssigned",
    descriptionKey: "dispatch.status.autoAssignedDesc",
  },
  {
    key: "accepted",
    labelKey: "dispatch.status.accepted",
    descriptionKey: "dispatch.status.acceptedDesc",
  },
  {
    key: "enRoute",
    labelKey: "dispatch.status.enRoute",
    descriptionKey: "dispatch.status.enRouteDesc",
  },
  {
    key: "arrived",
    labelKey: "dispatch.status.onScene",
    descriptionKey: "dispatch.status.onSceneDesc",
  },
  {
    key: "transporting",
    labelKey: "dispatch.status.transporting",
    descriptionKey: "dispatch.status.transportingDesc",
  },
  {
    key: "completed",
    labelKey: "dispatch.status.completed",
    descriptionKey: "dispatch.status.completedDesc",
  },
  {
    key: "canceled",
    labelKey: "dispatch.status.canceled",
    descriptionKey: "dispatch.status.canceledDesc",
  },
];

/** Order of statuses for timeline progression. */
const STATUS_ORDER: Record<DispatchStatus, number> = {
  broadcasting: 0,
  autoAssigned: 1,
  accepted: 2,
  enRoute: 3,
  arrived: 4,
  transporting: 5,
  completed: 6,
  canceled: 7,
};

/** Convert a backend GeoPoint (latE7/lngE7 Int) to leaflet [lat, lng]. */
function toLatLng(p: GeoPoint): [number, number] {
  return [Number(p.latE7) / 1e7, Number(p.lngE7) / 1e7];
}

/** Build the live ambulance marker icon — crimson disc with white cross. */
function liveAmbulanceIcon(): L.DivIcon {
  return L.divIcon({
    className: "live-ambulance-marker",
    html: '<div class="live-ambulance-marker-halo"></div><div class="live-ambulance-marker-disc">+</div>',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/** Build the pickup dot marker — small crimson dot with white ring. */
function livePickupIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    html: '<span class="live-pickup-marker"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/** Build the hospital marker — crimson rounded square with an "H". */
function liveHospitalIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    html: '<span class="live-hospital-marker">H</span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

/**
 * Recenter — pans the map to follow the ambulance when it moves a meaningful
 * distance. react-leaflet reads center only at mount, so this child uses
 * useMap() to imperatively pan. Mirrors the operator page's approach.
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
 * route points → destination) so the patient sees the full journey at a
 * glance. Only fits once to avoid fighting the auto-recenter.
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

export function DispatchStatusPage() {
  const { dispatchId } = useParams({ from: "/dispatch/status/$dispatchId" });
  const t = useT();
  const dispatchIdBig = useMemo(() => {
    const n = BigInt(dispatchId);
    return Number.isNaN(Number(dispatchId)) ? null : n;
  }, [dispatchId]);

  const liveQuery = useDispatchLive(dispatchIdBig);
  const live = liveQuery.data ?? null;
  const isLoading = liveQuery.isLoading && !liveQuery.data;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton fallback="/member" className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex items-center gap-3"
      >
        <div className="bg-alert/10 text-alert flex size-12 items-center justify-center rounded-xl">
          <AmbulanceIcon className="size-6" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            {t("dispatch.status.title")}
          </h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {t("dispatch.status.updatesEveryFewSeconds")}
          </p>
        </div>
      </motion.header>

      {isLoading ? (
        <StatusSkeleton />
      ) : !live ? (
        <NotFoundCard dispatchId={dispatchId} />
      ) : (
        <DispatchLiveView
          live={live}
          isError={liveQuery.isError}
          refetch={liveQuery.refetch}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Live view                                                          */
/* ------------------------------------------------------------------ */

interface DispatchLiveViewProps {
  live: AmbulanceDispatchLive;
  isError: boolean;
  refetch: () => void;
}

function DispatchLiveView({ live, isError, refetch }: DispatchLiveViewProps) {
  const t = useT();
  const etaMin = live.etaMinutes ? Number(live.etaMinutes) : null;
  const currentStepIndex =
    STATUS_ORDER[live.status] ?? STATUS_ORDER.broadcasting ?? 0;

  // Live ambulance position — null until the crew's device reports its first
  // GPS fix (broadcasting / accepted / autoAssigned states).
  const current: [number, number] | null = live.currentLocation
    ? toLatLng(live.currentLocation)
    : null;
  const pickup = toLatLng(live.pickupLocation);
  const routeLatLngs = useMemo(
    () => (live.routePoints ?? []).map(toLatLng),
    [live.routePoints],
  );

  // Full path for the drawn polyline: pickup → route points → current.
  // When current is null (no fix yet), we still draw pickup → route points.
  const polylinePoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [pickup, ...routeLatLngs];
    if (current) {
      const last = pts[pts.length - 1];
      if (!last || last[0] !== current[0] || last[1] !== current[1]) {
        pts.push(current);
      }
    }
    return pts;
  }, [pickup, routeLatLngs, current]);

  // Destination marker — last route point if available, else pickup (fallback).
  const destination: [number, number] | null =
    routeLatLngs.length > 0 ? routeLatLngs[routeLatLngs.length - 1] : null;

  // Points to fit on initial load — ambulance + pickup + destination so the
  // whole journey is visible at a glance.
  const fitPoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [pickup];
    if (destination) pts.push(destination);
    if (current) pts.push(current);
    return pts;
  }, [pickup, destination, current]);

  const hasArrived = live.status === "arrived" || live.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="grid gap-6 lg:grid-cols-[1fr_360px]"
    >
      {/* Map column */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex flex-col gap-5"
      >
        {/* Error banner — non-blocking, with retry. Shown when the live
            poll fails; the rest of the page still renders with the last
            known dispatch data so the patient keeps context. */}
        {isError && (
          <div
            className="alert-critical flex items-start gap-3 rounded-xl p-4"
            data-ocid="dispatch_status.error_state"
            role="alert"
          >
            <AlertTriangle className="text-alert mt-0.5 size-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-foreground text-sm font-semibold">
                {t("dispatch.status.loadError")}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {t("dispatch.status.loadErrorHint")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              data-ocid="dispatch_status.retry_button"
              className="shrink-0"
            >
              <RefreshCw className="size-4" />
              {t("dispatch.status.retry")}
            </Button>
          </div>
        )}

        {/* Waiting-for-location banner — non-blocking. Shown when the crew
            has not yet reported a GPS fix; the map, route, timeline, and
            ambulance details all still render. */}
        {!current && !isError && (
          <output
            className="alert-soft flex items-start gap-3 rounded-xl p-4"
            data-ocid="dispatch_status.waiting_state"
          >
            <div className="bg-alert/10 text-alert flex size-9 shrink-0 items-center justify-center rounded-full">
              <AmbulanceIcon className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-foreground text-sm font-semibold">
                {t("dispatch.status.waitingForAmbulanceLocation")}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {t("dispatch.status.waitingForAmbulanceLocationHint")}
              </p>
            </div>
          </output>
        )}

        {/* ETA hero card — stays above the map, updates live */}
        <Card
          className="border-alert/30 shadow-crimson"
          data-ocid="dispatch_status.eta_card"
        >
          <CardContent className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <div className="countdown-ring bg-alert text-alert-foreground flex size-16 items-center justify-center rounded-full">
                <Clock className="size-7" />
              </div>
              <div>
                <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  {t("dispatch.status.estimatedArrival")}
                </p>
                <p className="font-display text-4xl font-bold tabular-nums text-foreground">
                  {etaMin !== null ? `${etaMin}` : "—"}
                  <span className="text-muted-foreground ml-1.5 text-lg font-medium">
                    {t("dispatch.status.minutesShort")}
                  </span>
                </p>
              </div>
            </div>
            <StatusPill status={live.status} />
          </CardContent>
        </Card>

        {/* Live tracking map */}
        <Card
          className="overflow-hidden p-0"
          data-ocid="dispatch_status.map_card"
        >
          <div className="live-map-card" data-ocid="dispatch_status.map">
            <MapContainer
              center={current ?? pickup}
              zoom={DEFAULT_ZOOM}
              className="h-full w-full"
              data-ocid="dispatch_status.canvas_target"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {current && <Recenter target={current} />}
              <FitBounds points={fitPoints} />
              {/* Route path — crimson dashed, mirrors operator page */}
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
                icon={livePickupIcon()}
                data-ocid="dispatch_status.pickup_marker"
              />
              {/* Destination marker */}
              {destination && (
                <Marker
                  position={destination}
                  icon={liveHospitalIcon()}
                  data-ocid="dispatch_status.destination_marker"
                />
              )}
              {/* Ambulance current location marker — only once we have a fix */}
              {current && (
                <Marker
                  position={current}
                  icon={liveAmbulanceIcon()}
                  data-ocid="dispatch_status.ambulance_marker"
                />
              )}
            </MapContainer>

            {/* Floating ETA badge — top-left, mirrors operator's live feel */}
            <div
              className="live-map-eta-badge"
              data-ocid="dispatch_status.eta_badge"
            >
              <Clock className="size-4" />
              <span>
                {hasArrived
                  ? t("dispatch.map.onScene")
                  : etaMin !== null
                    ? t("dispatch.map.etaLabel")
                    : t("dispatch.map.waitingForLocation")}
              </span>
              {etaMin !== null && !hasArrived && (
                <span className="live-map-eta-badge-mono">{etaMin}m</span>
              )}
            </div>

            {/* Recenter button — top-right, snaps view to ambulance */}
            {current && (
              <button
                type="button"
                className="live-map-recenter"
                aria-label={t("dispatch.map.recenter")}
                data-ocid="dispatch_status.recenter_button"
                onClick={() => {
                  // Imperatively pan via the leaflet instance attached to the
                  // container — react-leaflet exposes it through the DOM.
                  const container = document.querySelector(
                    "[data-ocid='dispatch_status.map'] .leaflet-container",
                  ) as HTMLElement | null;
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const map = (container as any)?._leaflet_map as
                    | L.Map
                    | undefined;
                  if (map && current) {
                    map.panTo(current, { animate: true, duration: 0.8 });
                  }
                }}
              >
                <LocateFixed className="size-5" />
              </button>
            )}
          </div>
        </Card>

        {/* Route summary — below the map */}
        <Card data-ocid="dispatch_status.route_card">
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center gap-2">
              <Navigation className="text-alert size-5" />
              <h2 className="text-foreground text-lg font-bold">
                {t("dispatch.status.route")}
              </h2>
            </div>
            <div className="flex flex-col gap-2">
              <RouteRow
                icon={<MapPin className="size-4" />}
                label={t("dispatch.status.pickup")}
                value={formatLocation(live.pickupLocation)}
              />
              <RouteRow
                icon={<Building2 className="size-4" />}
                label={t("dispatch.status.destination")}
                value={
                  live.destinationHospitalId
                    ? t("dispatch.status.hospitalId").replace(
                        "{id}",
                        live.destinationHospitalId.toString(),
                      )
                    : t("dispatch.status.nearestFacility")
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* Status timeline — below the route */}
        <Card data-ocid="dispatch_status.timeline_card">
          <CardContent className="flex flex-col gap-2 p-5">
            <div className="mb-2 flex items-center gap-2">
              <CircleDot className="text-alert size-5" />
              <h2 className="text-foreground text-lg font-bold">
                {t("dispatch.status.timeline")}
              </h2>
            </div>
            <ol className="flex flex-col">
              {TIMELINE.map((step, i) => {
                const isDone = i < currentStepIndex;
                const isCurrent = i === currentStepIndex;
                const isLast = i === TIMELINE.length - 1;
                return (
                  <li
                    key={step.key}
                    className="flex gap-3"
                    data-ocid={`dispatch_status.timeline.item.${i + 1}`}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={cn(
                          "flex size-8 items-center justify-center rounded-full border-2 transition-smooth",
                          isDone &&
                            "border-alert bg-alert text-alert-foreground",
                          isCurrent &&
                            "border-alert bg-alert/10 text-alert countdown-ring",
                          !isDone &&
                            !isCurrent &&
                            "border-border bg-card text-muted-foreground",
                        )}
                      >
                        {isDone ? (
                          <Check className="size-4" />
                        ) : isCurrent ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <span className="text-xs font-semibold">{i + 1}</span>
                        )}
                      </div>
                      {!isLast && (
                        <div
                          className={cn(
                            "w-0.5 flex-1",
                            isDone ? "bg-alert" : "bg-border",
                          )}
                          style={{ minHeight: "2rem" }}
                        />
                      )}
                    </div>
                    <div className={cn("pb-4", isLast && "pb-0")}>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          isCurrent || isDone
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {t(step.labelKey)}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {t(step.descriptionKey)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      </motion.div>

      {/* Details column — crew + vehicle, alongside the map */}
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="flex flex-col gap-5"
      >
        {/* Ambulance details */}
        <Card data-ocid="dispatch_status.ambulance_card">
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-2">
              <AmbulanceIcon className="text-alert size-5" />
              <h2 className="text-foreground text-lg font-bold">
                {t("dispatch.status.assignedAmbulance")}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <DetailTile
                icon={<IdCard className="size-4" />}
                label={t("dispatch.status.unitId")}
                value={live.unitId}
              />
              <DetailTile
                icon={<User className="size-4" />}
                label={t("dispatch.status.driver")}
                value={live.driverName}
              />
              <DetailTile
                icon={<IdCard className="size-4" />}
                label={t("dispatch.status.plate")}
                value={live.registrationPlate}
                mono
              />
              <DetailTile
                icon={<User className="size-4" />}
                label={t("dispatch.status.attendant")}
                value={live.attendantName || "—"}
              />
            </div>
            <div className="bg-alert-soft flex items-center gap-3 rounded-lg p-3">
              <Phone className="text-alert size-4 shrink-0" />
              <p className="text-foreground text-sm">
                <span className="text-muted-foreground">
                  {t("dispatch.status.callCrew")}{" "}
                </span>
                <span className="font-semibold">{live.driverName}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {t("dispatch.status.callCrewUnit")} {live.unitId}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                     */
/* ------------------------------------------------------------------ */

function StatusPill({ status }: { status: DispatchStatus }) {
  const t = useT();
  const label =
    status === "broadcasting"
      ? t("dispatch.status.broadcasting")
      : status === "autoAssigned"
        ? t("dispatch.status.autoAssigned")
        : status === "accepted"
          ? t("dispatch.status.accepted")
          : status === "enRoute"
            ? t("dispatch.status.enRoute")
            : status === "arrived"
              ? t("dispatch.status.onScene")
              : status === "transporting"
                ? t("dispatch.status.transporting")
                : status === "completed"
                  ? t("dispatch.status.completed")
                  : status === "canceled"
                    ? t("dispatch.status.canceled")
                    : t("dispatch.status.dispatched");

  return (
    <Badge
      className="bg-alert/15 text-alert gap-1.5"
      data-ocid="dispatch_status.status_pill"
    >
      <span className="size-2 rounded-full bg-alert" />
      {label}
    </Badge>
  );
}

function DetailTile({
  icon,
  label,
  value,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="bg-muted/40 flex flex-col gap-1 rounded-lg p-3">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
        <span className="text-alert/70">{icon}</span>
        {label}
      </span>
      <span
        className={cn(
          "text-foreground text-sm font-medium break-words",
          mono && "font-mono",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function RouteRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-muted/40 flex items-start gap-3 rounded-lg p-3">
      <span className="text-alert/70 mt-0.5">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        <p className="text-foreground text-sm font-medium break-words">
          {value}
        </p>
      </div>
    </div>
  );
}

function formatLocation(p: { latE7: bigint; lngE7: bigint }): string {
  const lat = Number(p.latE7) / 1e7;
  const lng = Number(p.lngE7) / 1e7;
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

/* ------------------------------------------------------------------ */
/* Empty + loading states                                             */
/* ------------------------------------------------------------------ */

function NotFoundCard({ dispatchId }: { dispatchId: string }) {
  const t = useT();
  return (
    <Card data-ocid="dispatch_status.empty_state">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="bg-muted flex size-16 items-center justify-center rounded-full">
          <HeartPulse className="text-muted-foreground size-8" />
        </div>
        <div>
          <p className="text-foreground text-lg font-semibold">
            {t("dispatch.status.notFound")}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("dispatch.status.notFoundHint").replace("{id}", dispatchId)}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => window.location.assign("/member")}
          data-ocid="dispatch_status.back_home_button"
        >
          {t("dispatch.status.backHome")}
        </Button>
      </CardContent>
    </Card>
  );
}

function StatusSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-5">
        <Card>
          <CardContent className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <div className="bg-muted size-16 animate-pulse rounded-full" />
              <div className="space-y-2">
                <div className="bg-muted h-3 w-24 animate-pulse rounded" />
                <div className="bg-muted h-9 w-32 animate-pulse rounded" />
              </div>
            </div>
            <div className="bg-muted h-6 w-20 animate-pulse rounded-full" />
          </CardContent>
        </Card>
        <Card className="overflow-hidden p-0">
          <div className="live-map-card bg-muted" />
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="bg-muted h-5 w-40 animate-pulse rounded" />
            <div className="bg-muted h-16 animate-pulse rounded-lg" />
            <div className="bg-muted h-16 animate-pulse rounded-lg" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-2 p-5">
            <div className="bg-muted mb-2 h-5 w-40 animate-pulse rounded" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-3">
                <div className="bg-muted size-8 animate-pulse rounded-full" />
                <div className="flex-1 space-y-1.5 pb-4">
                  <div className="bg-muted h-4 w-32 animate-pulse rounded" />
                  <div className="bg-muted h-3 w-48 animate-pulse rounded" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <div className="flex flex-col gap-5">
        <Card>
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="bg-muted h-5 w-40 animate-pulse rounded" />
            <div className="grid grid-cols-1 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-muted h-16 animate-pulse rounded-lg"
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
