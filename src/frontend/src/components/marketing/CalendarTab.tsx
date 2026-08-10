import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  useDeleteCalendarEntry,
  useListCalendarEntries,
  useUpdateCalendarEntry,
} from "@/hooks/use-marketing";
import { useT } from "@/hooks/use-t";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Inbox,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type CalendarEntry = {
  id: number;
  postId: number;
  scheduledDate: number;
  platform: string;
  status: string;
};

const PLATFORMS = [
  {
    value: "twitter",
    label: "Twitter",
    tint: "var(--mkt-calendar-twitter-tint, #e0f2fe)",
  },
  {
    value: "facebook",
    label: "Facebook",
    tint: "var(--mkt-calendar-facebook-tint, #dbeafe)",
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    tint: "var(--mkt-calendar-linkedin-tint, #e0e7ff)",
  },
] as const;

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
] as const;

const PLATFORM_TINTS: Record<string, string> = {
  twitter: "var(--mkt-calendar-twitter-tint, #e0f2fe)",
  facebook: "var(--mkt-calendar-facebook-tint, #dbeafe)",
  linkedin: "var(--mkt-calendar-linkedin-tint, #e0e7ff)",
};

const STATUS_STYLES: Record<string, string> = {
  draft: "var(--mkt-status-draft-tint, #f1f5f9)",
  scheduled: "var(--mkt-status-scheduled-tint, #fef3c7)",
  published: "var(--mkt-status-published-tint, #dcfce7)",
};

const STATUS_TEXT: Record<string, string> = {
  draft: "var(--mkt-status-draft-text, #475569)",
  scheduled: "var(--mkt-status-scheduled-text, #92400e)",
  published: "var(--mkt-status-published-text, #166534)",
};

function platformLabel(value: string): string {
  return PLATFORMS.find((p) => p.value === value)?.label ?? value;
}

function statusLabel(value: string): string {
  return STATUSES.find((s) => s.value === value)?.label ?? value;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function toLocalInputValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInputValue(value: string): number {
  return new Date(value).getTime();
}

function getInitialSearchParams(): { platform: string; status: string } {
  if (typeof window === "undefined") return { platform: "all", status: "all" };
  const params = new URLSearchParams(window.location.search);
  return {
    platform: params.get("mkt_platform") ?? "all",
    status: params.get("mkt_status") ?? "all",
  };
}

function updateSearchParams(platform: string, status: string): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (platform === "all") url.searchParams.delete("mkt_platform");
  else url.searchParams.set("mkt_platform", platform);
  if (status === "all") url.searchParams.delete("mkt_status");
  else url.searchParams.set("mkt_status", status);
  window.history.replaceState({}, "", url.toString());
}

export default function CalendarTab() {
  const t = useT();
  const { data: entries, isLoading } = useListCalendarEntries();
  const updateEntry = useUpdateCalendarEntry();
  const deleteEntry = useDeleteCalendarEntry();

  const [filters, setFilters] = useState<{ platform: string; status: string }>(
    getInitialSearchParams,
  );
  const [anchorDate, setAnchorDate] = useState<number>(() =>
    startOfDay(Date.now()),
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editPlatform, setEditPlatform] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    updateSearchParams(filters.platform, filters.status);
  }, [filters]);

  const allEntries = (entries ?? []) as CalendarEntry[];

  const filtered = useMemo(() => {
    return allEntries.filter((e) => {
      if (filters.platform !== "all" && e.platform !== filters.platform)
        return false;
      if (filters.status !== "all" && e.status !== filters.status) return false;
      return true;
    });
  }, [allEntries, filters]);

  const windowStart = startOfDay(anchorDate);
  const days = useMemo(() => {
    const arr: { date: number; items: CalendarEntry[] }[] = [];
    for (let i = 0; i < 30; i++) {
      const dayStart = windowStart + i * 24 * 60 * 60 * 1000;
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;
      const dayItems = filtered.filter(
        (e) => e.scheduledDate >= dayStart && e.scheduledDate < dayEnd,
      );
      arr.push({ date: dayStart, items: dayItems });
    }
    return arr;
  }, [windowStart, filtered]);

  const selected = useMemo(
    () => allEntries.find((e) => e.id === selectedId) ?? null,
    [allEntries, selectedId],
  );

  function openEntry(entry: CalendarEntry) {
    setSelectedId(entry.id);
    setEditMode(false);
    setEditPlatform(entry.platform);
    setEditStatus(entry.status);
    setEditDate(toLocalInputValue(entry.scheduledDate));
    setEditContent("");
  }

  function closeEntry() {
    setSelectedId(null);
    setEditMode(false);
  }

  function startEdit() {
    if (!selected) return;
    setEditMode(true);
    setEditPlatform(selected.platform);
    setEditStatus(selected.status);
    setEditDate(toLocalInputValue(selected.scheduledDate));
  }

  function cancelEdit() {
    setEditMode(false);
    if (selected) {
      setEditPlatform(selected.platform);
      setEditStatus(selected.status);
      setEditDate(toLocalInputValue(selected.scheduledDate));
    }
  }

  async function saveEdit() {
    if (!selected) return;
    await updateEntry.mutateAsync({
      id: selected.id,
      postId: selected.postId,
      platform: editPlatform,
      status: editStatus,
      scheduledDate: fromLocalInputValue(editDate),
    });
    setEditMode(false);
  }

  async function removeEntry() {
    if (!selected) return;
    await deleteEntry.mutateAsync(selected.id);
    closeEntry();
  }

  function shiftAnchor(direction: number) {
    setAnchorDate((prev) => prev + direction * 30 * 24 * 60 * 60 * 1000);
  }

  const windowLabel = `${new Date(windowStart).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })} – ${new Date(windowStart + 29 * 24 * 60 * 60 * 1000).toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  )}`;

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <Card className="p-4" data-ocid="mkt.calendar.filter_bar">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Filter className="h-4 w-4" aria-hidden />
            {t("marketing.calendar.filters") ?? "Filters"}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="mkt-calendar-platform"
              className="text-xs text-muted-foreground"
            >
              {t("marketing.calendar.platform") ?? "Platform"}
            </Label>
            <Select
              value={filters.platform}
              onValueChange={(v) => setFilters((f) => ({ ...f, platform: v }))}
            >
              <SelectTrigger
                id="mkt-calendar-platform"
                className="w-44"
                data-ocid="mkt.calendar.filter.platform"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  value="all"
                  data-ocid="mkt.calendar.filter.platform.all"
                >
                  {t("marketing.calendar.all_platforms") ?? "All platforms"}
                </SelectItem>
                {PLATFORMS.map((p) => (
                  <SelectItem
                    key={p.value}
                    value={p.value}
                    data-ocid={`mkt.calendar.filter.platform.${p.value}`}
                  >
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="mkt-calendar-status"
              className="text-xs text-muted-foreground"
            >
              {t("marketing.calendar.status") ?? "Status"}
            </Label>
            <Select
              value={filters.status}
              onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}
            >
              <SelectTrigger
                id="mkt-calendar-status"
                className="w-44"
                data-ocid="mkt.calendar.filter.status"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  value="all"
                  data-ocid="mkt.calendar.filter.status.all"
                >
                  {t("marketing.calendar.all_statuses") ?? "All statuses"}
                </SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem
                    key={s.value}
                    value={s.value}
                    data-ocid={`mkt.calendar.filter.status.${s.value}`}
                  >
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => shiftAnchor(-1)}
              aria-label={
                t("marketing.calendar.previous_window") ?? "Previous 30 days"
              }
              data-ocid="mkt.calendar.prev_window"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <output
              className="min-w-[180px] text-center text-sm font-medium text-foreground"
              data-ocid="mkt.calendar.window_label"
            >
              {windowLabel}
            </output>
            <Button
              variant="outline"
              size="icon"
              onClick={() => shiftAnchor(1)}
              aria-label={t("marketing.calendar.next_window") ?? "Next 30 days"}
              data-ocid="mkt.calendar.next_window"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        {/* Calendar grid */}
        <Card className="p-4" data-ocid="mkt.calendar.grid">
          {isLoading ? (
            <output
              className="flex h-64 items-center justify-center text-sm text-muted-foreground"
              data-ocid="mkt.calendar.loading_state"
            >
              {t("marketing.calendar.loading") ?? "Loading calendar…"}
            </output>
          ) : filtered.length === 0 ? (
            <output
              className="flex h-64 flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
              data-ocid="mkt.calendar.empty_state"
            >
              <Inbox className="h-8 w-8" aria-hidden />
              {t("marketing.calendar.empty") ??
                "No scheduled posts in this window."}
            </output>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {days.map((day, idx) => {
                const isToday = startOfDay(Date.now()) === day.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => {
                      const first = day.items[0];
                      if (first) openEntry(first);
                    }}
                    className={`flex min-h-[88px] flex-col gap-1 rounded-md border p-2 text-left transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isToday
                        ? "border-primary/60 bg-primary/5"
                        : "border-border bg-card"
                    }`}
                    data-ocid={`mkt.calendar.day.${idx + 1}`}
                    aria-label={new Date(day.date).toLocaleDateString(
                      undefined,
                      {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      },
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        {new Date(day.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="text-[10px] uppercase text-muted-foreground">
                        {new Date(day.date).toLocaleDateString(undefined, {
                          weekday: "short",
                        })}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 overflow-hidden">
                      {day.items.slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="truncate rounded px-1.5 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor:
                              PLATFORM_TINTS[item.platform] ?? "var(--muted)",
                            color: "var(--foreground)",
                          }}
                          data-ocid={`mkt.calendar.day.${idx + 1}.chip.${item.id}`}
                        >
                          {platformLabel(item.platform)}
                        </span>
                      ))}
                      {day.items.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{day.items.length - 3} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Detail / edit panel */}
        <Card className="p-4" data-ocid="mkt.calendar.detail_panel">
          {!selected ? (
            <output
              className="flex h-64 flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
              data-ocid="mkt.calendar.detail_empty"
            >
              <CalendarIcon className="h-8 w-8" aria-hidden />
              {t("marketing.calendar.select_entry") ??
                "Select a calendar entry to view details."}
            </output>
          ) : editMode ? (
            <div className="space-y-4" data-ocid="mkt.calendar.edit_form">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">
                  {t("marketing.calendar.edit_entry") ?? "Edit entry"}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={cancelEdit}
                  aria-label={t("marketing.calendar.cancel") ?? "Cancel"}
                  data-ocid="mkt.calendar.edit.cancel_button"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="mkt-edit-platform"
                  className="text-xs text-muted-foreground"
                >
                  {t("marketing.calendar.platform") ?? "Platform"}
                </Label>
                <Select value={editPlatform} onValueChange={setEditPlatform}>
                  <SelectTrigger
                    id="mkt-edit-platform"
                    data-ocid="mkt.calendar.edit.platform"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => (
                      <SelectItem
                        key={p.value}
                        value={p.value}
                        data-ocid={`mkt.calendar.edit.platform.${p.value}`}
                      >
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="mkt-edit-status"
                  className="text-xs text-muted-foreground"
                >
                  {t("marketing.calendar.status") ?? "Status"}
                </Label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger
                    id="mkt-edit-status"
                    data-ocid="mkt.calendar.edit.status"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem
                        key={s.value}
                        value={s.value}
                        data-ocid={`mkt.calendar.edit.status.${s.value}`}
                      >
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="mkt-edit-date"
                  className="text-xs text-muted-foreground"
                >
                  {t("marketing.calendar.scheduled_date") ?? "Scheduled date"}
                </Label>
                <Input
                  id="mkt-edit-date"
                  type="datetime-local"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  data-ocid="mkt.calendar.edit.date"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="mkt-edit-content"
                  className="text-xs text-muted-foreground"
                >
                  {t("marketing.calendar.post_content") ?? "Post content"}
                </Label>
                <Textarea
                  id="mkt-edit-content"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={5}
                  placeholder={
                    t("marketing.calendar.content_placeholder") ??
                    "Add post copy or notes…"
                  }
                  data-ocid="mkt.calendar.edit.content"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={saveEdit}
                  disabled={updateEntry.isPending}
                  data-ocid="mkt.calendar.edit.save_button"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {t("marketing.calendar.save") ?? "Save"}
                </Button>
                <Button
                  variant="outline"
                  onClick={cancelEdit}
                  data-ocid="mkt.calendar.edit.cancel_button"
                >
                  {t("marketing.calendar.cancel") ?? "Cancel"}
                </Button>
              </div>
              {updateEntry.isError && (
                <output
                  className="text-xs text-destructive"
                  data-ocid="mkt.calendar.edit.error_state"
                >
                  {t("marketing.calendar.save_error") ??
                    "Failed to save entry."}
                </output>
              )}
            </div>
          ) : (
            <div className="space-y-4" data-ocid="mkt.calendar.detail_view">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    {t("marketing.calendar.entry") ?? "Calendar entry"} #
                    {selected.id}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t("marketing.calendar.post_id") ?? "Post ID"}:{" "}
                    {selected.postId}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={closeEntry}
                  aria-label={t("marketing.calendar.close") ?? "Close"}
                  data-ocid="mkt.calendar.detail.close_button"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-md px-2 py-1 text-xs font-medium"
                  style={{
                    backgroundColor:
                      PLATFORM_TINTS[selected.platform] ?? "var(--muted)",
                    color: "var(--foreground)",
                  }}
                  data-ocid="mkt.calendar.detail.platform_badge"
                >
                  {platformLabel(selected.platform)}
                </span>
                <Badge
                  variant="outline"
                  className="border-0"
                  style={{
                    backgroundColor:
                      STATUS_STYLES[selected.status] ?? "var(--muted)",
                    color: STATUS_TEXT[selected.status] ?? "var(--foreground)",
                  }}
                  data-ocid="mkt.calendar.detail.status_badge"
                >
                  {statusLabel(selected.status)}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  {t("marketing.calendar.scheduled_date") ?? "Scheduled date"}
                </p>
                <p className="text-sm text-foreground">
                  {formatDate(selected.scheduledDate)}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startEdit}
                  data-ocid="mkt.calendar.detail.edit_button"
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  {t("marketing.calendar.edit") ?? "Edit"}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={removeEntry}
                  disabled={deleteEntry.isPending}
                  data-ocid="mkt.calendar.detail.delete_button"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {t("marketing.calendar.delete") ?? "Delete"}
                </Button>
              </div>
              {deleteEntry.isError && (
                <output
                  className="text-xs text-destructive"
                  data-ocid="mkt.calendar.detail.error_state"
                >
                  {t("marketing.calendar.delete_error") ??
                    "Failed to delete entry."}
                </output>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
