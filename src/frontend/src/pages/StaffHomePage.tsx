import {
  type Case,
  CaseStatus,
  RevokeAdminResult,
  type StaffRegistrationRequest,
  StaffRegistrationStatus,
  StaffRole,
} from "@/backend";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { useAuth } from "@/stores/auth-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Loader2,
  ShieldCheck,
  ShieldX,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

const roleLabels: Record<string, string> = {
  caseHandler: "Case Handler",
  admin: "Admin",
  ceo: "CEO",
  hr: "HR",
  accountant: "Accountant",
  marketing: "Marketing",
  sales: "Sales",
};

export function StaffHomePage() {
  const { user } = useAuth();
  const { actor } = useBackend();
  const t = useT();

  // Fetch the real staff role from the backend registration record — the
  // auth store does NOT persist staffRole on AuthUser (only role: AppRole
  // and staffApprovalStatus), so we must source it from
  // actor.getMyStaffRegistration() the same way StaffPendingPage does.
  const staffRegQuery = useQuery<StaffRegistrationRequest, Error>({
    queryKey: ["my-staff-registration"],
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      // Phone-authenticated staff have a different caller principal than the
      // II principal stored at registration, so principal-based lookup returns
      // #notFound. Pass the signed-in user's phone to use the phone-based
      // lookup path (mirrors StaffPendingPage).
      const res = await actor.getMyStaffRegistration(user?.phone ?? null);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    enabled: !!actor,
  });

  const staffRole: StaffRole | undefined = staffRegQuery.data?.staffRole;

  const roleLabel = (key: string): string => {
    if (key === "caseHandler") return t("staff.role.caseHandler");
    if (key === "admin") return t("staff.role.admin");
    return roleLabels[key] ?? key;
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton fallback="/" className="mb-6" />
      {/* Welcome */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="border-staff/30 bg-staff-soft shadow-crimson mb-8">
          <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-staff text-staff-foreground flex size-14 items-center justify-center rounded-2xl">
                <ShieldCheck className="size-7" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">
                  {t("greeting.staff")}
                </p>
                <h1 className="font-display text-2xl font-bold text-foreground">
                  {user?.name
                    ? t("greeting.welcomeBackName").replace("{name}", user.name)
                    : t("greeting.welcomeBack")}
                </h1>
                <p className="text-muted-foreground text-xs">
                  {staffRole ? roleLabel(staffRole) : "—"}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className="bg-staff-soft text-staff border-staff"
              data-ocid="staff.role.badge"
            >
              {staffRole ? roleLabel(staffRole) : "—"}
            </Badge>
          </CardContent>
        </Card>
      </motion.div>

      {staffRegQuery.isLoading ? (
        <LoadingRow />
      ) : staffRole === StaffRole.caseHandler ? (
        <CaseHandlerPanel />
      ) : staffRole === StaffRole.ceo ? (
        <CeoPanel />
      ) : staffRole === StaffRole.hr ? (
        <HrPanel />
      ) : staffRole === StaffRole.accountant ? (
        <AccountantPanel />
      ) : staffRole === StaffRole.marketing ? (
        <MarketingPanel />
      ) : staffRole === StaffRole.sales ? (
        <SalesPanel />
      ) : staffRole === StaffRole.admin ? (
        <AdminPanel />
      ) : (
        <p
          className="text-muted-foreground text-sm"
          data-ocid="staff.role.unknown_state"
        >
          Staff role not found.
        </p>
      )}
    </div>
  );
}

/* ---------------- Case Handler ---------------- */
function CaseHandlerPanel() {
  const { actor } = useBackend();
  const t = useT();
  const casesQuery = useQuery<Case[]>({
    queryKey: ["staff-cases"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listCases();
    },
    enabled: !!actor,
  });
  const cases = casesQuery.data ?? [];
  const active = cases.filter((c) => c.status !== CaseStatus.discharged);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="text-staff size-5" />
              <CardTitle className="text-lg">
                {t("staff.section.activeCases")}
              </CardTitle>
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              data-ocid="staff.cases.link"
            >
              <Link to="/cases">
                View all <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {casesQuery.isLoading ? (
            <LoadingRow />
          ) : active.length === 0 ? (
            <p
              className="text-muted-foreground text-sm"
              data-ocid="staff.cases.empty_state"
            >
              No active cases assigned.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {active.slice(0, 5).map((c, i) => (
                <div
                  key={c.id.toString()}
                  data-ocid={`staff.case.item.${i + 1}`}
                  className="bg-muted/40 flex items-center justify-between rounded-lg p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-staff-soft text-staff flex size-9 items-center justify-center rounded-lg">
                      <ClipboardList className="size-4" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        #{c.id.toString()} · {c.summary}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Patient #{c.patientId.toString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">{c.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-staff/30 bg-staff-soft">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="text-staff size-5" />
            <CardTitle className="text-lg">
              {t("staff.section.workload")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <StatRow label="Total cases" value={cases.length} />
          <StatRow label="Active" value={active.length} />
          <StatRow
            label="Escalated"
            value={
              cases.filter((c) => c.status === CaseStatus.escalated).length
            }
          />
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-2"
            data-ocid="staff.cases.dashboard_link"
          >
            <Link to="/cases">Open dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------------- CEO ---------------- */
function CeoPanel() {
  const t = useT();
  const kpis = [
    { label: "Active members", value: "1,284", marker: "staff.kpi.1" },
    { label: "Weekly revenue", value: "KES 233K", marker: "staff.kpi.2" },
    { label: "Open cases", value: "47", marker: "staff.kpi.3" },
    { label: "Ambulance uptime", value: "98%", marker: "staff.kpi.4" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="py-5">
                <p
                  className="text-staff font-display text-2xl font-bold"
                  data-ocid={k.marker}
                >
                  {k.value}
                </p>
                <p className="text-muted-foreground text-xs">{k.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <QuickLink
          to="/ceo"
          icon={BarChart3}
          title={t("staff.section.erpDashboard")}
          marker="staff.ceo.link"
        />
        <QuickLink to="/hr" icon={Users} title="HR" marker="staff.hr.link" />
        <QuickLink
          to="/accountant"
          icon={Wallet}
          title="Finance"
          marker="staff.finance.link"
        />
      </div>
    </div>
  );
}

/* ---------------- HR ---------------- */
function HrPanel() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <QuickLink
        to="/hr"
        icon={Users}
        title="Employees"
        marker="staff.employees.link"
      />
      <QuickLink
        to="/accountant"
        icon={Wallet}
        title="Payroll"
        marker="staff.payroll.link"
      />
    </div>
  );
}

/* ---------------- Accountant ---------------- */
function AccountantPanel() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <QuickLink
        to="/accountant"
        icon={Wallet}
        title="Ledger"
        marker="staff.ledger.link"
      />
      <QuickLink
        to="/accountant"
        icon={Users}
        title="Payroll"
        marker="staff.payroll.link"
      />
    </div>
  );
}

/* ---------------- Marketing ---------------- */
function MarketingPanel() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <QuickLink
        to="/marketing"
        icon={BarChart3}
        title="Campaigns"
        marker="staff.campaigns.link"
      />
    </div>
  );
}

/* ---------------- Sales ---------------- */
function SalesPanel() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <QuickLink
        to="/sales"
        icon={Users}
        title="Clients"
        marker="staff.clients.link"
      />
      <QuickLink
        to="/sales"
        icon={BarChart3}
        title="Targets"
        marker="staff.targets.link"
      />
    </div>
  );
}

/* ---------------- Admin (staff approvals) ---------------- */
function AdminPanel() {
  const { actor } = useBackend();
  const t = useT();
  const { user } = useAuth();
  const pendingQuery = useQuery<StaffRegistrationRequest[]>({
    queryKey: ["pending-staff-registrations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPendingStaffRegistrations();
    },
    enabled: !!actor,
  });

  // Approved admin staff — fetched so the super-admin (Antony James) can
  // revoke admin authority. Only Antony James sees the revoke controls.
  const approvedQuery = useQuery<StaffRegistrationRequest[]>({
    queryKey: ["approved-staff-registrations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listApprovedStaffRegistrations();
    },
    enabled: !!actor,
  });

  const queryClient = useQueryClient();

  const approve = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.approveStaffRegistration(id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success(t("staff.approvals.toast.approved"));
      queryClient.invalidateQueries({
        queryKey: ["pending-staff-registrations"],
      });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const reject = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.rejectStaffRegistration(id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success(t("staff.approvals.toast.rejected"));
      queryClient.invalidateQueries({
        queryKey: ["pending-staff-registrations"],
      });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  // Revoke admin authority — only Antony James (super-admin) may invoke.
  // The nationalId is hardcoded to '22932481' (Antony James's authoritative
  // national ID) per the super-admin-only revoke policy.
  const [revokeTarget, setRevokeTarget] =
    useState<StaffRegistrationRequest | null>(null);

  const revoke = useMutation({
    mutationFn: async (targetPhone: string) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.revokeAdminAuthority("22932481", targetPhone);
    },
    onSuccess: (result: RevokeAdminResult) => {
      if (result === RevokeAdminResult.success) {
        toast.success(t("staff.approvals.revoke.toast.success"));
      } else if (result === RevokeAdminResult.notSuperAdmin) {
        toast.error(t("staff.approvals.revoke.notSuperAdmin"));
        return;
      } else if (result === RevokeAdminResult.cannotRevokeSelf) {
        toast.error(t("staff.approvals.revoke.cannotRevokeSelf"));
        return;
      } else {
        toast.error(
          t("staff.approvals.revoke.toast.failed").replace("{message}", result),
        );
        return;
      }
      queryClient.invalidateQueries({
        queryKey: ["pending-staff-registrations"],
      });
      queryClient.invalidateQueries({
        queryKey: ["staff-approval-audit-log"],
      });
      queryClient.invalidateQueries({
        queryKey: ["approved-staff-registrations"],
      });
      setRevokeTarget(null);
    },
    onError: (e) =>
      toast.error(
        t("staff.approvals.revoke.toast.failed").replace(
          "{message}",
          e.message,
        ),
      ),
  });

  // Super-admin gate: Antony James is the only principal who may revoke.
  // Recognized via the auth-store isMaster flag OR the authoritative phone.
  const isSuperAdmin =
    user?.isMaster === true || user?.phone === "+254713053152";

  const pending = pendingQuery.data ?? [];
  const approvedAdmins = (approvedQuery.data ?? []).filter(
    (r) => r.staffRole === StaffRole.admin,
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-staff/30 bg-staff-soft">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-staff size-5" />
            <CardTitle className="text-lg">
              {t("staff.approvals.title")}
            </CardTitle>
          </div>
          <CardDescription>{t("staff.approvals.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          {pendingQuery.isLoading ? (
            <LoadingRow />
          ) : pending.length === 0 ? (
            <p
              className="text-muted-foreground text-sm"
              data-ocid="staff.approvals.empty_state"
            >
              {t("staff.approvals.empty")}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {pending.map((r, i) => (
                <div
                  key={r.id.toString()}
                  data-ocid={`staff.approval.item.${i + 1}`}
                  className="bg-card border-border flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-staff-soft text-staff flex size-10 items-center justify-center rounded-lg">
                      <Users className="size-5" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-foreground font-semibold">{r.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {t("staff.approvals.column.phone")}: {r.phone}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {t("staff.approvals.column.nationalId")}: {r.nationalId}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {t("staff.approvals.column.role")}:{" "}
                        {roleLabels[r.staffRole] ?? r.staffRole}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reject.mutate(r.id)}
                      disabled={
                        reject.isPending ||
                        approve.isPending ||
                        r.status !== StaffRegistrationStatus.pending
                      }
                      className="text-destructive"
                      data-ocid={`staff.approval.reject_button.${i + 1}`}
                    >
                      {reject.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <XCircle className="size-4" />
                      )}
                      {t("staff.approvals.reject")}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => approve.mutate(r.id)}
                      disabled={
                        approve.isPending ||
                        reject.isPending ||
                        r.status !== StaffRegistrationStatus.pending
                      }
                      className="shadow-crimson"
                      data-ocid={`staff.approval.approve_button.${i + 1}`}
                    >
                      {approve.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      {t("staff.approvals.approve")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoke admin authority — super-admin (Antony James) only */}
      {isSuperAdmin && (
        <Card
          className="border-destructive/30 bg-card shadow-crimson"
          data-ocid="staff.revoke.section"
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldX className="text-destructive size-5" />
              <CardTitle className="text-lg">
                {t("staff.approvals.revoke.section.title")}
              </CardTitle>
            </div>
            <CardDescription>
              {t("staff.approvals.revoke.section.description")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {approvedQuery.isLoading ? (
              <LoadingRow />
            ) : approvedAdmins.length === 0 ? (
              <p
                className="text-muted-foreground text-sm"
                data-ocid="staff.revoke.empty_state"
              >
                {t("staff.approvals.empty")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {approvedAdmins.map((r, i) => (
                  <div
                    key={r.id.toString()}
                    data-ocid={`staff.revoke.item.${i + 1}`}
                    className="bg-card border-border flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-destructive/10 text-destructive flex size-10 items-center justify-center rounded-lg">
                        <ShieldX className="size-5" />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-foreground font-semibold">
                          {r.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {t("staff.approvals.column.phone")}: {r.phone}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {t("staff.approvals.column.nationalId")}:{" "}
                          {r.nationalId}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {t("staff.approvals.column.role")}:{" "}
                          {roleLabels[r.staffRole] ?? r.staffRole}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setRevokeTarget(r)}
                      disabled={revoke.isPending}
                      className="shadow-crimson"
                      data-ocid={`staff.revoke.button.${i + 1}`}
                    >
                      {revoke.isPending && revokeTarget?.id === r.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ShieldX className="size-4" />
                      )}
                      {t("staff.approvals.revoke.button")}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Revoke confirmation dialog */}
      <Dialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <DialogContent
          className="bg-card border-destructive/30 shadow-crimson"
          data-ocid="staff.revoke.confirm_dialog"
        >
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <ShieldX className="size-5" />
              {t("staff.approvals.revoke.confirmTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("staff.approvals.revoke.confirmMessage")}
            </DialogDescription>
          </DialogHeader>
          {revokeTarget && (
            <div className="bg-muted/40 border-border rounded-lg border p-3">
              <p className="text-foreground font-semibold">
                {revokeTarget.name}
              </p>
              <p className="text-muted-foreground text-xs">
                {t("staff.approvals.column.phone")}: {revokeTarget.phone}
              </p>
              <p className="text-muted-foreground text-xs">
                {t("staff.approvals.column.nationalId")}:{" "}
                {revokeTarget.nationalId}
              </p>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setRevokeTarget(null)}
              disabled={revoke.isPending}
              data-ocid="staff.revoke.cancel_button"
            >
              {t("staff.approvals.revoke.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (revokeTarget) revoke.mutate(revokeTarget.phone);
              }}
              disabled={revoke.isPending}
              className="shadow-crimson"
              data-ocid="staff.revoke.confirm_button"
            >
              {revoke.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldX className="size-4" />
              )}
              {t("staff.approvals.revoke.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid gap-6 lg:grid-cols-2">
        <QuickLink
          to="/admin"
          icon={ShieldCheck}
          title="User management"
          marker="staff.users.link"
        />
        <QuickLink
          to="/hr"
          icon={Users}
          title="Employees"
          marker="staff.employees.link"
        />
      </div>
    </div>
  );
}

/* ---------------- Shared bits ---------------- */
function QuickLink({
  to,
  icon: Icon,
  title,
  marker,
}: {
  to: string;
  icon: typeof Briefcase;
  title: string;
  marker: string;
}) {
  return (
    <Link to={to} data-ocid={marker}>
      <Card className="border-border/60 hover:border-staff/40 hover:shadow-crimson h-full transition-smooth">
        <CardHeader>
          <div className="bg-staff-soft text-staff flex size-11 items-center justify-center rounded-xl">
            <Icon className="size-5" />
          </div>
          <CardTitle className="mt-2 text-base">{title}</CardTitle>
        </CardHeader>
      </Card>
    </Link>
  );
}

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-foreground font-semibold">{value}</span>
    </div>
  );
}

function LoadingRow() {
  return (
    <div className="flex items-center gap-2 py-6">
      <Loader2 className="text-staff size-4 animate-spin" />
      <span className="text-muted-foreground text-sm">Loading...</span>
    </div>
  );
}
