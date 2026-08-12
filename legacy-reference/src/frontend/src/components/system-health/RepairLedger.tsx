import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSystemHealthRepairHistory } from "@/hooks/use-system-health";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import type { AuditOutcome, RepairHistoryEntry } from "@/types/system-health";
import { CheckCircle2, Code2, History, Inbox, XCircle } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Detail parsing — the backend stores a free-form `detail` string.    */
/* We extract issue summary, patch description, and build version when  */
/* the detail follows the "system-health:" prefix convention.           */
/* ------------------------------------------------------------------ */

interface ParsedDetail {
  issue: string;
  patch: string;
  buildVersion: string | null;
  before: string | null;
  after: string | null;
}

const EMPTY_DETAIL: ParsedDetail = {
  issue: "",
  patch: "",
  buildVersion: null,
  before: null,
  after: null,
};

/**
 * Parse a RepairHistoryEntry.detail string into structured fields.
 *
 * Recognised detail shape (mirrors the V168 auditLog prefix convention):
 *   "system-health:<issue summary> | patch: <patch desc> | build: <ver> | before: <code> | after: <code>"
 *
 * When the shape is unrecognised the full detail is returned as the issue
 * summary so the ledger never shows a blank row.
 */
function parseDetail(detail: string | null): ParsedDetail {
  if (!detail || detail.trim().length === 0) return { ...EMPTY_DETAIL };
  const raw = detail.trim();
  const body = raw.startsWith("system-health:")
    ? raw.slice("system-health:".length).trim()
    : raw;

  const segments = body.split("|").map((s) => s.trim());
  if (segments.length === 0) return { ...EMPTY_DETAIL, issue: raw };

  const issue = segments[0] || raw;
  const find = (key: string): string | null => {
    const match = segments.find((s) => s.toLowerCase().startsWith(`${key}:`));
    if (!match) return null;
    return match.slice(key.length + 1).trim() || null;
  };

  return {
    issue,
    patch: find("patch") ?? "",
    buildVersion: find("build"),
    before: find("before"),
    after: find("after"),
  };
}

/* ------------------------------------------------------------------ */
/* Outcome badge — success=green, failure=red, denied=amber            */
/* ------------------------------------------------------------------ */

const outcomeConfig: Record<
  AuditOutcome,
  { token: string; icon: typeof CheckCircle2; label: string }
> = {
  success: {
    token: "bg-[var(--health-step-complete)] text-white",
    icon: CheckCircle2,
    label: "Success",
  },
  failure: {
    token:
      "bg-[var(--health-badge-critical-bg)] text-[var(--health-badge-critical-text)]",
    icon: XCircle,
    label: "Failure",
  },
  denied: {
    token:
      "bg-[var(--health-badge-warning-bg)] text-[var(--health-badge-warning-text)]",
    icon: History,
    label: "Denied",
  },
};

function OutcomeBadge({ outcome }: { outcome: AuditOutcome }) {
  const config = outcomeConfig[outcome];
  const Icon = config.icon;
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 border-transparent px-2 py-0.5 text-xs font-medium",
        config.token,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Timestamp formatting — locale-aware, compact                       */
/* ------------------------------------------------------------------ */

function formatTimestamp(ts: number): string {
  if (!ts || ts <= 0) return "—";
  try {
    return new Date(ts).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(ts);
  }
}

/* ------------------------------------------------------------------ */
/* Diff viewer — renders before/after code blocks side by side          */
/* ------------------------------------------------------------------ */

function DiffViewer({ entry }: { entry: RepairHistoryEntry }) {
  const parsed = parseDetail(entry.detail);
  const hasDiff = parsed.before !== null || parsed.after !== null;

  if (!hasDiff) {
    return (
      <div
        data-ocid="system-health.ledger.diff.placeholder"
        className="rounded-md border border-border bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground"
      >
        <Code2 className="mx-auto mb-2 h-6 w-6 opacity-60" aria-hidden="true" />
        <span>{parsed.patch || parsed.issue || entry.detail || "—"}</span>
      </div>
    );
  }

  return (
    <div
      data-ocid="system-health.ledger.diff.blocks"
      className="grid gap-3 sm:grid-cols-2"
    >
      <div className="min-w-0 rounded-md border border-destructive/30 bg-destructive/5">
        <div className="border-b border-destructive/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-destructive">
          Before
        </div>
        <pre className="overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground">
          <code>{parsed.before ?? ""}</code>
        </pre>
      </div>
      <div className="min-w-0 rounded-md border border-[var(--health-step-complete)]/30 bg-[var(--health-step-complete)]/5">
        <div className="border-b border-[var(--health-step-complete)]/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--health-step-complete)]">
          After
        </div>
        <pre className="overflow-x-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground">
          <code>{parsed.after ?? ""}</code>
        </pre>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RepairLedger — main component                                        */
/* ------------------------------------------------------------------ */

export function RepairLedger() {
  const t = useT();
  const { data, isLoading, isError } = useSystemHealthRepairHistory(50);
  const [diffEntry, setDiffEntry] = useState<RepairHistoryEntry | null>(null);

  const entries: RepairHistoryEntry[] = data ?? [];
  // Backend returns newest-first per the V148 auditLog contract; if it ever
  // returns oldest-first, sort defensively by descending timestamp.
  const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <Card
      data-ocid="system-health.ledger.card"
      className="border-border bg-card shadow-subtle"
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-foreground">
          <History className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("systemHealth.ledger.title")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div
            data-ocid="system-health.ledger.loading_state"
            className="flex items-center justify-center px-4 py-10 text-sm text-muted-foreground"
          >
            {t("systemHealth.loading")}
          </div>
        ) : isError ? (
          <div
            data-ocid="system-health.ledger.error_state"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive"
          >
            {t("systemHealth.ledger.empty")}
          </div>
        ) : sorted.length === 0 ? (
          <div
            data-ocid="system-health.ledger.empty_state"
            className="flex flex-col items-center justify-center px-4 py-10 text-center"
          >
            <Inbox
              className="mb-3 h-10 w-10 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              {t("systemHealth.ledger.empty")}
            </p>
          </div>
        ) : (
          <div
            data-ocid="system-health.ledger.table"
            className="overflow-x-auto"
          >
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">
                    {t("systemHealth.ledger.timestamp")}
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    {t("systemHealth.ledger.issue")}
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    {t("systemHealth.ledger.patch")}
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    {t("systemHealth.ledger.buildVersion")}
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    {t("systemHealth.ledger.outcome")}
                  </TableHead>
                  <TableHead className="text-right text-muted-foreground">
                    {t("systemHealth.ledger.viewDiff")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((entry, index) => {
                  const parsed = parseDetail(entry.detail);
                  return (
                    <TableRow
                      key={entry.id}
                      data-ocid={`system-health.ledger.row.${index + 1}`}
                      className="border-border"
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {formatTimestamp(entry.timestamp)}
                      </TableCell>
                      <TableCell className="max-w-[18rem] min-w-0">
                        <span
                          className="block truncate text-sm text-foreground"
                          title={parsed.issue}
                        >
                          {parsed.issue || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[18rem] min-w-0">
                        <span
                          className="block truncate text-sm text-foreground"
                          title={parsed.patch}
                        >
                          {parsed.patch || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {parsed.buildVersion ?? "—"}
                      </TableCell>
                      <TableCell>
                        <OutcomeBadge outcome={entry.outcome} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          data-ocid={`system-health.ledger.view_diff_button.${index + 1}`}
                          variant="outline"
                          size="sm"
                          onClick={() => setDiffEntry(entry)}
                        >
                          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("systemHealth.ledger.viewDiff")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Diff review dialog */}
      <Dialog
        open={diffEntry !== null}
        onOpenChange={(open) => !open && setDiffEntry(null)}
      >
        <DialogContent
          data-ocid="system-health.ledger.diff_dialog"
          className="max-w-3xl bg-card"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-foreground">
              <Code2 className="h-5 w-5 text-primary" aria-hidden="true" />
              {t("systemHealth.ledger.viewDiff")}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {diffEntry
                ? parseDetail(diffEntry.detail).issue || diffEntry.detail || "—"
                : ""}
            </DialogDescription>
          </DialogHeader>
          {diffEntry && <DiffViewer entry={diffEntry} />}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default RepairLedger;
