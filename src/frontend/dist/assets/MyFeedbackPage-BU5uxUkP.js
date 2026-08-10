import { u as useT, bJ as useListMyFeedback, j as jsxRuntimeExports, L as LoaderCircle, f as Button, s as Badge, bK as FeedbackStatus, bL as FeedbackCategory } from "./index-DYgF3ZOO.js";
const CATEGORY_LABEL_KEYS = {
  [FeedbackCategory.uiUx]: "developer.feedback.category.uiUx",
  [FeedbackCategory.logicBug]: "developer.feedback.category.logicBug",
  [FeedbackCategory.shaClaimFailure]: "developer.feedback.category.shaClaim",
  [FeedbackCategory.speed]: "developer.feedback.category.speed",
  [FeedbackCategory.other]: "developer.feedback.category.other"
};
const CATEGORY_COLORS = {
  [FeedbackCategory.uiUx]: "bg-dev-status-approved text-white border-transparent",
  [FeedbackCategory.logicBug]: "bg-dev-status-dismissed text-white border-transparent",
  [FeedbackCategory.shaClaimFailure]: "bg-dev-primary text-white border-transparent",
  [FeedbackCategory.speed]: "bg-dev-pane text-dev-primary border-dev-border",
  [FeedbackCategory.other]: "bg-dev-muted text-dev-text border-dev-border"
};
const STATUS_LABEL_KEYS = {
  [FeedbackStatus.pending]: "developer.hub.status.pending",
  [FeedbackStatus.reviewed]: "developer.hub.status.reviewed",
  [FeedbackStatus.approved]: "developer.hub.status.approved",
  [FeedbackStatus.dismissed]: "developer.hub.status.dismissed"
};
function getStatusBadgeClass(status) {
  switch (status) {
    case FeedbackStatus.pending:
      return "bg-amber-100 text-amber-800 border-amber-300";
    case FeedbackStatus.reviewed:
      return "bg-blue-100 text-blue-800 border-blue-300";
    case FeedbackStatus.approved:
      return "bg-dev-status-approved text-white border-dev-status-approved";
    case FeedbackStatus.dismissed:
      return "bg-dev-status-dismissed text-white border-dev-status-dismissed";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300";
  }
}
function formatDate(createdAt) {
  try {
    return new Date(Number(createdAt)).toLocaleString();
  } catch {
    return "—";
  }
}
function categoryKey(category) {
  return CATEGORY_LABEL_KEYS[category] ?? CATEGORY_LABEL_KEYS[FeedbackCategory.other];
}
function categoryColor(category) {
  return CATEGORY_COLORS[category] ?? CATEGORY_COLORS[FeedbackCategory.other];
}
function statusKey(status) {
  return STATUS_LABEL_KEYS[status] ?? STATUS_LABEL_KEYS[FeedbackStatus.pending];
}
function MyFeedbackPage() {
  const t = useT();
  const { data: feedback, isLoading, isError, refetch } = useListMyFeedback();
  if (isLoading) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center gap-3 py-20", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-8 w-8 animate-spin text-dev-primary" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-dev-muted", children: "Loading..." })
    ] });
  }
  if (isError) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center gap-4 py-20", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-dev-primary", children: "Failed to load your feedback." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", onClick: () => refetch(), children: t("common.retry") })
    ] });
  }
  const items = feedback ?? [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-4xl px-4 py-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "mb-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "text-2xl font-semibold text-dev-primary", children: t("developer.feedback.myFeedback") }) }),
    items.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg border border-dev-border bg-dev-pane p-10 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-dev-muted", children: "You have not submitted any feedback yet" }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-4", children: items.map((item, index) => {
      const category = item.category;
      const status = item.status;
      const statusBadgeClass = getStatusBadgeClass(status);
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "li",
        {
          className: "rounded-lg border border-dev-border bg-dev-pane p-5 shadow-sm",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-3 flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: categoryColor(category), children: t(categoryKey(category)) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "outline", className: statusBadgeClass, children: t(statusKey(status)) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-auto text-xs text-dev-muted", children: formatDate(item.createdAt) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mb-3 whitespace-pre-wrap text-sm text-dev-text", children: item.description }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2 text-xs text-dev-muted", children: [
              item.impactedWorkflow && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-dev-text", children: [
                  t("developer.feedback.workflow"),
                  ":"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1", children: item.impactedWorkflow })
              ] }),
              item.pageUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-dev-text", children: [
                  t("developer.feedback.pageUrl"),
                  ":"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1 break-all", children: item.pageUrl })
              ] }),
              status === FeedbackStatus.dismissed && item.dismissReason && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 rounded border border-dev-status-dismissed/40 bg-dev-status-dismissed/10 p-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium text-dev-text", children: [
                  t("developer.feedback.description"),
                  ":"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-1", children: item.dismissReason })
              ] })
            ] })
          ]
        },
        item.id ?? index
      );
    }) })
  ] });
}
export {
  MyFeedbackPage as default
};
