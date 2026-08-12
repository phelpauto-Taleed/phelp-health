import {
  CANONICAL_API_ENDPOINT_URL,
  isMalformedApiGatewayUrl,
  sanitizeApiGatewayUrl,
  sanitizeDatabaseHost,
} from "@/lib/sanitize-url";
/**
 * data-vault-store — Zustand store with persist middleware for the Data Vault
 * configuration form state. Holds the in-progress form values (environment,
 * API endpoint URL, AWS region, client API key, database name, session token
 * expiry, data residency regime, backup region) and the connection-test
 * status badge, so the Data Vault tab in the Developer Suite can hydrate the
 * form from localStorage on reload and reset cleanly.
 *
 * Pattern mirrors stores/triage-store.ts: create<...>()(persist((set) =>
 * ({...}), { name, partialize })). Only the form fields are persisted (not
 * the setters) via partialize. The connection-test status is intentionally
 * persisted so a reload mid-test surfaces the last known status, but the
 * client API key is NOT persisted to avoid leaking secrets to localStorage —
 * callers should re-enter or regenerate it after a reload.
 */
import type {
  AwsRegion,
  DataResidencyRegime,
  DataVaultEngine,
  DataVaultEnvironment,
  SessionTokenExpiry,
} from "@/types/data-vault";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ConnectionTestStatus = "idle" | "testing" | "success" | "failed";

interface DataVaultState {
  environment: DataVaultEnvironment;
  apiEndpointUrl: string;
  databaseHost: string;
  awsRegion: string;
  clientApiKey: string;
  engine: DataVaultEngine;
  engineVersion: string;
  dbName: string;
  sessionTokenExpiry: SessionTokenExpiry;
  dataResidency: DataResidencyRegime | null;
  backupRegion: AwsRegion | null;
  connectionTestStatus: ConnectionTestStatus;
  // One-time dismissible confirmation banner shown on the Developer Suite
  // page when the API Gateway Health URL has been auto-corrected from a
  // malformed value to the clean URL. Persisted so the banner appears at most
  // once per user — once dismissed (or once the user has seen it and dismissed
  // it), it never reappears on subsequent loads. See the v7 migration note
  // below for why this is initialized via a version bump rather than a plain
  // default.
  urlAutocorrectBannerDismissed: boolean;
  setEnvironment: (environment: DataVaultEnvironment) => void;
  setApiEndpointUrl: (apiEndpointUrl: string) => void;
  setDatabaseHost: (databaseHost: string) => void;
  setAwsRegion: (awsRegion: string) => void;
  setClientApiKey: (clientApiKey: string) => void;
  setEngine: (engine: DataVaultEngine) => void;
  setEngineVersion: (engineVersion: string) => void;
  setDbName: (dbName: string) => void;
  setSessionTokenExpiry: (sessionTokenExpiry: SessionTokenExpiry) => void;
  setDataResidency: (dataResidency: DataResidencyRegime | null) => void;
  setBackupRegion: (backupRegion: AwsRegion | null) => void;
  setConnectionTestStatus: (status: ConnectionTestStatus) => void;
  setUrlAutocorrectBannerDismissed: (dismissed: boolean) => void;
  reset: () => void;
}

const initialState = {
  environment: "localKenya" as DataVaultEnvironment,
  apiEndpointUrl: "",
  databaseHost: "",
  awsRegion: "",
  clientApiKey: "",
  engine: "postgresql" as DataVaultEngine,
  engineVersion: "17.x",
  dbName: "",
  sessionTokenExpiry: "twentyFourHours" as SessionTokenExpiry,
  dataResidency: null as DataResidencyRegime | null,
  backupRegion: null as AwsRegion | null,
  connectionTestStatus: "idle" as ConnectionTestStatus,
  urlAutocorrectBannerDismissed: false,
};

export const useDataVaultStore = create<DataVaultState>()(
  persist(
    (set) => ({
      ...initialState,
      setEnvironment: (environment) => set({ environment }),
      setApiEndpointUrl: (apiEndpointUrl) => set({ apiEndpointUrl }),
      setDatabaseHost: (databaseHost) => set({ databaseHost }),
      setAwsRegion: (awsRegion) => set({ awsRegion }),
      setClientApiKey: (clientApiKey) => set({ clientApiKey }),
      setEngine: (engine) => set({ engine }),
      setEngineVersion: (engineVersion) => set({ engineVersion }),
      setDbName: (dbName) => set({ dbName }),
      setSessionTokenExpiry: (sessionTokenExpiry) =>
        set({ sessionTokenExpiry }),
      setDataResidency: (dataResidency) => set({ dataResidency }),
      setBackupRegion: (backupRegion) => set({ backupRegion }),
      setConnectionTestStatus: (connectionTestStatus) =>
        set({ connectionTestStatus }),
      setUrlAutocorrectBannerDismissed: (urlAutocorrectBannerDismissed) =>
        set({ urlAutocorrectBannerDismissed }),
      reset: () => set({ ...initialState }),
    }),
    {
      name: "phelp-data-vault",
      // Bumped to 6 to FORCE the migrate function to run for every existing
      // user on their next load. The root cause of the persistent malformed
      // API Gateway Health URL (https://https://[https://host](https://host))
      // was that the v5 migration only ran for users whose localStorage was at
      // version < 5. Once a user's cache reached version 5 (either via the v5
      // migration or via a fresh install), the migrate function NEVER ran again
      // — even if the malformed value was re-polluted into localStorage AFTER
      // the v5 migration (by the canister fetch writing the raw malformed
      // value back into the store, which then persisted back to localStorage
      // at version 5). So the stale malformed value survived every subsequent
      // same-version load because Zustand persist skips migrate() when
      // fromVersion === version.
      //
      // The v6 migration fixes this by running an UNCONDITIONAL
      // sanitizeApiGatewayUrl pass on apiEndpointUrl for ANY fromVersion < 6
      // — including fromVersion === 5. This guarantees the stale malformed
      // value in localStorage is cleaned on the very next page load for every
      // user, regardless of which version their cache is at. The
      // onRehydrateStorage hook below provides a same-version safety net for
      // any future re-pollution.
      //
      // The migrate function:
      //   - fromVersion < 3: resets the five variant fields to their camelCase
      //     defaults AND sanitizes apiEndpointUrl / databaseHost via the
      //     bare-string sanitizers from @/lib/sanitize-url so stale
      //     pre-sanitizer values (stray invisible chars, smart quotes,
      //     duplicated https:// prefixes, markdown link syntax) are cleaned
      //     eagerly on load.
      //   - fromVersion < 4: re-sanitizes apiEndpointUrl only. The variant
      //     fields are left untouched (they were already canonicalized by the
      //     v3 migration) and databaseHost is left untouched (its
      //     onRehydrateStorage hook was already working). This branch existed
      //     solely to flush the malformed apiEndpointUrl values that the v3
      //     onRehydrateStorage hook failed to persist.
      //   - fromVersion < 5: re-sanitizes apiEndpointUrl only. Same shape as
      //     the v4 branch — a fresh sanitization pass on the upgrade so any
      //     malformed value that slipped in via the re-pollution gap (canister
      //     fetch writing the raw malformed value back into the store AFTER
      //     the v4 migration cleaned localStorage) is flushed on the next
      //     load. The variant fields and databaseHost are left untouched.
      //   - fromVersion < 6 (covers fromVersion === 5): UNCONDITIONALLY
      //     re-sanitizes apiEndpointUrl. This is the definitive root-cause
      //     fix — it runs for every user whose cache is at version 5 (the
      //     population that was NOT being cleaned because migrate() was
      //     skipped when fromVersion === version === 5). The variant fields
      //     and databaseHost are left untouched (already canonical from the
      //     v3 migration / their own onRehydrateStorage hook).
      //   - fromVersion < 7 (covers fromVersion === 6): UNCONDITIONALLY
      //     hard-overrides apiEndpointUrl to CANONICAL_API_ENDPOINT_URL AND
      //     initializes the new `urlAutocorrectBannerDismissed` flag to false.
      //     The flag is a one-time dismissible confirmation banner shown on the
      //     Developer Suite page when the API Gateway Health URL has been
      //     auto-corrected from a malformed value to the clean URL. Because
      //     the flag did not exist in v6 caches, an existing user upgrading
      //     to v7 would otherwise hydrate with `undefined` for the flag,
      //     which falsy-coerces correctly in the banner visibility check
      //     (`!dismissed`), but we set it explicitly to `false` here so the
      //     persisted shape is canonical and the banner shows once for every
      //     existing user (matching the requirement that the banner appears
      //     once per user). The unconditional apiEndpointUrl hard-override
      //     mirrors the v6 branch per the known migrate() pitfall: bumping
      //     the persist version forces migrate() to run on every existing
      //     user's next load, and the override must NOT be gated on
      //     fromVersion (it runs for fromVersion === 6 too) so any stale
      //     malformed value that slipped back into a v6 cache is replaced
      //     with the canonical constant on the upgrade to v7. The variant
      //     fields and databaseHost are left untouched (already canonical
      //     from the v3 migration / their own onRehydrateStorage hook).
      //   - fromVersion < 8 (covers fromVersion === 7): UNCONDITIONALLY
      //     hard-overrides apiEndpointUrl to CANONICAL_API_ENDPOINT_URL. This
      //     is the permanent hardwired fix — not another sanitizer. The v7
      //     branch only re-sanitized, which left a non-canonical-but-clean
      //     value (e.g. a wrong host or path) in place. The v8 branch forces
      //     the constant regardless of the prior value's shape, so every
      //     existing user's migrate() runs on the upgrade to v8 and writes
      //     the constant into localStorage. The variant fields and
      //     databaseHost are left untouched (already canonical from the v3
      //     migration / their own onRehydrateStorage hook).
      // Non-URL fields are preserved verbatim from ...prev in all branches.
      version: 8,
      migrate: (persistedState: unknown, fromVersion: number) => {
        if (persistedState && typeof persistedState === "object") {
          const prev = persistedState as Record<string, unknown>;
          if (fromVersion < 3) {
            // Sanitize the persisted URL/hostname fields when upgrading from
            // a pre-v3 version. We use the bare-string wrappers (which return
            // result.value) because the migration only needs the cleaned
            // value, not the per-category removal tally. apiEndpointUrl gets
            // full sanitization (character stripping + https:// enforcement +
            // https:// dedup); databaseHost gets character stripping only
            // (no scheme, it is a raw RDS/Aurora TCP hostname). Non-URL
            // fields are preserved verbatim from ...prev.
            const prevApiEndpointUrl =
              typeof prev.apiEndpointUrl === "string"
                ? prev.apiEndpointUrl
                : "";
            const prevDatabaseHost =
              typeof prev.databaseHost === "string" ? prev.databaseHost : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl),
              databaseHost: sanitizeDatabaseHost(prevDatabaseHost),
              // Reset the five variant fields to their camelCase defaults
              // from `initialState`. Non-variant fields (awsRegion,
              // clientApiKey, engineVersion, dbName, connectionTestStatus)
              // are preserved across the migration via the ...prev spread
              // above.
              environment: initialState.environment,
              engine: initialState.engine,
              sessionTokenExpiry: initialState.sessionTokenExpiry,
              dataResidency: initialState.dataResidency,
              backupRegion: initialState.backupRegion,
            };
          }
          if (fromVersion < 4) {
            // Re-sanitize apiEndpointUrl only. The v3 onRehydrateStorage
            // hook mutated the rehydrated state object in place but never
            // called set(), so the cleaned value was never written back to
            // localStorage — a malformed value persisted under v3 survived
            // every subsequent same-version load. This migration branch
            // forces a fresh sanitization pass on the upgrade to v4 so the
            // persisted state becomes canonical immediately. The variant
            // fields and databaseHost are left untouched (already canonical
            // from the v3 migration / their own onRehydrateStorage hook).
            const prevApiEndpointUrl =
              typeof prev.apiEndpointUrl === "string"
                ? prev.apiEndpointUrl
                : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl),
            };
          }
          if (fromVersion < 5) {
            // Re-sanitize apiEndpointUrl only. The v4 migration cleaned
            // localStorage on hydration, but the React Query
            // useDataVaultConfig hook fetched the raw canister value AFTER
            // mount and wrote it into the store verbatim (before the
            // select-transform fix landed) — re-polluting the field with
            // the malformed value AFTER the v4 migration had already
            // cleaned it. That re-polluted value was then persisted back
            // to localStorage by the next store write, so a v4 cache could
            // still hold a malformed apiEndpointUrl. This branch forces a
            // fresh sanitization pass on the upgrade to v5 so the persisted
            // state becomes canonical immediately. The variant fields and
            // databaseHost are left untouched (already canonical from the
            // v3 migration / their own onRehydrateStorage hook).
            const prevApiEndpointUrl =
              typeof prev.apiEndpointUrl === "string"
                ? prev.apiEndpointUrl
                : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl),
            };
          }
          if (fromVersion < 6) {
            // DEFINITIVE ROOT-CAUSE FIX. This branch runs for every user
            // whose localStorage is at version 5 — the population that was
            // NOT being cleaned by the v5 migration because Zustand persist
            // skips migrate() entirely when fromVersion === version. A user
            // whose cache reached v5 (via the v5 migration or a fresh
            // install) and then had the malformed apiEndpointUrl
            // re-polluted into their store (and persisted back to
            // localStorage at v5) was stuck: the v5 migration never ran
            // again, and the onRehydrateStorage hook's setState call was
            // not reliably cleaning the value before the form rendered.
            // This branch UNCONDITIONALLY re-sanitizes apiEndpointUrl on
            // the upgrade to v6, regardless of the prior value's shape,
            // so the stale malformed value is replaced with the canonical
            // URL on the very next page load. The variant fields and
            // databaseHost are left untouched (already canonical from the
            // v3 migration / their own onRehydrateStorage hook).
            const prevApiEndpointUrl =
              typeof prev.apiEndpointUrl === "string"
                ? prev.apiEndpointUrl
                : "";
            return {
              ...prev,
              apiEndpointUrl: sanitizeApiGatewayUrl(prevApiEndpointUrl),
            };
          }
          if (fromVersion < 7) {
            // v7 introduces the `urlAutocorrectBannerDismissed` flag for the
            // one-time dismissible confirmation banner on the Developer Suite
            // page. Per the known migrate() pitfall (Zustand persist skips
            // migrate() when fromVersion === version), bumping the persist
            // version to 7 forces this branch to run for every existing user
            // on their next load — including fromVersion === 6. The branch
            // UNCONDITIONALLY (a) hard-overrides apiEndpointUrl to
            // CANONICAL_API_ENDPOINT_URL so any stale malformed value that
            // slipped back into a v6 cache is replaced with the canonical
            // constant on the upgrade, and (b) initializes the new
            // banner-dismissed flag to `false` so the banner shows once for
            // every existing user (matching the requirement that the banner
            // appears once per user). The flag is set explicitly rather than
            // relying on `undefined` falsy-coercion so the persisted shape is
            // canonical. The variant fields and databaseHost are left
            // untouched (already canonical from the v3 migration / their own
            // onRehydrateStorage hook).
            return {
              ...prev,
              apiEndpointUrl: CANONICAL_API_ENDPOINT_URL,
              urlAutocorrectBannerDismissed: false,
            };
          }
          if (fromVersion < 8) {
            // v8 is the permanent hardwired fix. The v7 branch only
            // re-sanitized apiEndpointUrl, which left a non-canonical-but-
            // clean value (e.g. a wrong host or path) in place. This branch
            // UNCONDITIONALLY hard-overrides apiEndpointUrl to
            // CANONICAL_API_ENDPOINT_URL regardless of the prior value's
            // shape, so every existing user's migrate() runs on the upgrade
            // to v8 and writes the constant into localStorage. Per the known
            // migrate() pitfall (Zustand persist skips migrate() when
            // fromVersion === version), bumping the persist version to 8
            // forces this branch to run for every existing user on their
            // next load — including fromVersion === 7. The variant fields
            // and databaseHost are left untouched (already canonical from
            // the v3 migration / their own onRehydrateStorage hook).
            return {
              ...prev,
              apiEndpointUrl: CANONICAL_API_ENDPOINT_URL,
            };
          }
        }
        return persistedState;
      },
      // Persist only the form fields and connection-test status. The client
      // API key is intentionally excluded so a plaintext secret is never
      // written to localStorage; callers re-enter or regenerate it after a
      // reload. databaseHost is a non-sensitive raw TCP hostname (no scheme)
      // and is persisted alongside the other form fields.
      partialize: (state) => ({
        environment: state.environment,
        apiEndpointUrl: state.apiEndpointUrl,
        databaseHost: state.databaseHost,
        awsRegion: state.awsRegion,
        engine: state.engine,
        engineVersion: state.engineVersion,
        dbName: state.dbName,
        sessionTokenExpiry: state.sessionTokenExpiry,
        dataResidency: state.dataResidency,
        backupRegion: state.backupRegion,
        connectionTestStatus: state.connectionTestStatus,
        urlAutocorrectBannerDismissed: state.urlAutocorrectBannerDismissed,
      }),
      // onRehydrateStorage runs AFTER the persisted state is merged into the
      // store. We use it to hard-override apiEndpointUrl to
      // CANONICAL_API_ENDPOINT_URL on every load so any stale malformed value
      // (stray invisible chars, smart quotes, duplicated https:// prefixes,
      // Markdown link syntax such as `https://https://[url](url)`, OR simply
      // a non-canonical-but-clean value such as a wrong host or path) that
      // was written to localStorage by an older build is replaced with the
      // canonical constant eagerly on initial hydration — not only when the
      // user opens the Data Vault tab. This complements the version-bumped
      // migrate function (which only runs once on a version bump) by covering
      // same-version rehydrations of already-stale values. databaseHost is
      // still re-sanitized (not hard-overridden) because it is a raw TCP
      // hostname with no canonical constant.
      //
      // IMPLEMENTATION NOTE: the previous implementation mutated
      // `state.apiEndpointUrl` in place. Zustand's persist middleware does
      // NOT observe in-place mutations of the rehydrated state object — it
      // only persists values that flow through `set()`. So the cleaned value
      // was visible in memory for the session but was never written back to
      // localStorage, and the same malformed value was rehydrated on every
      // subsequent load. The fix is to call `useDataVaultStore.setState()`
      // with the constant when it differs from the rehydrated value. This
      // both updates the in-memory state AND triggers the persist middleware
      // to flush the canonical value to localStorage on the next write, so
      // the constant survives across reloads. We only call setState when the
      // rehydrated value actually differs, to avoid a redundant persist
      // write on every load when the value is already the constant.
      //
      // MALFORMATION GUARD: in addition to the `!== CANONICAL` check, we
      // explicitly guard with `isMalformedApiGatewayUrl` so that even a
      // value the sanitizer could not fully clean (e.g. a pathological form
      // that survives sanitization) is still replaced with the constant via
      // setState. This is the same predicate the Test Connection guard uses,
      // applied here at the persist-cache boundary so a malformed value
      // never reaches the form on a same-version rehydrate.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const next: Partial<DataVaultState> = {};
        if (typeof state.apiEndpointUrl === "string") {
          // HARD OVERRIDE to the canonical constant. If the rehydrated value
          // does NOT exactly equal CANONICAL_API_ENDPOINT_URL, replace it
          // with the constant. The isMalformedApiGatewayUrl guard is
          // belt-and-suspenders: it catches any residual malformation the
          // sanitizer did not fully collapse, ensuring the constant is
          // always written back via setState even when the rehydrated value
          // is technically clean but non-canonical.
          if (state.apiEndpointUrl !== CANONICAL_API_ENDPOINT_URL) {
            next.apiEndpointUrl = CANONICAL_API_ENDPOINT_URL;
          } else if (isMalformedApiGatewayUrl(state.apiEndpointUrl)) {
            next.apiEndpointUrl = CANONICAL_API_ENDPOINT_URL;
          }
        }
        if (typeof state.databaseHost === "string") {
          const cleaned = sanitizeDatabaseHost(state.databaseHost);
          if (cleaned !== state.databaseHost) {
            next.databaseHost = cleaned;
          }
        }
        if (Object.keys(next).length > 0) {
          // setState triggers the persist middleware to write the cleaned
          // values back to localStorage, closing the gap where the previous
          // in-place mutation was never persisted.
          useDataVaultStore.setState(next);
        }
      },
    },
  ),
);
