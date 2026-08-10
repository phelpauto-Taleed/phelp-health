/**
 * React Query hooks for the DHA/AfyaLink compliance domain — credential
 * management (set / get with masked secrets), connection testing
 * (Token Auth → Basic Auth fallback), inbound notification callbacks, and
 * the persisted notification list.
 *
 * Pattern mirrors `hooks/use-sha-hie.ts`: queryKey arrays, `useQuery` for
 * reads, `useMutation` + `qc.invalidateQueries` for writes, and
 * `asDhaAfyalink` casts on the live/mock actor until `pnpm bindgen`
 * regenerates `backend.d.ts`.
 */

import { useBackend } from "@/hooks/use-backend";
import {
  type DhaCallbackPayload,
  type DhaCallbackResult,
  type DhaConnectionTestResult,
  type DhaNotificationRecord,
  type DhaSettingsInput,
  type DhaSettingsView,
  asDhaAfyalink,
} from "@/types/new-features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/* ----------------------------- Query keys ----------------------------- */
const DHA = "dha-afyalink";
const dhaSettingsKey = (
  revealClientSecret: boolean,
  revealBasicAuthPassword: boolean,
  revealRsaPrivateKey: boolean,
) =>
  [
    DHA,
    "settings",
    { revealClientSecret, revealBasicAuthPassword, revealRsaPrivateKey },
  ] as const;
const dhaNotificationsKey = [DHA, "notifications"] as const;

/* --------------------------- DHA settings ------------------------------ */

/**
 * useDhaSettings — loads the current DHA/AfyaLink credential config. The
 * three reveal flags control whether the corresponding secret is returned
 * in the clear (true) or masked (false). Defaults to all-masked for safety.
 */
export function useDhaSettings(
  revealClientSecret = false,
  revealBasicAuthPassword = false,
  revealRsaPrivateKey = false,
) {
  const { actor } = useBackend();
  return useQuery<DhaSettingsView>({
    queryKey: dhaSettingsKey(
      revealClientSecret,
      revealBasicAuthPassword,
      revealRsaPrivateKey,
    ),
    queryFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asDhaAfyalink(actor).getDhaSettings(
        revealClientSecret,
        revealBasicAuthPassword,
        revealRsaPrivateKey,
      );
    },
    enabled: !!actor,
  });
}

/**
 * useSetDhaSettings — persists DHA/AfyaLink credentials to backend stable
 * storage. Invalidates the settings query on success so masked views
 * refresh. The backend returns `{#ok; #err}` — the hook surfaces the
 * error variant as a thrown Error so React Query's onError path fires.
 */
export function useSetDhaSettings() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<DhaSettingsView, Error, DhaSettingsInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      const result = await asDhaAfyalink(actor).setDhaSettings(input);
      if (result.__kind__ === "err") {
        throw new Error(result.err);
      }
      return result.ok;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [DHA, "settings"] });
    },
  });
}

/**
 * useTestDhaConnection — validates the currently-persisted DHA/AfyaLink
 * credentials against the live endpoint. The backend tries Token Auth
 * first and falls back to Basic Auth; the result reports which path
 * succeeded (or the failure message).
 */
export function useTestDhaConnection() {
  const { actor } = useBackend();
  return useMutation<DhaConnectionTestResult, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      return asDhaAfyalink(actor).testDhaConnection();
    },
  });
}

/* ------------------------- DHA notifications --------------------------- */

/**
 * useDhaNotifications — lists all persisted DHA/AfyaLink inbound
 * notification records (newest-first as returned by the backend).
 */
export function useDhaNotifications() {
  const { actor } = useBackend();
  return useQuery<DhaNotificationRecord[]>({
    queryKey: dhaNotificationsKey,
    queryFn: async () => {
      if (!actor) return [];
      return asDhaAfyalink(actor).listDhaNotifications();
    },
    enabled: !!actor,
  });
}

/**
 * useDhaCallback — submits an inbound DHA/AfyaLink notification payload to
 * the backend callback handler (signature verification + persistence).
 * Invalidates the notifications list on success.
 */
export function useDhaCallback() {
  const { actor } = useBackend();
  const qc = useQueryClient();
  return useMutation<DhaCallbackResult, Error, DhaCallbackPayload>({
    mutationFn: async (payload) => {
      if (!actor) throw new Error("Backend not ready");
      return asDhaAfyalink(actor).dhaCallback(payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dhaNotificationsKey });
    },
  });
}
