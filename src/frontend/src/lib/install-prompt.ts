/**
 * Shared, module-level store for the browser's `beforeinstallprompt` event.
 *
 * Why this exists:
 * - `InstallPrompt.tsx` (auto-banner) and `MobileDownload.tsx` (manual trigger)
 *   both need access to the deferred install event so either can call
 *   `prompt()` on user action.
 * - Browsers dispatch `beforeinstallprompt` to ALL registered listeners, so
 *   each component could capture its own copy. Centralising the capture in
 *   one place keeps a single source of truth, avoids duplicate
 *   `preventDefault()` calls, and lets `MobileDownload` read the event
 *   without registering a competing listener.
 * - `prompt()` may only be called once per captured event; calling it twice
 *   throws. Each consumer is responsible for calling `consumePrompt()` exactly
 *   once on its own user action and ignoring the result if the event has
 *   already been consumed.
 */

/**
 * Minimal shape of the `beforeinstallprompt` event. Browsers that support PWA
 * installation dispatch this event (without cancelling it) before showing their
 * own install UI. We capture it so we can trigger install on demand.
 */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

let currentEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(e: BeforeInstallPromptEvent | null) => void>();

/**
 * Capture the `beforeinstallprompt` event at module load. Calling
 * `preventDefault()` stops the browser from showing its own install UI so we
 * can trigger it ourselves from our buttons.
 */
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    currentEvent = e as BeforeInstallPromptEvent;
    for (const l of listeners) l(currentEvent);
  });
}

/**
 * Subscribe to changes in the captured event (initial callback fires
 * synchronously with the current value). Returns an unsubscribe function.
 */
export function subscribeInstallPrompt(
  cb: (e: BeforeInstallPromptEvent | null) => void,
): () => void {
  listeners.add(cb);
  cb(currentEvent);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * Read the currently captured event without consuming it. Returns `null` if the
 * browser has not fired `beforeinstallprompt` (e.g. iOS Safari, or already
 * installed).
 */
export function getInstallPrompt(): BeforeInstallPromptEvent | null {
  return currentEvent;
}

/**
 * Call `prompt()` on the captured event and clear the store so it cannot be
 * reused. Returns the user's choice outcome, or `null` if no event was
 * captured. Safe to call from any consumer — the first caller wins and later
 * callers receive `null`.
 */
export async function consumeInstallPrompt(): Promise<{
  outcome: "accepted" | "dismissed";
  platform: string;
} | null> {
  const evt = currentEvent;
  if (!evt) return null;
  currentEvent = null;
  for (const l of listeners) l(null);
  await evt.prompt();
  return evt.userChoice;
}
