/**
 * Session cookie utility — stores the server-issued session token in a
 * persistent secure cookie so a returning device hydrates the auth store
 * from the backend session-validation query on app boot.
 *
 * This replaces the previous plaintext "remember me" localStorage blob
 * (lib/saved-credentials.ts, key "phelp-saved-credentials"). Session
 * persistence is now handled SOLELY by this server-issued cookie — the
 * backend owns the session record (keyed by phone in stable storage) and
 * the frontend only holds the opaque token.
 *
 * Cookie attributes:
 *   - Max-Age: 90 days (matches the backend's rolling session lifetime)
 *   - SameSite=Lax (survives cross-site top-level navigations, blocks CSRF
 *     cross-origin POSTs)
 *   - Path=/ (visible to every route so the boot hydration reads it
 *     regardless of the entry URL)
 *   - Secure: emitted only when the page is served over HTTPS (the
 *     attribute is omitted on http://localhost so local dev still works)
 *
 * The cookie name is "phelp-session". The token value is the opaque
 * string returned by signInWithPassword's SignInResult.sessionToken and
 * validated by the backend's validateSession(sessionToken) query.
 *
 * All three helpers are defensive against document.cookie being
 * unavailable (SSR / restricted environments) — they swallow the throw
 * and return a safe default (null / no-op) so the auth flow never
 * crashes on environments without cookie access.
 */

/** Cookie name holding the server-issued session token. */
export const SESSION_COOKIE_NAME = "phelp-session";

/** Session cookie lifetime in seconds — 90 days, matching the backend. */
const SESSION_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

/**
 * localStorage key holding the OLD plaintext phone+password "remember me"
 * blob. Cleared on boot for cleanup of the removed feature. The module
 * lib/saved-credentials.ts is gutted to no-ops, so this is the single
 * cleanup point for any pre-existing entries left on returning devices.
 */
const LEGACY_SAVED_CREDENTIALS_KEY = "phelp-saved-credentials";

/**
 * Write the session token to a persistent secure cookie. Overwrites any
 * existing token. No-ops silently when document.cookie is unavailable.
 *
 * The Secure attribute is only emitted when the current origin is HTTPS
 * (or a secure context) so http://localhost dev sessions still persist.
 */
export function setSessionCookie(token: string): void {
  try {
    if (typeof document === "undefined" || !document) return;
    const value = encodeURIComponent(String(token ?? ""));
    const parts = [
      `${SESSION_COOKIE_NAME}=${value}`,
      `max-age=${SESSION_MAX_AGE_SECONDS}`,
      "path=/",
      "samesite=lax",
    ];
    // Emit Secure only on HTTPS origins so localhost dev sessions persist.
    if (
      typeof window !== "undefined" &&
      window.location &&
      window.location.protocol === "https:"
    ) {
      parts.push("secure");
    }
    document.cookie = parts.join("; ");
  } catch {
    // document.cookie may be unavailable (SSR / restricted) — the auth
    // flow continues without cookie persistence; the user will simply
    // not be hydrated on next load.
  }
}

/**
 * Read the session token from the cookie, or null when absent / corrupt /
 * unavailable. Walks document.cookie (which returns all cookies for the
 * current path as a single "name=value; name2=value2" string) and finds
 * the phelp-session entry.
 */
export function getSessionCookie(): string | null {
  try {
    if (typeof document === "undefined" || !document) return null;
    const cookies = document.cookie ? document.cookie.split("; ") : [];
    for (const entry of cookies) {
      const eq = entry.indexOf("=");
      if (eq < 0) continue;
      const name = entry.slice(0, eq);
      if (name !== SESSION_COOKIE_NAME) continue;
      const raw = entry.slice(eq + 1);
      if (!raw) return null;
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Remove the session cookie by overwriting it with an expired Max-Age=0
 * entry on path=/. No-op when document.cookie is unavailable. Idempotent —
 * clearing an already-absent cookie is a no-op.
 */
export function clearSessionCookie(): void {
  try {
    if (typeof document === "undefined" || !document) return;
    document.cookie = `${SESSION_COOKIE_NAME}=; max-age=0; path=/; samesite=lax`;
  } catch {
    // document.cookie may be unavailable — nothing to clear.
  }
}

/**
 * One-time boot cleanup for the removed plaintext "remember me" feature.
 * Removes any pre-existing "phelp-saved-credentials" localStorage entry
 * left on a returning device from a prior build. Safe to call on every
 * boot — it is a no-op when the key is absent or localStorage is
 * unavailable. Called once from main.tsx / the boot hydration path so the
 * legacy blob is purged before the auth store reads anything.
 */
export function clearLegacySavedCredentials(): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.removeItem(LEGACY_SAVED_CREDENTIALS_KEY);
  } catch {
    // localStorage may be unavailable (private mode / disabled storage) —
    // nothing to clean up.
  }
}
