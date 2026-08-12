import type {
  BufferActor,
  BufferCredentials,
  BufferCredentialsView,
} from "@/types/marketing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBackend } from "./use-backend";

const BUFFER_CREDS_KEY = ["buffer", "credentials"] as const;

/**
 * Buffer hooks following the use-seo-content.ts pattern:
 * const { actor } = useBackend();
 * const typedActor = actor as unknown as Partial<BufferActor>;
 * guard typeof typedActor.method === 'function'
 */

export function useBufferCredentials() {
  const { actor } = useBackend();
  return useQuery<BufferCredentialsView>({
    queryKey: BUFFER_CREDS_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<BufferActor>;
      if (typeof typedActor.getBufferCredentialsView !== "function") {
        return {
          accessTokenMasked: "",
          isConfigured: false,
        };
      }
      return typedActor.getBufferCredentialsView();
    },
  });
}

export function useSetBufferCredentials() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<BufferCredentialsView, Error, BufferCredentials>({
    mutationFn: async (creds) => {
      const typedActor = actor as unknown as Partial<BufferActor>;
      if (typeof typedActor.setBufferCredentials !== "function") {
        throw new Error("setBufferCredentials not available on backend");
      }
      return typedActor.setBufferCredentials(creds);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BUFFER_CREDS_KEY });
    },
  });
}

export function useClearBufferCredentials() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<boolean, Error, void>({
    mutationFn: async () => {
      const typedActor = actor as unknown as Partial<BufferActor>;
      if (typeof typedActor.clearBufferCredentials !== "function") {
        throw new Error("clearBufferCredentials not available on backend");
      }
      return typedActor.clearBufferCredentials();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BUFFER_CREDS_KEY });
    },
  });
}
