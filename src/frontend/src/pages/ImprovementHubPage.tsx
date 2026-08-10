import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useEditFeedbackSpec,
  useListFeedback,
  useUpdateFeedbackStatus,
} from "@/hooks/use-developer";
import { useT } from "@/hooks/use-t";
import {
  compileFeedbackToPrompt,
  copyToClipboard,
} from "@/lib/caffeine-prompt";

// Super admin nationalId used for status transitions.
const SUPER_ADMIN_NATIONAL_ID = "22932481";

type FeedbackStatus = "pending" | "reviewed" | "approved" | "dismissed";
type FeedbackCategory =
  | "uiUx"
  | "logicBug"
  | "shaClaimFailure"
  | "speed"
  | "other";

interface FeedbackSubmission {
  submissionId: string;
  nationalId: string;
  submitterPhone?: string;
  submitterRole?: string;
  category: FeedbackCategory;
  description: string;
  impactedWorkflow?: string;
  pageUrl?: string;
  status: FeedbackStatus;
  adminNotes?: string;
  createdAt: bigint;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  uiUx: "UI-UX",
  logicBug: "Logic Bug",
  shaClaimFailure: "SHA Claim",
  speed: "Speed",
  other: "Other",
};

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  pending: "Pending",
  reviewed: "Reviewed",
  approved: "Approved",
  dismissed: "Dismissed",
};

function maskPhone(phone?: string): string {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `${digits.slice(0, 3)}•••${digits.slice(-3)}`;
}

function formatDate(createdAt: bigint): string {
  try {
    return new Date(Number(createdAt)).toLocaleString();
  } catch {
    return "—";
  }
}

function categoryBadgeClass(category: FeedbackCategory): string {
  switch (category) {
    case "uiUx":
      return "bg-dev-status-approved text-white";
    case "logicBug":
      return "bg-dev-status-dismissed text-white";
    case "shaClaimFailure":
      return "bg-dev-pane text-white";
    case "speed":
      return "bg-dev-status-approved text-white";
    default:
      return "bg-dev-pane text-white";
  }
}

function statusBadgeClass(status: FeedbackStatus): string {
  switch (status) {
    case "approved":
      return "bg-dev-status-approved text-white";
    case "dismissed":
      return "bg-dev-status-dismissed text-white";
    case "reviewed":
      return "bg-dev-pane text-white";
    default:
      return "bg-amber-500 text-white";
  }
}

export default function ImprovementHubPage() {
  const t = useT();
  const { data: rawData = [], isLoading } = useListFeedback();
  const feedback = useMemo<FeedbackSubmission[]>(
    () => (Array.isArray(rawData) ? (rawData as FeedbackSubmission[]) : []),
    [rawData],
  );
  const updateStatus = useUpdateFeedbackStatus();
  const editSpec = useEditFeedbackSpec();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const [selected, setSelected] = useState<FeedbackSubmission | null>(null);
  const [editDescription, setEditDescription] = useState<string>("");
  const [editAdminNotes, setEditAdminNotes] = useState<string>("");
  const [dismissReason, setDismissReason] = useState<string>("");
  const [showDismissForm, setShowDismissForm] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const summary = useMemo(() => {
    const counts = { pending: 0, approved: 0, dismissed: 0 };
    for (const item of feedback) {
      if (item.status === "pending") counts.pending += 1;
      else if (item.status === "approved") counts.approved += 1;
      else if (item.status === "dismissed") counts.dismissed += 1;
    }
    return counts;
  }, [feedback]);

  const roles = useMemo(() => {
    const set = new Set<string>();
    for (const item of feedback) {
      if (item.submitterRole) set.add(item.submitterRole);
    }
    return Array.from(set).sort();
  }, [feedback]);

  const filtered = useMemo(() => {
    return feedback.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (roleFilter !== "all" && (item.submitterRole ?? "") !== roleFilter)
        return false;
      return true;
    });
  }, [feedback, categoryFilter, statusFilter, roleFilter]);

  function openDetail(item: FeedbackSubmission) {
    setSelected(item);
    setEditDescription(item.description ?? "");
    setEditAdminNotes(item.adminNotes ?? "");
    setDismissReason("");
    setShowDismissForm(false);
  }

  function closeDetail() {
    setSelected(null);
    setEditDescription("");
    setEditAdminNotes("");
    setDismissReason("");
    setShowDismissForm(false);
  }

  async function handleSaveSpec() {
    if (!selected) return;
    setSaving(true);
    try {
      await editSpec.mutateAsync({
        nationalId: selected.nationalId,
        submissionId: selected.submissionId,
        description: editDescription,
        adminNotes: editAdminNotes,
      });
      toast.success("Feedback spec saved.");
      setSelected({
        ...selected,
        description: editDescription,
        adminNotes: editAdminNotes,
      });
    } catch (err) {
      toast.error("Failed to save feedback spec.");
      // eslint-disable-next-line no-console
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveAndSend() {
    if (!selected) return;
    setSaving(true);
    try {
      const prompt = compileFeedbackToPrompt({
        category: selected.category,
        description: editDescription || selected.description,
        impactedWorkflow: selected.impactedWorkflow ?? "",
        pageUrl: selected.pageUrl ?? "",
      });
      await copyToClipboard(prompt);
      toast.success(
        "Prompt copied to clipboard. Paste into Caffeine AI to send.",
      );
      await updateStatus.mutateAsync({
        nationalId: SUPER_ADMIN_NATIONAL_ID,
        submissionId: selected.submissionId,
        newStatus: "approved",
        adminNotes: editAdminNotes || selected.adminNotes,
        dismissReason: undefined,
      });
      toast.success("Feedback approved.");
      closeDetail();
    } catch (err) {
      toast.error("Failed to approve and send feedback.");
      // eslint-disable-next-line no-console
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDismiss() {
    if (!selected) return;
    if (!dismissReason.trim()) {
      toast.error("Please provide a dismiss reason.");
      return;
    }
    setSaving(true);
    try {
      await updateStatus.mutateAsync({
        nationalId: SUPER_ADMIN_NATIONAL_ID,
        submissionId: selected.submissionId,
        newStatus: "dismissed",
        adminNotes: editAdminNotes || selected.adminNotes,
        dismissReason,
      });
      toast.success("Feedback dismissed.");
      closeDetail();
    } catch (err) {
      toast.error("Failed to dismiss feedback.");
      // eslint-disable-next-line no-console
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("developer.hub.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Super Admin feedback queue — review, approve, and dispatch to
            Caffeine AI.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white">
              Pending: {summary.pending}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-dev-status-approved px-3 py-1 text-xs font-semibold text-white">
              Approved: {summary.approved}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-dev-status-dismissed px-3 py-1 text-xs font-semibold text-white">
              Dismissed: {summary.dismissed}
            </span>
          </div>
        </header>

        {/* Filters */}
        <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t("developer.hub.filters")} — Category
            </Label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="uiUx">UI-UX</SelectItem>
                <SelectItem value="logicBug">Logic Bug</SelectItem>
                <SelectItem value="shaClaimFailure">SHA Claim</SelectItem>
                <SelectItem value="speed">Speed</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t("developer.hub.filters")} — Status
            </Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">
                  {t("developer.hub.status.pending")}
                </SelectItem>
                <SelectItem value="approved">
                  {t("developer.hub.status.approved")}
                </SelectItem>
                <SelectItem value="dismissed">
                  {t("developer.hub.status.dismissed")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t("developer.hub.filters")} — Submitter Role
            </Label>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            Loading feedback…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-dev-pane/30 py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              No feedback found
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjust filters or wait for new submissions.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <button
                key={item.submissionId}
                type="button"
                onClick={() => openDetail(item)}
                className="bg-dev-pane group flex h-full flex-col gap-3 rounded-lg border border-border p-4 text-left shadow-sm transition hover:border-primary/60 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={categoryBadgeClass(item.category)}>
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </Badge>
                    <Badge className={statusBadgeClass(item.status)}>
                      {STATUS_LABELS[item.status] ?? item.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <p className="line-clamp-3 text-sm text-foreground">
                  {item.description || "—"}
                </p>

                <div className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/70">
                    Submitter
                  </span>
                  <span>{maskPhone(item.submitterPhone)}</span>
                  <span className="font-medium text-foreground/70">Role</span>
                  <span>{item.submitterRole || "—"}</span>
                  <span className="font-medium text-foreground/70">
                    Workflow
                  </span>
                  <span className="truncate">
                    {item.impactedWorkflow || "—"}
                  </span>
                  <span className="font-medium text-foreground/70">Page</span>
                  <span className="truncate">{item.pageUrl || "—"}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => (!open ? closeDetail() : undefined)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {t("developer.hub.title")} — Feedback Detail
            </DialogTitle>
          </DialogHeader>

          {selected && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={categoryBadgeClass(selected.category)}>
                  {CATEGORY_LABELS[selected.category] ?? selected.category}
                </Badge>
                <Badge className={statusBadgeClass(selected.status)}>
                  {STATUS_LABELS[selected.status] ?? selected.status}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {formatDate(selected.createdAt)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/70">
                  Submitter
                </span>
                <span>{maskPhone(selected.submitterPhone)}</span>
                <span className="font-medium text-foreground/70">Role</span>
                <span>{selected.submitterRole || "—"}</span>
                <span className="font-medium text-foreground/70">Workflow</span>
                <span>{selected.impactedWorkflow || "—"}</span>
                <span className="font-medium text-foreground/70">Page URL</span>
                <span className="break-all">{selected.pageUrl || "—"}</span>
              </div>

              {/* Screenshot placeholder */}
              <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-border bg-dev-pane/40 text-xs text-muted-foreground">
                Screenshot placeholder
              </div>

              <div>
                <Label
                  htmlFor="edit-description"
                  className="mb-1 block text-xs font-medium"
                >
                  Description
                </Label>
                <Textarea
                  id="edit-description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div>
                <Label
                  htmlFor="edit-admin-notes"
                  className="mb-1 block text-xs font-medium"
                >
                  Admin Notes
                </Label>
                <Textarea
                  id="edit-admin-notes"
                  value={editAdminNotes}
                  onChange={(e) => setEditAdminNotes(e.target.value)}
                  rows={3}
                />
              </div>

              {showDismissForm && (
                <div>
                  <Label
                    htmlFor="dismiss-reason"
                    className="mb-1 block text-xs font-medium"
                  >
                    Dismiss Reason
                  </Label>
                  <Input
                    id="dismiss-reason"
                    value={dismissReason}
                    onChange={(e) => setDismissReason(e.target.value)}
                    placeholder="Reason for dismissing this feedback"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleSaveSpec}
                disabled={saving}
              >
                Save Spec
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {showDismissForm ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setShowDismissForm(false)}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="bg-dev-status-dismissed text-white hover:bg-dev-status-dismissed/90"
                    onClick={handleDismiss}
                    disabled={saving}
                  >
                    {t("developer.hub.dismiss")}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setShowDismissForm(true)}
                  disabled={saving}
                >
                  {t("developer.hub.dismiss")}
                </Button>
              )}
              <Button
                className="bg-dev-status-approved text-white hover:bg-dev-status-approved/90"
                onClick={handleApproveAndSend}
                disabled={saving}
              >
                {t("developer.hub.approve")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
