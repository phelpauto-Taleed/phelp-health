import type { Hospital } from "@/backend";
import type { Ambulance } from "@/backend";
/**
 * use-seo-content — React Query hooks for the backend SEO content mixin.
 *
 * The generated `Backend` interface in `backend.d.ts` does not yet expose the
 * seo-content methods, so we define a local `SeoContentActor` interface
 * mirroring the backend contract and cast the actor via
 * `actor as unknown as SeoContentActor`. Each query function guards for the
 * method's existence and returns an empty array / null when the method is
 * undefined (mock fallback), so the UI renders gracefully before the backend
 * ships the mixin.
 *
 * Pattern mirrors `hooks/use-facilities.ts`: `useQuery` for reads, query keys
 * as const arrays, `enabled: !!actor`.
 */
import { useBackend } from "@/hooks/use-backend";
import type {
  Article,
  ArticleCategory,
  FaqItem,
  RegionalDirectory,
} from "@/types/seo-content";
import { useQuery } from "@tanstack/react-query";

/**
 * Local view of the backend actor restricted to the seo-content mixin. The
 * real `Backend` interface is widened to this via an `unknown` cast in each
 * hook so we get typed calls without editing generated bindings.
 */
export interface SeoContentActor {
  listArticles: () => Promise<Article[]>;
  getArticleBySlug: (slug: string) => Promise<Article | null>;
  listFaqs: () => Promise<FaqItem[]>;
  listFaqsByCategory: (category: ArticleCategory) => Promise<FaqItem[]>;
  listRegions: () => Promise<RegionalDirectory[]>;
  listHospitalsByRegion: (regionSlug: string) => Promise<Hospital[]>;
  listAmbulancesByRegion: (regionSlug: string) => Promise<Ambulance[]>;
}

const SEO = "seo-content";

/* ----------------------------- Articles ----------------------------- */

export function useListArticles() {
  const { actor } = useBackend();
  return useQuery<Article[]>({
    queryKey: [SEO, "articles"] as const,
    queryFn: async () => {
      if (!actor) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listArticles !== "function") return [];
      return seo.listArticles();
    },
    enabled: !!actor,
  });
}

export function useGetArticleBySlug(slug: string | undefined) {
  const { actor } = useBackend();
  return useQuery<Article | null>({
    queryKey: [SEO, "article", slug] as const,
    queryFn: async () => {
      if (!actor || !slug) return null;
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.getArticleBySlug !== "function") return null;
      return seo.getArticleBySlug(slug);
    },
    enabled: !!actor && !!slug,
  });
}

/* ----------------------------- FAQs ----------------------------- */

export function useListFaqs() {
  const { actor } = useBackend();
  return useQuery<FaqItem[]>({
    queryKey: [SEO, "faqs"] as const,
    queryFn: async () => {
      if (!actor) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listFaqs !== "function") return [];
      return seo.listFaqs();
    },
    enabled: !!actor,
  });
}

export function useListFaqsByCategory(category: ArticleCategory | undefined) {
  const { actor } = useBackend();
  return useQuery<FaqItem[]>({
    queryKey: [SEO, "faqs", category] as const,
    queryFn: async () => {
      if (!actor || !category) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listFaqsByCategory !== "function") return [];
      return seo.listFaqsByCategory(category);
    },
    enabled: !!actor && !!category,
  });
}

/* ----------------------------- Regions ----------------------------- */

export function useListRegions() {
  const { actor } = useBackend();
  return useQuery<RegionalDirectory[]>({
    queryKey: [SEO, "regions"] as const,
    queryFn: async () => {
      if (!actor) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listRegions !== "function") return [];
      return seo.listRegions();
    },
    enabled: !!actor,
  });
}

export function useListHospitalsByRegion(regionSlug: string | undefined) {
  const { actor } = useBackend();
  return useQuery<Hospital[]>({
    queryKey: [SEO, "hospitals", regionSlug] as const,
    queryFn: async () => {
      if (!actor || !regionSlug) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listHospitalsByRegion !== "function") return [];
      return seo.listHospitalsByRegion(regionSlug);
    },
    enabled: !!actor && !!regionSlug,
  });
}

export function useListAmbulancesByRegion(regionSlug: string | undefined) {
  const { actor } = useBackend();
  return useQuery<Ambulance[]>({
    queryKey: [SEO, "ambulances", regionSlug] as const,
    queryFn: async () => {
      if (!actor || !regionSlug) return [];
      const seo = actor as unknown as Partial<SeoContentActor>;
      if (typeof seo.listAmbulancesByRegion !== "function") return [];
      return seo.listAmbulancesByRegion(regionSlug);
    },
    enabled: !!actor && !!regionSlug,
  });
}
