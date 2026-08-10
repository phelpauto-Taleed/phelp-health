import {
  type Dependent,
  OnboardingPhase,
  type Patient,
  type SHAInsurance,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import {
  DependentForm,
  type DependentFormValues,
  relationshipLabelKey,
} from "@/components/DependentForm";
import PatientPhotoBadge from "@/components/PatientPhotoBadge";
import PhotoUpload from "@/components/PhotoUpload";
import { SubscriptionStatusBadge } from "@/components/SubscriptionStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useBackend } from "@/hooks/use-backend";
import {
  useMarkReceiptRead,
  useMyPaymentHistory,
  useMyReceipts,
  useQueryStandingOrderStatus,
} from "@/hooks/use-mpesa-daraja";
import {
  useGetEligibilityBadge,
  useVerifyEligibility,
} from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { useAuth } from "@/stores/auth-store";
import type { DarajaTransaction } from "@/types/marketing";
import type { EligibilityBadgeStatus } from "@/types/new-features";
import type {
  ReceiptNotification,
  ReceiptSource,
  StandingOrderStatus,
} from "@/types/new-features";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  CheckCircle2,
  Clock,
  Heart,
  IdCard,
  Loader2,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Phase = "phase1" | "phase2" | "complete";

export function ProfilePage() {
  const { actor } = useBackend();
  const { user } = useAuth();

  const profileQuery = useQuery<Patient | null>({
    queryKey: ["my-patient-profile", user?.principal],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyPatientProfile();
    },
    enabled: !!actor,
  });

  const phase: Phase = profileQuery.data?.onboardingPhase ?? "phase1";

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl items-center justify-center px-6 py-20">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <UserCircle className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Profile & Onboarding
        </h1>
        <p className="text-muted-foreground mt-1">
          Complete your registration to access phelp health services.
        </p>
      </motion.header>

      {/* Phase indicator */}
      <div className="mb-8 flex items-center gap-2">
        <PhaseDot active label="Phone & Name" done={phase !== "phase1"} />
        <PhaseLine done={phase !== "phase1"} />
        <PhaseDot
          active={phase !== "phase1"}
          label="ID & Insurance"
          done={phase === "complete"}
        />
        <PhaseLine done={phase === "complete"} />
        <PhaseDot
          active={phase === "complete"}
          label="Complete"
          done={phase === "complete"}
          last
        />
      </div>

      {phase === "phase1" && <Phase1Form />}
      {phase === "phase2" && <Phase2Form patient={profileQuery.data ?? null} />}
      {phase === "complete" && (
        <ProfileDashboard patient={profileQuery.data ?? null} />
      )}
    </div>
  );
}

function PhaseDot({
  active,
  label,
  done,
  last,
}: { active: boolean; label: string; done: boolean; last?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`flex size-8 items-center justify-center rounded-full border-2 transition-smooth ${
          done
            ? "border-primary bg-primary text-primary-foreground"
            : active
              ? "border-primary text-primary"
              : "border-border text-muted-foreground"
        }`}
      >
        {done ? (
          <CheckCircle2 className="size-4" />
        ) : (
          <span className="text-xs font-bold">{last ? "✓" : "•"}</span>
        )}
      </div>
      <span
        className={`text-xs font-medium ${active || done ? "text-foreground" : "text-muted-foreground"}`}
      >
        {label}
      </span>
    </div>
  );
}

function PhaseLine({ done }: { done: boolean }) {
  return (
    <div className={`h-0.5 flex-1 ${done ? "bg-primary" : "bg-border"}`} />
  );
}

// ---------- Phase 1: Phone + Name + OTP ----------
function Phase1Form() {
  const { actor } = useBackend();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);

  const sendOtp = () => {
    if (!phone || phone.length < 10) {
      toast.error("Enter a valid phone number");
      return;
    }
    setOtpSent(true);
    toast.success("OTP sent (simulated). Use 123456 to verify.");
  };

  const signup = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      setVerifying(true);
      const res = await actor.patientSignup({ phone, name, otpCode: otp });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Account created! Complete your profile to continue.");
      setVerifying(false);
      window.location.reload();
    },
    onError: (e) => {
      toast.error(`Signup failed: ${e.message}`);
      setVerifying(false);
    },
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Phone className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Phase 1 — Sign up</CardTitle>
        <CardDescription>
          Verify your phone number and tell us your name.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div>
          <Label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
            Phone number
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+254 712 345 678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            data-ocid="profile.phone.input"
            disabled={otpSent}
          />
        </div>
        <div>
          <Label htmlFor="name" className="mb-1.5 block text-sm font-medium">
            Full name
          </Label>
          <Input
            id="name"
            type="text"
            placeholder="Wanjiku Kamau"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-ocid="profile.name.input"
          />
        </div>

        {otpSent && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex flex-col gap-3"
          >
            <Separator />
            <div>
              <Label htmlFor="otp" className="mb-1.5 block text-sm font-medium">
                OTP code{" "}
                <span className="text-muted-foreground">(use 123456)</span>
              </Label>
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                data-ocid="profile.otp.input"
              />
            </div>
          </motion.div>
        )}

        <div className="flex gap-3">
          {!otpSent ? (
            <Button
              onClick={sendOtp}
              className="shadow-crimson"
              data-ocid="profile.send_otp.button"
            >
              Send OTP
            </Button>
          ) : (
            <Button
              onClick={() => signup.mutate()}
              disabled={verifying || !otp || !name}
              className="shadow-crimson"
              data-ocid="profile.signup.button"
            >
              {verifying ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Verify & Create Account
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Phase 2: ID, Dependents, SHA ----------
function Phase2Form({ patient }: { patient: Patient | null }) {
  const t = useT();
  const { actor } = useBackend();
  const [nationalId, setNationalId] = useState(patient?.nationalId ?? "");
  const [passport, setPassport] = useState(patient?.passportNumber ?? "");
  const [shaMember, setShaMember] = useState(patient?.sha?.memberNumber ?? "");
  const [shaCover, setShaCover] = useState(
    patient?.sha ? Number(patient.sha.coverLimitKES) : 0,
  );
  const [dependents, setDependents] = useState<Dependent[]>(
    patient?.dependents ?? [],
  );
  const [showAddForm, setShowAddForm] = useState(false);

  /**
   * Convert the shared DependentForm's string-based values into the backend's
   * Dependent record shape. birthDate (ISO date string) → nanosecond Timestamp;
   * empty optional strings → undefined so the backend treats them as absent.
   */
  function formValuesToDependent(values: DependentFormValues): Dependent {
    const birthDateNs = values.birthDate
      ? BigInt(Date.parse(values.birthDate)) * 1_000_000n
      : undefined;
    return {
      id: 0n,
      name: values.name.trim(),
      relationship: values.relationship,
      gender: values.gender,
      ...(birthDateNs !== undefined ? { birthDate: birthDateNs } : {}),
      ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
      ...(values.nationalId.trim()
        ? { nationalId: values.nationalId.trim() }
        : {}),
    };
  }

  function handleAddDependent(values: DependentFormValues) {
    setDependents((prev) => [...prev, formValuesToDependent(values)]);
    setShowAddForm(false);
    toast.success(t("profile.dependents.toast.added"));
  }

  function handleRemoveDependent(idx: number) {
    setDependents((prev) => prev.filter((_, i) => i !== idx));
    toast.success(t("profile.dependents.toast.removed"));
  }

  const complete = useMutation({
    mutationFn: async () => {
      if (!actor || !patient) throw new Error("Backend not ready");
      const sha: SHAInsurance | undefined = shaMember
        ? {
            memberNumber: shaMember,
            coverLimitKES: BigInt(shaCover),
            verified: false,
          }
        : undefined;
      const res = await actor.completePatientProfile(patient.id, {
        nationalId: nationalId || undefined,
        passportNumber: passport || undefined,
        sha,
        dependents,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Profile complete! Welcome to phelp health.");
      window.location.reload();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <IdCard className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">
          Phase 2 — Complete profile
        </CardTitle>
        <CardDescription>
          Add your ID, dependents, and SHA insurance.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {/* ID */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              National ID
            </Label>
            <Input
              placeholder="12345678"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              data-ocid="profile.nationalid.input"
            />
          </div>
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              Passport (optional)
            </Label>
            <Input
              placeholder="A1234567"
              value={passport}
              onChange={(e) => setPassport(e.target.value)}
              data-ocid="profile.passport.input"
            />
          </div>
        </div>

        <Separator />

        {/* SHA Insurance */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="text-primary size-5" />
            <h3 className="text-foreground font-semibold">SHA Insurance</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Member number
              </Label>
              <Input
                placeholder="SHA-2024-00123"
                value={shaMember}
                onChange={(e) => setShaMember(e.target.value)}
                data-ocid="profile.sha.member.input"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Cover limit (KES)
              </Label>
              <Input
                type="number"
                placeholder="500000"
                value={shaCover || ""}
                onChange={(e) => setShaCover(Number(e.target.value))}
                data-ocid="profile.sha.cover.input"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Dependents — shared canonical DependentForm */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="text-primary size-5" />
              <h3 className="text-foreground font-semibold">
                {t("profile.dependents.title")}
              </h3>
            </div>
            {!showAddForm && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(true)}
                data-ocid="profile.dependent.add_button"
              >
                <Plus className="size-4" />
                {t("profile.dependents.add")}
              </Button>
            )}
          </div>

          {showAddForm && (
            <div className="bg-muted/40 mb-4 rounded-lg p-4">
              <DependentForm
                mode="add"
                existingDependents={dependents}
                onSubmit={handleAddDependent}
                onCancel={() => setShowAddForm(false)}
                submitting={complete.isPending}
              />
            </div>
          )}

          {dependents.length === 0 && !showAddForm ? (
            <p
              className="text-muted-foreground text-sm"
              data-ocid="profile.dependents.empty_state"
            >
              {t("profile.dependents.empty.description")}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {dependents.map((dep, idx) => (
                <div
                  key={`${dep.name}-${idx}`}
                  data-ocid={`profile.dependent.${idx + 1}`}
                  className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                >
                  <div>
                    <p className="text-foreground font-medium">{dep.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {t(relationshipLabelKey(dep.relationship))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{dep.nationalId ?? "—"}</Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveDependent(idx)}
                      data-ocid={`profile.dependent.${idx + 1}.delete_button`}
                      aria-label={t("profile.dependents.remove")}
                      disabled={complete.isPending}
                    >
                      <Trash2 className="text-destructive size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button
          onClick={() => complete.mutate()}
          disabled={complete.isPending}
          className="shadow-crimson w-fit"
          data-ocid="profile.complete.button"
        >
          {complete.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <CheckCircle2 className="size-4" />
          )}
          Complete Profile
        </Button>
      </CardContent>
    </Card>
  );
}

// ---------- SHA Eligibility Card ----------
function EligibilityCard({ patient }: { patient: Patient }) {
  const t = useT();
  const badgeQuery = useGetEligibilityBadge(patient.id);
  const verify = useVerifyEligibility();
  const [lastVerifiedMs, setLastVerifiedMs] = useState<number | null>(null);

  const memberNumber = patient.sha?.memberNumber ?? "";
  const badge = badgeQuery.data ?? null;

  // Track last-verified timestamp from a successful re-verify.
  useEffect(() => {
    if (verify.isSuccess && verify.data) {
      setLastVerifiedMs(Number(verify.data.verifiedAt) / 1_000_000);
    }
  }, [verify.isSuccess, verify.data]);

  const reverify = () => {
    if (!memberNumber) return;
    verify.mutate(
      { patientId: patient.id, memberNumber },
      {
        onSuccess: () =>
          toast.success(t("profile.eligibility.reverifySuccess")),
        onError: () => toast.error(t("profile.eligibility.reverifyError")),
      },
    );
  };

  const statusKey = badge
    ? (`profile.eligibility.status.${badge}` as const)
    : "profile.eligibility.status.unknown";
  const statusLabel = t(statusKey as never);

  const badgeClasses: Record<EligibilityBadgeStatus, string> = {
    verified:
      "bg-sha-elig-verified-soft text-sha-elig-verified border-sha-elig-verified",
    inactive:
      "bg-sha-elig-inactive-soft text-sha-elig-inactive border-sha-elig-inactive",
    pending:
      "bg-sha-elig-pending-soft text-sha-elig-pending border-sha-elig-pending",
    expired:
      "bg-sha-elig-expired-soft text-sha-elig-expired border-sha-elig-expired",
  };
  const badgeClass = badge
    ? badgeClasses[badge]
    : "bg-muted text-muted-foreground border-border";

  const lastVerifiedText = lastVerifiedMs
    ? t("profile.eligibility.lastVerified" as never).replace(
        "{{when}}",
        new Date(lastVerifiedMs).toLocaleString(),
      )
    : t("profile.eligibility.lastVerifiedNever" as never);

  return (
    <Card className="shadow-crimson" data-ocid="profile.eligibility.card">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-primary size-5" />
          <CardTitle className="text-lg">
            {t("profile.eligibility.title" as never)}
          </CardTitle>
        </div>
        <CardDescription>
          {t("profile.eligibility.subtitle" as never)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!memberNumber ? (
          <p
            className="text-muted-foreground text-sm"
            data-ocid="profile.eligibility.no_sha"
          >
            {t("profile.eligibility.noShaNumber" as never)}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge
                variant="outline"
                className={`${badgeClass} border px-3 py-1`}
                data-ocid="profile.eligibility.badge"
              >
                {statusLabel}
              </Badge>
              <span
                className="text-muted-foreground text-xs"
                data-ocid="profile.eligibility.last_verified"
              >
                {lastVerifiedText}
              </span>
            </div>

            {patient.sha && (
              <div
                className="grid gap-3 sm:grid-cols-3"
                data-ocid="profile.eligibility.details"
              >
                <Info
                  label={t("profile.eligibility.coverLimit" as never)}
                  value={`KES ${Number(patient.sha.coverLimitKES).toLocaleString()}`}
                />
                {verify.data?.result?.coverRemainingKES !== undefined && (
                  <Info
                    label={t("profile.eligibility.coverRemaining" as never)}
                    value={`KES ${Number(verify.data.result.coverRemainingKES).toLocaleString()}`}
                  />
                )}
                {verify.data?.result?.benefitPeriodEnd && (
                  <Info
                    label={t("profile.eligibility.benefitPeriodEnd" as never)}
                    value={verify.data.result.benefitPeriodEnd}
                  />
                )}
              </div>
            )}

            <Button
              onClick={reverify}
              disabled={verify.isPending}
              className="shadow-crimson w-fit"
              data-ocid="profile.eligibility.reverify_button"
            >
              {verify.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {verify.isPending
                ? t("profile.eligibility.reverifying" as never)
                : t("profile.eligibility.reverify" as never)}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---------- Profile Dashboard ----------
function ProfileDashboard({ patient }: { patient: Patient | null }) {
  const { actor } = useBackend();
  const navigate = useNavigate();
  const t = useT();
  const casesQuery = useQuery({
    queryKey: ["cases-for-patient", patient?.id],
    queryFn: async () => {
      if (!actor || !patient) return [];
      return actor.listCasesForPatient(patient.id);
    },
    enabled: !!actor && !!patient,
  });

  if (!patient) return null;
  const activeCases =
    casesQuery.data?.filter((c) => c.status !== "discharged").length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Subscription status — visible immediately at the top */}
      {patient && (
        <SubscriptionStatusBadge
          patientId={patient.id}
          className="self-start px-3 py-1 text-sm"
        />
      )}

      {/* Welcome card with real M-Pesa standing-order status */}
      <Card className="border-primary/30 bg-primary/5 shadow-crimson">
        <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <PatientPhotoBadge patientId={patient.id.toString()} size={56} />
            <div>
              <h2 className="font-display text-xl font-bold text-foreground">
                {patient.name}
              </h2>
              <p className="text-muted-foreground text-sm">{patient.phone}</p>
            </div>
          </div>
          <MpesaSubscriptionBadge />
        </CardContent>
      </Card>
      <PhotoUpload patientId={patient.id.toString()} />

      {/* SHA Eligibility — registration number + status badge + re-verify */}
      <EligibilityCard patient={patient} />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Users}
          label="Dependents"
          value={patient.dependents.length.toString()}
        />
        <StatCard
          icon={Activity}
          label="Active cases"
          value={activeCases.toString()}
        />
        <StatCard
          icon={ShieldCheck}
          label="SHA cover"
          value={
            patient.sha
              ? `KES ${Number(patient.sha.coverLimitKES).toLocaleString()}`
              : "Not set"
          }
        />
      </div>

      {/* Payment tracking — in-app receipts + payment history timeline.
          Ties the member's registration → subscription → payment journey
          together using real M-Pesa state from the backend. */}
      <PaymentTrackingSection />

      {/* Dependents list */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="text-primary size-5" />
              <CardTitle className="text-lg">Dependents</CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ to: "/profile/dependents" })}
              data-ocid="profile.dependents.edit_button"
            >
              {t("profile.dependents.editDependents")}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {patient.dependents.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No dependents registered.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {patient.dependents.map((d, i) => (
                <div
                  key={`${d.name}-${d.nationalId ?? i}`}
                  data-ocid={`profile.dependent.list.${i + 1}`}
                  className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                >
                  <div>
                    <p className="text-foreground font-medium">{d.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {d.relationship}
                    </p>
                  </div>
                  <Badge variant="outline">{d.nationalId ?? "—"}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Insurance */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Heart className="text-primary size-5" />
            <CardTitle className="text-lg">Insurance</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {patient.sha ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <Info label="Member number" value={patient.sha.memberNumber} />
              <Info
                label="Cover limit"
                value={`KES ${Number(patient.sha.coverLimitKES).toLocaleString()}`}
              />
              <Info
                label="Verified"
                value={patient.sha.verified ? "Yes" : "Pending"}
              />
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              No SHA insurance on file.
            </p>
          )}
        </CardContent>
      </Card>

      <Button asChild variant="outline" data-ocid="profile.subscription.link">
        <Link to="/subscription">Manage subscription</Link>
      </Button>
    </div>
  );
}

// ---------- M-Pesa Subscription Badge (real standing-order state) ----------
/**
 * MpesaSubscriptionBadge — reflects the member's real M-Pesa standing-order
 * state from `useQueryStandingOrderStatus`. Active orders show the next
 * renewal date; paused/cancelled/expired/failed orders show the appropriate
 * grace/suspension state. Falls back to "No active subscription" when no
 * order exists, mirroring the previous static badge's copy.
 */
function MpesaSubscriptionBadge() {
  const { user } = useAuth();
  const standingOrderQuery = useQueryStandingOrderStatus(user?.phone ?? "");

  if (standingOrderQuery.isLoading) {
    return (
      <Badge
        variant="secondary"
        className="px-3 py-1"
        data-ocid="profile.subscription.badge.loading_state"
      >
        <Loader2 className="size-3 animate-spin" />
        Checking…
      </Badge>
    );
  }

  const result = standingOrderQuery.data ?? null;

  if (!result || !result.success || !result.standingOrder) {
    return (
      <Badge
        variant="secondary"
        className="px-3 py-1"
        data-ocid="profile.subscription.badge"
        data-status="none"
      >
        <Wallet className="size-3" />
        No active subscription
      </Badge>
    );
  }

  const order = result.standingOrder;
  const variant = standingOrderBadgeVariant(order.status);
  const renewal = formatRenewalDate(order.lastUpdated ?? order.startDate);

  return (
    <Badge
      variant={variant.badgeVariant}
      className={`px-3 py-1 ${variant.className}`}
      data-ocid="profile.subscription.badge"
      data-status={order.status}
    >
      {variant.icon}
      <span>{variant.label}</span>
      {renewal && (
        <>
          <span className="opacity-50">·</span>
          <span className="text-mpesa-renewal font-medium">
            Renews {renewal}
          </span>
        </>
      )}
    </Badge>
  );
}

interface StandingOrderBadgeSpec {
  label: string;
  badgeVariant: "default" | "secondary" | "destructive" | "outline";
  className: string;
  icon: React.ReactNode;
}

function standingOrderBadgeVariant(
  status: StandingOrderStatus,
): StandingOrderBadgeSpec {
  switch (status) {
    case "active":
      return {
        label: "Active subscription",
        badgeVariant: "default",
        className: "bg-mpesa-subscription-badge",
        icon: <CheckCircle2 className="size-3" />,
      };
    case "paused":
      return {
        label: "Paused — grace period",
        badgeVariant: "secondary",
        className: "border-warning/40 bg-warning/15 text-warning",
        icon: <Clock className="size-3" />,
      };
    case "declined":
      return {
        label: "Suspended — payment declined",
        badgeVariant: "destructive",
        className: "animate-pulse",
        icon: <Wallet className="size-3" />,
      };
    case "fallbackStk":
      return {
        label: "Fallback STK pending",
        badgeVariant: "outline",
        className: "border-warning/40 bg-warning/15 text-warning",
        icon: <Clock className="size-3" />,
      };
    case "cancelled":
      return {
        label: "Cancelled",
        badgeVariant: "outline",
        className: "border-border bg-muted text-muted-foreground",
        icon: <Wallet className="size-3" />,
      };
  }
}

function formatRenewalDate(nextChargeAt?: bigint): string | null {
  if (!nextChargeAt) return null;
  const ms = Number(nextChargeAt) / 1_000_000;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return new Date(ms).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ---------- Payment Tracking Section ----------
/**
 * PaymentTrackingSection — the member's real M-Pesa payment records, split
 * into two complementary views:
 *   1. In-app receipts (useMyReceipts) — warm-white receipt paper cards with
 *      monospace M-Pesa reference, amount, date, and a crimson PAID stamp.
 *      Unread receipts show a Bell indicator and mark themselves read on
 *      view via useMarkReceiptRead.
 *   2. Payment history timeline (useMyPaymentHistory) — vertical timeline
 *      with crimson nodes (mpesa-timeline styling) showing each payment's
 *      transaction code, amount, date, and status.
 *
 * Both views are sourced from the backend so the member journey from
 * registration → subscription → payment tracking stays coherent.
 */
function PaymentTrackingSection() {
  return (
    <div className="flex flex-col gap-6" data-ocid="profile.payments.section">
      <ReceiptsCard />
      <PaymentHistoryCard />
    </div>
  );
}

// ---------- Receipts Card ----------
function ReceiptsCard() {
  const { user } = useAuth();
  const receiptsQuery = useMyReceipts(user?.phone ?? "");
  const markRead = useMarkReceiptRead();
  const [expandedId, setExpandedId] = useState<bigint | null>(null);

  const receipts = receiptsQuery.data ?? [];
  const unreadCount = receipts.filter((r) => !r.read).length;

  // Mark a receipt as read when the member expands it. The mutation
  // invalidates the receipts list, so the unread indicator clears on
  // the next render.
  function handleToggle(receipt: ReceiptNotification) {
    const id = receipt.id;
    setExpandedId((prev) => (prev === id ? null : id));
    if (!receipt.read && !markRead.isPending) {
      markRead.mutate(
        { receiptId: id, phone: user?.phone ?? "" },
        {
          onError: () =>
            toast.error("Could not mark receipt as read. Try again."),
        },
      );
    }
  }

  return (
    <Card
      className="border-mpesa-receipt bg-mpesa-receipt shadow-crimson"
      data-ocid="profile.payments.receipts.card"
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
              <Receipt className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Payment receipts</CardTitle>
              <CardDescription>
                In-app M-Pesa receipts for your subscription and services.
              </CardDescription>
            </div>
          </div>
          {unreadCount > 0 && (
            <Badge
              variant="default"
              className="bg-mpesa-subscription-badge gap-1 px-2 py-0.5 text-xs"
              data-ocid="profile.payments.receipts.unread_badge"
            >
              <Bell className="size-3" />
              {unreadCount} new
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {receiptsQuery.isLoading ? (
          <ReceiptsSkeleton />
        ) : receipts.length === 0 ? (
          <ReceiptsEmpty />
        ) : (
          receipts.map((receipt, idx) => (
            <ReceiptRow
              key={receipt.id.toString()}
              receipt={receipt}
              index={idx}
              expanded={expandedId === receipt.id}
              onToggle={() => handleToggle(receipt)}
              markingRead={
                markRead.isPending &&
                markRead.variables?.receiptId === receipt.id
              }
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}

function ReceiptRow({
  receipt,
  index,
  expanded,
  onToggle,
  markingRead,
}: {
  receipt: ReceiptNotification;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  markingRead: boolean;
}) {
  const date = formatTimestamp(receipt.receiptDate);
  const amount = formatKES(receipt.amount);
  const sourceLabel = receiptSourceLabel(receipt.source);
  const reference = receipt.mpesaCode || receipt.checkoutRequestId || "—";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
      data-ocid={`profile.payments.receipts.item.${index + 1}`}
      className="border-mpesa-receipt bg-mpesa-receipt rounded-lg border-2 border-dashed p-4"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`Receipt ${reference}`}
        className="flex w-full items-center justify-between gap-3 text-left"
        data-ocid={`profile.payments.receipts.item.${index + 1}.toggle`}
      >
        <div className="flex min-w-0 items-center gap-3">
          {!receipt.read && (
            <span
              aria-label="Unread receipt"
              className="bg-primary size-2 shrink-0 rounded-full"
              data-ocid={`profile.payments.receipts.item.${index + 1}.unread_dot`}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-foreground truncate text-sm font-semibold">
                M-Pesa Receipt
              </p>
              <Badge
                variant="outline"
                className="border-border/60 text-muted-foreground shrink-0 px-1.5 py-0 text-[10px] uppercase tracking-wide"
              >
                {sourceLabel}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">
              {receipt.phone}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p className="text-foreground font-mono text-sm font-bold">
              {amount}
            </p>
            <p className="text-muted-foreground text-xs">{date}</p>
          </div>
          <PaidStamp />
        </div>
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.2 }}
          className="border-t border-dashed pt-3"
          style={{ borderColor: "oklch(var(--mpesa-receipt-border))" }}
        >
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
            <ReceiptDetail
              label="M-Pesa ref"
              value={reference}
              mono
              dataOcid={`profile.payments.receipts.item.${index + 1}.ref`}
            />
            <ReceiptDetail
              label="Amount"
              value={amount}
              dataOcid={`profile.payments.receipts.item.${index + 1}.amount`}
            />
            <ReceiptDetail
              label="Date"
              value={date}
              dataOcid={`profile.payments.receipts.item.${index + 1}.date`}
            />
          </dl>
          <p className="text-muted-foreground mt-3 text-[11px]">
            {markingRead
              ? "Marking as read…"
              : "In-app receipt — no SMS or email confirmation sent."}
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}

function ReceiptDetail({
  label,
  value,
  mono,
  dataOcid,
}: {
  label: string;
  value: string;
  mono?: boolean;
  dataOcid: string;
}) {
  return (
    <div data-ocid={dataOcid}>
      <dt className="text-muted-foreground text-[10px] uppercase tracking-wide">
        {label}
      </dt>
      <dd
        className={`text-foreground truncate text-sm font-medium ${mono ? "font-mono" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

function PaidStamp() {
  return (
    <span
      aria-label="Paid"
      className="border-primary text-primary inline-flex shrink-0 rotate-[-4deg] items-center rounded-md border-2 border-dashed px-2 py-0.5 text-xs font-bold uppercase tracking-wider"
      data-ocid="profile.payments.receipts.paid_stamp"
    >
      Paid
    </span>
  );
}

function ReceiptsEmpty() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 py-8 text-center"
      data-ocid="profile.payments.receipts.empty_state"
    >
      <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
        <Receipt className="size-5" />
      </div>
      <p className="text-foreground text-sm font-medium">No receipts yet</p>
      <p className="text-muted-foreground text-xs">
        Your M-Pesa payment receipts will appear here once you make a payment.
      </p>
    </div>
  );
}

function ReceiptsSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      data-ocid="profile.payments.receipts.loading_state"
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="border-mpesa-receipt bg-mpesa-receipt rounded-lg border-2 border-dashed p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-2">
              <div className="bg-muted h-4 w-40 animate-pulse rounded" />
              <div className="bg-muted h-3 w-56 animate-pulse rounded" />
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="bg-muted h-4 w-20 animate-pulse rounded" />
              <div className="bg-muted h-3 w-16 animate-pulse rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Payment History Timeline Card ----------
function PaymentHistoryCard() {
  const { user } = useAuth();
  const historyQuery = useMyPaymentHistory(user?.phone ?? "");
  const entries = historyQuery.data ?? [];

  return (
    <Card className="shadow-crimson" data-ocid="profile.payments.history.card">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
            <Clock className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg">Payment history</CardTitle>
            <CardDescription>
              Every M-Pesa transaction tied to your account, newest first.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {historyQuery.isLoading ? (
          <HistorySkeleton />
        ) : entries.length === 0 ? (
          <HistoryEmpty />
        ) : (
          <ol
            className="relative flex flex-col gap-0"
            data-ocid="profile.payments.history.list"
          >
            {/* Vertical rail */}
            <div
              aria-hidden
              className="bg-mpesa-timeline-rail absolute left-[7px] top-2 bottom-2 w-px"
            />
            {entries.map((entry, idx) => (
              <HistoryTimelineRow
                key={entry.id.toString()}
                entry={entry}
                index={idx}
                isLast={idx === entries.length - 1}
              />
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function HistoryTimelineRow({
  entry,
  index,
  isLast,
}: {
  entry: DarajaTransaction;
  index: number;
  isLast: boolean;
}) {
  const succeeded = entry.resultCode === 0n;
  const date = formatTimestamp(entry.timestamp);
  const amount = formatKES(entry.amount);
  const reference =
    entry.mpesaCheckoutRequestId || entry.checkoutRequestId || "—";

  return (
    <li
      data-ocid={`profile.payments.history.item.${index + 1}`}
      className={`relative flex gap-4 pl-6 ${isLast ? "pb-0" : "pb-5"}`}
    >
      {/* Crimson node */}
      <span
        aria-hidden
        className={`bg-mpesa-timeline-node absolute left-0 top-1 size-[15px] rounded-full ring-4 ring-card ${
          succeeded ? "" : "opacity-60"
        }`}
        data-ocid={`profile.payments.history.item.${index + 1}.node`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-foreground font-mono text-sm font-semibold">
            {reference}
          </p>
          <p className="text-foreground font-mono text-sm font-bold">
            {amount}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-muted-foreground text-xs">{date}</span>
          <PaymentStatusPill succeeded={succeeded} desc={entry.resultDesc} />
        </div>
      </div>
    </li>
  );
}

function PaymentStatusPill({
  succeeded,
  desc,
}: {
  succeeded: boolean;
  desc: string;
}) {
  if (succeeded) {
    return (
      <span
        className="bg-mpesa-stk-success inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
        data-ocid="profile.payments.history.status.success"
      >
        <CheckCircle2 className="size-3" />
        Success
      </span>
    );
  }
  return (
    <span
      className="bg-mpesa-stk-failed inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
      title={desc}
      data-ocid="profile.payments.history.status.failed"
    >
      <Wallet className="size-3" />
      Failed
    </span>
  );
}

function HistoryEmpty() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 py-8 text-center"
      data-ocid="profile.payments.history.empty_state"
    >
      <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
        <Clock className="size-5" />
      </div>
      <p className="text-foreground text-sm font-medium">No payments yet</p>
      <p className="text-muted-foreground text-xs">
        Your M-Pesa transaction history will appear here once you make your
        first payment.
      </p>
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div
      className="flex flex-col gap-5"
      data-ocid="profile.payments.history.loading_state"
    >
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 pl-6">
          <div className="bg-muted absolute left-0 size-[15px] animate-pulse rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex justify-between">
              <div className="bg-muted h-4 w-32 animate-pulse rounded" />
              <div className="bg-muted h-4 w-20 animate-pulse rounded" />
            </div>
            <div className="bg-muted h-3 w-40 animate-pulse rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Shared payment helpers ----------
function formatKES(amount: bigint): string {
  return `KSh ${Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function receiptSourceLabel(source: ReceiptSource): string {
  switch (source) {
    case "confirmation":
      return "Confirmation";
    case "ratiba":
      return "Ratiba";
    case "stkCallback":
      return "STK Callback";
  }
}

function StatCard({
  icon: Icon,
  label,
  value,
}: { icon: typeof Users; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <Icon className="text-primary size-5" />
        <div>
          <p className="text-muted-foreground text-xs">{label}</p>
          <p className="text-foreground font-medium">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/40 rounded-lg p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-foreground font-medium">{value}</p>
    </div>
  );
}
