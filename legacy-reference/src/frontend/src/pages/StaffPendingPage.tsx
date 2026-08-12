import {
  type StaffRegistrationRequest,
  StaffRegistrationStatus,
} from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { useAuth, useAuthStore } from "@/stores/auth-store";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect } from "react";
import { toast } from "sonner";

const roleLabels: Record<string, string> = {
  caseHandler: "Case Handler",
  ceo: "CEO",
  hr: "HR",
  accountant: "Accountant",
  marketing: "Marketing",
  sales: "Sales",
  admin: "Admin",
};

export function StaffPendingPage() {
  const t = useT();
  const { actor } = useBackend();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  // Staff registration is keyed by normalized phone, not caller principal —
  // pass the signed-in user's phone so phone-authenticated staff are found.
  const phone = useAuthStore((s) => s.user?.phone ?? "");

  const {
    data: request,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<StaffRegistrationRequest, Error>({
    queryKey: ["my-staff-registration", phone],
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.getMyStaffRegistration(phone);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    enabled: !!actor,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && data.status === StaffRegistrationStatus.pending) {
        return 15000;
      }
      return false;
    },
  });

  const status = request?.status;
  const isApproved = status === StaffRegistrationStatus.approved;
  const isRejected = status === StaffRegistrationStatus.rejected;

  // Patch the auth store when the backend query reports a status change so
  // the route guards see the current approval state. Without this, a staff
  // user whose registration is approved would still have
  // staffApprovalStatus === "pending" in the persisted auth store, so
  // guardInterface("staff") would bounce them straight back to
  // /staff/pending — an infinite redirect loop. Idempotent: only patches
  // when the persisted status differs from the backend's status.
  useEffect(() => {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser || currentUser.registrationRole !== "staff") return;
    if (!status) return;
    if (currentUser.staffApprovalStatus === status) return;
    useAuthStore.getState().setUser({
      ...currentUser,
      staffApprovalStatus: status,
    });
  }, [status]);

  useEffect(() => {
    if (isApproved) {
      toast.success(t("pending.approved"));
      const timer = setTimeout(() => navigate({ to: "/staff" }), 1500);
      return () => clearTimeout(timer);
    }
  }, [isApproved, navigate, t]);

  const handleCheckAgain = () => {
    refetch();
  };

  const handleReRegister = () => {
    navigate({ to: "/register/staff" });
  };

  const handleSignOut = () => {
    signOut();
    navigate({ to: "/" });
  };

  return (
    <div className="bg-gradient-subtle flex min-h-svh items-center justify-center px-6 py-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="bg-gateway-card border-gateway shadow-gateway border">
          <CardHeader>
            <div className="bg-staff-soft text-staff border-staff flex size-12 items-center justify-center rounded-xl border">
              <ShieldCheck className="size-6" />
            </div>
            <CardTitle className="mt-3 text-2xl">
              {t("pending.title")}
            </CardTitle>
            <CardDescription className="leading-relaxed">
              {t("pending.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {isLoading ? (
              <div
                className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
                data-ocid="staff.pending.loading_state"
              >
                <Loader2 className="size-4 animate-spin" />
                {t("common.loading")}
              </div>
            ) : isError ? (
              <div
                className="flex flex-col items-center gap-3 py-6 text-center"
                data-ocid="staff.pending.error_state"
              >
                <XCircle className="text-destructive size-8" />
                <p className="text-sm text-muted-foreground">
                  {error?.message ?? t("common.error")}
                </p>
                <Button
                  variant="outline"
                  onClick={() => refetch()}
                  data-ocid="staff.pending.retry_button"
                >
                  <RefreshCw className="size-4" />
                  {t("common.retry")}
                </Button>
              </div>
            ) : request ? (
              <>
                <div
                  className="shimmer-pending flex items-center gap-3 rounded-xl px-4 py-3"
                  data-ocid="staff.pending.status.banner"
                >
                  <Clock className="text-pending size-5 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-foreground text-sm font-semibold">
                      {t("pending.status")}: {status}
                    </span>
                    <span className="text-foreground/70 text-xs">
                      {isApproved
                        ? t("pending.approved")
                        : isRejected
                          ? t("pending.rejected")
                          : t("pending.subtitle")}
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailRow
                    label={t("register.staff.name")}
                    value={request.name}
                  />
                  <DetailRow
                    label={t("register.staff.phone")}
                    value={request.phone}
                  />
                  <DetailRow
                    label={t("register.staff.nationalid.label")}
                    value={request.nationalId}
                  />
                  <DetailRow
                    label={t("register.staff.role")}
                    value={roleLabels[request.staffRole] ?? request.staffRole}
                  />
                  <DetailRow
                    label={t("pending.status")}
                    value={request.status}
                  />
                </dl>

                {isRejected && (
                  <div
                    className="bg-destructive/10 border-destructive/40 flex flex-col gap-3 rounded-lg border px-4 py-3"
                    data-ocid="staff.pending.rejected.panel"
                  >
                    <div className="flex items-start gap-2">
                      <XCircle className="text-destructive mt-0.5 size-4 shrink-0" />
                      <p className="text-foreground/80 text-xs leading-relaxed">
                        {t("pending.rejected")}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleReRegister}
                      className="w-fit"
                      data-ocid="staff.pending.reregister_button"
                    >
                      <ArrowLeft className="size-4" />
                      {t("register.back")}
                    </Button>
                  </div>
                )}

                {isApproved && (
                  <div
                    className="bg-staff-soft border-staff flex items-center gap-2 rounded-lg border px-4 py-3"
                    data-ocid="staff.pending.approved.panel"
                  >
                    <CheckCircle2 className="text-staff size-5 shrink-0" />
                    <p className="text-foreground text-sm font-medium">
                      {t("pending.approved")}
                    </p>
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                  <Button
                    variant="outline"
                    onClick={handleSignOut}
                    data-ocid="staff.pending.signout_button"
                  >
                    {t("pending.signout")}
                  </Button>
                  {!isApproved && (
                    <Button
                      onClick={handleCheckAgain}
                      disabled={isFetching}
                      className="shadow-crimson"
                      data-ocid="staff.pending.check_button"
                    >
                      {isFetching ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="size-4" />
                      )}
                      {t("pending.checkAgain")}
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div
                className="flex flex-col items-center gap-3 py-6 text-center"
                data-ocid="staff.pending.empty_state"
              >
                <ShieldCheck className="text-muted-foreground size-8" />
                <p className="text-sm text-muted-foreground">
                  No staff registration found.
                </p>
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: "/register/staff" })}
                  data-ocid="staff.pending.register_button"
                >
                  {t("register.staff.formTitle")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
        {label}
      </dt>
      <dd className="text-foreground text-sm font-semibold capitalize">
        {value}
      </dd>
    </div>
  );
}
