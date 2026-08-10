import { createActor } from "@/backend";
import type { Backend } from "@/backend";
import { mockBackend } from "@/mocks/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import type { ExternalBlob } from "@caffeineai/object-storage";
import envConfig from "../../env.json";

// Mock backend is enabled by explicit opt-in via VITE_USE_MOCK==='true' OR
// when no real canister id is configured. canisterId resolution mirrors
// stores/auth-store.ts: Vite env vars first, then env.json's
// backend_canister_id as a third tier. env.json ships with "undefined" so the
// mock path stays the default until a real canister id is provisioned.
// resolveJsonModule inlines env.json at build time.
const envCanisterId =
  envConfig && envConfig.backend_canister_id !== "undefined"
    ? (envConfig.backend_canister_id as string)
    : undefined;
const canisterId =
  (import.meta.env.VITE_CANISTER_ID_BACKEND as string | undefined) ??
  (import.meta.env.CANISTER_ID_BACKEND as string | undefined) ??
  envCanisterId;

const useMock =
  import.meta.env.VITE_USE_MOCK === "true" ||
  canisterId === undefined ||
  canisterId === "" ||
  canisterId === "undefined";

/**
 * useBackend — returns the typed backend actor instance for making canister
 * calls, plus the fetching state. Returns null actor while the agent is
 * initializing. When no canister is configured, returns the mock backend so
 * the app renders without a live canister.
 */
// A no-op factory that returns the mock backend directly, so useActor's
// internal useQuery never calls loadConfig() (which throws
// 'CANISTER_ID_BACKEND is not set' when env.json ships 'undefined').
// Synchronous and matches createActorFunction<Backend>'s 4-arg signature
// (canisterId, uploadFile, downloadFile, options) => Backend — createActor
// in backend.ts is sync, so the stub must be too.
const stubCreateActor = (
  _canisterId: string,
  _uploadFile: (file: ExternalBlob) => Promise<Uint8Array>,
  _downloadFile: (file: Uint8Array) => Promise<ExternalBlob>,
  _options?: unknown,
) => mockBackend as unknown as Backend;

export function useBackend(): {
  actor: Backend | null;
  isFetching: boolean;
} {
  const factory = useMock ? stubCreateActor : createActor;
  const { actor, isFetching } = useActor(factory);
  if (useMock) {
    return { actor: mockBackend as unknown as Backend, isFetching: false };
  }
  return { actor: actor as Backend | null, isFetching };
}

/**
 * useIsMock — exposes the module-scoped useMock flag so hooks/pages can
 * self-diagnose whether the app is running against the in-memory mock backend
 * or a live canister. Used by the AI Provider Status diagnostic card to
 * explain key-persistence behavior to super-admins.
 */
export function useIsMock(): boolean {
  return useMock;
}
