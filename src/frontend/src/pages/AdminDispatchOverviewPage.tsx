/**
 * AdminDispatchOverviewPage — admin-wide view of all evacuation dispatches at
 * /admin/dispatch. Shows every dispatch with its unique tracking code
 * (EVAC-XXXXXX in monospace), status timeline, severity, assigned unit, and
 * timestamps. Includes filters by status and severity.
 *
 * Uses `useAdminDispatchQueue` (polls every 5s) and the alert design tokens
 * to mirror the broadcast alert queue's visual language.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  dispatchStatusVariant,
  useAdminDispatchQueue,
} from "@/hooks/use-dispatch-alerts";
import { cn } from "@/lib/utils";
import type {
  AmbulanceDispatchAdminView,
  CaseSeverity,
  DispatchStatus,
} from "@/types/new-features";
import {
  Ambulance as AmbulanceIcon,
  Building2,
  Check,
  CircleDot,
  Clock,
  Filter,
  Hash,
  MapPin,
  Radio,
  Stethoscope,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

/** All dispatch statuses for the filter bar. */
const STATUS_FILTERS: ("all" | DispatchStatus)[] = [
  "all",
  "broadcasting",
  "accepted",
  "enRoute",
  "arrived",
  "transporting",
  "completed",
  "autoAssigned",
  "canceled",
];

const STATUS_LABEL: Record<DispatchStatus | "all", string> = {
  all: "All",
  broadcasting: "Broadcasting",
  accepted: "Accepted",
  enRoute: "En route",
  arrived: "On scene",
  transporting: "Transporting",
  completed: "Completed",
  autoAssigned: "Auto-assigned",
  canceled: "Canceled",
};

/** Timeline stages for the compact admin row. */
const STAGES: DispatchStatus[] = [
  "accepted",
  "enRoute",
  "arrived",
  "transporting",
  "completed",
];

const STAGE_INDEX: Record<DispatchStatus, number> = {
  broadcasting: -1,
  accepted: 0,
  enRoute: 1,
  arrived: 2,
  transporting: 3,
  completed: 4,
  autoAssigned: -1,
  canceled: -1,
};

export function AdminDispatchOverviewPage() {
  const queueQuery = useAdminDispatchQueue();
  const dispatches = queueQuery.data ?? [];
  const isLoading = queueQuery.isLoading && !queueQuery.data;

  const [statusFilter, setStatusFilter] = useState<"all" | DispatchStatus>(
    "all",
  );
  const [severityFilter, setSeverityFilter] = useState<"all" | CaseSeverity>(
    "all",
  );

  const filtered = useMemo(() => {
    return dispatches.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (severityFilter !== "all" && d.severity !== severityFilter)
        return false;
      return true;
    });
  }, [dispatches, statusFilter, severityFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: dispatches.length };
    for (const d of dispatches) {
      c[d.status] = (c[d.status] ?? 0) + 1;
    }
    return c;
  }, [dispatches]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/admin" className="mb-6" />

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
              Dispatch Overview
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              All evacuation dispatches · live queue · {dispatches.length} total
            </p>
          </div>
        </div>
        {dispatches.length > 0 && (
          <Badge
            className="bg-alert/15 text-alert gap-1.5"
            data-ocid="admin_dispatch.active_count"
          >
            <span className="size-2 rounded-full bg-alert" />
            {counts.broadcasting ?? 0} broadcasting
          </Badge>
        )}
      </motion.header>

      {/* Filters */}
      <div
        className="mb-6 flex flex-col gap-3"
        data-ocid="admin_dispatch.filters"
      >
        <div className="flex items-center gap-2">
          <Filter className="text-muted-foreground size-4" />
          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Status
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => {
            const active = statusFilter === s;
            const count = s === "all" ? counts.all : (counts[s] ?? 0);
            return (
              <Button
                key={s}
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(s)}
                data-ocid={`admin_dispatch.filter.tab.${s}`}
                className={cn(
                  active &&
                    "bg-alert text-alert-foreground hover:bg-alert-critical",
                )}
              >
                {STATUS_LABEL[s]}
                <span
                  className={cn(
                    "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                    active
                      ? "bg-alert-foreground/20"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </Button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Stethoscope className="text-muted-foreground size-4" />
          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Severity
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "critical", "urgent", "stable"] as const).map((s) => {
            const active = severityFilter === s;
            return (
              <Button
                key={s}
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => setSeverityFilter(s)}
                data-ocid={`admin_dispatch.severity.tab.${s}`}
                className={cn(
                  active &&
                    "bg-alert text-alert-foreground hover:bg-alert-critical",
                )}
              >
                {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <OverviewSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyOverview />
      ) : (
        <ul className="flex flex-col gap-4">
          {filtered.map((d, i) => (
            <li key={d.dispatchId.toString()}>
              <DispatchRow dispatch={d} index={i} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dispatch row                                                       */
/* ------------------------------------------------------------------ */

function DispatchRow({
  dispatch,
  index,
}: {
  dispatch: AmbulanceDispatchAdminView;
  index: number;
}) {
  const variant = dispatchStatusVariant(dispatch.status);
  const stageIdx = STAGE_INDEX[dispatch.status] ?? -1;
  const evacCode = `EVAC-${dispatch.dispatchId.toString().padStart(6, "0")}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
    >
      <Card
        className={cn(
          "transition-smooth",
          dispatch.status === "broadcasting" && "border-alert/40 alert-flash",
        )}
        data-ocid={`admin_dispatch.item.${index + 1}`}
      >
        <CardContent className="flex flex-col gap-4 p-5">
          {/* Header: code + patient + status */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Hash className="text-alert size-4" />
                <span
                  className="font-mono text-base font-bold tracking-wider text-foreground"
                  data-ocid={`admin_dispatch.code.${index + 1}`}
                >
                  {evacCode}
                </span>
                <SeverityBadge severity={dispatch.severity} index={index} />
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                <User className="text-muted-foreground/70 mr-1 inline size-3" />
                {dispatch.patientName} · Dispatch #
                {dispatch.dispatchId.toString()}
              </p>
            </div>
            <StatusBadge status={dispatch.status} variant={variant} />
          </div>

          {/* Detail grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DetailTile
              icon={<MapPin className="size-4" />}
              label="Pickup"
              value={formatLocation(dispatch.pickupLocation)}
            />
            <DetailTile
              icon={<Building2 className="size-4" />}
              label="Destination"
              value={dispatch.destinationHospitalName ?? "Nearest facility"}
            />
            <DetailTile
              icon={<AmbulanceIcon className="size-4" />}
              label="Unit"
              value={dispatch.unitId ?? "Unassigned"}
            />
            <DetailTile
              icon={<User className="size-4" />}
              label="Driver"
              value={dispatch.driverName ?? "—"}
            />
          </div>

          {/* Compact status timeline */}
          <div
            className="flex items-center gap-1"
            data-ocid={`admin_dispatch.timeline.${index + 1}`}
          >
            {STAGES.map((stage, i) => {
              const isDone = stageIdx >= 0 && i <= stageIdx;
              const isCurrent = i === stageIdx;
              return (
                <div key={stage} className="flex flex-1 items-center">
                  <div
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full border-2 transition-smooth",
                      isDone && "border-alert bg-alert text-alert-foreground",
                      isCurrent && "border-alert bg-alert/10 text-alert",
                      !isDone &&
                        !isCurrent &&
                        "border-border bg-card text-muted-foreground",
                    )}
                    title={STATUS_LABEL[stage]}
                  >
                    {isDone ? (
                      <Check className="size-3" />
                    ) : (
                      <CircleDot className="size-3" />
                    )}
                  </div>
                  {i < STAGES.length - 1 && (
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        isDone && i < stageIdx ? "bg-alert" : "bg-border",
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Timestamps */}
          <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              Broadcast {formatTime(dispatch.broadcastAt)}
            </span>
            {dispatch.acceptedAt && (
              <span className="flex items-center gap-1">
                <Check className="size-3" />
                Accepted {formatTime(dispatch.acceptedAt)}
              </span>
            )}
            {dispatch.completedAt && (
              <span className="flex items-center gap-1">
                <Check className="size-3" />
                Completed {formatTime(dispatch.completedAt)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                     */
/* ------------------------------------------------------------------ */

function SeverityBadge({
  severity,
  index,
}: {
  severity: CaseSeverity;
  index: number;
}) {
  const cls =
    severity === "critical"
      ? "bg-alert/15 text-alert"
      : severity === "urgent"
        ? "bg-warning/15 text-warning"
        : "bg-info/15 text-info";
  return (
    <Badge
      className={cn("gap-1.5", cls)}
      data-ocid={`admin_dispatch.severity.${index + 1}`}
    >
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </Badge>
  );
}

function StatusBadge({
  status,
  variant,
}: {
  status: DispatchStatus;
  variant: "alert" | "warning" | "info" | "success" | "muted";
}) {
  const cls =
    variant === "alert"
      ? "bg-alert/15 text-alert"
      : variant === "warning"
        ? "bg-warning/15 text-warning"
        : variant === "info"
          ? "bg-info/15 text-info"
          : variant === "success"
            ? "bg-success/15 text-success"
            : "bg-muted text-muted-foreground";
  return (
    <Badge className={cn("gap-1.5", cls)}>
      <span
        className={cn(
          "size-2 rounded-full",
          variant === "alert" && "bg-alert",
          variant === "warning" && "bg-warning",
          variant === "info" && "bg-info",
          variant === "success" && "bg-success",
          variant === "muted" && "bg-muted-foreground",
        )}
      />
      {STATUS_LABEL[status]}
    </Badge>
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

function formatLocation(p: { latE7: bigint; lngE7: bigint }): string {
  const lat = Number(p.latE7) / 1e7;
  const lng = Number(p.lngE7) / 1e7;
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function formatTime(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ------------------------------------------------------------------ */
/* Empty + loading states                                             */
/* ------------------------------------------------------------------ */

function EmptyOverview() {
  return (
    <Card data-ocid="admin_dispatch.empty_state">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="bg-muted flex size-16 items-center justify-center rounded-full">
          <Radio className="text-muted-foreground size-8" />
        </div>
        <div>
          <p className="text-foreground text-lg font-semibold">
            No dispatches match your filters
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            Try clearing filters, or wait — new evacuation broadcasts appear
            here in real time.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewSkeleton() {
  return (
    <ul className="flex flex-col gap-4">
      {[0, 1, 2, 3].map((i) => (
        <li key={i}>
          <Card>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="bg-muted h-5 w-32 animate-pulse rounded" />
                  <div className="bg-muted h-3 w-48 animate-pulse rounded" />
                </div>
                <div className="bg-muted h-6 w-20 animate-pulse rounded-full" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((j) => (
                  <div
                    key={j}
                    className="bg-muted h-16 animate-pulse rounded-lg"
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4, 5].map((j) => (
                  <div
                    key={j}
                    className="bg-muted size-6 animate-pulse rounded-full"
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
