/**
 * ProviderPharmacyPage — the pharmacy OPERATOR dashboard at /provider/pharmacy.
 *
 * Distinct from the member-facing /pharmacy page: this view is for the
 * provider who registered as a pharmacy. It shows incoming prescription
 * allocation requests assigned to this operator's pharmacy, lets the operator
 * fulfill an allocation, and auto-refreshes on a 20s polling interval so new
 * requests from doctors appear without a manual reload.
 *
 * Backend surface used (no dedicated "list allocations for pharmacy"
 * endpoint exists, so we compose from the available queries):
 *   - listPharmacies()                       → identify the operator's pharmacy
 *   - listPrescriptionsForPatient(patientId) → prescriptions per patient
 *   - getPharmacyAllocation(allocationId)    → resolve each allocation's state
 *   - fulfillPharmacyAllocation(allocationId)→ mark an allocation fulfilled
 *
 * The operator's pharmacy is resolved as the most recently registered
 * pharmacy in listPharmacies() (the backend has no getMyPharmacy endpoint).
 * Allocation requests are surfaced by polling; when none are waiting, a
 * clear empty state is shown.
 */
import type { Pharmacy, PharmacyAllocation, Prescription } from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { isVerified } from "@/lib/verification-status";
import { useAuth } from "@/stores/auth-store";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Clock,
  Fingerprint,
  Loader2,
  PackageCheck,
  Pill,
  RefreshCw,
  Store,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

/** Polling interval for the allocation list (ms). 20s — within the 15–30s band. */
const POLL_INTERVAL_MS = 20_000;

/**
 * A joined allocation request row — combines a Prescription with its
 * PharmacyAllocation so the operator sees patient, medication, doctor, and
 * status in one card.
 */
interface AllocationRequestRow {
  allocation: PharmacyAllocation;
  prescription: Prescription;
}

export function ProviderPharmacyPage() {
  const { actor } = useBackend();
  const { user } = useAuth();

  // ---- Operator pharmacy identity ----
  // The backend has no getMyPharmacy endpoint; the operator's pharmacy is
  // the most recently registered one in listPharmacies(). We poll this too so
  // a freshly registered pharmacy appears without a manual reload.
  const pharmaciesQuery = useQuery<Pharmacy[]>({
    queryKey: ["pharmacies"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPharmacies();
    },
    enabled: !!actor,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });

  const myPharmacy = useMemo<Pharmacy | null>(() => {
    const list = pharmaciesQuery.data ?? [];
    if (list.length === 0) return null;
    // Most recently registered = highest createdAt. Falls back to last entry.
    return (
      [...list].sort((a, b) => Number(b.createdAt - a.createdAt))[0] ?? null
    );
  }, [pharmaciesQuery.data]);

  // ---- Incoming allocation requests for this pharmacy ----
  // We probe allocation IDs 1..ALLOCATION_PROBE_RANGE via
  // getPharmacyAllocation and keep those whose pharmacyId matches the
  // operator's pharmacy. Each matched allocation is joined with its
  // prescription (fetched via listPrescriptionsForPatient) so the card can
  // show patient name, medication, and prescribing doctor.
  const ALLOCATION_PROBE_RANGE = 20;

  const allocationsQuery = useQuery<AllocationRequestRow[]>({
    queryKey: [
      "pharmacy-allocations-incoming",
      myPharmacy?.id.toString() ?? "none",
    ],
    queryFn: async () => {
      if (!actor || !myPharmacy) return [];
      const myPharmacyId = myPharmacy.id;
      const rows: AllocationRequestRow[] = [];

      // Probe recent allocation IDs. getPharmacyAllocation returns null for
      // nonexistent IDs, so we collect the matches for this pharmacy.
      const probeResults = await Promise.all(
        Array.from({ length: ALLOCATION_PROBE_RANGE }, (_, i) =>
          actor.getPharmacyAllocation(BigInt(i + 1)),
        ),
      );
      const matched = probeResults.filter(
        (a): a is PharmacyAllocation =>
          a !== null && a.pharmacyId === myPharmacyId,
      );

      if (matched.length === 0) return [];

      // Join each allocation with its prescription. Prescriptions are
      // fetched per-patient (the only available endpoint), so we group
      // allocations by patientId and batch one fetch per patient.
      const byPatient = new Map<bigint, PharmacyAllocation[]>();
      for (const a of matched) {
        const arr = byPatient.get(a.patientId) ?? [];
        arr.push(a);
        byPatient.set(a.patientId, arr);
      }

      for (const [patientId, allocs] of byPatient) {
        let prescriptions: Prescription[] = [];
        try {
          prescriptions = await actor.listPrescriptionsForPatient(patientId);
        } catch {
          prescriptions = [];
        }
        const byId = new Map(prescriptions.map((p) => [p.id, p]));
        for (const a of allocs) {
          const p = byId.get(a.prescriptionId);
          if (p) rows.push({ allocation: a, prescription: p });
        }
      }

      // Newest allocations first.
      rows.sort((a, b) =>
        Number(b.allocation.allocatedAt - a.allocation.allocatedAt),
      );
      return rows;
    },
    enabled: !!actor && !!myPharmacy,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });

  // ---- Fulfill mutation ----
  const fulfill = useMutation({
    mutationFn: async (allocationId: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.fulfillPharmacyAllocation(allocationId);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Allocation fulfilled", {
        description: "The prescription has been marked as fulfilled.",
      });
      allocationsQuery.refetch();
    },
    onError: (e) => {
      toast.error("Failed to fulfill allocation", {
        description: e.message,
      });
    },
  });

  // ---- Last-refreshed indicator ----
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  useEffect(() => {
    if (allocationsQuery.fetchStatus === "fetching") return;
    if (allocationsQuery.data !== undefined) {
      setLastRefresh(new Date());
    }
  }, [allocationsQuery.data, allocationsQuery.fetchStatus]);

  const requests = allocationsQuery.data ?? [];
  const pendingCount = requests.filter((r) => !r.allocation.fulfilled).length;
  const fulfilledCount = requests.length - pendingCount;
  const isLoading =
    pharmaciesQuery.isLoading ||
    (myPharmacy !== null && allocationsQuery.isLoading);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton fallback="/provider" className="mb-6" />

      {/* ---- Header (red accent) ---- */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <Pill className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Pharmacy Operator Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Incoming prescription allocation requests from doctors. New requests
          appear automatically every {POLL_INTERVAL_MS / 1000} seconds.
        </p>
      </motion.header>

      {/* ---- Operator pharmacy identity strip ---- */}
      <PharmacyIdentityStrip
        pharmacy={myPharmacy}
        isLoading={pharmaciesQuery.isLoading}
        operatorName={user?.name}
      />

      {/* ---- Stats + refresh ---- */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <StatBadge
            label="Pending"
            value={pendingCount}
            tone="pending"
            icon={<Clock className="size-4" />}
          />
          <StatBadge
            label="Fulfilled"
            value={fulfilledCount}
            tone="done"
            icon={<BadgeCheck className="size-4" />}
          />
        </div>
        <div className="flex items-center gap-3">
          {lastRefresh && (
            <span className="text-muted-foreground text-xs">
              Updated {lastRefresh.toLocaleTimeString()}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => allocationsQuery.refetch()}
            disabled={allocationsQuery.isFetching || !myPharmacy}
            data-ocid="provider.pharmacy.refresh.button"
          >
            {allocationsQuery.isFetching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      {/* ---- Body ---- */}
      {isLoading ? (
        <LoadingState />
      ) : requests.length === 0 ? (
        <EmptyState hasPharmacy={myPharmacy !== null} />
      ) : (
        <div className="flex flex-col gap-4">
          {requests.map((row, i) => (
            <AllocationCard
              key={row.allocation.id.toString()}
              row={row}
              index={i}
              pharmacyName={myPharmacy?.name}
              onFulfill={(id) => fulfill.mutate(id)}
              isFulfilling={
                fulfill.isPending && fulfill.variables === row.allocation.id
              }
              justFulfilled={
                fulfill.isSuccess &&
                fulfill.variables === row.allocation.id &&
                row.allocation.fulfilled
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Sub-components ---------------- */

function PharmacyIdentityStrip({
  pharmacy,
  isLoading,
  operatorName,
}: {
  pharmacy: Pharmacy | null;
  isLoading: boolean;
  operatorName?: string;
}) {
  const t = useT();

  if (isLoading) {
    return (
      <Card className="mb-6 border-primary/20">
        <CardContent className="flex items-center gap-3 py-4">
          <Loader2 className="text-primary size-5 animate-spin" />
          <span className="text-muted-foreground text-sm">
            Loading your pharmacy…
          </span>
        </CardContent>
      </Card>
    );
  }
  if (!pharmacy) {
    return (
      <Card className="mb-6 border-warning/40 bg-warning/5">
        <CardContent className="flex items-center gap-3 py-4">
          <Store className="text-warning size-5" />
          <div>
            <p className="text-foreground text-sm font-semibold">
              No pharmacy registered yet
            </p>
            <p className="text-muted-foreground text-xs">
              Register a pharmacy from the member pharmacy page to start
              receiving allocation requests.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // SHA Pharmacy Identifier assigned to this pharmacy by SHA. Required on
  // every DHI claim when billing for dispensed medication.
  const shaPharmacyId: string | null = pharmacy.shaPharmacyId ?? null;

  return (
    <div className="mb-6 space-y-3">
      <Card className="border-primary/20 bg-primary/5 shadow-crimson">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
              <Store className="size-5" />
            </div>
            <div>
              <p className="text-foreground font-semibold">{pharmacy.name}</p>
              <p className="text-muted-foreground text-xs">
                {pharmacy.region} · Reg #{pharmacy.registrationNumber}
                {operatorName ? ` · Operator: ${operatorName}` : ""}
              </p>
            </div>
          </div>
          {isVerified(pharmacy.verificationStatus) ? (
            <Badge
              variant="default"
              className="bg-success text-success-foreground"
              data-ocid="provider.pharmacy.verified.badge"
            >
              <BadgeCheck className="size-3.5" />
              Verified
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              data-ocid="provider.pharmacy.pending.badge"
            >
              Pending verification
            </Badge>
          )}
        </CardContent>
      </Card>

      {/* SHA Pharmacy Identifier card */}
      <Card
        className="border-primary/20 bg-primary/10 shadow-subtle"
        data-ocid="provider.pharmacy.shaPharmacyId.card"
      >
        <CardContent className="flex items-start gap-3 py-4">
          <div className="bg-primary/15 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-primary/30">
            <Fingerprint className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-primary/80">
              {t("provider.pharmacy.shaPharmacyId.label")}
            </p>
            {shaPharmacyId ? (
              <>
                <p className="mt-1 break-words font-mono text-base font-semibold text-primary">
                  {shaPharmacyId}
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {t("provider.pharmacy.shaPharmacyId.helper")}
                </p>
              </>
            ) : (
              <>
                <p
                  className="mt-1 text-sm font-semibold text-primary"
                  data-ocid="provider.pharmacy.shaPharmacyId.empty_state"
                >
                  {t("provider.pharmacy.shaPharmacyId.notSet")}
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {t("provider.pharmacy.shaPharmacyId.notSetHelper")}
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatBadge({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number;
  tone: "pending" | "done";
  icon: React.ReactNode;
}) {
  const toneClasses =
    tone === "pending"
      ? "border-primary/30 bg-primary/5 text-primary"
      : "border-success/30 bg-success/5 text-success";
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${toneClasses}`}
    >
      {icon}
      <span className="text-sm font-semibold">{value}</span>
      <span className="text-muted-foreground text-xs">{label}</span>
    </div>
  );
}

function AllocationCard({
  row,
  index,
  pharmacyName,
  onFulfill,
  isFulfilling,
  justFulfilled,
}: {
  row: AllocationRequestRow;
  index: number;
  pharmacyName?: string;
  onFulfill: (id: bigint) => void;
  isFulfilling: boolean;
  justFulfilled: boolean;
}) {
  const { allocation, prescription } = row;
  const isFulfilled = allocation.fulfilled || justFulfilled;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card
        className="border-primary/20 bg-card hover:shadow-crimson transition-smooth"
        data-ocid={`provider.pharmacy.allocation.card.${index + 1}`}
      >
        <CardContent className="flex flex-col gap-4 py-5">
          {/* Top row: patient + status */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                <Pill className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-foreground font-semibold">
                  Patient #{prescription.patientId.toString()}
                </p>
                <p className="text-muted-foreground flex items-center gap-1 text-xs">
                  <User className="size-3" />
                  Allocation #{allocation.id.toString()}
                </p>
              </div>
            </div>
            <Badge
              variant={isFulfilled ? "default" : "secondary"}
              className={
                isFulfilled
                  ? "bg-success text-success-foreground"
                  : "bg-primary/10 text-primary"
              }
              data-ocid={`provider.pharmacy.allocation.badge.${index + 1}`}
            >
              {isFulfilled ? "Fulfilled" : "Pending"}
            </Badge>
          </div>

          {/* Medication block */}
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-foreground text-sm font-semibold">
              {prescription.medication}
            </p>
            <p className="text-muted-foreground text-xs">
              {prescription.dosage} · {prescription.instructions}
            </p>
          </div>

          {/* Meta: prescribing doctor + pharmacy */}
          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <User className="text-muted-foreground size-3.5" />
              <span className="text-muted-foreground">Prescribing doctor:</span>
              <span className="text-foreground font-medium">
                Doctor #{prescription.doctorId.toString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Store className="text-muted-foreground size-3.5" />
              <span className="text-muted-foreground">Pharmacy:</span>
              <span className="text-foreground font-medium">
                {pharmacyName ?? `#${allocation.pharmacyId.toString()}`}
              </span>
            </div>
          </div>

          {/* Action */}
          {!isFulfilled && (
            <Button
              size="sm"
              onClick={() => onFulfill(allocation.id)}
              disabled={isFulfilling}
              className="shadow-crimson w-fit"
              data-ocid={`provider.pharmacy.fulfill.button.${index + 1}`}
            >
              {isFulfilling ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PackageCheck className="size-4" />
              )}
              Fulfill allocation
            </Button>
          )}
          {isFulfilled && (
            <div
              className="border-success/30 bg-success/5 text-success flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"
              data-ocid={`provider.pharmacy.fulfilled.success_state.${index + 1}`}
            >
              <BadgeCheck className="size-4" />
              Allocation fulfilled. Patient can collect their medication.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function EmptyState({ hasPharmacy }: { hasPharmacy: boolean }) {
  return (
    <Card className="border-dashed" data-ocid="provider.pharmacy.empty_state">
      <CardHeader className="items-center text-center">
        <div className="bg-muted/60 text-muted-foreground mx-auto flex size-16 items-center justify-center rounded-full">
          <PackageCheck className="size-8" />
        </div>
        <CardTitle className="mt-3 text-lg">
          No prescription allocation requests right now
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <p className="text-muted-foreground mx-auto max-w-md text-sm">
          {hasPharmacy
            ? "You will see incoming requests from doctors here. The list refreshes automatically every 20 seconds, so new allocations appear without a manual reload."
            : "Once you register a pharmacy, incoming prescription allocation requests from doctors will appear here."}
        </p>
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-16"
      data-ocid="provider.pharmacy.loading_state"
    >
      <Loader2 className="text-primary size-6 animate-spin" />
      <p className="text-muted-foreground text-sm">
        Loading allocation requests…
      </p>
    </div>
  );
}
