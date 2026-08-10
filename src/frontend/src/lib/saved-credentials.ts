/**
 * saved-credentials.ts — REMOVED FEATURE (gutted to no-ops).
 *
 * The plaintext phone+password "remember me" feature has been removed.
 * Session persistence is now handled SOLELY by the server-issued session
 * cookie (lib/session-cookie.ts): the backend issues an opaque token on
 * signInWithPassword, the frontend stores it in a persistent secure
 * cookie, and the auth store hydrates from validateSession(token) on app
 * boot. No phone+password is ever stored in the browser.
 *
 * This module is kept as a no-op shim so any stray imports resolve
 * without crashing during the transition, but every function is a no-op
 * and the old "phelp-saved-credentials" localStorage key is cleared on
 * module load for cleanup of pre-existing entries on returning devices.
 * The canonical cleanup also runs from the boot hydration path
 * (clearLegacySavedCredentials in lib/session-cookie.ts) so the key is
 * purged even if this module is never imported.
 *
 * All four helpers are defensive against localStorage being unavailable
 * (private mode / disabled storage) — they swallow the throw and return a
 * safe default (null / false) so the auth flow never crashes.
 */

/** localStorage key holding the OLD saved phone + password blob. */
const SAVED_CREDENTIALS_KEY = "phelp-saved-credentials";

/** Shape previously persisted under SAVED_CREDENTIALS_KEY. */
export interface SavedCredentials {
  phone: string;
  password: string;
}

// One-time cleanup on module load: remove any pre-existing plaintext
// credentials left on a returning device from a prior build. Safe to run
// unconditionally — removeItem is a no-op when the key is absent.
try {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(SAVED_CREDENTIALS_KEY);
  }
} catch {
  // localStorage may be unavailable (private mode / disabled storage) —
  // nothing to clean up.
}

/**
 * No-op. The "remember me" feature has been removed; session persistence
 * is handled by the server-issued session cookie. Kept for API
 * compatibility with any stray import sites during the transition.
 */
export function saveCredentials(_phone: string, _password: string): void {
  // No-op — session persistence is now server-side via the session cookie.
}

/**
 * Always returns null. The "remember me" feature has been removed; no
 * phone+password is ever stored in the browser. Callers MUST treat null
 * as "no saved credentials" and render a fresh empty form.
 */
export function getSavedCredentials(): SavedCredentials | null {
  return null;
}

/**
 * No-op. The "remember me" feature has been removed; there is nothing to
 * clear. Kept for API compatibility with any stray import sites.
 */
export function clearSavedCredentials(): void {
  // No-op — the legacy key is cleared once on module load above.
}

/**
 * Always returns false. The "remember me" feature has been removed; no
 * saved credentials ever exist.
 */
export function hasSavedCredentials(): boolean {
  return false;
}
