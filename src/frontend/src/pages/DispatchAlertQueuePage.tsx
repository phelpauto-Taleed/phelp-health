/**
 * DispatchAlertQueuePage — the driver's Uber-style incoming alert queue at
 * /dispatch/queue. Shows every broadcast evacuation alert for this ambulance
 * with patient location, case severity, distance, ETA, and a 60-second
 * countdown ring. First-respond-wins: tapping Accept claims the dispatch;
 * tapping Decline removes it from this ambulance's queue.
 *
 * Uses the alert-flash, countdown-ring, and countdown-critical design
 * utilities from index.css. The 60s timeout is enforced server-side; the
 * countdown ring is a visual mirror of `expiresInSeconds` from the alert.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import {
  useAcceptDispatch,
  useDeclineDispatch,
  useIncomingAlerts,
} from "@/hooks/use-dispatch-alerts";
import type { CaseSeverity, IncomingAlert } from "@/types/new-features";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Building2,
  Check,
  HeartPulse,
  Loader2,
  MapPin,
  Radio,
  Stethoscope,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/** Severity badge variant + label. */
function severityBadge(sev: CaseSeverity) {
  switch (sev) {
    case "critical":
      return (
        <Badge
          className="bg-alert/15 text-alert gap-1.5"
          data-ocid="dispatch_queue.severity_critical"
        >
          <AlertTriangle className="size-3" />
          Critical
        </Badge>
      );
    case "urgent":
      return (
        <Badge
          className="bg-warning/15 text-warning gap-1.5"
          data-ocid="dispatch_queue.severity_urgent"
        >
          <AlertTriangle className="size-3" />
          Urgent
        </Badge>
      );
    default:
      return (
        <Badge
          className="bg-info/15 text-info gap-1.5"
          data-ocid="dispatch_queue.severity_stable"
        >
          <Stethoscope className="size-3" />
          Stable
        </Badge>
      );
  }
}

/** Format a GeoPoint (latE7/lngE7) to a readable coordinate string. */
function formatLocation(p: { latE7: bigint; lngE7: bigint }): string {
  const lat = Number(p.latE7) / 1e7;
  const lng = Number(p.lngE7) / 1e7;
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function DispatchAlertQueuePage() {
  const { actor } = useBackend();
  const navigate = useNavigate();

  // Resolve this driver's ambulance id. The mock backend has no per-operator
  // binding, so we default to AMB-001 (id 1) — the first unit in the seed.
  // On a live canister this would come from getMyAmbulance(); for now we use
  // the first available ambulance from listAmbulances so the queue renders.
  const ambulancesQuery = useQuery({
    queryKey: ["dispatch-queue-ambulance"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listAmbulances();
    },
    enabled: !!actor,
  });

  const myAmbulanceId = useMemo(() => {
    const list = ambulancesQuery.data ?? [];
    if (list.length === 0) return null;
    return list[0].id;
  }, [ambulancesQuery.data]);

  const alertsQuery = useIncomingAlerts(myAmbulanceId);
  const acceptMutation = useAcceptDispatch();
  const declineMutation = useDeclineDispatch();

  const alerts = alertsQuery.data ?? [];
  const isLoading = alertsQuery.isLoading && !alertsQuery.data;

  const handleAccept = async (alert: IncomingAlert) => {
    if (!myAmbulanceId) return;
    acceptMutation.mutate(
      { dispatchId: alert.dispatchId, ambulanceId: myAmbulanceId },
      {
        onSuccess: (res) => {
          if (res.__kind__ === "assigned") {
            toast.success("Dispatch accepted", {
              description: `Unit en route to ${alert.patientName}.`,
            });
            navigate({
              to: "/dispatch/status/$dispatchId",
              params: { dispatchId: alert.dispatchId.toString() },
            });
          } else if (res.__kind__ === "expired") {
            toast.error("Could not accept", {
              description: "This broadcast has expired.",
            });
          } else if (res.__kind__ === "lost") {
            toast.error("Could not accept", {
              description: "Another unit already claimed this dispatch.",
            });
          } else if (res.__kind__ === "invalidInput") {
            toast.error("Could not accept", {
              description: "Invalid dispatch or ambulance id.",
            });
          } else if (res.__kind__ === "notFound") {
            toast.error("Could not accept", {
              description: "This dispatch no longer exists.",
            });
          } else {
            toast.error("Could not accept", {
              description: "Please try the next alert.",
            });
          }
        },
        onError: () =>
          toast.error("Accept failed", {
            description: "Check your connection and try again.",
          }),
      },
    );
  };

  const handleDecline = (alert: IncomingAlert) => {
    if (!myAmbulanceId) return;
    declineMutation.mutate(
      { dispatchId: alert.dispatchId, ambulanceId: myAmbulanceId },
      {
        onSuccess: () =>
          toast("Alert dismissed", {
            description: "Removed from your queue.",
          }),
        onError: () =>
          toast.error("Could not dismiss", {
            description: "Please try again.",
          }),
      },
    );
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <BackButton fallback="/provider/ambulance" className="mb-6" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="bg-alert/10 text-alert flex size-12 items-center justify-center rounded-xl">
            <Radio className="size-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Incoming Dispatch Alerts
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              First-respond-wins · 60s auto-assign to nearest on expiry
            </p>
          </div>
        </div>
        {alerts.length > 0 && (
          <Badge
            className="bg-alert text-alert-foreground alert-flash gap-1.5"
            data-ocid="dispatch_queue.active_count"
          >
            <span className="size-2 rounded-full bg-alert-foreground" />
            {alerts.length} active
          </Badge>
        )}
      </motion.header>

      {isLoading ? (
        <QueueSkeleton />
      ) : alerts.length === 0 ? (
        <EmptyQueue />
      ) : (
        <ul className="flex flex-col gap-4">
          {alerts.map((alert, i) => (
            <li key={alert.dispatchId.toString()}>
              <AlertCard
                alert={alert}
                index={i}
                accepting={
                  acceptMutation.isPending &&
                  acceptMutation.variables?.dispatchId === alert.dispatchId
                }
                declining={
                  declineMutation.isPending &&
                  declineMutation.variables?.dispatchId === alert.dispatchId
                }
                onAccept={() => handleAccept(alert)}
                onDecline={() => handleDecline(alert)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** AlertCard — a single incoming dispatch alert with countdown + actions. */
function AlertCard({
  alert,
  index,
  accepting,
  declining,
  onAccept,
  onDecline,
}: {
  alert: IncomingAlert;
  index: number;
  accepting: boolean;
  declining: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  // Local countdown mirror of expiresInSeconds. Ticks down once per second;
  // resets whenever the backend reports a new expiresInSeconds (new poll).
  const [remaining, setRemaining] = useState(alert.expiresInSeconds);
  useEffect(() => {
    setRemaining(alert.expiresInSeconds);
  }, [alert.expiresInSeconds]);
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const isCritical = remaining <= 10;
  const pct = Math.max(0, Math.min(1, remaining / 60));
  // Conic gradient ring: remaining arc shrinks as time runs out.
  const ringDeg = Math.round(pct * 360);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.08 }}
    >
      <Card
        className={`alert-flash border-alert/40 shadow-crimson ${
          isCritical ? "border-alert-critical/60" : ""
        }`}
        data-ocid={`dispatch_queue.item.${index + 1}`}
      >
        <CardContent className="flex flex-col gap-4 p-5">
          {/* Header row: patient + severity + countdown ring */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-foreground truncate text-lg font-bold">
                  {alert.patientName}
                </h3>
                {severityBadge(alert.severity)}
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                Dispatch #{alert.dispatchId.toString()} ·{" "}
                {alert.trigger === "patient"
                  ? "Patient-triggered"
                  : alert.trigger === "caseHandler"
                    ? "Case handler"
                    : "Doctor referral"}
              </p>
            </div>

            {/* Countdown ring */}
            <div
              className={`countdown-ring relative flex size-16 shrink-0 items-center justify-center rounded-full ${
                isCritical ? "countdown-critical" : ""
              }`}
              style={{
                background: `conic-gradient(oklch(var(--alert)) ${ringDeg}deg, oklch(var(--muted)) 0deg)`,
              }}
              data-ocid={`dispatch_queue.countdown.${index + 1}`}
              aria-label={`${remaining} seconds remaining`}
            >
              <div className="bg-card text-alert flex size-12 items-center justify-center rounded-full">
                <span className="font-display text-lg font-bold tabular-nums">
                  {remaining}
                </span>
              </div>
            </div>
          </div>

          {/* Detail grid: location, destination */}
          <div className="grid grid-cols-2 gap-3">
            <DetailTile
              icon={<MapPin className="size-4" />}
              label="Pickup"
              value={formatLocation(alert.pickupLocation)}
            />
            <DetailTile
              icon={<Building2 className="size-4" />}
              label="Destination"
              value={alert.destinationHospitalName ?? "Nearest facility"}
            />
          </div>

          {/* Clinical context */}
          {(alert.treatmentNeeds || alert.specializedCare) && (
            <div className="bg-muted/40 flex flex-col gap-1.5 rounded-lg p-3">
              {alert.specializedCare && (
                <p className="text-foreground flex items-center gap-2 text-sm">
                  <Stethoscope className="text-alert size-4 shrink-0" />
                  <span className="font-semibold">{alert.specializedCare}</span>
                </p>
              )}
              {alert.treatmentNeeds && (
                <p className="text-muted-foreground flex items-start gap-2 text-xs">
                  <HeartPulse className="text-alert mt-0.5 size-4 shrink-0" />
                  <span className="break-words">{alert.treatmentNeeds}</span>
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onDecline}
              disabled={declining || accepting}
              data-ocid={`dispatch_queue.decline_button.${index + 1}`}
              className="flex-1"
            >
              {declining ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <X className="size-4" />
              )}
              Decline
            </Button>
            <Button
              onClick={onAccept}
              disabled={accepting || declining}
              data-ocid={`dispatch_queue.accept_button.${index + 1}`}
              className="bg-alert text-alert-foreground hover:bg-alert-critical flex-[2] shadow-crimson"
            >
              {accepting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Accepting…
                </>
              ) : (
                <>
                  <Check className="size-4" />
                  Accept dispatch
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function DetailTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-muted/40 flex flex-col gap-1 rounded-lg p-3">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
        <span className="text-alert/70">{icon}</span>
        {label}
      </span>
      <span className="text-foreground text-sm font-medium break-words">
        {value}
      </span>
    </div>
  );
}

function EmptyQueue() {
  return (
    <Card data-ocid="dispatch_queue.empty_state">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="bg-muted flex size-16 items-center justify-center rounded-full">
          <AmbulanceIcon className="text-muted-foreground size-8" />
        </div>
        <div>
          <p className="text-foreground text-lg font-semibold">
            No incoming alerts
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            New evacuation broadcasts will appear here in real time. Stay
            available.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function QueueSkeleton() {
  return (
    <ul className="flex flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <li key={i}>
          <Card>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="bg-muted h-5 w-40 animate-pulse rounded" />
                  <div className="bg-muted h-3 w-56 animate-pulse rounded" />
                </div>
                <div className="bg-muted size-16 animate-pulse rounded-full" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((j) => (
                  <div
                    key={j}
                    className="bg-muted h-16 animate-pulse rounded-lg"
                  />
                ))}
              </div>
              <div className="flex gap-3">
                <div className="bg-muted h-10 flex-1 animate-pulse rounded" />
                <div className="bg-muted h-10 flex-[2] animate-pulse rounded" />
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
