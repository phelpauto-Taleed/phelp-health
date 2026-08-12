/**
 * DeveloperDrawer — overlay drawer for drafting bug notes, flow corrections,
 * and feature enhancements while testing the Developer Suite split-screen.
 *
 * Controlled by the parent (DeveloperSuitePage) via { open, onOpenChange }.
 * Renders a note form (title, category, affected view, description) with a
 * live compiled Caffeine prompt preview, a "Push to Caffeine AI" action that
 * copies the compiled prompt to the clipboard AND persists the note, and a
 * history list of previously saved notes with re-copy and delete actions.
 *
 * Push-to-Caffeine uses clipboard copy with a confirmation toast; the user
 * stays in control of the actual send — no injection into a live Caffeine
 * session. Clinical Crimson red-and-white theme is preserved via dev-* tokens.
 */

import {
  Bug,
  ClipboardCopy,
  Plug,
  Send,
  Sparkles,
  Trash2,
  Workflow,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateDeveloperNote,
  useDeleteDeveloperNote,
  useListDeveloperNotes,
} from "@/hooks/use-developer";
import { useT } from "@/hooks/use-t";
import {
  type NotePromptInput,
  compileNoteToPrompt,
  copyToClipboard,
} from "@/lib/caffeine-prompt";
import { type DeveloperNote, NoteCategory } from "@/types/new-features";

export interface DeveloperDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The six docked-view keys available in the Developer Suite split-screen. */
const AFFECTED_VIEWS = [
  "member",
  "hospital",
  "doctor",
  "ambulance",
  "healthAgent",
  "crowdfund",
] as const;

interface CategoryOption {
  value: NoteCategory;
  labelKey:
    | "developer.drawer.category.bug"
    | "developer.drawer.category.flow"
    | "developer.drawer.category.enhancement"
    | "developer.drawer.category.integration";
  Icon: typeof Bug;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    value: NoteCategory.bug,
    labelKey: "developer.drawer.category.bug",
    Icon: Bug,
  },
  {
    value: NoteCategory.flowCorrection,
    labelKey: "developer.drawer.category.flow",
    Icon: Workflow,
  },
  {
    value: NoteCategory.enhancement,
    labelKey: "developer.drawer.category.enhancement",
    Icon: Wrench,
  },
  {
    value: NoteCategory.integration,
    labelKey: "developer.drawer.category.integration",
    Icon: Plug,
  },
];

const EMPTY_FORM = {
  title: "",
  category: NoteCategory.bug as NoteCategory,
  affectedView: "" as string,
  description: "",
};

function categoryBadgeClass(category: NoteCategory): string {
  switch (category) {
    case NoteCategory.bug:
      return "bg-destructive/10 text-destructive border-destructive/30";
    case NoteCategory.flowCorrection:
      return "bg-warning/15 text-warning border-warning/30";
    case NoteCategory.enhancement:
      return "bg-primary/10 text-primary border-primary/30";
    case NoteCategory.integration:
      return "bg-info/15 text-info border-info/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function categoryLabelKey(category: NoteCategory): CategoryOption["labelKey"] {
  switch (category) {
    case NoteCategory.bug:
      return "developer.drawer.category.bug";
    case NoteCategory.flowCorrection:
      return "developer.drawer.category.flow";
    case NoteCategory.enhancement:
      return "developer.drawer.category.enhancement";
    case NoteCategory.integration:
      return "developer.drawer.category.integration";
  }
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

function formatTimestamp(createdAt: bigint): string {
  const ms = Number(createdAt);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return new Date(ms).toLocaleString();
}

export default function DeveloperDrawer({
  open,
  onOpenChange,
}: DeveloperDrawerProps) {
  const t = useT();
  const createNote = useCreateDeveloperNote();
  const deleteNote = useDeleteDeveloperNote();
  const notesQuery = useListDeveloperNotes();

  const [form, setForm] = useState({ ...EMPTY_FORM });

  // Reset the form whenever the drawer closes so a reopen starts clean.
  useEffect(() => {
    if (!open) {
      setForm({ ...EMPTY_FORM });
    }
  }, [open]);

  const notes: DeveloperNote[] = useMemo(
    () => (notesQuery.data ?? []) as DeveloperNote[],
    [notesQuery.data],
  );

  // Live compiled Caffeine prompt preview — updates as the user types.
  const compiledPrompt = useMemo(() => {
    const input: NotePromptInput = {
      title: form.title.trim(),
      category: form.category,
      affectedView: form.affectedView.trim(),
      description: form.description.trim(),
    };
    return compileNoteToPrompt(input);
  }, [form]);

  const canPush =
    form.title.trim().length > 0 &&
    form.affectedView.trim().length > 0 &&
    form.description.trim().length > 0 &&
    !createNote.isPending;

  async function handlePushToCaffeine() {
    if (!canPush) return;
    const prompt = compiledPrompt;
    try {
      await copyToClipboard(prompt);
      await createNote.mutateAsync({
        title: form.title.trim(),
        category: form.category,
        affectedView: form.affectedView.trim(),
        description: form.description.trim(),
        compiledPrompt: prompt,
      });
      toast.success("Prompt copied to clipboard");
      setForm({ ...EMPTY_FORM });
    } catch (err) {
      toast.error("Could not save note", {
        description:
          err instanceof Error ? err.message : "Unexpected error while saving.",
      });
    }
  }

  async function handleRecopy(note: DeveloperNote) {
    try {
      await copyToClipboard(note.compiledPrompt);
      toast.success("Prompt copied to clipboard");
    } catch {
      toast.error("Could not copy prompt to clipboard");
    }
  }

  async function handleDelete(note: DeveloperNote) {
    try {
      await deleteNote.mutateAsync(note.id);
      toast.success("Note deleted");
    } catch (err) {
      toast.error("Could not delete note", {
        description:
          err instanceof Error
            ? err.message
            : "Unexpected error while deleting.",
      });
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="bg-dev-pane border-dev-pane flex w-full flex-col gap-0 p-0 sm:max-w-md md:max-w-lg"
        data-ocid="developer.drawer.sheet"
      >
        <SheetHeader className="bg-dev-pane-header border-dev-pane border-b px-5 py-4">
          <SheetTitle className="text-dev-pane-active flex items-center gap-2 text-base font-semibold">
            <Sparkles className="size-4" />
            {t("developer.drawer.title")}
          </SheetTitle>
          <SheetDescription className="text-muted-foreground text-xs">
            Draft a note, preview the compiled Caffeine prompt, and push it to
            your clipboard.
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {/* ---- Note form ---- */}
          <section
            className="flex flex-col gap-4 px-5 py-5"
            data-ocid="developer.drawer.form"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dev-note-title"
                className="text-foreground text-sm font-medium"
              >
                Title
              </label>
              <Input
                id="dev-note-title"
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({ ...f, title: e.target.value }))
                }
                placeholder="e.g. Member dashboard eligibility badge misaligned"
                data-ocid="developer.drawer.title_input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dev-note-category"
                className="text-foreground text-sm font-medium"
              >
                Category
              </label>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, category: v as NoteCategory }))
                }
              >
                <SelectTrigger
                  id="dev-note-category"
                  data-ocid="developer.drawer.category_select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      data-ocid={`developer.drawer.category.item.${opt.value}`}
                    >
                      <span className="flex items-center gap-2">
                        <opt.Icon className="size-4" />
                        {t(opt.labelKey)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dev-note-view"
                className="text-foreground text-sm font-medium"
              >
                {t("developer.drawer.affectedView")}
              </label>
              <Select
                value={form.affectedView}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, affectedView: v }))
                }
              >
                <SelectTrigger
                  id="dev-note-view"
                  data-ocid="developer.drawer.affected_view_select"
                >
                  <SelectValue
                    placeholder={t("developer.drawer.affectedView")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {AFFECTED_VIEWS.map((view) => (
                    <SelectItem
                      key={view}
                      value={view}
                      data-ocid={`developer.drawer.affected_view.item.${view}`}
                    >
                      {view}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="dev-note-description"
                className="text-foreground text-sm font-medium"
              >
                {t("developer.drawer.description")}
              </label>
              <Textarea
                id="dev-note-description"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Describe the observed behavior and what Caffeine should build or fix…"
                rows={5}
                data-ocid="developer.drawer.description_input"
              />
            </div>

            {/* ---- Live prompt preview ---- */}
            <div className="flex flex-col gap-1.5">
              <span className="text-foreground text-sm font-medium">
                Compiled prompt preview
              </span>
              <pre
                className="bg-dev-prompt border-dev-prompt text-dev-prompt-foreground font-mono max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed"
                data-ocid="developer.drawer.prompt_preview"
              >
                {compiledPrompt}
              </pre>
            </div>

            <Button
              type="button"
              onClick={handlePushToCaffeine}
              disabled={!canPush}
              className="bg-primary text-primary-foreground hover:bg-primary/90 w-full"
              data-ocid="developer.drawer.push_button"
            >
              <Send className="size-4" />
              {createNote.isPending
                ? "Saving…"
                : t("developer.drawer.pushToCaffeine")}
            </Button>
          </section>

          {/* ---- History ---- */}
          <section
            className="border-dev-pane border-t px-5 py-5"
            data-ocid="developer.drawer.history"
          >
            <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
              <ClipboardCopy className="text-dev-pane-active size-4" />
              {t("developer.drawer.history")}
            </h3>

            {notesQuery.isLoading ? (
              <p
                className="text-muted-foreground text-sm"
                data-ocid="developer.drawer.history.loading_state"
              >
                Loading saved notes…
              </p>
            ) : notesQuery.isError ? (
              <p
                className="text-destructive text-sm"
                data-ocid="developer.drawer.history.error_state"
              >
                Could not load saved notes.
              </p>
            ) : notes.length === 0 ? (
              <p
                className="text-muted-foreground text-sm"
                data-ocid="developer.drawer.history.empty_state"
              >
                No saved notes yet. Push your first prompt above.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {notes.map((note, index) => {
                  const labelKey = categoryLabelKey(note.category);
                  return (
                    <li
                      key={note.id}
                      className="bg-card border-dev-pane flex flex-col gap-2 rounded-lg border p-3"
                      data-ocid={`developer.drawer.history.item.${index + 1}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-foreground truncate text-sm font-medium">
                            {note.title}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {note.affectedView}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`shrink-0 ${categoryBadgeClass(note.category)}`}
                        >
                          {t(labelKey)}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {truncate(note.description, 140)}
                      </p>
                      {note.createdAt > 0n && (
                        <p className="text-muted-foreground/70 text-[11px]">
                          {formatTimestamp(note.createdAt)}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleRecopy(note)}
                          className="border-dev-pane text-foreground hover:bg-dev-pane-active-soft h-8"
                          data-ocid={`developer.drawer.history.recopy_button.${index + 1}`}
                        >
                          <ClipboardCopy className="size-3.5" />
                          Copy prompt
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(note)}
                          disabled={deleteNote.isPending}
                          className="text-destructive hover:bg-destructive/10 h-8"
                          aria-label="Delete note"
                          data-ocid={`developer.drawer.history.delete_button.${index + 1}`}
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
