import { u as useT, aZ as useListFeedback, r as reactExports, a_ as useUpdateFeedbackStatus, a$ as useEditFeedbackSpec, j as jsxRuntimeExports, v as Label, ag as Select, ah as SelectTrigger, ai as SelectValue, aj as SelectContent, ak as SelectItem, s as Badge, b0 as Dialog, b1 as DialogContent, b2 as DialogHeader, b3 as DialogTitle, x as Textarea, I as Input, b4 as DialogFooter, f as Button, i as ue } from "./index-DYgF3ZOO.js";
import { d as compileFeedbackToPrompt, a as copyToClipboard } from "./caffeine-prompt-BcQ15Cr3.js";
const SUPER_ADMIN_NATIONAL_ID = "22932481";
const CATEGORY_LABELS = {
  uiUx: "UI-UX",
  logicBug: "Logic Bug",
  shaClaimFailure: "SHA Claim",
  speed: "Speed",
  other: "Other"
};
const STATUS_LABELS = {
  pending: "Pending",
  reviewed: "Reviewed",
  approved: "Approved",
  dismissed: "Dismissed"
};
function maskPhone(phone) {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `${digits.slice(0, 3)}•••${digits.slice(-3)}`;
}
function formatDate(createdAt) {
  try {
    return new Date(Number(createdAt)).toLocaleString();
  } catch {
    return "—";
  }
}
function categoryBadgeClass(category) {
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
function statusBadgeClass(status) {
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
function ImprovementHubPage() {
  const t = useT();
  const { data: rawData = [], isLoading } = useListFeedback();
  const feedback = reactExports.useMemo(
    () => Array.isArray(rawData) ? rawData : [],
    [rawData]
  );
  const updateStatus = useUpdateFeedbackStatus();
  const editSpec = useEditFeedbackSpec();
  const [categoryFilter, setCategoryFilter] = reactExports.useState("all");
  const [statusFilter, setStatusFilter] = reactExports.useState("all");
  const [roleFilter, setRoleFilter] = reactExports.useState("all");
  const [selected, setSelected] = reactExports.useState(null);
  const [editDescription, setEditDescription] = reactExports.useState("");
  const [editAdminNotes, setEditAdminNotes] = reactExports.useState("");
  const [dismissReason, setDismissReason] = reactExports.useState("");
  const [showDismissForm, setShowDismissForm] = reactExports.useState(false);
  const [saving, setSaving] = reactExports.useState(false);
  const summary = reactExports.useMemo(() => {
    const counts = { pending: 0, approved: 0, dismissed: 0 };
    for (const item of feedback) {
      if (item.status === "pending") counts.pending += 1;
      else if (item.status === "approved") counts.approved += 1;
      else if (item.status === "dismissed") counts.dismissed += 1;
    }
    return counts;
  }, [feedback]);
  const roles = reactExports.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const item of feedback) {
      if (item.submitterRole) set.add(item.submitterRole);
    }
    return Array.from(set).sort();
  }, [feedback]);
  const filtered = reactExports.useMemo(() => {
    return feedback.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (roleFilter !== "all" && (item.submitterRole ?? "") !== roleFilter)
        return false;
      return true;
    });
  }, [feedback, categoryFilter, statusFilter, roleFilter]);
  function openDetail(item) {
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
        adminNotes: editAdminNotes
      });
      ue.success("Feedback spec saved.");
      setSelected({
        ...selected,
        description: editDescription,
        adminNotes: editAdminNotes
      });
    } catch (err) {
      ue.error("Failed to save feedback spec.");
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
        pageUrl: selected.pageUrl ?? ""
      });
      await copyToClipboard(prompt);
      ue.success(
        "Prompt copied to clipboard. Paste into Caffeine AI to send."
      );
      await updateStatus.mutateAsync({
        nationalId: SUPER_ADMIN_NATIONAL_ID,
        submissionId: selected.submissionId,
        newStatus: "approved",
        adminNotes: editAdminNotes || selected.adminNotes,
        dismissReason: void 0
      });
      ue.success("Feedback approved.");
      closeDetail();
    } catch (err) {
      ue.error("Failed to approve and send feedback.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }
  async function handleDismiss() {
    if (!selected) return;
    if (!dismissReason.trim()) {
      ue.error("Please provide a dismiss reason.");
      return;
    }
    setSaving(true);
    try {
      await updateStatus.mutateAsync({
        nationalId: SUPER_ADMIN_NATIONAL_ID,
        submissionId: selected.submissionId,
        newStatus: "dismissed",
        adminNotes: editAdminNotes || selected.adminNotes,
        dismissReason
      });
      ue.success("Feedback dismissed.");
      closeDetail();
    } catch (err) {
      ue.error("Failed to dismiss feedback.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-background", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "mb-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-2xl font-bold text-foreground sm:text-3xl", children: t("developer.hub.title") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: "Super Admin feedback queue — review, approve, and dispatch to Caffeine AI." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex flex-wrap gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white", children: [
            "Pending: ",
            summary.pending
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 rounded-full bg-dev-status-approved px-3 py-1 text-xs font-semibold text-white", children: [
            "Approved: ",
            summary.approved
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 rounded-full bg-dev-status-dismissed px-3 py-1 text-xs font-semibold text-white", children: [
            "Dismissed: ",
            summary.dismissed
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Label, { className: "mb-1 block text-xs font-medium text-muted-foreground", children: [
            t("developer.hub.filters"),
            " — Category"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { value: categoryFilter, onValueChange: setCategoryFilter, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "Category" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectContent, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "all", children: "All" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "uiUx", children: "UI-UX" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "logicBug", children: "Logic Bug" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "shaClaimFailure", children: "SHA Claim" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "speed", children: "Speed" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "other", children: "Other" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Label, { className: "mb-1 block text-xs font-medium text-muted-foreground", children: [
            t("developer.hub.filters"),
            " — Status"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { value: statusFilter, onValueChange: setStatusFilter, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "Status" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectContent, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "all", children: "All" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "pending", children: t("developer.hub.status.pending") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "approved", children: t("developer.hub.status.approved") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "dismissed", children: t("developer.hub.status.dismissed") })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Label, { className: "mb-1 block text-xs font-medium text-muted-foreground", children: [
            t("developer.hub.filters"),
            " — Submitter Role"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Select, { value: roleFilter, onValueChange: setRoleFilter, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(SelectTrigger, { className: "w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SelectValue, { placeholder: "Role" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(SelectContent, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: "all", children: "All" }),
              roles.map((role) => /* @__PURE__ */ jsxRuntimeExports.jsx(SelectItem, { value: role, children: role }, role))
            ] })
          ] })
        ] })
      ] }),
      isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center py-16 text-sm text-muted-foreground", children: "Loading feedback…" }) : filtered.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-dev-pane/30 py-16 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium text-foreground", children: "No feedback found" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs text-muted-foreground", children: "Adjust filters or wait for new submissions." })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: filtered.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => openDetail(item),
          className: "bg-dev-pane group flex h-full flex-col gap-3 rounded-lg border border-border p-4 text-left shadow-sm transition hover:border-primary/60 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: categoryBadgeClass(item.category), children: CATEGORY_LABELS[item.category] ?? item.category }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: statusBadgeClass(item.status), children: STATUS_LABELS[item.status] ?? item.status })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: formatDate(item.createdAt) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "line-clamp-3 text-sm text-foreground", children: item.description || "—" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Submitter" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: maskPhone(item.submitterPhone) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Role" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.submitterRole || "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Workflow" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: item.impactedWorkflow || "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Page" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: item.pageUrl || "—" })
            ] })
          ]
        },
        item.submissionId
      )) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Dialog,
      {
        open: !!selected,
        onOpenChange: (open) => !open ? closeDetail() : void 0,
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { className: "max-w-2xl", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(DialogHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogTitle, { children: [
            t("developer.hub.title"),
            " — Feedback Detail"
          ] }) }),
          selected && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: categoryBadgeClass(selected.category), children: CATEGORY_LABELS[selected.category] ?? selected.category }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: statusBadgeClass(selected.status), children: STATUS_LABELS[selected.status] ?? selected.status }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: formatDate(selected.createdAt) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Submitter" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: maskPhone(selected.submitterPhone) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Role" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: selected.submitterRole || "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Workflow" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: selected.impactedWorkflow || "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-foreground/70", children: "Page URL" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "break-all", children: selected.pageUrl || "—" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-32 items-center justify-center rounded-md border border-dashed border-border bg-dev-pane/40 text-xs text-muted-foreground", children: "Screenshot placeholder" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "edit-description",
                  className: "mb-1 block text-xs font-medium",
                  children: "Description"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Textarea,
                {
                  id: "edit-description",
                  value: editDescription,
                  onChange: (e) => setEditDescription(e.target.value),
                  rows: 4
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "edit-admin-notes",
                  className: "mb-1 block text-xs font-medium",
                  children: "Admin Notes"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Textarea,
                {
                  id: "edit-admin-notes",
                  value: editAdminNotes,
                  onChange: (e) => setEditAdminNotes(e.target.value),
                  rows: 3
                }
              )
            ] }),
            showDismissForm && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Label,
                {
                  htmlFor: "dismiss-reason",
                  className: "mb-1 block text-xs font-medium",
                  children: "Dismiss Reason"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Input,
                {
                  id: "dismiss-reason",
                  value: dismissReason,
                  onChange: (e) => setDismissReason(e.target.value),
                  placeholder: "Reason for dismissing this feedback"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogFooter, { className: "flex flex-col gap-2 sm:flex-row sm:justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              Button,
              {
                variant: "outline",
                onClick: handleSaveSpec,
                disabled: saving,
                children: "Save Spec"
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
              showDismissForm ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    variant: "outline",
                    onClick: () => setShowDismissForm(false),
                    disabled: saving,
                    children: "Cancel"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Button,
                  {
                    className: "bg-dev-status-dismissed text-white hover:bg-dev-status-dismissed/90",
                    onClick: handleDismiss,
                    disabled: saving,
                    children: t("developer.hub.dismiss")
                  }
                )
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  variant: "outline",
                  onClick: () => setShowDismissForm(true),
                  disabled: saving,
                  children: t("developer.hub.dismiss")
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  className: "bg-dev-status-approved text-white hover:bg-dev-status-approved/90",
                  onClick: handleApproveAndSend,
                  disabled: saving,
                  children: t("developer.hub.approve")
                }
              )
            ] })
          ] })
        ] })
      }
    )
  ] });
}
export {
  ImprovementHubPage as default
};
