/**
 * use-ai-config — React Query hooks for the AI provider configuration
 * surface (Anthropic / OpenAI / Google). Mirrors the use-sha-hie pattern:
 * read the masked status, save a new key + model, and clear the stored key.
 *
 * No secrets are baked into the build — the admin loads the API key at
 * runtime through the AiConfigPage and the backend canister persists it.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AiConfigStatus, AiProvider } from "@/backend";
import { useAuthenticatedBackend } from "@/stores/auth-store";

/** Request shape for setAiConfig — matches SetAiConfigRequest in backend.d.ts. */
export interface SetAiConfigRequest {
  provider: AiProvider;
  apiKey: string;
  model: string;
}

/**
 * Read the masked AI config status (isSet, maskedKey, provider, model).
 *
 * Uses the authenticated backend actor (useAuthenticatedBackend) rather
 * than the anonymous useBackend() because getAiConfigStatus is admin-only
 * and traps with "getAiConfigStatus: admin only" when the call goes out
 * anonymous (useBackend builds an ANONYMOUS actor with no II identity).
 * The authenticated actor injects the II identity via resolveActor, so
 * the admin guard passes for signed-in admins. The queryFn throws a
 * clear "Authentication required" error if the actor is null so the
 * query surfaces an error rather than trapping the canister.
 */
export function useAiConfigStatus() {
  const { actor } = useAuthenticatedBackend();
  return useQuery<AiConfigStatus>({
    queryKey: ["ai-config"],
    queryFn: async () => {
      if (!actor) throw new Error("Authentication required");
      return actor.getAiConfigStatus();
    },
    enabled: !!actor,
  });
}

/** Save (or replace) the AI provider + API key + model. */
export function useSetAiConfig() {
  const { actor } = useAuthenticatedBackend();
  const qc = useQueryClient();
  return useMutation<AiConfigStatus, Error, SetAiConfigRequest>({
    mutationFn: async (request) => {
      if (!actor) throw new Error("Authentication required");
      const result = await actor.setAiConfig(request);
      if (result.__kind__ === "err") throw new Error(String(result.err));
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-config"] });
      // Cross-invalidate the parallel AI-key surface so AiStatusRow in the
      // Developer Suite Integrations tab refreshes immediately when an admin
      // saves a key via the /compliance/ai-config path linked from there.
      qc.invalidateQueries({ queryKey: ["ai-settings", "configured"] });
    },
  });
}

/** Clear the stored AI API key. */
export function useClearAiConfig() {
  const { actor } = useAuthenticatedBackend();
  const qc = useQueryClient();
  return useMutation<null, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Authentication required");
      const result = await actor.clearAiConfig();
      if (result.__kind__ === "err") throw new Error(String(result.err));
      return result.ok;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-config"] });
      // Keep the parallel AI-key surface in sync when the key is cleared too.
      qc.invalidateQueries({ queryKey: ["ai-settings", "configured"] });
    },
  });
}
