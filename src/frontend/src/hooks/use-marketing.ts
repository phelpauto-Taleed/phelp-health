import type {
  BufferPushResult,
  CalendarEntry,
  MarketingActor,
  SocialPlatform,
  SocialPost,
} from "@/types/marketing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

const POSTS_KEY = ["marketing", "posts"] as const;
const CALENDAR_KEY = ["marketing", "calendar"] as const;

/**
 * Marketing hooks following the use-seo-content.ts pattern:
 * const { actor } = useBackend();
 * const typedActor = actor as unknown as Partial<MarketingActor>;
 * guard typeof typedActor.method === 'function'
 */

export function useGenerateSocialPost() {
  const { actor } = useBackend();
  return useMutation<
    SocialPost,
    Error,
    { topic: string; platform: SocialPlatform }
  >({
    mutationFn: async ({ topic, platform }) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.generateSocialPost !== "function") {
        throw new Error("generateSocialPost not available on backend");
      }
      return typedActor.generateSocialPost({ topic, platform });
    },
  });
}

export function useSavePost() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<SocialPost, Error, SocialPost>({
    mutationFn: async (post) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.savePost !== "function") {
        throw new Error("savePost not available on backend");
      }
      return typedActor.savePost(post);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: POSTS_KEY });
    },
  });
}

export function useListPosts() {
  const { actor } = useBackend();
  return useQuery<SocialPost[]>({
    queryKey: POSTS_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.listPosts !== "function") {
        return [];
      }
      return typedActor.listPosts();
    },
  });
}

export function useUpdatePost() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<SocialPost, Error, SocialPost>({
    mutationFn: async (post) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.updatePost !== "function") {
        throw new Error("updatePost not available on backend");
      }
      return typedActor.updatePost(post);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: POSTS_KEY });
    },
  });
}

export function useDeletePost() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<boolean, Error, number>({
    mutationFn: async (id) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.deletePost !== "function") {
        throw new Error("deletePost not available on backend");
      }
      return typedActor.deletePost(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: POSTS_KEY });
    },
  });
}

export function useListCalendarEntries() {
  const { actor } = useBackend();
  return useQuery<CalendarEntry[]>({
    queryKey: CALENDAR_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.listCalendarEntries !== "function") {
        return [];
      }
      return typedActor.listCalendarEntries();
    },
  });
}

export function useSaveCalendarEntry() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<CalendarEntry, Error, CalendarEntry>({
    mutationFn: async (entry) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.saveCalendarEntry !== "function") {
        throw new Error("saveCalendarEntry not available on backend");
      }
      return typedActor.saveCalendarEntry(entry);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALENDAR_KEY });
    },
  });
}

export function useUpdateCalendarEntry() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<CalendarEntry, Error, CalendarEntry>({
    mutationFn: async (entry) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.updateCalendarEntry !== "function") {
        throw new Error("updateCalendarEntry not available on backend");
      }
      return typedActor.updateCalendarEntry(entry);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALENDAR_KEY });
    },
  });
}

export function useDeleteCalendarEntry() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<boolean, Error, number>({
    mutationFn: async (id) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.deleteCalendarEntry !== "function") {
        throw new Error("deleteCalendarEntry not available on backend");
      }
      return typedActor.deleteCalendarEntry(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALENDAR_KEY });
    },
  });
}

export function usePushToBuffer() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<BufferPushResult, Error, number>({
    mutationFn: async (postId) => {
      const typedActor = actor as unknown as Partial<MarketingActor>;
      if (typeof typedActor.pushToBuffer !== "function") {
        throw new Error("pushToBuffer not available on backend");
      }
      return typedActor.pushToBuffer(postId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: POSTS_KEY });
    },
  });
}
