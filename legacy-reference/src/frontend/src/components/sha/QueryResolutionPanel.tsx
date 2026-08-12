import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquareReply,
  Paperclip,
} from "lucide-react";
import { useState } from "react";

export interface QueryItem {
  id: string;
  field: string;
  question: string;
  raisedAt: string;
  response?: string;
  status: "open" | "resolved";
  attachments?: string[];
}

interface QueryResolutionPanelProps {
  queries: QueryItem[];
  onRespond: (
    queryId: string,
    response: string,
    attachments?: File[],
  ) => Promise<void> | void;
  className?: string;
  "data-ocid"?: string;
}

export function QueryResolutionPanel({
  queries,
  onRespond,
  className,
  "data-ocid": dataOcid,
}: QueryResolutionPanelProps) {
  const t = useT();
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<Record<string, File[]>>({});
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const openQueries = queries.filter((q) => q.status === "open");
  const resolvedQueries = queries.filter((q) => q.status === "resolved");

  const handleSubmit = async (queryId: string) => {
    const response = (responses[queryId] ?? "").trim();
    if (!response) {
      setErrors((prev) => ({ ...prev, [queryId]: t("sha.query.error_empty") }));
      return;
    }
    setErrors((prev) => ({ ...prev, [queryId]: "" }));
    setSubmitting((prev) => ({ ...prev, [queryId]: true }));
    try {
      await onRespond(queryId, response, attachments[queryId]);
      setResponses((prev) => ({ ...prev, [queryId]: "" }));
      setAttachments((prev) => ({ ...prev, [queryId]: [] }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [queryId]:
          err instanceof Error ? err.message : t("sha.query.error_submit"),
      }));
    } finally {
      setSubmitting((prev) => ({ ...prev, [queryId]: false }));
    }
  };

  return (
    <div data-ocid={dataOcid} className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center gap-2">
        <HelpCircle
          className="h-5 w-5 text-[var(--sha-preauth-query)]"
          aria-hidden="true"
        />
        <h3 className="text-base font-semibold text-foreground">
          {t("sha.query.title")}
        </h3>
        {openQueries.length > 0 && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[var(--sha-preauth-query)] px-2 py-0.5 text-xs font-semibold text-white animate-[sha-query-pulse_1.8s_ease-in-out_infinite]">
            {openQueries.length} {t("sha.query.open_count")}
          </span>
        )}
      </div>

      {queries.length === 0 && (
        <div className="rounded-md border border-dashed border-muted bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
          {t("sha.query.empty")}
        </div>
      )}

      {/* Open queries */}
      {openQueries.length > 0 && (
        <div className="flex flex-col gap-3">
          {openQueries.map((q) => (
            <div
              key={q.id}
              className="rounded-md border border-[var(--sha-preauth-query)]/40 bg-[var(--sha-preauth-query)]/5 p-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sha-preauth-query)]">
                    {q.field}
                  </span>
                  <p className="text-sm text-foreground">{q.question}</p>
                  <span className="text-[0.625rem] text-muted-foreground">
                    {t("sha.query.raised_at")}: {q.raisedAt}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <textarea
                  value={responses[q.id] ?? ""}
                  onChange={(e) =>
                    setResponses((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder={t("sha.query.response_placeholder")}
                  rows={3}
                  aria-label={t("sha.query.response_aria")}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground shadow-sm hover:bg-accent">
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("sha.query.attach")}
                    <input
                      type="file"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        setAttachments((prev) => ({ ...prev, [q.id]: files }));
                      }}
                    />
                  </label>
                  {(attachments[q.id]?.length ?? 0) > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {attachments[q.id]!.length}{" "}
                      {t("sha.query.files_attached")}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSubmit(q.id)}
                    disabled={submitting[q.id]}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[var(--sha-preauth-query-resolved)] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting[q.id] ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <MessageSquareReply
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    )}
                    {t("sha.query.submit_response")}
                  </button>
                </div>
                {errors[q.id] && (
                  <div className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {errors[q.id]}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolved queries */}
      {resolvedQueries.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("sha.query.resolved_section")}
          </h4>
          {resolvedQueries.map((q) => (
            <div
              key={q.id}
              className="rounded-md border border-[var(--sha-preauth-query-resolved)]/40 bg-[var(--sha-preauth-query-resolved)]/5 p-3"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sha-preauth-query-resolved)]"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sha-preauth-query-resolved)]">
                    {q.field}
                  </span>
                  <p className="text-sm text-foreground">{q.question}</p>
                  {q.response && (
                    <p className="mt-1 rounded bg-background/60 px-2 py-1 text-sm text-foreground">
                      <span className="font-medium">
                        {t("sha.query.response_label")}:{" "}
                      </span>
                      {q.response}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QueryResolutionPanel;
