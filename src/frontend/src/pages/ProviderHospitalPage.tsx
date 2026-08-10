import type {
  BedAvailability,
  DepositRequest,
  Doctor,
  Hospital,
  Hospitalization,
  Patient,
  PatientId,
  Procedure,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { DeficitAlertPanel } from "@/components/crowdfund/DeficitAlertPanel";
import { DepositRequestModal } from "@/components/crowdfund/DepositRequestModal";
import { StartCrowdfundingButton } from "@/components/crowdfund/StartCrowdfundingButton";
import { useBackend } from "@/hooks/use-backend";
import {
  useCreateCampaignFromDeficit,
  useListDepositRequests,
} from "@/hooks/use-crowdfund-deficit";
import {
  useCreateClaim,
  useGetEligibilityBadge,
  usePollClaimStatus,
  useSubmitPreauth,
  useVerifyEligibility,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { isVerified } from "@/lib/verification-status";
import { computeDeficit } from "@/types/crowdfund-deficit";
import type {
  ClaimStatus,
  EligibilityBadgeStatus,
  ShaClaim,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  BedDouble,
  Building2,
  ChevronDown,
  Clock,
  FileCheck,
  Fingerprint,
  Inbox,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Unlink,
  User,
  UserPlus,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const STATUS_STYLES: Record<string, string> = {
  admitted: "bg-primary/10 text-primary border-primary/30",
  inTreatment: "bg-amber-100 text-amber-700 border-amber-300",
  discharged: "bg-emerald-100 text-emerald-700 border-emerald-300",
  transferred: "bg-sky-100 text-sky-700 border-sky-300",
};

const STATUS_LABELS: Record<string, string> = {
  admitted: "Admitted",
  inTreatment: "In Treatment",
  discharged: "Discharged",
  transferred: "Transferred",
};

const EMPTY_BEDS: BedAvailability = {
  totalBeds: 0n,
  availableBeds: 0n,
  icuAvailable: 0n,
  lastUpdated: 0n,
  hospitalId: 0n,
};

function formatTime(ms: number): string {
  if (!ms || ms <= 0) return "—";
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatKES(amount: bigint): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "KES 0";
  return `KES ${n.toLocaleString()}`;
}

/* ------------------------------------------------------------------ */
/* SHA Pre-authorization panel — rendered inside an expanded request   */
/* ------------------------------------------------------------------ */
/*
 * Extracted as a child component so the eligibility/preauth hooks can be
 * called per-patient without violating the rules-of-hooks (the parent map
 * would otherwise call hooks in a loop). The panel shows the cached
 * eligibility badge with a re-verify button, a "Submit Pre-auth" button
 * that creates a draft claim then submits the preauth, and an approval
 * tracker that polls/refreshes the claim status.
 */

const ELIG_BADGE_CLASSES: Record<EligibilityBadgeStatus, string> = {
  verified:
    "bg-sha-elig-verified-soft text-sha-elig-verified border-sha-elig-verified",
  inactive:
    "bg-sha-elig-inactive-soft text-sha-elig-inactive border-sha-elig-inactive",
  pending:
    "bg-sha-elig-pending-soft text-sha-elig-pending border-sha-elig-pending",
  expired:
    "bg-sha-elig-expired-soft text-sha-elig-expired border-sha-elig-expired",
};

const PREAUTH_STATUS_CLASSES: Record<string, string> = {
  draft:
    "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending",
  active:
    "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending",
  submitted:
    "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending",
  accepted:
    "bg-sha-preauth-approved-soft text-sha-preauth-approved border-sha-preauth-approved",
  paid: "bg-sha-preauth-approved-soft text-sha-preauth-approved border-sha-preauth-approved",
  partial:
    "bg-sha-preauth-approved-soft text-sha-preauth-approved border-sha-preauth-approved",
  rejected:
    "bg-sha-preauth-declined-soft text-sha-preauth-declined border-sha-preauth-declined",
  "entered-in-error":
    "bg-sha-preauth-declined-soft text-sha-preauth-declined border-sha-preauth-declined",
  sentForPaymentProcessing:
    "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending",
  sentForSurveillance:
    "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending",
};

const PREAUTH_STATUS_KEY: Record<string, string> = {
  draft: "hospital.preauth.status.draft",
  active: "hospital.preauth.status.pending",
  submitted: "hospital.preauth.status.submitted",
  accepted: "hospital.preauth.status.accepted",
  paid: "hospital.preauth.status.paid",
  partial: "hospital.preauth.status.partial",
  rejected: "hospital.preauth.status.rejected",
  "entered-in-error": "hospital.preauth.status.rejected",
  sentForPaymentProcessing: "hospital.preauth.status.pending",
  sentForSurveillance: "hospital.preauth.status.pending",
};

const ELIG_STATUS_KEY: Record<EligibilityBadgeStatus, string> = {
  verified: "hospital.preauth.eligibility.verified",
  inactive: "hospital.preauth.eligibility.inactive",
  pending: "hospital.preauth.eligibility.pending",
  expired: "hospital.preauth.eligibility.expired",
};

function PreauthPanel({
  patientId,
  memberNumber,
  hospitalizationId,
  facilityCode,
  markerIndex,
}: {
  patientId: PatientId;
  memberNumber: string;
  hospitalizationId: bigint;
  facilityCode: string;
  markerIndex: number;
}) {
  const t = useT();
  const { actor } = useBackend();

  const badgeQuery = useGetEligibilityBadge(patientId);
  const verify = useVerifyEligibility();
  const createClaim = useCreateClaim();
  const submitPreauth = useSubmitPreauth();
  const pollStatus = usePollClaimStatus();

  const [lastVerifiedMs, setLastVerifiedMs] = useState<number | null>(null);
  const [claim, setClaim] = useState<ShaClaim | null>(null);

  // Track last-verified timestamp from a successful re-verify.
  useEffect(() => {
    if (verify.isSuccess && verify.data) {
      setLastVerifiedMs(Number(verify.data.verifiedAt) / 1_000_000);
    }
  }, [verify.isSuccess, verify.data]);

  const badge = badgeQuery.data ?? null;
  const eligVerified = badge === "verified";
  const canSubmit =
    !!actor &&
    !!memberNumber &&
    eligVerified &&
    !createClaim.isPending &&
    !submitPreauth.isPending;
  const canPoll = !!claim && !pollStatus.isPending && !submitPreauth.isPending;

  const reverify = () => {
    if (!memberNumber) return;
    verify.mutate(
      { patientId, memberNumber },
      {
        onSuccess: () =>
          toast.success(t("hospital.preauth.eligibility.reverifySuccess")),
        onError: () =>
          toast.error(t("hospital.preauth.eligibility.reverifyError")),
      },
    );
  };

  const handleSubmit = () => {
    if (!actor || !memberNumber) return;
    createClaim.mutate(
      {
        patientId,
        facilityCode,
        type: "preauth",
        diagnosisCodes: [],
        interventionCodes: [],
        totalClaimedKES: 0n,
        hospitalizationId,
      },
      {
        onSuccess: (draft) => {
          submitPreauth.mutate(
            { claimReference: draft.claimReference },
            {
              onSuccess: (submitted) => {
                setClaim(submitted);
                toast.success(t("hospital.preauth.submit.success"));
              },
              onError: () => toast.error(t("hospital.preauth.submit.error")),
            },
          );
        },
        onError: () => toast.error(t("hospital.preauth.submit.error")),
      },
    );
  };

  const handleRefresh = () => {
    if (!claim) return;
    pollStatus.mutate(
      { claimReference: claim.claimReference },
      {
        onSuccess: (updated) => {
          setClaim(updated);
          toast.success(t("hospital.preauth.refresh.success"));
        },
        onError: () => toast.error(t("hospital.preauth.refresh.error")),
      },
    );
  };

  const eligBadgeClass = badge
    ? ELIG_BADGE_CLASSES[badge]
    : "bg-muted text-muted-foreground border-border";
  const eligLabel = badge
    ? t(ELIG_STATUS_KEY[badge] as never)
    : t("hospital.preauth.eligibility.unknown" as never);

  const lastVerifiedText = lastVerifiedMs
    ? (
        t("hospital.preauth.eligibility.lastVerified" as never) as string
      ).replace("{{when}}", new Date(lastVerifiedMs).toLocaleString())
    : t("hospital.preauth.eligibility.lastVerifiedNever" as never);

  const submitting = createClaim.isPending || submitPreauth.isPending;
  const submitLabel = submitting
    ? t("hospital.preauth.submitting" as never)
    : t("hospital.preauth.submit.button" as never);

  const statusKey = claim
    ? (PREAUTH_STATUS_KEY[claim.status] ?? "hospital.preauth.status.pending")
    : null;
  const statusClass = claim
    ? (PREAUTH_STATUS_CLASSES[claim.status] ??
      "bg-sha-preauth-pending-soft text-sha-preauth-pending border-sha-preauth-pending")
    : "";
  const statusLabel = statusKey ? t(statusKey as never) : "";

  return (
    <div
      className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4"
      data-ocid={`provider.hospital.preauth.panel.${markerIndex}`}
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
        <h4 className="font-display text-sm font-semibold text-foreground">
          {t("hospital.preauth.section.title" as never)}
        </h4>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {t("hospital.preauth.section.subtitle" as never)}
      </p>

      {/* Eligibility row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${eligBadgeClass}`}
            data-ocid={`provider.hospital.preauth.eligibility.badge.${markerIndex}`}
          >
            {eligLabel}
          </span>
          <span className="text-xs text-muted-foreground">
            {lastVerifiedText}
          </span>
        </div>
        <button
          type="button"
          onClick={reverify}
          disabled={!memberNumber || verify.isPending}
          data-ocid={`provider.hospital.preauth.eligibility.reverify_button.${markerIndex}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-card px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
        >
          {verify.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {t("hospital.preauth.eligibility.reverify" as never)}
        </button>
      </div>

      {!eligVerified && (
        <p
          className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"
          data-ocid={`provider.hospital.preauth.eligibility.required.${markerIndex}`}
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {t("hospital.preauth.eligibility.required" as never)}
        </p>
      )}

      {/* Submit + approval tracker */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          data-ocid={`provider.hospital.preauth.submit_button.${markerIndex}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileCheck className="h-4 w-4" />
          )}
          {submitLabel}
        </button>

        {claim && (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={!canPoll}
            data-ocid={`provider.hospital.preauth.refresh_button.${markerIndex}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-card px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
          >
            {pollStatus.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {pollStatus.isPending
              ? t("hospital.preauth.refreshing" as never)
              : t("hospital.preauth.refresh.button" as never)}
          </button>
        )}
      </div>

      {/* Approval tracker */}
      {claim ? (
        <div
          className="mt-3 rounded-lg bg-muted/40 p-3"
          data-ocid={`provider.hospital.preauth.tracker.${markerIndex}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("hospital.preauth.claimRef.label" as never)}
              </p>
              <p className="mt-0.5 break-all font-mono text-sm font-semibold text-foreground">
                {claim.claimReference}
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
              data-ocid={`provider.hospital.preauth.status_badge.${markerIndex}`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      ) : (
        <p
          className="mt-3 text-xs text-muted-foreground"
          data-ocid={`provider.hospital.preauth.no_claim.${markerIndex}`}
        >
          {t("hospital.preauth.noClaim" as never)}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hospitalization financial panel — deficit alert, deposit request,   */
/* and crowdfunding trigger. Extracted as a child component so the     */
/* useListDepositRequests hook can be called per-hospitalization        */
/* without violating the rules-of-hooks (the parent map would otherwise */
/* call hooks in a loop).                                              */
/* ------------------------------------------------------------------ */

const DEPOSIT_STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  partiallyPaid: "Partially Paid",
  fullyCovered: "Fully Covered",
};

const DEPOSIT_STATUS_CLASSES: Record<string, string> = {
  requested: "bg-amber-100 text-amber-700 border-amber-300",
  partiallyPaid: "bg-sky-100 text-sky-700 border-sky-300",
  fullyCovered: "bg-emerald-100 text-emerald-700 border-emerald-300",
};

function HospitalizationFinancialPanel({
  hospitalization,
  markerIndex,
}: {
  hospitalization: Hospitalization;
  markerIndex: number;
}) {
  const t = useT();
  const [depositModalOpen, setDepositModalOpen] = useState(false);

  const depositRequestsQuery = useListDepositRequests(hospitalization.id);
  const depositRequests: DepositRequest[] = depositRequestsQuery.data ?? [];

  const deficit = computeDeficit(hospitalization);
  const hasDeficit = deficit > 0n;

  return (
    <div
      className="mt-4 rounded-xl border border-border bg-muted/20 p-4"
      data-ocid={`provider.hospital.financial.panel.${markerIndex}`}
    >
      <div className="flex items-center gap-2">
        <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
        <h4 className="font-display text-sm font-semibold text-foreground">
          {t("crowdfund.depositRequest.button" as never)}
        </h4>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {t("crowdfund.deficitAlert.title" as never)}
      </p>

      {/* Deficit alert — only when there is an uncovered gap */}
      {hasDeficit && (
        <div
          className="mt-3"
          data-ocid={`provider.hospital.deficit.alert.${markerIndex}`}
        >
          <DeficitAlertPanel deficit={deficit} />
        </div>
      )}

      {/* Request Patient Deposit button + modal */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setDepositModalOpen(true)}
          data-ocid={`provider.hospital.deposit.request_button.${markerIndex}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-card px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          {t("crowdfund.depositRequest.button" as never)}
        </button>
        <DepositRequestModal
          hospitalizationId={hospitalization.id}
          open={depositModalOpen}
          onOpenChange={setDepositModalOpen}
        />
      </div>

      {/* Existing deposit requests for this hospitalization */}
      <div
        className="mt-4"
        data-ocid={`provider.hospital.deposit.list.${markerIndex}`}
      >
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {t("crowdfund.depositRequest.title" as never)}
        </p>

        {depositRequestsQuery.isLoading ? (
          <p
            className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"
            data-ocid={`provider.hospital.deposit.loading_state.${markerIndex}`}
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading deposit requests…
          </p>
        ) : depositRequests.length === 0 ? (
          <p
            className="mt-2 text-xs text-muted-foreground"
            data-ocid={`provider.hospital.deposit.empty_state.${markerIndex}`}
          >
            No deposit requests yet for this admission.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {depositRequests.map((dr, drIndex) => {
              const statusLabel = DEPOSIT_STATUS_LABELS[dr.status] ?? dr.status;
              const statusClass =
                DEPOSIT_STATUS_CLASSES[dr.status] ??
                "bg-muted text-muted-foreground border-border";
              const requestedMs = Number(dr.requestedAt) / 1_000_000;
              return (
                <li
                  key={dr.id}
                  data-ocid={`provider.hospital.deposit.item.${markerIndex}.${drIndex + 1}`}
                  className="rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {formatKES(dr.totalEstimatedKES)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatTime(requestedMs)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusClass}`}
                      data-ocid={`provider.hospital.deposit.status_badge.${markerIndex}.${drIndex + 1}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Start Crowdfunding Campaign — only when a deficit exists */}
      {hasDeficit && (
        <div
          className="mt-4 border-t border-border pt-3"
          data-ocid={`provider.hospital.crowdfund.section.${markerIndex}`}
        >
          <StartCrowdfundingButton hospitalizationId={hospitalization.id} />
        </div>
      )}
    </div>
  );
}

export function ProviderHospitalPage() {
  const navigate = useNavigate();
  const { actor, isFetching } = useBackend();
  const t = useT();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Doctors section form state
  const [attachRegNumber, setAttachRegNumber] = useState("");
  const [newDoctor, setNewDoctor] = useState({
    name: "",
    registrationNumber: "",
    specialization: "",
    region: "",
    branchName: "",
    shaPuid: "",
  });

  const hospitalsQuery = useQuery<Hospital[]>({
    queryKey: ["hospitals"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listHospitals();
    },
    enabled: !!actor && !isFetching,
  });

  const hospitalId =
    hospitalsQuery.data && hospitalsQuery.data.length > 0
      ? hospitalsQuery.data[0].id
      : undefined;
  const hospitalName =
    hospitalsQuery.data && hospitalsQuery.data.length > 0
      ? hospitalsQuery.data[0].name
      : "Your Hospital";
  // SHA Facility Identifier (FID) assigned to this hospital by SHA. Required
  // on every DHI claim; surfaced in the header so the operator can confirm it
  // is set before any claim is raised.
  const hospitalShaFid: string | null =
    hospitalsQuery.data && hospitalsQuery.data.length > 0
      ? (hospitalsQuery.data[0].shaFid ?? null)
      : null;
  const shaFidLoading = hospitalsQuery.isLoading;

  const hospitalizationsQuery = useQuery<Hospitalization[]>({
    queryKey: ["hospitalizations", hospitalId?.toString()],
    queryFn: async () => {
      if (!actor || !hospitalId) return [];
      return actor.listHospitalizationsForHospital(hospitalId);
    },
    enabled: !!actor && !isFetching && !!hospitalId,
    refetchInterval: 20000,
  });

  const patientsQuery = useQuery<Patient[]>({
    queryKey: ["patients"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPatients();
    },
    enabled: !!actor && !isFetching,
  });

  // listBedAvailability() takes no args and returns BedAvailability[]; we
  // filter the array to find the entry matching this hospital.
  const bedsQuery = useQuery<BedAvailability>({
    queryKey: ["beds", hospitalId?.toString()],
    queryFn: async () => {
      if (!actor || !hospitalId) return EMPTY_BEDS;
      const all = await actor.listBedAvailability();
      const match = all.find((b) => b.hospitalId === hospitalId);
      return match ?? EMPTY_BEDS;
    },
    enabled: !!actor && !isFetching && !!hospitalId,
    refetchInterval: 20000,
  });

  // listDoctorsForHospitalExtended returns Doctor[] with full attachment
  // metadata (hospitalId, branchName, verificationStatus) so we can render
  // primary vs consultant distinctions and per-doctor verify/detach actions.
  const doctorsQuery = useQuery<Doctor[]>({
    queryKey: ["doctors", hospitalId?.toString()],
    queryFn: async () => {
      if (!actor || !hospitalId) return [];
      return actor.listDoctorsForHospitalExtended(hospitalId);
    },
    enabled: !!actor && !isFetching && !!hospitalId,
  });

  const patientMap = new Map<string, string>();
  for (const p of patientsQuery.data ?? []) {
    patientMap.set(p.id.toString(), p.name);
  }

  const requests = hospitalizationsQuery.data ?? [];
  const beds = bedsQuery.data ?? EMPTY_BEDS;
  const doctorCount = doctorsQuery.data?.length ?? 0;
  const doctors = doctorsQuery.data ?? [];

  // Attach an existing doctor (looked up by registration number) to this
  // hospital. We list all doctors then match on registrationNumber because
  // the backend exposes no direct lookup-by-registration endpoint.
  const attachMutation = useMutation({
    mutationFn: async (vars: { registrationNumber: string }) => {
      if (!actor || !hospitalId) {
        throw new Error("Backend not ready");
      }
      const all = await actor.listDoctors();
      const match = all.find(
        (d) => d.registrationNumber === vars.registrationNumber,
      );
      if (!match) {
        throw new Error(
          t("hospital.doctors.attachNotFound" as never) ?? "Doctor not found",
        );
      }
      return actor.attachDoctorToHospital(match.id, {
        hospitalId,
        branchName: undefined,
      });
    },
    onSuccess: (res) => {
      if (res && typeof res === "object" && "__kind__" in res) {
        if (res.__kind__ === "ok") {
          toast.success(t("hospital.doctors.attachSuccess" as never));
          setAttachRegNumber("");
          void queryClient.invalidateQueries({
            queryKey: ["doctors", hospitalId?.toString()],
          });
        } else {
          const err = (res as { err?: unknown }).err;
          toast.error(errorToString(err));
        }
      }
    },
    onError: (e: unknown) => {
      toast.error(errorToString(e));
    },
  });

  // Register a brand-new doctor attached to this hospital.
  const registerMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !hospitalId) {
        throw new Error("Backend not ready");
      }
      return actor.registerDoctor({
        name: newDoctor.name,
        registrationNumber: newDoctor.registrationNumber,
        hospitalId,
        branchName: newDoctor.branchName.trim()
          ? newDoctor.branchName
          : undefined,
        region: newDoctor.region,
        specialization: newDoctor.specialization,
        shaPuid: newDoctor.shaPuid.trim() ? newDoctor.shaPuid : undefined,
        additionalHospitals: undefined,
      });
    },
    onSuccess: (res) => {
      if (res && typeof res === "object" && "__kind__" in res) {
        if (res.__kind__ === "ok") {
          toast.success(t("hospital.doctors.registerSuccess" as never));
          setNewDoctor({
            name: "",
            registrationNumber: "",
            specialization: "",
            region: "",
            branchName: "",
            shaPuid: "",
          });
          void queryClient.invalidateQueries({
            queryKey: ["doctors", hospitalId?.toString()],
          });
        } else {
          const err = (res as { err?: unknown }).err;
          toast.error(errorToString(err));
        }
      }
    },
    onError: (e: unknown) => {
      toast.error(errorToString(e));
    },
  });

  // Verify a doctor's attachment to this hospital.
  const verifyMutation = useMutation({
    mutationFn: async (vars: { doctorId: bigint }) => {
      if (!actor || !hospitalId) {
        throw new Error("Backend not ready");
      }
      return actor.verifyDoctorAttachment(vars.doctorId, hospitalId);
    },
    onSuccess: (res) => {
      if (res && typeof res === "object" && "__kind__" in res) {
        if (res.__kind__ === "ok") {
          toast.success(t("hospital.doctors.verifySuccess" as never));
          void queryClient.invalidateQueries({
            queryKey: ["doctors", hospitalId?.toString()],
          });
        } else {
          const err = (res as { err?: unknown }).err;
          toast.error(errorToString(err));
        }
      }
    },
    onError: (e: unknown) => {
      toast.error(errorToString(e));
    },
  });

  // Detach a multi-attached (consultant) doctor from this hospital.
  const detachMutation = useMutation({
    mutationFn: async (vars: { doctorId: bigint }) => {
      if (!actor || !hospitalId) {
        throw new Error("Backend not ready");
      }
      return actor.detachDoctorFromHospital(vars.doctorId, hospitalId);
    },
    onSuccess: (res) => {
      if (res && typeof res === "object" && "__kind__" in res) {
        if (res.__kind__ === "ok") {
          toast.success(t("hospital.doctors.detachSuccess" as never));
          void queryClient.invalidateQueries({
            queryKey: ["doctors", hospitalId?.toString()],
          });
        } else {
          const err = (res as { err?: unknown }).err;
          toast.error(errorToString(err));
        }
      }
    },
    onError: (e: unknown) => {
      toast.error(errorToString(e));
    },
  });

  const handleAttachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachRegNumber.trim()) return;
    attachMutation.mutate({ registrationNumber: attachRegNumber.trim() });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoctor.name.trim() || !newDoctor.registrationNumber.trim()) return;
    registerMutation.mutate();
  };

  const handleRefresh = () => {
    hospitalizationsQuery.refetch();
    bedsQuery.refetch();
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const isLoading = hospitalsQuery.isLoading || hospitalizationsQuery.isLoading;

  // Kept for future per-request actions; suppress unused warning.
  void navigate;

  return (
    <div
      className="min-h-screen bg-background"
      data-ocid="provider.hospital.page"
    >
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <BackButton fallback="/provider" />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-4 flex items-start justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Hospital Operator Dashboard
              </h1>
              <p className="text-sm text-muted-foreground">{hospitalName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={hospitalizationsQuery.isFetching}
            data-ocid="provider.hospital.refresh.button"
            className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-card px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                hospitalizationsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>
        </motion.div>

        {/* SHA FID identity card */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="mt-4 rounded-2xl border border-primary/20 bg-primary/10 p-5 shadow-subtle"
          data-ocid="provider.hospital.shaFid.card"
          aria-label={t("provider.hospital.shaFid.label")}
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
                {t("provider.hospital.shaFid.label")}
              </p>
              {shaFidLoading ? (
                <p
                  className="mt-1 text-sm text-muted-foreground"
                  data-ocid="provider.hospital.shaFid.loading_state"
                >
                  Loading hospital data…
                </p>
              ) : hospitalShaFid ? (
                <>
                  <p className="mt-1 break-words font-mono text-base font-semibold text-primary">
                    {hospitalShaFid}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("provider.hospital.shaFid.helper")}
                  </p>
                </>
              ) : (
                <>
                  <p
                    className="mt-1 text-sm font-semibold text-primary"
                    data-ocid="provider.hospital.shaFid.empty_state"
                  >
                    {t("provider.hospital.shaFid.notSet")}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("provider.hospital.shaFid.notSetHelper")}
                  </p>
                </>
              )}
            </div>
          </div>
        </motion.section>

        {/* Loading state */}
        {isLoading && (
          <div
            className="mt-8 flex items-center justify-center gap-2 text-muted-foreground"
            data-ocid="provider.hospital.loading_state"
          >
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Loading hospital data…</span>
          </div>
        )}

        {/* Primary section: Incoming requests */}
        {!isLoading && (
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Incoming Hospitalization Requests
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {requests.length} waiting
              </span>
            </div>

            {requests.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="rounded-2xl border border-border bg-card p-10 text-center shadow-subtle"
                data-ocid="provider.hospital.empty_state"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                  <Inbox className="h-7 w-7 text-muted-foreground" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                  No hospitalization requests right now
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  You will see incoming patient admissions here.
                </p>
              </motion.div>
            ) : (
              <div className="space-y-3">
                {requests.map((req, index) => {
                  const patientName =
                    patientMap.get(req.patientId.toString()) ??
                    `Patient #${req.patientId.toString()}`;
                  const status = req.status;
                  const statusStyle =
                    STATUS_STYLES[status] ?? STATUS_STYLES.admitted;
                  const statusLabel = STATUS_LABELS[status] ?? status;
                  const admittedMs = Number(req.admittedAt) / 1_000_000;
                  const reqIdStr = req.id.toString();
                  const isExpanded = expandedId === reqIdStr;
                  const markerIndex = index + 1;
                  const proceduresText =
                    req.procedures && req.procedures.length > 0
                      ? req.procedures
                          .map((p: Procedure) => p.description)
                          .join(", ")
                      : "None recorded";

                  return (
                    <motion.div
                      key={reqIdStr}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.05 }}
                      data-ocid={`provider.hospital.request.card.${markerIndex}`}
                      className="rounded-xl border border-primary/20 bg-card p-4 shadow-subtle"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {patientName}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTime(admittedMs)}
                              </span>
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyle}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExpand(reqIdStr)}
                          data-ocid={`provider.hospital.act.button.${markerIndex}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
                        >
                          Act
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          transition={{ duration: 0.2 }}
                          className="mt-4 border-t border-border pt-4"
                        >
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="rounded-lg bg-muted/40 p-3">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Procedures
                              </p>
                              <p className="mt-1 text-sm text-foreground">
                                {proceduresText}
                              </p>
                            </div>
                            <div className="rounded-lg bg-muted/40 p-3">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                SHA Cover
                              </p>
                              <p className="mt-1 text-sm font-medium text-emerald-700">
                                {formatKES(req.shaCoveredKES)}
                              </p>
                            </div>
                            <div className="rounded-lg bg-muted/40 p-3">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Patient Owes
                              </p>
                              <p className="mt-1 text-sm font-medium text-primary">
                                {formatKES(req.patientOwesKES)}
                              </p>
                            </div>
                          </div>
                          <div className="mt-3 rounded-lg bg-muted/40 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Total Billed
                            </p>
                            <p className="mt-1 text-sm font-semibold text-foreground">
                              {formatKES(req.totalBilledKES)}
                            </p>
                          </div>

                          {/* SHA Pre-authorization panel */}
                          <PreauthPanel
                            patientId={req.patientId}
                            memberNumber={
                              patientsQuery.data?.find(
                                (p) => p.id === req.patientId,
                              )?.sha?.memberNumber ?? ""
                            }
                            hospitalizationId={req.id}
                            facilityCode={hospitalShaFid ?? ""}
                            markerIndex={markerIndex}
                          />
                          <HospitalizationFinancialPanel
                            hospitalization={req}
                            markerIndex={markerIndex}
                          />
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Secondary section: Bed availability + Doctor activity */}
        {!isLoading && (
          <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              data-ocid="provider.hospital.beds"
              className="rounded-xl border border-border bg-card p-5 shadow-subtle"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <BedDouble className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  Bed Availability
                </h3>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Total Beds</p>
                  <p className="mt-1 font-display text-xl font-bold text-foreground">
                    {Number(beds.totalBeds)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Available</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                    {Number(beds.availableBeds)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ICU Available</p>
                  <p className="mt-1 font-display text-xl font-bold text-primary">
                    {Number(beds.icuAvailable)}
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              data-ocid="provider.hospital.doctors"
              className="rounded-xl border border-border bg-card p-5 shadow-subtle"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <Activity className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  Doctor Activity
                </h3>
              </div>
              <div className="mt-4">
                <p className="text-xs text-muted-foreground">
                  Doctors on roster
                </p>
                <p className="mt-1 font-display text-3xl font-bold text-foreground">
                  {doctorCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Available to receive admissions
                </p>
              </div>
            </motion.div>
          </section>
        )}

        {/* Doctors management section */}
        {!isLoading && (
          <section
            className="mt-8"
            data-ocid="provider.hospital.doctors.section"
          >
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <Stethoscope className="h-5 w-5 text-primary" />
              </div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                {t("hospital.doctors.title" as never)}
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {doctorCount}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Doctor list */}
              <div
                className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 shadow-subtle"
                data-ocid="provider.hospital.doctors.list"
              >
                <h3 className="font-display text-base font-semibold text-foreground">
                  {t("hospital.doctors.attached" as never)}
                </h3>

                {doctors.length === 0 ? (
                  <output
                    className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center"
                    data-ocid="provider.hospital.doctors.empty"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                      <Stethoscope
                        className="h-6 w-6 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {t("hospital.doctors.noDoctors" as never)}
                    </p>
                  </output>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {doctors.map((doctor) => {
                      const isPrimary = doctor.hospitalId === hospitalId;
                      const verified = isVerified(doctor.verificationStatus);
                      return (
                        <li
                          key={doctor.id.toString()}
                          data-ocid={`provider.hospital.doctors.card.${doctor.id.toString()}`}
                          className="rounded-xl border border-border bg-background p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-medium text-foreground">
                                  {doctor.name}
                                </p>
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                                    isPrimary
                                      ? "bg-primary/10 text-primary border-primary/30"
                                      : "bg-sky-100 text-sky-700 border-sky-300"
                                  }`}
                                  data-ocid={`provider.hospital.doctors.role.${doctor.id.toString()}`}
                                >
                                  {isPrimary
                                    ? t("hospital.doctors.primary" as never)
                                    : t("hospital.doctors.consultant" as never)}
                                </span>
                                {verified ? (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700"
                                    data-ocid={`provider.hospital.doctors.verified.${doctor.id.toString()}`}
                                  >
                                    <BadgeCheck
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    {t("hospital.doctors.verified" as never)}
                                  </span>
                                ) : (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700"
                                    data-ocid={`provider.hospital.doctors.pending.${doctor.id.toString()}`}
                                  >
                                    <Clock
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    {t("hospital.doctors.pending" as never)}
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                <span>
                                  {t(
                                    "hospital.doctors.specialization" as never,
                                  )}
                                  : {doctor.specialization}
                                </span>
                                <span>
                                  {t(
                                    "hospital.doctors.registrationNumber" as never,
                                  )}
                                  : {doctor.registrationNumber}
                                </span>
                                {doctor.branchName && (
                                  <span>
                                    {t("hospital.doctors.branch" as never)}:{" "}
                                    {doctor.branchName}
                                  </span>
                                )}
                                <span>
                                  {t("hospital.doctors.region" as never)}:{" "}
                                  {doctor.region}
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap gap-2">
                              {!verified && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    verifyMutation.mutate({
                                      doctorId: doctor.id,
                                    })
                                  }
                                  disabled={verifyMutation.isPending}
                                  data-ocid={`provider.hospital.doctors.verify_button.${doctor.id.toString()}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                                >
                                  {verifyMutation.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                  )}
                                  {t("hospital.doctors.verify" as never)}
                                </button>
                              )}
                              {!isPrimary && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    detachMutation.mutate({
                                      doctorId: doctor.id,
                                    })
                                  }
                                  disabled={detachMutation.isPending}
                                  data-ocid={`provider.hospital.doctors.detach_button.${doctor.id.toString()}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                                >
                                  {detachMutation.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Unlink className="h-3.5 w-3.5" />
                                  )}
                                  {t("hospital.doctors.detach" as never)}
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Side panel: attach + register forms */}
              <div className="space-y-4">
                {/* Attach existing doctor */}
                <form
                  onSubmit={handleAttachSubmit}
                  data-ocid="provider.hospital.doctors.attach_form"
                  className="rounded-2xl border border-border bg-card p-5 shadow-subtle"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <UserPlus
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {t("hospital.doctors.attachExisting" as never)}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("hospital.doctors.attachExistingHelper" as never)}
                  </p>
                  <label
                    className="mt-3 block text-xs font-medium text-muted-foreground"
                    htmlFor="attach-reg-number"
                  >
                    {t("hospital.doctors.registrationNumber" as never)}
                  </label>
                  <input
                    id="attach-reg-number"
                    type="text"
                    value={attachRegNumber}
                    onChange={(e) => setAttachRegNumber(e.target.value)}
                    placeholder="KMPDC/PR/00000"
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="submit"
                    disabled={
                      attachMutation.isPending || !attachRegNumber.trim()
                    }
                    data-ocid="provider.hospital.doctors.attach_button"
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {attachMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {t("hospital.doctors.attach" as never)}
                  </button>
                </form>

                {/* Register new doctor */}
                <form
                  onSubmit={handleRegisterSubmit}
                  data-ocid="provider.hospital.doctors.register_form"
                  className="rounded-2xl border border-border bg-card p-5 shadow-subtle"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Stethoscope
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {t("hospital.doctors.registerNew" as never)}
                    </h3>
                  </div>

                  <div className="mt-3 space-y-3">
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-name"
                      >
                        {t("hospital.doctors.name" as never)}
                      </label>
                      <input
                        id="new-doc-name"
                        type="text"
                        value={newDoctor.name}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            name: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-reg"
                      >
                        {t("hospital.doctors.registrationNumber" as never)}
                      </label>
                      <input
                        id="new-doc-reg"
                        type="text"
                        value={newDoctor.registrationNumber}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            registrationNumber: e.target.value,
                          }))
                        }
                        placeholder="KMPDC/PR/00000"
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-spec"
                      >
                        {t("hospital.doctors.specialization" as never)}
                      </label>
                      <input
                        id="new-doc-spec"
                        type="text"
                        value={newDoctor.specialization}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            specialization: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-region"
                      >
                        {t("hospital.doctors.region" as never)}
                      </label>
                      <input
                        id="new-doc-region"
                        type="text"
                        value={newDoctor.region}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            region: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-branch"
                      >
                        {t("hospital.doctors.branch" as never)}
                      </label>
                      <input
                        id="new-doc-branch"
                        type="text"
                        value={newDoctor.branchName}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            branchName: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-muted-foreground"
                        htmlFor="new-doc-shapuid"
                      >
                        {t("hospital.doctors.shaPuid" as never)}
                      </label>
                      <input
                        id="new-doc-shapuid"
                        type="text"
                        value={newDoctor.shaPuid}
                        onChange={(e) =>
                          setNewDoctor((s) => ({
                            ...s,
                            shaPuid: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      registerMutation.isPending ||
                      !newDoctor.name.trim() ||
                      !newDoctor.registrationNumber.trim()
                    }
                    data-ocid="provider.hospital.doctors.register_button"
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {registerMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {t("hospital.doctors.register" as never)}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* Footer spacer */}
        <div className="h-10" />
      </div>
    </div>
  );
}
