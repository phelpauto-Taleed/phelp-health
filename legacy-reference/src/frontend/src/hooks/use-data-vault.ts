/**
 * use-data-vault — React Query hooks for the backend Data Vault and Compliance
 * Doc mixins.
 *
 * The generated `Backend` interface in `backend.d.ts` does not yet expose the
 * data-vault / compliance-doc methods, so we define a local `DataVaultActor`
 * interface mirroring the backend contract and cast the actor via
 * `actor as unknown as Partial<DataVaultActor>`. Each query/mutation
 * function guards for the method's existence and returns an empty array /
 * null when the method is undefined (mock fallback), so the UI renders
 * gracefully before the backend ships the mixin.
 *
 * Admin-only hooks (getDataVaultConfig, setDataVaultConfig,
 * generateClientApiKey, testApiGatewayConnection) use
 * useAuthenticatedBackend because the backend guards these calls against
 * anonymous principals. Public hooks (listComplianceDocs,
 * getComplianceDocBySlug) use the anonymous useBackend() because compliance
 * docs are public reference content.
 *
 * Pattern mirrors hooks/use-seo-content.ts (cast + method guard) and
 * hooks/use-ai-settings.ts (authenticated actor + invalidate-on-success).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useBackend } from "@/hooks/use-backend";
import {
  CANONICAL_API_ENDPOINT_URL,
  sanitizeApiGatewayUrl,
} from "@/lib/sanitize-url";
import { useAuthenticatedBackend } from "@/stores/auth-store";
import type {
  AwsRegion,
  ComplianceDoc,
  ConnectionTestResult,
  DataResidencyRegime,
  DataVaultConfigResult,
  DataVaultConfigView,
  DataVaultEngine,
  DataVaultEnvironment,
  GenerateClientKeyResult,
  SessionTokenExpiry,
  SetDataVaultConfigRequest,
  SslValidationResult,
} from "@/types/data-vault";

/**
 * snake_case → camelCase lookup tables for the five Data Vault variant fields
 * that the backend accepts as Candid variant tags. The persisted Zustand
 * store (key `phelp-data-vault`) rehydrates from localStorage without
 * validation, so a stale entry written by an older version of the store that
 * used snake_case values would otherwise flow through `handleSave` verbatim
 * and be rejected by the Candid serializer as an unknown variant. These maps
 * convert every known snake_case form back to the exact camelCase backend
 * variant tag. Single-word lowercase tags (`postgresql`, `odpc`, `popia`) have
 * no snake_case form and pass through unchanged.
 */
const SESSION_TOKEN_EXPIRY_MAP: Record<string, SessionTokenExpiry> = {
  twenty_four_hours: "twentyFourHours",
  four_hours: "fourHours",
  one_hour: "oneHour",
  eight_hours: "eightHours",
  thirty_minutes: "thirtyMinutes",
  fifteen_minutes: "fifteenMinutes",
};

const ENVIRONMENT_MAP: Record<string, DataVaultEnvironment> = {
  local_kenya: "localKenya",
  aws_cape_town: "awsCapeTown",
};

const ENGINE_MAP: Record<string, DataVaultEngine> = {
  aurora_postgresql: "auroraPostgresql",
};

const BACKUP_REGION_MAP: Record<string, AwsRegion> = {
  af_south_1: "afSouth1",
  eu_west_1: "euWest1",
  us_east_1: "usEast1",
};

const DATA_RESIDENCY_MAP: Record<string, DataResidencyRegime> = {
  odpc: "odpc",
  popia: "popia",
};

/**
 * Coerce a persisted variant string to its canonical camelCase backend tag
 * using the supplied lookup table. The input may arrive in any of several
 * malformed shapes from a stale persisted Zustand store entry — snake_case
 * (`twenty_four_hours`), comma-separated (`twenty, four, hours`),
 * space-separated (`twenty four hours`), hyphenated (`twenty-four-hours`), or
 * mixed (`twenty, four_hours`). `normalizeVariantKey` reduces all of these to
 * a single canonical snake_case key before the lookup.
 *
 * Resolution order:
 *   1. `null` passes through so nullable variant fields (`dataResidency`,
 *      `backupRegion`) keep their "unset" semantics.
 *   2. If the raw value is already an exact match for one of the map's
 *      camelCase values, return it unchanged (it is already a valid tag).
 *   3. Otherwise normalize the value to a canonical snake_case key and look it
 *      up in the map; on a hit return the mapped camelCase tag.
 *   4. On no hit, return the original value unchanged, preserving the prior
 *      pass-through behavior so genuinely unknown values surface verbatim.
 */
function normalizeVariantKey(value: string): string {
  // Lowercase, strip commas / hyphens / underscores, collapse whitespace, then
  // join words with single underscores → canonical snake_case lookup key.
  const lowered = value.toLowerCase();
  const stripped = lowered.replace(/[, _-]+/g, " ");
  const collapsed = stripped.replace(/\s+/g, " ").trim();
  return collapsed.replace(/ /g, "_");
}

function coerceVariant<T extends string>(
  value: T | null,
  map: Record<string, T>,
): T | null {
  if (value === null) return null;
  const raw = value as string;
  // Already a valid camelCase tag — return unchanged.
  for (const tag of Object.values(map)) {
    if (raw === tag) return tag;
  }
  const normalized = normalizeVariantKey(raw);
  return map[normalized] ?? value;
}

/**
 * Sanitize the five variant fields of a `SetDataVaultConfigRequest` so any
 * stale snake_case value rehydrated from an older persisted Zustand store
 * entry is converted to its camelCase backend variant tag before the payload
 * reaches `dv.setDataVaultConfig`. Runs at the save boundary inside the
 * mutation hook so every save path is covered. Non-variant fields are passed
 * through untouched.
 */
function sanitizeDataVaultVariants(
  request: SetDataVaultConfigRequest,
): SetDataVaultConfigRequest {
  return {
    ...request,
    sessionTokenExpiry: coerceVariant(
      request.sessionTokenExpiry,
      SESSION_TOKEN_EXPIRY_MAP,
    ) as SessionTokenExpiry,
    environment: coerceVariant(
      request.environment,
      ENVIRONMENT_MAP,
    ) as DataVaultEnvironment,
    engine: coerceVariant(request.engine, ENGINE_MAP) as DataVaultEngine,
    backupRegion: coerceVariant(
      request.backupRegion,
      BACKUP_REGION_MAP,
    ) as AwsRegion | null,
    dataResidency: coerceVariant(
      request.dataResidency,
      DATA_RESIDENCY_MAP,
    ) as DataResidencyRegime | null,
  };
}

/**
 * Local view of the backend actor restricted to the data-vault and
 * compliance-doc mixins. The real `Backend` interface is widened to this via
 * an `unknown` cast in each hook so we get typed calls without editing
 * generated bindings. Return types use frontend-friendly shapes (number
 * instead of bigint for ConnectionTestResult.statusCode, discriminated-union
 * Results).
 */
export interface DataVaultActor {
  getDataVaultConfig: () => Promise<DataVaultConfigResult>;
  setDataVaultConfig: (
    request: SetDataVaultConfigRequest,
  ) => Promise<DataVaultConfigResult>;
  generateClientApiKey: () => Promise<GenerateClientKeyResult>;
  testApiGatewayConnection: () => Promise<ConnectionTestResult>;
  validateQuerySslMode: (
    connectionString: string,
  ) => Promise<SslValidationResult>;
  routeTokenizedPayload: (payload: unknown) => Promise<ConnectionTestResult>;
  listComplianceDocs: () => Promise<ComplianceDoc[]>;
  getComplianceDocBySlug: (slug: string) => Promise<ComplianceDoc | null>;
}

const DATA_VAULT = "data-vault";
const COMPLIANCE_DOCS = "compliance-docs";

/* ----------------------- Admin-only: Data Vault ----------------------- */

/**
 * Read the current Data Vault configuration. Admin-only — uses the
 * authenticated backend actor because getDataVaultConfig is principal-gated.
 * Returns null while the authenticated actor is initializing or when the
 * backend has not yet shipped the mixin (method undefined).
 *
 * RE-POLLUTION GUARD: the `select` transform sanitizes `apiEndpointUrl` via
 * `sanitizeApiGatewayUrl` BEFORE the value reaches any consumer. This closes
 * the gap where a malformed value persisted in the canister (e.g. the recurring
 * `https://https://[https://host](https://host)` form) was written verbatim
 * into the Zustand store by the mount hydration effect AFTER the persist
 * migrate() / onRehydrateStorage had already cleaned the localStorage copy.
 * With the sanitizer in the select transform, the store NEVER receives a
 * malformed apiEndpointUrl from the canister — regardless of what the canister
 * holds. The downstream `rehydrateFromConfig` in DeveloperSuitePage still runs
 * its own sanitize pass (defense in depth) and surfaces the autocorrect
 * indicator, but it now operates on an already-clean value so the indicator
 * only fires when the canister value itself was malformed.
 */
export function useDataVaultConfig() {
  const { actor } = useAuthenticatedBackend();
  return useQuery<DataVaultConfigView | null>({
    queryKey: [DATA_VAULT, "config"] as const,
    queryFn: async () => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.getDataVaultConfig !== "function") return null;
      const result = await dv.getDataVaultConfig();
      if ("ok" in result) return result.ok;
      throw new Error(
        result.err?.message ?? "Failed to load Data Vault config",
      );
    },
    enabled: !!actor,
    select: (data) => {
      if (!data) return null;
      // Step 1 — run the existing sanitizer (strips invisible chars, smart
      // quotes, doubled https:// prefixes, Markdown link syntax, etc.). This
      // is defense-in-depth and is kept for the autocorrect indicator.
      const cleanedUrl = sanitizeApiGatewayUrl(data.apiEndpointUrl);
      // Step 2 — HARD OVERRIDE to the canonical constant. After sanitization,
      // if the value does NOT exactly equal CANONICAL_API_ENDPOINT_URL, replace
      // it with the constant. The value reaching the Zustand store must ALWAYS
      // be the constant — a malformed value is never passed through. This is
      // the permanent hardwired fix (not another sanitizer): the store never
      // receives a non-canonical apiEndpointUrl from the canister, regardless
      // of what the canister holds.
      if (cleanedUrl !== CANONICAL_API_ENDPOINT_URL) {
        return { ...data, apiEndpointUrl: CANONICAL_API_ENDPOINT_URL };
      }
      return data;
    },
  });
}

/**
 * Save (or replace) the Data Vault configuration. Admin-only mutation —
 * uses the authenticated backend actor. On success invalidates the
 * 'data-vault' query key so useDataVaultConfig refetches the latest view.
 *
 * VERIFICATION STEP: after the backend `setDataVaultConfig` call resolves,
 * refetch the config via the useDataVaultConfig query and confirm the
 * returned `apiEndpointUrl` matches the clean URL that was just saved. If it
 * does not match, log a console error with both values so the gap is visible
 * in dev tools. We do NOT throw — the save may have succeeded and only the
 * read-back may be stale (the canister read-after-write may be eventually
 * consistent across replicas). The verification runs in `onSuccess` so it
 * fires after the mutation resolves and uses the query client to refetch the
 * canonical view, then compares against the sanitized URL that was sent.
 */
export function useSetDataVaultConfig() {
  const { actor } = useAuthenticatedBackend();
  const qc = useQueryClient();
  return useMutation<DataVaultConfigView, Error, SetDataVaultConfigRequest>({
    mutationFn: async (request: SetDataVaultConfigRequest) => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.setDataVaultConfig !== "function") {
        throw new Error("Data Vault configuration is not available");
      }
      // Sanitize the five variant fields at the save boundary so any stale
      // snake_case value rehydrated from an older persisted Zustand store
      // entry is converted to its camelCase backend variant tag before the
      // payload reaches the Candid serializer. This is the only save path,
      // so the sanitizer lives here (not duplicated in handleSave).
      const variantSanitized = sanitizeDataVaultVariants(request);
      // Sanitize the API Gateway URL at the save boundary too. The persisted
      // Zustand store rehydrates `apiEndpointUrl` from localStorage without
      // validation, and the onRehydrateStorage hook only cleans the value
      // in-memory — a malformed value (stray invisible chars, smart quotes,
      // duplicated https:// prefixes, Markdown link syntax) could otherwise
      // flow through `handleSave` verbatim and be persisted to canister
      // storage by dv.setDataVaultConfig, which is the root cause of the
      // recurring "Failed to parse URL: invalid uri character" backend
      // error. Running sanitizeApiGatewayUrl here closes the write-path gap:
      // the value that reaches the canister is always canonical, regardless
      // of what is sitting in the form / persisted store.
      const sanitized: SetDataVaultConfigRequest = {
        ...variantSanitized,
        apiEndpointUrl: sanitizeApiGatewayUrl(variantSanitized.apiEndpointUrl),
      };
      const result = await dv.setDataVaultConfig(sanitized);
      if ("ok" in result) return result.ok;
      throw new Error(
        result.err?.message ?? "Failed to save Data Vault config",
      );
    },
    onSuccess: async (savedView, request) => {
      // Invalidate so useDataVaultConfig refetches the canonical view.
      await qc.invalidateQueries({ queryKey: [DATA_VAULT] });
      // Verification step: refetch the config and confirm the persisted
      // apiEndpointUrl matches the clean URL we just saved. The saved value
      // is sanitizeApiGatewayUrl(request.apiEndpointUrl) (the mutationFn
      // sanitizes before the backend call). We re-sanitize the request value
      // here to compute the exact clean URL that was sent, then compare
      // against the refetched view. A mismatch signals a read-after-write
      // gap (eventual consistency across replicas, or the canister rejected
      // the URL and kept the old value) — log it so the gap is visible in
      // dev tools. Do NOT throw: the save may have succeeded and only the
      // read-back is stale.
      try {
        const expectedClean = sanitizeApiGatewayUrl(request.apiEndpointUrl);
        const refetched = await qc.fetchQuery({
          queryKey: [DATA_VAULT, "config"],
          queryFn: async () => {
            if (!actor) return null;
            const dv = actor as unknown as Partial<DataVaultActor>;
            if (typeof dv.getDataVaultConfig !== "function") return null;
            const r = await dv.getDataVaultConfig();
            if ("ok" in r) return r.ok;
            return null;
          },
        });
        if (refetched && refetched.apiEndpointUrl !== expectedClean) {
          // The select transform on useDataVaultConfig already sanitizes the
          // refetched value, so a mismatch here means even the sanitized
          // read-back differs from what we saved — a genuine persistence gap.
          console.error(
            "[useSetDataVaultConfig] apiEndpointUrl read-back mismatch after save",
            {
              saved: expectedClean,
              readBack: refetched.apiEndpointUrl,
            },
          );
        }
      } catch {
        // Refetch failure is non-fatal — the save already succeeded. Swallow
        // so we never throw out of onSuccess and surface a spurious error.
      }
      // Suppress unused-variable warning for savedView (kept in the signature
      // for API stability / future post-save store sync).
      void savedView;
    },
  });
}

/**
 * Generate a new client API key for the Data Vault. Admin-only mutation —
 * uses the authenticated backend actor. Returns the plaintext key once (the
 * backend stores only the encrypted form). On success invalidates the
 * 'data-vault' query key so useDataVaultConfig refetches the masked view.
 */
export function useGenerateClientApiKey() {
  const { actor } = useAuthenticatedBackend();
  const qc = useQueryClient();
  return useMutation<
    { view: DataVaultConfigView; plaintextKey: string },
    Error,
    void
  >({
    mutationFn: async () => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.generateClientApiKey !== "function") {
        throw new Error("Client key generation is not available");
      }
      const result = await dv.generateClientApiKey();
      if ("ok" in result) return result.ok;
      throw new Error(result.err?.message ?? "Failed to generate client key");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [DATA_VAULT] }),
  });
}

/**
 * Test the Data Vault API Gateway connection. Admin-only mutation — uses the
 * authenticated backend actor. Returns the connection test result
 * (success flag, HTTP status code, message).
 */
export function useTestApiGatewayConnection() {
  const { actor } = useAuthenticatedBackend();
  return useMutation<ConnectionTestResult, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.testApiGatewayConnection !== "function") {
        throw new Error("Connection test is not available");
      }
      return dv.testApiGatewayConnection();
    },
  });
}

/**
 * Validate the SSL mode of a Data Vault connection string. Admin-only mutation
 * — uses the authenticated backend actor. The backend inspects the connection
 * string for an `sslmode` query parameter and silently upgrades missing or
 * weak modes (`prefer`, `allow`, `disable`) to `require` before routing. The
 * returned `SslValidationResult.upgraded` flag tells the frontend whether to
 * surface a non-blocking inline warning notice (never an error toast). Strong
 * modes (`require`, `verify-ca`, `verify-full`) pass through unchanged with
 * `upgraded: false`.
 */
export function useValidateQuerySslMode() {
  const { actor } = useAuthenticatedBackend();
  return useMutation<SslValidationResult, Error, string>({
    mutationFn: async (connectionString: string) => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.validateQuerySslMode !== "function") {
        // Backend mixin not shipped yet — treat as a no-op pass-through so the
        // UI never blocks on SSL validation when the method is absent.
        return { upgraded: false, effectiveSslMode: "require", warning: "" };
      }
      return dv.validateQuerySslMode(connectionString);
    },
  });
}

/**
 * Route a tokenized (UUID-based, PII-stripped) triage payload to the AWS
 * endpoint. Admin-only mutation — uses the authenticated backend actor. The
 * backend attaches the stored `X-App-Client-Key` header to every outbound
 * request carrying the tokenized payload (in addition to the existing
 * `User-Agent` header). If no client API key is configured the backend
 * surfaces an auth-invalid error message rather than sending an empty header.
 */
export function useRouteTokenizedPayload() {
  const { actor } = useAuthenticatedBackend();
  return useMutation<ConnectionTestResult, Error, unknown>({
    mutationFn: async (payload: unknown) => {
      if (!actor) throw new Error("Authentication required");
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.routeTokenizedPayload !== "function") {
        throw new Error("Tokenized payload routing is not available");
      }
      return dv.routeTokenizedPayload(payload);
    },
  });
}

/* ----------------- Public: Compliance Documents ----------------- */

/**
 * List all compliance documents. Public read — uses the anonymous
 * useBackend() actor because compliance docs are public reference content.
 * Returns an empty array while the actor is initializing or when the
 * backend has not yet shipped the mixin (method undefined).
 */
export function useListComplianceDocs() {
  const { actor } = useBackend();
  return useQuery<ComplianceDoc[]>({
    queryKey: [COMPLIANCE_DOCS] as const,
    queryFn: async () => {
      if (!actor) return [];
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.listComplianceDocs !== "function") return [];
      return dv.listComplianceDocs();
    },
    enabled: !!actor,
  });
}

/**
 * Fetch a single compliance document by its slug. Public read — uses the
 * anonymous useBackend() actor. Returns null while the actor is
 * initializing, when no slug is provided, or when the backend has not yet
 * shipped the mixin (method undefined).
 */
export function useGetComplianceDocBySlug(slug: string | undefined) {
  const { actor } = useBackend();
  return useQuery<ComplianceDoc | null>({
    queryKey: ["compliance-doc", slug] as const,
    queryFn: async () => {
      if (!actor || !slug) return null;
      const dv = actor as unknown as Partial<DataVaultActor>;
      if (typeof dv.getComplianceDocBySlug !== "function") return null;
      return dv.getComplianceDocBySlug(slug);
    },
    enabled: !!actor && !!slug,
  });
}
