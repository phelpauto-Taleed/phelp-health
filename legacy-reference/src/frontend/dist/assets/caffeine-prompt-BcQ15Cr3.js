function compileNoteToPrompt(note) {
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
    "- User-facing error messages, where relevant, are clear and actionable."
  ].join("\n");
}
function compileFeedbackToPrompt(submission) {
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
    "- User-facing error messages, where relevant, are clear and actionable."
  ].join("\n");
}
function compileFeatureRequestToPrompt(freeText) {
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
    "- User-facing error messages, where relevant, are clear and actionable."
  ].join("\n");
}
async function copyToClipboard(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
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
export {
  copyToClipboard as a,
  compileNoteToPrompt as b,
  compileFeatureRequestToPrompt as c,
  compileFeedbackToPrompt as d
};
