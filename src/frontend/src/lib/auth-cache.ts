import { queryClient } from "@/main";

/**
 * Auth-keyed React Query cache keys whose data is tied to the signed-in
 * credential. These are removed (not just invalidated) on sign-out and on
 * credential switches so a prior user's profile/role/master data never
 * leaks into the next session. Removing the queries drops cached data AND
 * cancels in-flight observers so a re-sign-in re-fetches from the backend
 * against the new credential.
 *
 * Keep this list in sync with the queryKey prefixes used in
 * stores/auth-store.ts (caller-role, my-patient-profile, my-staff-registration,
 * my-doctor-record, master-recognition).
 */
const AUTH_QUERY_KEY_PREFIXES = [
  "caller-role",
  "my-patient-profile",
  "my-staff-registration",
  "my-doctor-record",
  "master-recognition",
];

/**
 * Remove every auth-keyed React Query cache entry. We use removeQueries
 * (rather than queryClient.clear()) so non-auth caches (e.g. triage
 * transcripts, facility lists) survive a sign-out — only identity-bound
 * data is purged.
 */
function removeAuthQueries(): void {
  for (const prefix of AUTH_QUERY_KEY_PREFIXES) {
    queryClient.removeQueries({ queryKey: [prefix] });
  }
}

/**
 * Remove the persisted Zustand auth store from localStorage. The persist
 * middleware (key "phelp-auth") rehydrates from this key on next load, so
 * deleting it guarantees no stale user/role/phone survives a sign-out or a
 * credential switch even if the in-memory store write is delayed.
 */
function removePersistedAuthStore(): void {
  try {
    window.localStorage.removeItem("phelp-auth");
  } catch {
    // localStorage may be unavailable (private mode / disabled storage) —
    // the in-memory Zustand clear in auth-store.ts is the fallback.
  }
}

/**
 * Clear all auth-keyed React Query caches AND the persisted "phelp-auth"
 * localStorage entry. Called by auth-store.ts signOut AFTER the Zustand
 * state is nulled so the in-memory store, the React Query profile caches,
 * and the persisted localStorage entry are all cleared together — leaving
 * no residual authenticated context for the next session.
 */
export function clearAuthCaches(): void {
  removeAuthQueries();
  removePersistedAuthStore();
}

/**
 * Clear any prior session's tokens, profile caches, and persisted auth
 * store BEFORE a new session is written. Called at the top of
 * signInWithPhone and inside the II hydration effect's
 * `storedPrincipal !== principal` branch so switching credentials does not
 * mix the previous user's profile/role/master data with the new credential's
 * hydration. Identical to clearAuthCaches today — kept as a separate export
 * so the call sites document intent (pre-sign-in purge vs. sign-out purge)
 * and so future divergence (e.g. clearing session storage variables) has a
 * single home.
 */
export function clearPriorSession(): void {
  removeAuthQueries();
  removePersistedAuthStore();
}
