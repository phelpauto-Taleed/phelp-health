import { useBackend } from "@/hooks/use-backend";
import {
  getIcd11Cache,
  getKmhflCache,
  getShaTariffCache,
  isStale,
  setIcd11Cache,
  setKmhflCache,
  setShaTariffCache,
} from "@/lib/dataset-cache";
import { useQuery, useQueryClient } from "@tanstack/react-query";

const STALE_TIME_24H = 24 * 60 * 60 * 1000;
/** Cache schema version; bump to force-invalidate older entries. */
const CACHE_VERSION = 1;

interface DatasetCacheResult<T> {
  data: T[] | undefined;
  isLoading: boolean;
  isStale: boolean;
  refresh: () => void;
}

/**
 * ICD-11 cache hook. Serves cached entries from localStorage immediately if fresh,
 * and fetches from the backend via actor.searchIcd11('') (empty query returns all).
 */
export function useIcd11Cache(): DatasetCacheResult<unknown> {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const query = useQuery<unknown[], Error>({
    queryKey: ["dataset-cache", "icd11"],
    queryFn: async () => {
      // Try cached first
      const cached = getIcd11Cache();
      if (cached?.entries && !isStale(cached)) {
        return cached.entries;
      }
      // Fetch from backend — searchIcd11 with empty query returns all
      const result = await (actor as any).searchIcd11("");
      const entries = Array.isArray(result) ? result : [];
      setIcd11Cache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached = getIcd11Cache();
      return cached?.entries ? cached.entries : undefined;
    },
  });

  const cached = getIcd11Cache();
  const isStaleFlag = isStale(cached);

  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "icd11"] });
    },
  };
}

/**
 * SHA tariff cache hook. Fetches via actor.listInterventionCodes().
 */
export function useShaTariffCache(): DatasetCacheResult<unknown> {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const query = useQuery<unknown[], Error>({
    queryKey: ["dataset-cache", "sha-tariffs"],
    queryFn: async () => {
      const cached = getShaTariffCache();
      if (cached?.entries && !isStale(cached)) {
        return cached.entries;
      }
      const result = await (actor as any).listInterventionCodes();
      const entries = Array.isArray(result) ? result : [];
      setShaTariffCache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached = getShaTariffCache();
      return cached?.entries ? cached.entries : undefined;
    },
  });

  const cached = getShaTariffCache();
  const isStaleFlag = isStale(cached);

  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({
        queryKey: ["dataset-cache", "sha-tariffs"],
      });
    },
  };
}

/**
 * KMHFL cache hook. Fetches via actor.listMyFacilities() (user's onboarded facilities,
 * since no bulk 'list all KMHFL' endpoint exists).
 */
export function useKmhflCache(): DatasetCacheResult<unknown> {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const query = useQuery<unknown[], Error>({
    queryKey: ["dataset-cache", "kmhfl"],
    queryFn: async () => {
      const cached = getKmhflCache();
      if (cached?.entries && !isStale(cached)) {
        return cached.entries;
      }
      const result = await (actor as any).listMyFacilities();
      const entries = Array.isArray(result) ? result : [];
      setKmhflCache(entries, CACHE_VERSION);
      return entries;
    },
    staleTime: STALE_TIME_24H,
    refetchOnWindowFocus: false,
    initialData: () => {
      const cached = getKmhflCache();
      return cached?.entries ? cached.entries : undefined;
    },
  });

  const cached = getKmhflCache();
  const isStaleFlag = isStale(cached);

  return {
    data: query.data,
    isLoading: query.isLoading,
    isStale: isStaleFlag,
    refresh: () => {
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "kmhfl"] });
    },
  };
}

/**
 * Refresh all three caches in parallel. Returns a mutate function.
 */
export function useRefreshAllCaches(): () => Promise<void> {
  const queryClient = useQueryClient();

  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "icd11"] }),
      queryClient.invalidateQueries({
        queryKey: ["dataset-cache", "sha-tariffs"],
      }),
      queryClient.invalidateQueries({ queryKey: ["dataset-cache", "kmhfl"] }),
    ]);
  };
}
