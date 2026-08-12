import type {
  AiProviderStatus,
  AiProviderStatusActor,
} from "@/types/marketing";
import { useQuery } from "@tanstack/react-query";
import { useBackend, useIsMock } from "./use-backend";

const AI_STATUS_KEY = ["ai-provider-status"] as const;

/**
 * AI Provider Status hook following the use-seo-content.ts pattern.
 * Merges the module-scoped useMock flag into the response so the UI can
 * self-diagnose mock-vs-canister without a separate call.
 */
export function useAiProviderStatus() {
  const { actor } = useBackend();
  const isMock = useIsMock();
  return useQuery<AiProviderStatus>({
    queryKey: AI_STATUS_KEY,
    queryFn: async () => {
      const typedActor = actor as unknown as Partial<AiProviderStatusActor>;
      if (typeof typedActor.getAiProviderStatus !== "function") {
        return {
          isMock,
          isAiConfigured: false,
          maskedKey: "",
          provider: "openai",
          model: "gpt-4o-mini",
        };
      }
      const status = await typedActor.getAiProviderStatus();
      // Force isMock to reflect the frontend's actual backend mode.
      return { ...status, isMock };
    },
  });
}
