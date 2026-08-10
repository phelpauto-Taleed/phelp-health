import { Lightbulb, Loader2, Paperclip, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useSubmitFeedback } from "@/hooks/use-developer";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import { FeedbackCategory } from "@/types/new-features";

/**
 * FeedbackTriggerButton
 *
 * A small, non-intrusive crimson-outlined button that lives in the TopNav
 * header on employee interfaces. Opens a dialog with a developer-feedback
 * submission form (category, description, impacted workflow, page URL,
 * optional screenshot filename). Submits via `useSubmitFeedback` and shows
 * a success toast. Does not alter surrounding TopNav layout.
 */
export default function FeedbackTriggerButton() {
  const t = useT();
  const submitFeedback = useSubmitFeedback();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>(
    FeedbackCategory.uiUx,
  );
  const [description, setDescription] = useState("");
  const [impactedWorkflow, setImpactedWorkflow] = useState("");
  const [pageUrl, setPageUrl] = useState(
    typeof window !== "undefined" ? window.location.href : "",
  );
  const [screenshotName, setScreenshotName] = useState<string | null>(null);

  const isSubmitting = submitFeedback.isPending;

  const categoryOptions: {
    value: FeedbackCategory;
    labelKey:
      | "developer.feedback.category.uiUx"
      | "developer.feedback.category.logicBug"
      | "developer.feedback.category.shaClaim"
      | "developer.feedback.category.speed"
      | "developer.feedback.category.other";
  }[] = [
    {
      value: FeedbackCategory.uiUx,
      labelKey: "developer.feedback.category.uiUx",
    },
    {
      value: FeedbackCategory.logicBug,
      labelKey: "developer.feedback.category.logicBug",
    },
    {
      value: FeedbackCategory.shaClaimFailure,
      labelKey: "developer.feedback.category.shaClaim",
    },
    {
      value: FeedbackCategory.speed,
      labelKey: "developer.feedback.category.speed",
    },
    {
      value: FeedbackCategory.other,
      labelKey: "developer.feedback.category.other",
    },
  ];

  function resetForm() {
    setCategory(FeedbackCategory.uiUx);
    setDescription("");
    setImpactedWorkflow("");
    setPageUrl(typeof window !== "undefined" ? window.location.href : "");
    setScreenshotName(null);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) resetForm();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;
    if (!description.trim()) {
      toast.error(t("developer.feedback.description"));
      return;
    }
    try {
      await submitFeedback.mutateAsync({
        category,
        description: description.trim(),
        impactedWorkflow: impactedWorkflow.trim(),
        pageUrl: pageUrl.trim() || window.location.href,
        screenshotId: screenshotName ?? null,
      });
      toast.success(t("developer.feedback.submit"));
      handleOpenChange(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to submit feedback";
      toast.error(message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          data-ocid="feedback.trigger_button"
          aria-label={t("developer.feedback.improve")}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5",
            "border-[oklch(var(--dev-feedback-trigger)/0.5)]",
            "bg-[oklch(var(--dev-feedback-trigger-soft))] text-[oklch(var(--dev-feedback-trigger-foreground))]",
            "text-xs font-medium font-body",
            "transition-smooth hover:border-[oklch(var(--dev-feedback-trigger))]",
            "hover:bg-[oklch(var(--dev-feedback-trigger)/0.08)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)] focus-visible:ring-offset-1",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <Lightbulb className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden whitespace-nowrap sm:inline">
            {t("developer.feedback.improve")}
          </span>
        </button>
      </DialogTrigger>

      <DialogContent
        data-ocid="feedback.dialog"
        className="sm:max-w-[520px] border-[oklch(var(--dev-feedback-trigger)/0.25)]"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-[oklch(var(--dev-feedback-trigger))]">
            <Lightbulb className="size-4" aria-hidden="true" />
            {t("developer.feedback.report")}
          </DialogTitle>
          <DialogDescription>
            {t("developer.feedback.improve")}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="grid gap-4"
          data-ocid="feedback.form"
        >
          {/* Category */}
          <div className="grid gap-1.5">
            <label
              htmlFor="feedback-category"
              className="text-sm font-medium text-foreground"
            >
              {t("developer.feedback.category")}
            </label>
            <select
              id="feedback-category"
              data-ocid="feedback.category.select"
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
              disabled={isSubmitting}
              className={cn(
                "h-9 w-full rounded-md border border-input bg-background px-3 text-sm",
                "font-body text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)]",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {categoryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(opt.labelKey)}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div className="grid gap-1.5">
            <label
              htmlFor="feedback-description"
              className="text-sm font-medium text-foreground"
            >
              {t("developer.feedback.description")}
            </label>
            <textarea
              id="feedback-description"
              data-ocid="feedback.description.textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              required
              rows={4}
              placeholder={t("developer.feedback.description")}
              className={cn(
                "w-full rounded-md border border-input bg-background p-3 text-sm",
                "font-body text-foreground placeholder:text-muted-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)]",
                "disabled:cursor-not-allowed disabled:opacity-60 resize-y min-h-[96px]",
              )}
            />
          </div>

          {/* Impacted workflow */}
          <div className="grid gap-1.5">
            <label
              htmlFor="feedback-workflow"
              className="text-sm font-medium text-foreground"
            >
              {t("developer.feedback.workflow")}
            </label>
            <input
              id="feedback-workflow"
              type="text"
              data-ocid="feedback.workflow.input"
              value={impactedWorkflow}
              onChange={(e) => setImpactedWorkflow(e.target.value)}
              disabled={isSubmitting}
              placeholder={t("developer.feedback.workflow")}
              className={cn(
                "h-9 w-full rounded-md border border-input bg-background px-3 text-sm",
                "font-body text-foreground placeholder:text-muted-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)]",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            />
          </div>

          {/* Page URL */}
          <div className="grid gap-1.5">
            <label
              htmlFor="feedback-page-url"
              className="text-sm font-medium text-foreground"
            >
              {t("developer.feedback.pageUrl")}
            </label>
            <input
              id="feedback-page-url"
              type="url"
              data-ocid="feedback.page_url.input"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              disabled={isSubmitting}
              className={cn(
                "h-9 w-full rounded-md border border-input bg-background px-3 text-sm",
                "font-mono text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)]",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            />
          </div>

          {/* Screenshot attachment */}
          <div className="grid gap-1.5">
            <label
              htmlFor="feedback-screenshot"
              className="text-sm font-medium text-foreground"
            >
              {t("developer.feedback.screenshot")}
            </label>
            <div className="flex items-center gap-2">
              <label
                htmlFor="feedback-screenshot"
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm",
                  "border-[oklch(var(--dev-feedback-trigger)/0.4)] bg-[oklch(var(--dev-feedback-trigger-soft))]",
                  "text-[oklch(var(--dev-feedback-trigger-foreground))] font-body font-medium",
                  "transition-smooth hover:border-[oklch(var(--dev-feedback-trigger))]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.4)]",
                  "disabled:cursor-not-allowed disabled:opacity-60",
                )}
              >
                <Paperclip className="size-3.5" aria-hidden="true" />
                <span>{t("developer.feedback.screenshot")}</span>
              </label>
              <input
                id="feedback-screenshot"
                type="file"
                accept="image/*"
                data-ocid="feedback.screenshot.input"
                disabled={isSubmitting}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setScreenshotName(file ? file.name : null);
                }}
                className="sr-only"
              />
              {screenshotName && (
                <span
                  className="inline-flex min-w-0 items-center gap-1 rounded-md border border-input bg-muted px-2 py-1 text-xs text-foreground"
                  data-ocid="feedback.screenshot.filename"
                >
                  <span className="truncate">{screenshotName}</span>
                  <button
                    type="button"
                    onClick={() => setScreenshotName(null)}
                    aria-label="Remove screenshot"
                    className="shrink-0 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              data-ocid="feedback.cancel_button"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              className={cn(
                "inline-flex h-9 items-center rounded-md border border-input bg-background px-4 text-sm font-medium",
                "font-body text-foreground transition-smooth hover:bg-muted",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              Cancel
            </button>
            <button
              type="submit"
              data-ocid="feedback.submit_button"
              disabled={isSubmitting}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-semibold",
                "bg-[oklch(var(--dev-feedback-trigger))] text-[oklch(var(--dev-feedback-trigger-foreground))]",
                "font-body shadow-crimson transition-smooth",
                "hover:bg-[oklch(var(--dev-feedback-trigger)/0.9)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--dev-feedback-trigger)/0.5)] focus-visible:ring-offset-1",
                "disabled:cursor-not-allowed disabled:opacity-70",
              )}
            >
              {isSubmitting && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {t("developer.feedback.submit")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
