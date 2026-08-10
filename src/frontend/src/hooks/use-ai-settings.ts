/**
 * use-ai-settings — React Query hooks for the OpenAI API key configuration
 * surface that powers Dr. Love's clinical AI responses.
 *
 * Distinct from use-ai-config.ts (which backs the read-only Caffeine AI
 * AiConfigPage). These hooks wrap the two backend methods added for the
 * admin AI settings page:
 *   - isAiConfigured() -> async Bool  (query)
 *   - setAiApiKey(key) -> async ()     (update)
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthenticatedBackend } from "@/stores/auth-store";

/** Query key for the AI configured flag. */
export const AI_CONFIGURED_QUERY_KEY = ["ai-settings", "configured"] as const;

/**
 * Read whether the OpenAI API key has been configured. Returns false while
 * the authenticated actor is initializing so the UI can render the
 * not-configured state safely.
 *
 * Uses the authenticated backend actor (useAuthenticatedBackend) rather
 * than the anonymous useBackend() because isAiConfigured is read in the
 * same admin AI settings surface as the admin-only setAiApiKey, and the
 * query should reflect the caller's authenticated view of the key state.
 */
export function useIsAiConfigured() {
  const { actor } = useAuthenticatedBackend();
  return useQuery<boolean>({
    queryKey: [...AI_CONFIGURED_QUERY_KEY],
    queryFn: async () => {
      if (!actor) throw new Error("Authentication required");
      return actor.isAiConfigured();
    },
    enabled: !!actor,
  });
}

/**
 * Save (or replace) the OpenAI API key that powers clinical AI responses.
 *
 * Uses the authenticated backend actor (useAuthenticatedBackend) because
 * setAiApiKey is admin-only and traps with "setAiApiKey: admin only" when
 * the call goes out anonymous (useBackend builds an ANONYMOUS actor with no
 * II identity). The authenticated actor injects the II identity via
 * resolveActor(identity), so the admin guard passes for signed-in admins.
 * The mutationFn waits for the actor to be ready (non-null) and throws a
 * clear "Authentication required" error if it is null, so the mutation
 * surfaces an error rather than trapping the canister.
 */
export function useSetAiApiKey() {
  const { actor } = useAuthenticatedBackend();
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (key: string) => {
      if (!actor) throw new Error("Authentication required");
      await actor.setAiApiKey(key);
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: [...AI_CONFIGURED_QUERY_KEY] }),
  });
}
