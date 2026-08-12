import {
  useCreateFeatureDraft,
  useDeleteFeatureDraft,
  useListFeatureDrafts,
} from "@/hooks/use-developer";
import { useT } from "@/hooks/use-t";
import {
  compileFeatureRequestToPrompt,
  copyToClipboard,
} from "@/lib/caffeine-prompt";
import { Copy, FileText, Loader2, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

/**
 * AddFeaturePanel — Super Admin developer surface for compiling free-text
 * feature requests into structured Caffeine AI build prompts.
 *
 * Flow:
 *  1. Admin types a free-text feature request in the textarea.
 *  2. A live preview of the compiled prompt renders below (monospace,
 *     dev-prompt surface).
 *  3. "Copy Prompt" button compiles, copies to clipboard, shows a success
 *     toast, persists the draft via useCreateFeatureDraft, and clears the
 *     textarea. The user stays in control of the actual send to Caffeine.
 *  4. Saved drafts list with re-copy + delete actions.
 *
 * Theme: Clinical Crimson red-and-white via dev-* CSS classes.
 */
export function AddFeaturePanel() {
  const t = useT();
  const [freeText, setFreeText] = useState("");

  const compiledPreview = useMemo(
    () => (freeText.trim() ? compileFeatureRequestToPrompt(freeText) : ""),
    [freeText],
  );

  const createDraft = useCreateFeatureDraft();
  const deleteDraft = useDeleteFeatureDraft();
  const { data: drafts = [], isLoading: draftsLoading } =
    useListFeatureDrafts();

  const canSubmit = freeText.trim().length > 0 && !createDraft.isPending;

  async function handleCompileAndCopy() {
    const text = freeText.trim();
    if (!text) return;

    const compiled = compileFeatureRequestToPrompt(text);
    const title = text.slice(0, 50).trim() || "Untitled feature request";

    try {
      await copyToClipboard(compiled);
    } catch {
      toast.error("Could not copy prompt to clipboard");
      return;
    }

    try {
      await createDraft.mutateAsync({ title, compiledPrompt: compiled });
      toast.success("Prompt copied to clipboard");
      setFreeText("");
    } catch (err) {
      toast.error("Copied, but draft could not be saved", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  async function handleRecopy(compiledPrompt: string) {
    try {
      await copyToClipboard(compiledPrompt);
      toast.success("Prompt copied to clipboard");
    } catch {
      toast.error("Could not copy prompt to clipboard");
    }
  }

  async function handleDelete(draftId: string) {
    try {
      await deleteDraft.mutateAsync(draftId);
      toast.success("Draft deleted");
    } catch (err) {
      toast.error("Could not delete draft", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <section
      data-ocid="developer.add_feature.panel"
      className="bg-dev-pane text-dev-pane-foreground border border-dev-pane-border rounded-xl overflow-hidden shadow-sm"
    >
      {/* Header */}
      <header
        data-ocid="developer.add_feature.header"
        className="bg-dev-pane-header text-dev-pane-header-foreground px-5 py-4 border-b border-dev-pane-border flex items-center gap-2"
      >
        <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold tracking-tight">
          {t("developer.addFeature.title")}
        </h2>
      </header>

      <div className="p-5 space-y-5">
        {/* Free-text request */}
        <div className="space-y-2">
          <label
            htmlFor="add-feature-textarea"
            className="text-sm font-medium text-foreground"
          >
            {t("developer.addFeature.title")}
          </label>
          <textarea
            id="add-feature-textarea"
            data-ocid="developer.add_feature.textarea"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="Describe the feature you want Caffeine to build..."
            rows={6}
            className="w-full min-h-[140px] resize-y rounded-lg border border-input bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring transition-smooth"
          />
        </div>

        {/* Live compiled preview */}
        {compiledPreview ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("developer.addFeature.compile")}</span>
            </div>
            <pre
              data-ocid="developer.add_feature.preview"
              className="bg-dev-prompt border border-dev-prompt rounded-lg p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-auto shadow-dev-prompt"
            >
              {compiledPreview}
            </pre>
          </div>
        ) : null}

        {/* Compile & Copy action */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-ocid="developer.add_feature.copy_button"
            onClick={handleCompileAndCopy}
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-crimson transition-smooth hover:bg-primary/90 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {createDraft.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {t("developer.addFeature.copy")}
          </button>
          <p className="text-xs text-muted-foreground">
            Copies the compiled prompt to your clipboard. You stay in control of
            sending it to Caffeine.
          </p>
        </div>

        {/* Saved drafts */}
        <div className="space-y-3 pt-2 border-t border-dev-pane-border">
          <h3
            data-ocid="developer.add_feature.drafts.heading"
            className="text-sm font-semibold text-foreground flex items-center gap-2"
          >
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            {t("developer.addFeature.drafts")}
          </h3>

          {draftsLoading ? (
            <div
              data-ocid="developer.add_feature.drafts.loading_state"
              className="flex items-center gap-2 text-sm text-muted-foreground py-3"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Loading drafts…</span>
            </div>
          ) : drafts.length === 0 ? (
            <div
              data-ocid="developer.add_feature.drafts.empty_state"
              className="rounded-lg border border-dashed border-dev-pane-border bg-dev-workspace/40 px-4 py-6 text-center"
            >
              <p className="text-sm text-muted-foreground">
                No saved drafts yet. Compile a prompt to save your first draft.
              </p>
            </div>
          ) : (
            <ul
              data-ocid="developer.add_feature.drafts.list"
              className="space-y-2"
            >
              {drafts.map((draft, index) => (
                <li
                  key={draft.id}
                  data-ocid={`developer.add_feature.drafts.item.${index}`}
                  className="rounded-lg border border-dev-pane-border bg-background px-4 py-3 flex items-start gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      data-ocid={`developer.add_feature.drafts.title.${index}`}
                      className="text-sm font-medium text-foreground truncate"
                    >
                      {draft.title}
                    </p>
                    <p
                      data-ocid={`developer.add_feature.drafts.prompt.${index}`}
                      className="mt-1 text-xs text-muted-foreground font-mono line-clamp-2 break-words"
                    >
                      {draft.compiledPrompt}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-ocid={`developer.add_feature.drafts.recopy_button.${index}`}
                      onClick={() => handleRecopy(draft.compiledPrompt)}
                      aria-label="Copy draft prompt to clipboard"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-primary hover:bg-dev-pane-active-soft transition-smooth focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-ocid={`developer.add_feature.drafts.delete_button.${index}`}
                      onClick={() => handleDelete(draft.id)}
                      disabled={deleteDraft.isPending}
                      aria-label="Delete draft"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-smooth focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default AddFeaturePanel;
