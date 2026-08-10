/**
 * ProviderAmbulancePage — the ambulance OPERATOR dashboard at
 * /provider/ambulance. Distinct from the member-facing /ambulances management
 * page: this is the operator's queue of incoming emergency dispatch requests
 * awaiting their confirmation, with auto-refresh polling and a one-tap
 * "Confirm Dispatch" action that links to the Uber-style live tracking view.
 *
 * Red-and-white theme: red accent header, white card surfaces, red primary
 * actions. Polls listAmbulanceDispatches every 20s (no websockets).
 */
import type {
  AmbulanceDispatchAdminView,
  DispatchRequest,
  GeoPoint,
} from "@/backend";
import { DispatchStatus } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Ambulance as AmbulanceIcon,
  Clock,
  HeartPulse,
  Loader2,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/** Polling interval for auto-refreshing the dispatch queue (ms). */
const POLL_INTERVAL_MS = 20_000;

/**
 * A dispatch is "pending / awaiting confirmation" while it is still
 * broadcasting to nearby units (no unit has accepted yet). Once a unit
 * accepts, the status moves to accepted / enRoute / transporting / arrived /
 * completed and the dispatch is shown as "in progress".
 */
function isPendingDispatch(view: AmbulanceDispatchAdminView): boolean {
  return view.dispatch.status === DispatchStatus.broadcasting;
}

/** Convert a backend GeoPoint (latE7/lngE7 Int) to a readable coordinate. */
function formatLocation(p: GeoPoint): string {
  const lat = Number(p.latE7) / 1e7;
  const lng = Number(p.lngE7) / 1e7;
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function ProviderAmbulancePage() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const dispatchesQuery = useQuery<AmbulanceDispatchAdminView[]>({
    queryKey: ["ambulance-dispatches"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAmbulanceDispatches();
    },
    enabled: !!actor,
  });

  // Auto-refresh: invalidate the dispatch query on a fixed interval so new
  // incoming emergency requests appear without a manual reload. No websockets.
  useEffect(() => {
    const id = setInterval(() => {
      void queryClient.invalidateQueries({
        queryKey: ["ambulance-dispatches"],
      });
      setLastRefreshed(new Date());
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [queryClient]);

  const confirmDispatch = useMutation({
    mutationFn: async (view: AmbulanceDispatchAdminView) => {
      if (!actor) throw new Error("Backend not ready");
      const d = view.dispatch;
      // Re-broadcast the dispatch to nearby available units (Uber-style:
      // broadcast to all nearby, first-respond-wins). The accept window is
      // 60 seconds — the first unit to accept wins the dispatch.
      const request: DispatchRequest = {
        trigger: d.trigger,
        specializedCare: d.specializedCare,
        patientId: d.patientId,
        caseSeverity: d.caseSeverity,
        nearbyRadiusMeters: d.nearbyRadiusMeters,
        vitals: d.vitals,
        treatmentNeeds: d.treatmentNeeds,
        pickupLocation: d.pickupLocation,
      };
      const acceptWindowSeconds = 60n;
      const res = await actor.broadcastAmbulanceDispatch(
        request,
        acceptWindowSeconds,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return { dispatchId: res.ok.id, trackingCode: res.ok.trackingCode };
    },
    onSuccess: ({ dispatchId, trackingCode }) => {
      toast.success(
        `Dispatch broadcast (tracking ${trackingCode}). Opening live tracking…`,
      );
      void queryClient.invalidateQueries({
        queryKey: ["ambulance-dispatches"],
      });
      navigate({
        to: "/ambulance-tracking/$dispatchId",
        params: { dispatchId: dispatchId.toString() },
      });
    },
    onError: (e: Error) =>
      toast.error(`Could not broadcast dispatch: ${e.message}`),
  });

  const dispatches = dispatchesQuery.data ?? [];
  const pending = dispatches.filter(isPendingDispatch);
  const inProgress = dispatches.filter((d) => !isPendingDispatch(d));

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/provider" className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <AmbulanceIcon className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Ambulance Operator Dashboard
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Incoming emergency dispatch requests awaiting your confirmation.
            </p>
          </div>
          <RefreshBadge lastRefreshed={lastRefreshed} />
        </div>
      </motion.header>

      {/* Status strip — fleet readiness at a glance */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Awaiting confirmation"
          value={pending.length}
          icon={<AlertCircle className="size-4" />}
          tone="primary"
          marker="provider.ambulance.stat.pending"
        />
        <StatCard
          label="Broadcasting now"
          value={pending.length}
          icon={<Radio className="size-4" />}
          tone="info"
          marker="provider.ambulance.stat.broadcasting"
        />
        <StatCard
          label="Dispatches in progress"
          value={inProgress.length}
          icon={<Navigation className="size-4" />}
          tone="info"
          marker="provider.ambulance.stat.in_progress"
        />
      </div>

      {/* Primary section — incoming emergency requests awaiting confirmation */}
      <section
        className="mb-10"
        data-ocid="provider.ambulance.requests.section"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Incoming Emergency Requests
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void queryClient.invalidateQueries({
                queryKey: ["ambulance-dispatches"],
              });
              setLastRefreshed(new Date());
            }}
            data-ocid="provider.ambulance.refresh_button"
          >
            <RefreshCw className="size-4" />
            Refresh now
          </Button>
        </div>

        {dispatchesQuery.isLoading ? (
          <Loading />
        ) : pending.length === 0 ? (
          <EmptyRequests />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((d, i) => (
              <PendingRequestCard
                key={d.dispatch.id.toString()}
                dispatch={d}
                index={i}
                confirming={confirmDispatch.isPending}
                onConfirm={() => confirmDispatch.mutate(d)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Secondary section — dispatches already in progress (trackable) */}
      {inProgress.length > 0 && (
        <section data-ocid="provider.ambulance.in_progress.section">
          <h2 className="font-display text-xl font-semibold text-foreground mb-4">
            Dispatches In Progress
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {inProgress.map((d, i) => (
              <InProgressCard
                key={d.dispatch.id.toString()}
                dispatch={d}
                index={i}
                onTrack={() =>
                  navigate({
                    to: "/ambulance-tracking/$dispatchId",
                    params: { dispatchId: d.dispatch.id.toString() },
                  })
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Pending request card — red-accented on white, with Confirm Dispatch CTA. */
function PendingRequestCard({
  dispatch,
  index,
  confirming,
  onConfirm,
}: {
  dispatch: AmbulanceDispatchAdminView;
  index: number;
  confirming: boolean;
  onConfirm: () => void;
}) {
  const d = dispatch.dispatch;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
    >
      <Card
        className="border-primary/30 shadow-crimson"
        data-ocid={`provider.ambulance.request.item.${index + 1}`}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <AlertCircle className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">
                  Patient #{d.patientId.toString()}
                </CardTitle>
                <CardDescription className="text-xs">
                  Awaiting dispatch confirmation
                </CardDescription>
              </div>
            </div>
            <Badge
              className="bg-primary/15 text-primary gap-1.5"
              data-ocid={`provider.ambulance.request.status.${index + 1}`}
            >
              <span className="size-1.5 rounded-full bg-primary animate-pulse" />
              Pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 text-sm">
            <DetailRow
              icon={<MapPin className="size-4" />}
              label="Pickup location"
              value={formatLocation(d.pickupLocation)}
            />
            <DetailRow
              icon={<HeartPulse className="size-4" />}
              label="Reason"
              value={d.treatmentNeeds}
            />
            <DetailRow
              icon={<User className="size-4" />}
              label="Specialized care"
              value={d.specializedCare}
            />
            <DetailRow
              icon={<Clock className="size-4" />}
              label="Requested"
              value={new Date(
                Number(d.broadcastedAt) / 1e6,
              ).toLocaleTimeString()}
            />
          </div>
          <Button
            onClick={onConfirm}
            disabled={confirming}
            data-ocid={`provider.ambulance.confirm_button.${index + 1}`}
            className="w-full"
          >
            {confirming ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Confirming…
              </>
            ) : (
              <>
                <Navigation className="size-4" />
                Confirm Dispatch
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/** In-progress dispatch card — trackable, links to live tracking. */
function InProgressCard({
  dispatch,
  index,
  onTrack,
}: {
  dispatch: AmbulanceDispatchAdminView;
  index: number;
  onTrack: () => void;
}) {
  const d = dispatch.dispatch;
  const unitId = d.assignedAmbulanceId;
  const startedAt = d.acceptedAt != null ? d.acceptedAt : d.broadcastedAt;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
    >
      <Card
        className="border-border/60 hover:border-primary/40 transition-smooth"
        data-ocid={`provider.ambulance.in_progress.item.${index + 1}`}
      >
        <CardContent className="flex flex-col gap-3 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <AmbulanceIcon className="size-4" />
              </div>
              <div>
                <p className="text-foreground text-sm font-semibold">
                  {unitId != null
                    ? `Unit #${unitId.toString()} · Patient #${d.patientId.toString()}`
                    : `Patient #${d.patientId.toString()}`}
                </p>
                <p className="text-muted-foreground text-xs">
                  {d.specializedCare} ·{" "}
                  {new Date(Number(startedAt) / 1e6).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <StatusBadge status={d.status} />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onTrack}
            data-ocid={`provider.ambulance.track_button.${index + 1}`}
            className="self-start"
          >
            <Navigation className="size-4" />
            Track live
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/** Empty state — centered, clear messaging, no dead end. */
function EmptyRequests() {
  return (
    <Card data-ocid="provider.ambulance.requests.empty_state">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
          <Radio className="size-7" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-foreground font-display text-lg font-semibold">
            No emergency dispatch requests right now
          </p>
          <p className="text-muted-foreground text-sm max-w-md">
            You will see incoming emergency requests here. The list refreshes
            automatically every 20 seconds — keep this page open to catch new
            requests as they arrive.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/** Compact stat card for the status strip. */
function StatCard({
  label,
  value,
  icon,
  tone,
  marker,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "primary" | "success" | "info";
  marker: string;
}) {
  const toneCls =
    tone === "primary"
      ? "bg-primary/10 text-primary"
      : tone === "success"
        ? "bg-success/10 text-success"
        : "bg-info/10 text-info";
  return (
    <Card data-ocid={marker}>
      <CardContent className="flex items-center gap-3 py-4">
        <div
          className={`flex size-10 items-center justify-center rounded-lg ${toneCls}`}
        >
          {icon}
        </div>
        <div>
          <p className="text-foreground font-display text-2xl font-bold tabular-nums">
            {value}
          </p>
          <p className="text-muted-foreground text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/** Small "last refreshed" indicator in the header. */
function RefreshBadge({ lastRefreshed }: { lastRefreshed: Date }) {
  return (
    <div
      className="text-muted-foreground hidden items-center gap-1.5 text-xs sm:flex"
      data-ocid="provider.ambulance.last_refreshed"
    >
      <RefreshCw className="size-3" />
      Updated {lastRefreshed.toLocaleTimeString()}
    </div>
  );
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
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground flex items-center gap-2 text-xs">
        <span className="text-primary/70">{icon}</span>
        {label}
      </span>
      <span className="text-foreground text-sm font-medium break-words text-right">
        {value}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: DispatchStatus }) {
  const map: Record<DispatchStatus, string> = {
    [DispatchStatus.broadcasting]: "bg-primary/10 text-primary",
    [DispatchStatus.autoAssigned]: "bg-primary/10 text-primary",
    [DispatchStatus.accepted]: "bg-success/10 text-success",
    [DispatchStatus.enRoute]: "bg-warning/10 text-warning",
    [DispatchStatus.arrived]: "bg-info/10 text-info",
    [DispatchStatus.transporting]: "bg-info/10 text-info",
    [DispatchStatus.completed]: "bg-muted text-muted-foreground",
    [DispatchStatus.canceled]: "bg-muted text-muted-foreground",
  };
  return (
    <Badge variant="outline" className={map[status]}>
      {status}
    </Badge>
  );
}

function Loading() {
  return (
    <div
      className="flex items-center justify-center py-16"
      data-ocid="provider.ambulance.loading_state"
    >
      <Loader2 className="text-primary size-6 animate-spin" />
    </div>
  );
}
