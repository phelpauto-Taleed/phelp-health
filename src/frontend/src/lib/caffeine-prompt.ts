// Caffeine prompt compilation utilities for the Developer Suite.
// Builds structured Caffeine AI prompts from developer notes, employee
// feedback, and free-form feature requests, plus a clipboard helper that
// degrades gracefully when the async Clipboard API is unavailable.

export interface NotePromptInput {
  title: string;
  category: string;
  affectedView: string;
  description: string;
}

export interface FeedbackPromptInput {
  category: string;
  description: string;
  impactedWorkflow: string;
  pageUrl: string;
}

/**
 * Compile a developer note into a structured Caffeine AI prompt.
 * The note describes a problem observed in a specific view of the Phelp
 * Health platform and the behavior the developer wants Caffeine to build.
 */
export function compileNoteToPrompt(note: NotePromptInput): string {
  return [
    "## Context",
    "Phelp Health is a Kenya health platform. The clinical surface uses a",
    "red-and-white Clinical Crimson theme and follows Kenya SHA / NHIF and",
    "WHO clinical guidance. The platform supports members, doctors, hospitals,",
    "ambulance dispatch, community health agents, and SHA gap-funding.",
    "",
    "## Problem",
    `Note title: ${note.title}`,
    `Category: ${note.category}`,
    `Affected view: ${note.affectedView}`,
    `Description: ${note.description}`,
    "",
    "## Requested Behavior",
    "Build the smallest complete change that resolves the problem described",
    "above without redesigning existing pages or interfering with existing",
    "logic. Preserve the Clinical Crimson theme and existing role-based",
    "behavior. Follow best build practice and keep the change isolated to the",
    "affected view unless the problem explicitly spans multiple surfaces.",
    "",
    "## Acceptance Cues",
    "- The affected view renders without regressions in existing flows.",
    "- The Clinical Crimson red-and-white theme is preserved.",
    "- No new pages, roles, or unrelated features are introduced.",
    "- The change compiles cleanly with `mops check --fix` and `pnpm fix`.",
    "- User-facing error messages, where relevant, are clear and actionable.",
  ].join("\n");
}

/**
 * Compile an employee feedback submission into a structured Caffeine AI
 * prompt. Feedback is scoped to a category, impacted workflow, and page URL
 * so Caffeine can act on the specific surface.
 */
export function compileFeedbackToPrompt(
  submission: FeedbackPromptInput,
): string {
  return [
    "## Context",
    "Phelp Health is a Kenya health platform. Employees submit feedback to",
    "improve clinical and operational workflows. The platform uses a",
    "red-and-white Clinical Crimson theme and follows Kenya SHA / NHIF and",
    "WHO clinical guidance.",
    "",
    "## Problem",
    `Feedback category: ${submission.category}`,
    `Impacted workflow: ${submission.impactedWorkflow}`,
    `Page URL: ${submission.pageUrl}`,
    `Description: ${submission.description}`,
    "",
    "## Requested Behavior",
    "Address the feedback on the impacted workflow and page without redesigning",
    "existing pages or interfering with existing logic. Preserve the Clinical",
    "Crimson theme and existing role-based behavior. Follow best build practice",
    "and keep the change scoped to the impacted workflow.",
    "",
    "## Acceptance Cues",
    "- The impacted workflow behaves as described in the feedback.",
    "- The Clinical Crimson red-and-white theme is preserved.",
    "- No new pages, roles, or unrelated features are introduced.",
    "- The change compiles cleanly with `mops check --fix` and `pnpm fix`.",
    "- User-facing error messages, where relevant, are clear and actionable.",
  ].join("\n");
}

/**
 * Compile a free-form feature request into a structured Caffeine AI prompt.
 * The free text is the core request; the surrounding structure gives
 * Caffeine the context and acceptance criteria it needs.
 */
export function compileFeatureRequestToPrompt(freeText: string): string {
  return [
    "## Context",
    "Phelp Health is a Kenya health platform. The clinical surface uses a",
    "red-and-white Clinical Crimson theme and follows Kenya SHA / NHIF and",
    "WHO clinical guidance. The platform supports members, doctors, hospitals,",
    "ambulance dispatch, community health agents, and SHA gap-funding.",
    "",
    "## Problem",
    "A developer or employee has requested a new behavior on the platform.",
    "The full request is captured verbatim below.",
    "",
    "## Requested Behavior",
    freeText.trim(),
    "",
    "Implement the request without redesigning existing pages or interfering",
    "with existing logic. Preserve the Clinical Crimson theme and existing",
    "role-based behavior. Follow best build practice and keep the change",
    "scoped to the request.",
    "",
    "## Acceptance Cues",
    "- The requested behavior is implemented and reachable from the app shell.",
    "- The Clinical Crimson red-and-white theme is preserved.",
    "- No unrelated features or roles are introduced beyond the request.",
    "- The change compiles cleanly with `mops check --fix` and `pnpm fix`.",
    "- User-facing error messages, where relevant, are clear and actionable.",
  ].join("\n");
}

/**
 * Copy text to the clipboard. Uses the async Clipboard API when available
 * and falls back to a hidden textarea + document.execCommand('copy') for
 * browsers or insecure contexts where navigator.clipboard is undefined.
 */
export async function copyToClipboard(text: string): Promise<void> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    navigator.clipboard.writeText
  ) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  // Keep the textarea off-screen and non-interactive so the fallback does
  // not visually disrupt the page or steal focus on mobile.
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.width = "1px";
  textarea.style.height = "1px";
  textarea.style.padding = "0";
  textarea.style.border = "none";
  textarea.style.outline = "none";
  textarea.style.boxShadow = "none";
  textarea.style.background = "transparent";
  textarea.style.opacity = "0";

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  try {
    const ok = document.execCommand("copy");
    if (!ok) {
      throw new Error("Clipboard copy command failed");
    }
  } finally {
    document.body.removeChild(textarea);
  }
}
