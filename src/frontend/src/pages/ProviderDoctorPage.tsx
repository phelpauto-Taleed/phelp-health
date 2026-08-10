/**
 * ProviderDoctorPage — Doctor telemedicine waiting room dashboard.
 *
 * Lists pending telemedicine calls (active calls where endedAt === undefined)
 * by polling getCall(id) for IDs 1..10 (the backend has no listCalls method).
 * Patient names are resolved via listPatients() and a patientId -> name map.
 * New requests appear automatically via refetchInterval (20s) plus a manual
 * Refresh button. Accepting a request navigates to /provider/telemedicine with
 * the callId in the search params.
 *
 * SHA PUID identity card: getDoctorPanel() returns DoctorPanelRow[] where
 * each row exposes { doctor, casesHandled }. The signed-in doctor's SHA PUID
 * (row.doctor.shaPuid) is surfaced in a crimson-accented card so the operator
 * can confirm the unique identifier required on every DHI claim is set.
 */
import type { DoctorPanelRow } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Clock,
  Fingerprint,
  Inbox,
  Loader2,
  RefreshCw,
  Stethoscope,
  User,
  Video,
} from "lucide-react";
import { motion } from "motion/react";

/** Shape of a backend telemedicine call record. */
type Call = {
  id: bigint;
  patientId: bigint;
  doctorId: bigint;
  startedAt: bigint;
  endedAt?: bigint;
  notes: string;
};

/** Shape of a backend patient record (only the fields we use). */
type Patient = {
  id: string;
  name: string;
};

const CALL_ID_RANGE = Array.from({ length: 10 }, (_, i) => i + 1);
const REFRESH_MS = 20_000;

function formatTime(nanos: bigint): string {
  const ms = Number(nanos) / 1_000_000;
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeAgo(nanos: bigint): string {
  const ms = Number(nanos) / 1_000_000;
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export function ProviderDoctorPage() {
  const { actor, isFetching } = useBackend();
  const navigate = useNavigate();
  const t = useT();

  // Resolve the signed-in doctor's SHA PUID via getDoctorPanel(). The panel
  // returns DoctorPanelRow[]; rows[0].doctor.shaPuid is the unique identifier
  // SHA assigned to this provider and is required on every DHI claim.
  const doctorPanelQuery = useQuery<DoctorPanelRow[]>({
    queryKey: ["doctor-panel"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const result = await actor.getDoctorPanel();
        if (!Array.isArray(result)) return [];
        return result;
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
  });

  const shaPuid: string | null =
    doctorPanelQuery.data && doctorPanelQuery.data.length > 0
      ? (doctorPanelQuery.data[0].doctor.shaPuid ?? null)
      : null;
  const shaPuidLoading = doctorPanelQuery.isLoading;

  // Poll getCall(id) for IDs 1..10 — backend has no listCalls method.
  const callQueries = useQueries({
    queries: CALL_ID_RANGE.map((id) => ({
      queryKey: ["call", id],
      queryFn: async (): Promise<Call | null> => {
        if (!actor) return null;
        try {
          const result = await actor.getCall(BigInt(id));
          if (!result) return null;
          const c = result as Call;
          return { ...c, id: BigInt(id) };
        } catch {
          return null;
        }
      },
      enabled: !!actor && !isFetching,
      refetchInterval: REFRESH_MS,
      staleTime: REFRESH_MS / 2,
    })),
  });

  // Resolve patient names once via listPatients().
  const patientsQuery = useQuery<Patient[]>({
    queryKey: ["patients"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const list = await actor.listPatients();
        if (!Array.isArray(list)) return [];
        return list.map((p: unknown) => {
          const rec = p as Partial<Patient> & { id?: unknown };
          return {
            id: String(rec.id ?? ""),
            name: String(rec.name ?? "Unknown patient"),
          };
        });
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    refetchInterval: REFRESH_MS,
    staleTime: REFRESH_MS / 2,
  });

  const patientMap = new Map<string, string>();
  for (const p of patientsQuery.data ?? []) {
    patientMap.set(p.id, p.name);
  }

  // Filter to active/pending calls (no endedAt).
  const pendingCalls: Call[] = callQueries
    .map((q) => (q.data as Call | undefined) ?? null)
    .filter((c): c is Call => c !== null && c.endedAt === undefined)
    .sort((a, b) => Number(b.startedAt - a.startedAt));

  const callsLoading =
    callQueries.some((q) => q.isLoading) || patientsQuery.isLoading;
  const isRefreshing =
    callQueries.some((q) => q.isFetching) || patientsQuery.isFetching;

  const refreshAll = () => {
    for (const q of callQueries) {
      q.refetch();
    }
    patientsQuery.refetch();
  };

  const handleAccept = (callId: bigint) => {
    void navigate({
      to: "/provider/telemedicine",
      search: { callId: callId.toString() },
    });
  };

  return (
    <div
      className="min-h-screen bg-background text-foreground"
      data-ocid="provider.doctor.page"
    >
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10">
        <BackButton fallback="/provider" className="mb-6" />

        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20">
              <Stethoscope
                className="h-6 w-6 text-primary"
                aria-hidden="true"
              />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Telemedicine Waiting Room
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Incoming member requests awaiting your response
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={isRefreshing}
            data-ocid="provider.doctor.refresh.button"
            className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-card px-4 py-2 text-sm font-medium text-primary shadow-subtle transition-smooth hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </motion.header>

        {/* SHA PUID identity card */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="mt-6 rounded-2xl border border-primary/20 bg-primary/10 p-5 shadow-subtle"
          data-ocid="provider.doctor.shaPuid.card"
          aria-label={t("provider.doctor.shaPuid.label")}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/30">
              <Fingerprint
                className="h-5 w-5 text-primary"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-primary/80">
                {t("provider.doctor.shaPuid.label")}
              </p>
              {shaPuidLoading ? (
                <p
                  className="mt-1 text-sm text-muted-foreground"
                  data-ocid="provider.doctor.shaPuid.loading_state"
                >
                  {t("provider.doctor.shaPuid.loading")}
                </p>
              ) : shaPuid ? (
                <>
                  <p className="mt-1 break-words font-mono text-base font-semibold text-primary">
                    {shaPuid}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("provider.doctor.shaPuid.helper")}
                  </p>
                </>
              ) : (
                <>
                  <p
                    className="mt-1 text-sm font-semibold text-primary"
                    data-ocid="provider.doctor.shaPuid.empty_state"
                  >
                    {t("provider.doctor.shaPuid.notSet")}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("provider.doctor.shaPuid.notSetHelper")}
                  </p>
                </>
              )}
            </div>
          </div>
        </motion.section>

        {/* Status row */}
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              pendingCalls.length > 0 ? "bg-primary" : "bg-muted-foreground/40"
            }`}
            aria-hidden="true"
          />
          <span>
            {callsLoading
              ? "Checking for requests…"
              : `${pendingCalls.length} request${
                  pendingCalls.length === 1 ? "" : "s"
                } waiting · auto-refresh every 20s`}
          </span>
        </div>

        {/* Content */}
        <div className="mt-6">
          {callsLoading ? (
            <LoadingState />
          ) : pendingCalls.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="space-y-4">
              {pendingCalls.map((call, index) => (
                <RequestCard
                  key={call.id}
                  call={call}
                  patientName={
                    patientMap.get(String(call.patientId)) ?? "Unknown patient"
                  }
                  index={index}
                  onAccept={handleAccept}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-subtle"
      data-ocid="provider.doctor.loading_state"
    >
      <Loader2
        className="h-8 w-8 animate-spin text-primary"
        aria-hidden="true"
      />
      <p className="mt-4 text-sm text-muted-foreground">
        Loading telemedicine requests…
      </p>
    </div>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-card p-12 text-center shadow-subtle"
      data-ocid="provider.doctor.empty_state"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
        <Inbox className="h-8 w-8 text-primary" aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-display text-lg font-semibold">
        No telemedicine requests right now
      </h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        You will see incoming member requests here. The list refreshes
        automatically every 20 seconds.
      </p>
    </motion.div>
  );
}

type RequestCardProps = {
  call: Call;
  patientName: string;
  index: number;
  onAccept: (callId: bigint) => void;
};

function RequestCard({ call, patientName, index, onAccept }: RequestCardProps) {
  const reason = call.notes?.trim() || "Telemedicine consultation request";
  const ago = timeAgo(call.startedAt);

  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.06, 0.4) }}
      data-ocid={`provider.doctor.request.card.${index + 1}`}
      className="group rounded-2xl border border-primary/20 bg-card p-5 shadow-subtle transition-smooth hover:border-primary/40 hover:shadow-crimson"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <User className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold">
                {patientName}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Request #{call.id}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTime(call.startedAt)}
              {ago && <span className="text-muted-foreground/70">· {ago}</span>}
            </span>
          </div>

          <p className="mt-3 line-clamp-2 text-sm text-foreground/90">
            {reason}
          </p>
        </div>

        <div className="flex shrink-0 sm:ml-4">
          <button
            type="button"
            onClick={() => onAccept(call.id)}
            data-ocid={`provider.doctor.accept.button.${index + 1}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-subtle transition-smooth hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-auto"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
            Accept
          </button>
        </div>
      </div>
    </motion.li>
  );
}
