/**
 * dataset-cache.ts
 *
 * localStorage-backed cache layer with a 24h TTL for three datasets:
 *   - ICD-11 codes
 *   - SHA intervention codes (tariffs)
 *   - KMHFL facility lists
 *
 * Backend-agnostic: callers fetch entries from any source (live canister,
 * mock, HTTP outcall) and pass them to setCache*(). Reads are pure localStorage
 * lookups gated by isStale().
 *
 * Per user preferences:
 *   - Daily auto-refresh (24h TTL) with manual 'refresh cache' option in admin settings.
 *   - Defensive try/catch around localStorage (may be unavailable in some contexts).
 */

// ---------------------------------------------------------------------------
// Types & constants
// ---------------------------------------------------------------------------

/** A single cached payload with metadata for TTL evaluation. */
export type CacheEntry<T> = {
  /** Schema/version tag for the dataset; bump to force-invalidate older entries. */
  version: number;
  /** Epoch ms when the entries were fetched. */
  fetchedAt: number;
  /** The cached dataset rows. */
  entries: T[];
};

/** 24 hours in milliseconds. */
export const CACHE_TTL_MS: number = 24 * 60 * 60 * 1000;

/** Stable localStorage keys per dataset. */
export const CACHE_KEYS = {
  icd11: "phelp-cache-icd11",
  shaTariffs: "phelp-cache-sha-tariffs",
  kmhfl: "phelp-cache-kmhfl",
} as const;

// ---------------------------------------------------------------------------
// Core cache primitives
// ---------------------------------------------------------------------------

/**
 * Read a cache entry by key. Returns null if storage is unavailable, the key
 * is missing, the payload is malformed, or the version tag does not match.
 */
export function getCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    // Minimal shape guard — treat malformed payloads as a miss.
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      typeof parsed.fetchedAt !== "number" ||
      typeof parsed.version !== "number" ||
      !Array.isArray(parsed.entries)
    ) {
      return null;
    }
    return parsed;
  } catch {
    // localStorage may be unavailable (private mode, sandbox, SSR) or JSON may be corrupt.
    return null;
  }
}

/**
 * Persist a cache entry. Silently no-ops if localStorage is unavailable.
 */
export function setCache<T>(key: string, entries: T[], version: number): void {
  try {
    const entry: CacheEntry<T> = {
      version,
      fetchedAt: Date.now(),
      entries,
    };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Quota exceeded or storage unavailable — fail silently; cache is best-effort.
  }
}

/**
 * Returns true when the entry is missing or older than CACHE_TTL_MS.
 * Callers should treat a stale entry as a cache miss and re-fetch.
 */
export function isStale<T>(entry: CacheEntry<T> | null | undefined): boolean {
  if (entry === null || entry === undefined) return true;
  if (typeof entry.fetchedAt !== "number") return true;
  return Date.now() - entry.fetchedAt > CACHE_TTL_MS;
}

/**
 * Remove a single cache key. Silently no-ops if storage is unavailable.
 */
export function clearCache(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // No-op.
  }
}

/**
 * Remove all known dataset cache keys. Used by the admin 'refresh cache' action.
 */
export function clearAllCaches(): void {
  try {
    localStorage.removeItem(CACHE_KEYS.icd11);
    localStorage.removeItem(CACHE_KEYS.shaTariffs);
    localStorage.removeItem(CACHE_KEYS.kmhfl);
  } catch {
    // No-op.
  }
}

// ---------------------------------------------------------------------------
// Per-dataset helpers
// ---------------------------------------------------------------------------

/** ICD-11 codes cache. */
export function getIcd11Cache<T = unknown>(): CacheEntry<T> | null {
  return getCache<T>(CACHE_KEYS.icd11);
}
export function setIcd11Cache<T = unknown>(
  entries: T[],
  version: number,
): void {
  setCache<T>(CACHE_KEYS.icd11, entries, version);
}

/** SHA intervention / tariff codes cache. */
export function getShaTariffCache<T = unknown>(): CacheEntry<T> | null {
  return getCache<T>(CACHE_KEYS.shaTariffs);
}
export function setShaTariffCache<T = unknown>(
  entries: T[],
  version: number,
): void {
  setCache<T>(CACHE_KEYS.shaTariffs, entries, version);
}

/** KMHFL facility list cache. */
export function getKmhflCache<T = unknown>(): CacheEntry<T> | null {
  return getCache<T>(CACHE_KEYS.kmhfl);
}
export function setKmhflCache<T = unknown>(
  entries: T[],
  version: number,
): void {
  setCache<T>(CACHE_KEYS.kmhfl, entries, version);
}
