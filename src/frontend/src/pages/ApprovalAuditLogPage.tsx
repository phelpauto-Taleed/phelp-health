import {
  type StaffApprovalAction,
  type StaffApprovalAuditEntry,
  StaffRole,
} from "@/backend";
/**
 * ApprovalAuditLogPage — the staff approval audit log at
 * /admin/approval-audit.
 *
 * Lists every StaffApprovalAuditEntry returned by
 * actor.listStaffApprovalAuditLog(), newest first. Each row shows the
 * approver, target, target phone, staff role, color-coded action badge
 * (approve=green, reject=red, revoke=orange), and a readable timestamp.
 *
 * Clinical Crimson red-and-white theme. All copy flows through useT() so the
 * page renders in both English and Swahili.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type ActionKey = "approve" | "reject" | "revoke";

interface ActionMeta {
  labelKey: TranslationKey;
  /** Tailwind classes for the color-coded badge. */
  badgeClass: string;
  icon: typeof CheckCircle2;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

// Map each StaffApprovalAction variant to its translation key, badge tone,
// and icon. approve=green, reject=red, revoke=orange per the spec.
const ACTION_META: Record<ActionKey, ActionMeta> = {
  approve: {
    labelKey: "staff.approvals.audit.action.approve",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
    icon: CheckCircle2,
  },
  reject: {
    labelKey: "staff.approvals.audit.action.reject",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900",
    icon: XCircle,
  },
  revoke: {
    labelKey: "staff.approvals.audit.action.revoke",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
    icon: UserX,
  },
};

// StaffRole -> translation key. register.staff.role.* covers all seven roles
// in both EN and SW; staff.role.* only covers caseHandler and admin, so we
// prefer the complete register.* keys for the audit log.
const ROLE_LABEL_KEYS: Record<StaffRole, TranslationKey> = {
  [StaffRole.caseHandler]: "register.staff.role.caseHandler",
  [StaffRole.ceo]: "register.staff.role.ceo",
  [StaffRole.hr]: "register.staff.role.hr",
  [StaffRole.accountant]: "register.staff.role.accountant",
  [StaffRole.marketing]: "register.staff.role.marketing",
  [StaffRole.sales]: "register.staff.role.sales",
  [StaffRole.admin]: "register.staff.role.admin",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/**
 * Format an audit timestamp as a readable date.
 *
 * The real backend stores IC nanosecond timestamps (Number(ts)/1e6 -> ms),
 * while the mock backend stores Date.now() milliseconds directly. We detect
 * the magnitude: values below 1e15 are already milliseconds, larger values
 * are nanoseconds. This keeps both paths rendering correct dates.
 */
function formatTimestamp(ts: bigint): string {
  const ns = Number(ts);
  const ms = ns < 1e15 ? ns : ns / 1e6;
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return new Date(ms).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function actionKey(action: StaffApprovalAction): ActionKey {
  // StaffApprovalAction is a string enum (approve/reject/revoke), so the
  // enum value maps directly to the ActionKey union.
  return action as unknown as ActionKey;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function ApprovalAuditLogPage() {
  const { actor } = useBackend();
  const t = useT();

  const auditQuery = useQuery<StaffApprovalAuditEntry[], Error>({
    queryKey: ["staff-approval-audit-log"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listStaffApprovalAuditLog();
    },
    enabled: !!actor,
  });

  const entries = auditQuery.data ?? [];

  // Safety-net sort: newest first by id descending. The backend already
  // sorts, but we re-sort client-side so the order is correct even if the
  // backend ordering changes.
  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => Number(b.id) - Number(a.id)),
    [entries],
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/admin" />

      {/* ---------------- Header ---------------- */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <ShieldCheck className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1
              className="font-display text-3xl font-bold tracking-tight text-foreground"
              data-ocid="staff.approvals.audit.title"
            >
              {t("staff.approvals.audit.title")}
            </h1>
            <p
              className="text-muted-foreground mt-0.5 text-sm"
              data-ocid="staff.approvals.audit.description"
            >
              {t("staff.approvals.audit.description")}
            </p>
          </div>
        </div>
      </motion.header>

      {/* ---------------- Audit table ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        data-ocid="staff.approvals.audit.table.section"
      >
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-lg">
              <span className="flex items-center gap-2">
                <Clock className="text-muted-foreground size-4" />
                {t("staff.approvals.audit.title")}
                <span className="text-muted-foreground text-sm font-normal">
                  ({sortedEntries.length})
                </span>
              </span>
              <span className="text-muted-foreground text-xs font-normal">
                Newest first
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {auditQuery.isLoading ? (
              <div
                className="flex items-center justify-center py-16"
                data-ocid="staff.approvals.audit.loading_state"
              >
                <Loader2 className="text-primary size-6 animate-spin" />
              </div>
            ) : sortedEntries.length === 0 ? (
              <div
                className="flex flex-col items-center gap-3 py-16 text-center"
                data-ocid="staff.approvals.audit.empty_state"
              >
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                  <ShieldCheck className="size-6" />
                </div>
                <p className="text-foreground font-medium">
                  {t("staff.approvals.audit.empty")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">
                        {t("staff.approvals.audit.column.approver")}
                      </TableHead>
                      <TableHead>
                        {t("staff.approvals.audit.column.target")}
                      </TableHead>
                      <TableHead>
                        {t("staff.approvals.audit.column.phone")}
                      </TableHead>
                      <TableHead>
                        {t("staff.approvals.audit.column.role")}
                      </TableHead>
                      <TableHead>
                        {t("staff.approvals.audit.column.action")}
                      </TableHead>
                      <TableHead className="pr-6">
                        {t("staff.approvals.audit.column.timestamp")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedEntries.map((entry, i) => (
                      <AuditRow
                        key={entry.id.toString()}
                        entry={entry}
                        index={i}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Row                                                                 */
/* ------------------------------------------------------------------ */

function AuditRow({
  entry,
  index,
}: {
  entry: StaffApprovalAuditEntry;
  index: number;
}) {
  const t = useT();
  const meta = ACTION_META[actionKey(entry.action)];
  const ActionIcon = meta.icon;
  const roleKey = ROLE_LABEL_KEYS[entry.staffRole] ?? null;

  return (
    <TableRow data-ocid={`staff.approvals.audit.item.${index + 1}`}>
      <TableCell className="pl-6 text-sm font-medium whitespace-nowrap">
        {entry.approverName || "—"}
      </TableCell>
      <TableCell className="text-sm font-medium whitespace-nowrap">
        {entry.targetName || "—"}
      </TableCell>
      <TableCell className="text-muted-foreground font-mono text-xs whitespace-nowrap">
        {entry.targetPhone || "—"}
      </TableCell>
      <TableCell className="text-sm whitespace-nowrap">
        {roleKey ? t(roleKey) : "—"}
      </TableCell>
      <TableCell>
        <Badge
          variant="outline"
          className={`gap-1 ${meta.badgeClass}`}
          data-ocid={`staff.approvals.audit.action.${index + 1}`}
        >
          <ActionIcon className="size-3.5" />
          {t(meta.labelKey)}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground pr-6 text-xs whitespace-nowrap font-mono">
        {formatTimestamp(entry.timestamp)}
      </TableCell>
    </TableRow>
  );
}

export default ApprovalAuditLogPage;
