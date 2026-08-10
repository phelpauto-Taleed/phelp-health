import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListMyFeedback } from "@/hooks/use-developer";
import { useT } from "@/hooks/use-t";
import {
  FeedbackCategory,
  FeedbackStatus,
  type FeedbackSubmission,
} from "@/types/new-features";

const CATEGORY_LABEL_KEYS: Record<FeedbackCategory, string> = {
  [FeedbackCategory.uiUx]: "developer.feedback.category.uiUx",
  [FeedbackCategory.logicBug]: "developer.feedback.category.logicBug",
  [FeedbackCategory.shaClaimFailure]: "developer.feedback.category.shaClaim",
  [FeedbackCategory.speed]: "developer.feedback.category.speed",
  [FeedbackCategory.other]: "developer.feedback.category.other",
};

const CATEGORY_COLORS: Record<FeedbackCategory, string> = {
  [FeedbackCategory.uiUx]:
    "bg-dev-status-approved text-white border-transparent",
  [FeedbackCategory.logicBug]:
    "bg-dev-status-dismissed text-white border-transparent",
  [FeedbackCategory.shaClaimFailure]:
    "bg-dev-primary text-white border-transparent",
  [FeedbackCategory.speed]: "bg-dev-pane text-dev-primary border-dev-border",
  [FeedbackCategory.other]: "bg-dev-muted text-dev-text border-dev-border",
};

const STATUS_LABEL_KEYS: Record<FeedbackStatus, string> = {
  [FeedbackStatus.pending]: "developer.hub.status.pending",
  [FeedbackStatus.reviewed]: "developer.hub.status.reviewed",
  [FeedbackStatus.approved]: "developer.hub.status.approved",
  [FeedbackStatus.dismissed]: "developer.hub.status.dismissed",
};

function getStatusBadgeClass(status: FeedbackStatus): string {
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

function formatDate(createdAt: bigint): string {
  try {
    return new Date(Number(createdAt)).toLocaleString();
  } catch {
    return "—";
  }
}

function categoryKey(category: FeedbackCategory): string {
  return (
    CATEGORY_LABEL_KEYS[category] ?? CATEGORY_LABEL_KEYS[FeedbackCategory.other]
  );
}

function categoryColor(category: FeedbackCategory): string {
  return CATEGORY_COLORS[category] ?? CATEGORY_COLORS[FeedbackCategory.other];
}

function statusKey(status: FeedbackStatus): string {
  return STATUS_LABEL_KEYS[status] ?? STATUS_LABEL_KEYS[FeedbackStatus.pending];
}

export default function MyFeedbackPage() {
  const t = useT();
  const { data: feedback, isLoading, isError, refetch } = useListMyFeedback();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-dev-primary" />
        <p className="text-sm text-dev-muted">Loading...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-sm text-dev-primary">
          Failed to load your feedback.
        </p>
        <Button variant="outline" onClick={() => refetch()}>
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  const items: FeedbackSubmission[] = (feedback ?? []) as FeedbackSubmission[];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-dev-primary">
          {t("developer.feedback.myFeedback")}
        </h1>
      </header>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dev-border bg-dev-pane p-10 text-center">
          <p className="text-sm text-dev-muted">
            You have not submitted any feedback yet
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item: FeedbackSubmission, index: number) => {
            const category = item.category as FeedbackCategory;
            const status = item.status as FeedbackStatus;
            const statusBadgeClass = getStatusBadgeClass(status);

            return (
              <li
                key={item.id ?? index}
                className="rounded-lg border border-dev-border bg-dev-pane p-5 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge className={categoryColor(category)}>
                    {t(categoryKey(category) as any)}
                  </Badge>
                  <Badge variant="outline" className={statusBadgeClass}>
                    {t(statusKey(status) as any)}
                  </Badge>
                  <span className="ml-auto text-xs text-dev-muted">
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <p className="mb-3 whitespace-pre-wrap text-sm text-dev-text">
                  {item.description}
                </p>

                <div className="flex flex-col gap-2 text-xs text-dev-muted">
                  {item.impactedWorkflow && (
                    <div>
                      <span className="font-medium text-dev-text">
                        {t("developer.feedback.workflow")}:
                      </span>
                      <span className="ml-1">{item.impactedWorkflow}</span>
                    </div>
                  )}
                  {item.pageUrl && (
                    <div>
                      <span className="font-medium text-dev-text">
                        {t("developer.feedback.pageUrl")}:
                      </span>
                      <span className="ml-1 break-all">{item.pageUrl}</span>
                    </div>
                  )}
                  {status === FeedbackStatus.dismissed &&
                    item.dismissReason && (
                      <div className="mt-2 rounded border border-dev-status-dismissed/40 bg-dev-status-dismissed/10 p-2">
                        <span className="font-medium text-dev-text">
                          {t("developer.feedback.description")}:
                        </span>
                        <span className="ml-1">{item.dismissReason}</span>
                      </div>
                    )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
