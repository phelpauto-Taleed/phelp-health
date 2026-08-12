import type {
  BlogAdminActor,
  MarketingArticle,
  MarketingArticleInput,
} from "@/types/marketing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

const ADMIN_ARTICLES_KEY = ["blog-admin", "articles"] as const;
const PUBLISHED_ARTICLES_KEY = ["blog-admin", "published"] as const;

const articleKey = (id: number) => ["blog-admin", "article", id] as const;
const slugKey = (slug: string) => ["blog-admin", "slug", slug] as const;

/** Strip server-managed fields before sending to createArticle/updateArticle. */
function toInput(article: MarketingArticle): MarketingArticleInput {
  const { id: _id, createdAt: _c, updatedAt: _u, ...input } = article;
  return input;
}

/**
 * Blog admin hooks following the use-seo-content.ts pattern:
 * const { actor } = useBackend();
 * const typedActor = actor as unknown as Partial<BlogAdminActor>;
 * guard typeof typedActor.method === 'function'
 */

export function useCreateArticle() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<MarketingArticle, Error, MarketingArticle>({
    mutationFn: async (article) => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.createArticle !== "function") {
        throw new Error("createArticle not available on backend");
      }
      return typedActor.createArticle(toInput(article));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ADMIN_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: PUBLISHED_ARTICLES_KEY });
    },
  });
}

export function useUpdateArticle() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<MarketingArticle, Error, MarketingArticle>({
    mutationFn: async (article) => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.updateArticle !== "function") {
        throw new Error("updateArticle not available on backend");
      }
      return typedActor.updateArticle(article.id, toInput(article));
    },
    onSuccess: (article) => {
      qc.invalidateQueries({ queryKey: ADMIN_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: PUBLISHED_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: articleKey(article.id) });
      qc.invalidateQueries({ queryKey: slugKey(article.slug) });
    },
  });
}

export function useDeleteArticle() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<boolean, Error, number>({
    mutationFn: async (id) => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.deleteArticle !== "function") {
        throw new Error("deleteArticle not available on backend");
      }
      return typedActor.deleteArticle(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ADMIN_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: PUBLISHED_ARTICLES_KEY });
    },
  });
}

export function usePublishArticle() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<MarketingArticle, Error, number>({
    mutationFn: async (id) => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.publishArticle !== "function") {
        throw new Error("publishArticle not available on backend");
      }
      return typedActor.publishArticle(id);
    },
    onSuccess: (article) => {
      qc.invalidateQueries({ queryKey: ADMIN_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: PUBLISHED_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: articleKey(article.id) });
      qc.invalidateQueries({ queryKey: slugKey(article.slug) });
    },
  });
}

export function useUnpublishArticle() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<MarketingArticle, Error, number>({
    mutationFn: async (id) => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.unpublishArticle !== "function") {
        throw new Error("unpublishArticle not available on backend");
      }
      return typedActor.unpublishArticle(id);
    },
    onSuccess: (article) => {
      qc.invalidateQueries({ queryKey: ADMIN_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: PUBLISHED_ARTICLES_KEY });
      qc.invalidateQueries({ queryKey: articleKey(article.id) });
      qc.invalidateQueries({ queryKey: slugKey(article.slug) });
    },
  });
}

export function useListAdminArticles() {
  const { actor } = useBackend();
  return useQuery<MarketingArticle[]>({
    queryKey: ADMIN_ARTICLES_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.listAdminArticles !== "function") {
        return [];
      }
      return typedActor.listAdminArticles();
    },
  });
}

export function useGetAdminArticle(id: number | null) {
  const { actor } = useBackend();
  return useQuery<MarketingArticle | null>({
    queryKey: articleKey(id ?? -1),
    queryFn: async () => {
      if (id == null) return null;
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.getAdminArticle !== "function") {
        return null;
      }
      return typedActor.getAdminArticle(id);
    },
    enabled: id != null,
  });
}

export function useListPublishedArticles() {
  const { actor } = useBackend();
  return useQuery<MarketingArticle[]>({
    queryKey: PUBLISHED_ARTICLES_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.listPublishedArticles !== "function") {
        return [];
      }
      return typedActor.listPublishedArticles();
    },
  });
}

export function useGetPublishedArticleBySlug(slug: string | null) {
  const { actor } = useBackend();
  return useQuery<MarketingArticle | null>({
    queryKey: slugKey(slug ?? "__none__"),
    queryFn: async () => {
      if (!slug) return null;
      const typedActor = actor as unknown as Partial<BlogAdminActor>;
      if (typeof typedActor.getPublishedArticleBySlug !== "function") {
        return null;
      }
      return typedActor.getPublishedArticleBySlug(slug);
    },
    enabled: !!slug,
  });
}
