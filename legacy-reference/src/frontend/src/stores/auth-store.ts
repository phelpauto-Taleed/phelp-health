import { createActor } from "@/backend";
import type { Backend } from "@/backend";
import {
  type Doctor,
  HealthcareRole,
  type Patient,
  ProviderType,
  type StaffRegistrationRequest,
  type StaffRegistrationStatus,
  UserRole,
} from "@/backend";
import { clearAuthCaches, clearPriorSession } from "@/lib/auth-cache";
import { normalizePhone } from "@/lib/phone";
import {
  clearLegacySavedCredentials,
  clearSessionCookie,
  getSessionCookie,
  setSessionCookie,
} from "@/lib/session-cookie";
import { mockBackend } from "@/mocks/backend";
import {
  type BootstrapResult,
  type MasterRecognition,
  type MasterRole,
  type MemberSession,
  type RegistrationError,
  type RegistrationResult,
  type ResetError,
  type ResetToken,
  type SignInError,
  type SignInResult,
  type ValidateSessionResult,
  asNewFeatures,
} from "@/types/new-features";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import type { ExternalBlob } from "@caffeineai/object-storage";
import type { Identity } from "@icp-sdk/core/agent";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import envConfig from "../../env.json";

// One-time boot cleanup for the removed plaintext "remember me" feature.
// Removes any pre-existing "phelp-saved-credentials" localStorage entry
// left on a returning device from a prior build. Safe to call on every
// boot — it is a no-op when the key is absent or localStorage is
// unavailable. Runs once at module load so the legacy blob is purged
// before the auth store reads anything.
clearLegacySavedCredentials();

/**
 * The phone number used to recognize the master credential at sign-in. The
 * backend's `recognizeMaster(phone)` returns `#master` when this phone matches
 * the canonical master credential (Antony James · +254713053152). We probe with
 * the patient profile's phone first; if no patient profile exists yet (the
 * master may sign in before registering as a patient), we fall back to the
 * canonical master phone so the role-switcher hydrates on first login.
 */
const MASTER_PROBE_PHONE = "+254713053152";

/**
 * The master credential — a single Internet Identity principal that can switch
 * between all four role views (member, driver, admin, customer service) without
 * re-authenticating. Recognized by name + phone at the backend; the frontend
 * hydrates the available roles + current selection from `recognizeMaster()`.
 *
 * Antony James · +254713053152 is the canonical master credential for this
 * deployment. The backend is the source of truth — this constant is only used
 * for the mock-backend fallback so the role-switcher renders without a live
 * canister.
 */
export const MASTER_CREDENTIAL = {
  name: "Antony James",
  phone: "+254713053152",
} as const;

export const MASTER_ROLES: MasterRole[] = [
  "member",
  "driver",
  "admin",
  "customerService",
];

// Short-circuit to the mock backend when no live canister is configured.
// Mirrors the detection logic in hooks/use-backend.ts so the auth store
// doesn't call useActor(createActor) — which throws "CANISTER_ID_BACKEND is
// not set" via loadConfig() when env.json ships backend_canister_id:
// "undefined" and no CANISTER_ID_BACKEND env var is set. That throw would
// set loginStatus to "loginError" and cascade through InternetIdentityProvider
// into render errors.
// canisterId resolution mirrors hooks/use-backend.ts: Vite env vars first,
// then env.json's backend_canister_id as a third tier. env.json ships with
// "undefined" so the mock path stays the default until a real canister id
// is provisioned. resolveJsonModule inlines env.json at build time.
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

export type AppRole = UserRole | HealthcareRole;

/**
 * The three registration interfaces. Set during registration and persisted so
 * the app knows which interface shell to route to after II login.
 */
export type RegistrationRole = "member" | "serviceProvider" | "staff";

/**
 * The interface type the user lands in — derived from registrationRole but
 * flattened to the three shell variants (member / provider / staff).
 */
export type InterfaceType = "member" | "provider" | "staff" | "rider";

export interface AuthUser {
  principal: string;
  role: AppRole;
  name?: string;
  patientId?: bigint;
  /** Which registration flow the user picked at the gateway. */
  registrationRole?: RegistrationRole;
  /** For service providers: doctor / pharmacy / hospital / ambulance. */
  providerType?: ProviderType;
  /** For staff: pending / approved / rejected admin-approval state. */
  staffApprovalStatus?: StaffRegistrationStatus;
  /** True when this principal is the master credential (role-switcher). */
  isMaster?: boolean;
  /** The master credential's currently-selected role view. */
  masterRole?: MasterRole;
  /** Roles the master credential can switch between. */
  masterAvailableRoles?: MasterRole[];
  /**
   * Normalized phone used for phone-authenticated sessions. Populated from
   * `session.phone` in signInWithPhone so staff lookups (which key off the
   * phone, not the caller principal) can pass it to
   * `actor.getMyStaffRegistration(phone)`.
   */
  phone?: string;
}

interface AuthState {
  user: AuthUser | null;
  /**
   * Registration role chosen at the gateway, persisted before II login.
   */
  pendingRegistrationRole: RegistrationRole | null;
  /** Provider type chosen at the provider registration form. */
  pendingProviderType: ProviderType | null;
  /**
   * True when the current session was authenticated via the phone + password
   * path (signInWithPhone / registerAndSignIn). The II path does NOT set this
   * flag — it stays false for II-authenticated sessions. Used by the useAuth
   * logout effect to distinguish "II logged out" (should sign out) from
   * "phone-authenticated user is signed in" (should NOT sign out, since the
   * II provider's isAuthenticated is always false for phone sessions).
   */
  isPhoneAuthenticated: boolean;
  /**
   * True while the boot hydration from the session cookie is in flight.
   * Set to true by useAuth() on mount before calling hydrateFromSession(),
   * and flipped back to false once the validateSession query resolves
   * (or the absence of a session cookie short-circuits hydration). The
   * app renders a loading/splash state while this is true so the landing
   * page / registration screen does not flash for a returning authenticated
   * device.
   */
  isHydrating: boolean;
  /**
   * True once boot hydration has been attempted (regardless of outcome).
   * Prevents useAuth() from re-running the hydration effect on every
   * render — the session cookie is read once on mount and the
   * validateSession query is fired at most once per page load.
   */
  hydrationAttempted: boolean;
  setUser: (user: AuthUser | null) => void;
  setPendingRegistrationRole: (role: RegistrationRole | null) => void;
  setPendingProviderType: (type: ProviderType | null) => void;
  clearPending: () => void;
  /** Switch the master credential to a different role view. */
  setMasterRole: (role: MasterRole) => void;
  /** Mark boot hydration as in-flight (true) or settled (false). */
  setHydrating: (hydrating: boolean) => void;
  /** Mark boot hydration as attempted (prevents re-running). */
  markHydrationAttempted: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      pendingRegistrationRole: null,
      pendingProviderType: null,
      isPhoneAuthenticated: false,
      isHydrating: false,
      hydrationAttempted: false,
      setUser: (user) =>
        set((state) => ({
          user,
          // When a phone+password sign-in hydrates the user, flip the phone
          // auth flag on so the useAuth logout effect (gated on
          // !isPhoneAuthenticated) does NOT wipe the session. When setUser is
          // called with null (signOut) the flag is cleared below in signOut.
          isPhoneAuthenticated:
            user !== null ? state.isPhoneAuthenticated : false,
        })),
      setPendingRegistrationRole: (role) =>
        set({ pendingRegistrationRole: role }),
      setPendingProviderType: (type) => set({ pendingProviderType: type }),
      clearPending: () =>
        set({ pendingRegistrationRole: null, pendingProviderType: null }),
      setMasterRole: (role) =>
        set((state) =>
          state.user ? { user: { ...state.user, masterRole: role } } : state,
        ),
      setHydrating: (hydrating) => set({ isHydrating: hydrating }),
      markHydrationAttempted: () => set({ hydrationAttempted: true }),
      /**
       * Hardened sign-out — clears ALL local session state immediately so no
       * residual authenticated context, switched-role view, or cached profile
       * remains. The next navigation requires full re-authentication at /signin.
       *
       * Clears:
       *   - user (the whole AuthUser, including masterRole + masterAvailableRoles
       *     + phone + patientId + providerType + staffApprovalStatus)
       *   - pendingRegistrationRole + pendingProviderType (pre-II registration hints)
       *   - isPhoneAuthenticated (phone-session flag)
       *   - the server-issued session cookie (clearSessionCookie)
       *
       * The backend session is revoked fire-and-forget via revokeBackendSession()
       * (called by useAuth's handleSignOut wrapper, NOT here — signOut stays
       * synchronous so TopNav/Sidebar/StaffPendingPage's handleSignOut can call
       * it without awaiting). This keeps the synchronous void signature the
       * existing call sites depend on.
       *
       * `user: null` is the single clear point — because masterRole and
       * masterAvailableRoles are fields on AuthUser, nulling the user clears the
       * switched-role context in the same write. TopNav + Sidebar both call this
       * via useAuth().signOut() (which also calls the II provider's clear()).
       */
      signOut: () => {
        // Clear the server-issued session cookie so the next boot does not
        // re-hydrate the revoked session. The backend session record itself
        // is revoked fire-and-forget by revokeBackendSession() in useAuth's
        // handleSignOut wrapper (kept out of here so signOut stays
        // synchronous void).
        clearSessionCookie();
        set({
          user: null,
          pendingRegistrationRole: null,
          pendingProviderType: null,
          isPhoneAuthenticated: false,
        });
        // Purge the React Query profile caches (caller-role,
        // my-patient-profile, my-staff-registration, my-doctor-record,
        // master-recognition) AND the persisted "phelp-auth" localStorage
        // entry so no residual authenticated context, switched-role view, or
        // cached profile survives sign-out. The Zustand clear above only
        // nulls the in-memory state; the persisted entry would otherwise
        // rehydrate the prior user on next load.
        clearAuthCaches();
      },
    }),
    {
      name: "phelp-auth",
      partialize: (state) => ({
        user: state.user,
        pendingRegistrationRole: state.pendingRegistrationRole,
        pendingProviderType: state.pendingProviderType,
        isPhoneAuthenticated: state.isPhoneAuthenticated,
      }),
    },
  ),
);

/** Resolve the interface shell variant from a registration role. */
export function interfaceFromRole(
  role: RegistrationRole | undefined,
): InterfaceType {
  if (role === "serviceProvider") return "provider";
  if (role === "staff") return "staff";
  return "member";
}

/**
 * Strict interface resolver — returns `null` when the registration role is
 * undefined (the hydration window before the auth store has settled, or a
 * genuinely unauthenticated caller). Route guards MUST use this instead of
 * `interfaceFromRole` so a missing role is treated as unauthenticated rather
 * than silently defaulting to the member interface.
 */
export function resolveInterfaceStrict(
  role: RegistrationRole | undefined | null,
): InterfaceType | null {
  if (role === "serviceProvider") return "provider";
  if (role === "staff") return "staff";
  if (role === "member") return "member";
  return null;
}

/**
 * isFullyRegistered — the single shared source of truth for "has this user
 * completed their registration flow". A user is fully registered (and
 * therefore eligible to be redirected away from the landing page / sign-in to
 * their interface home) only when their registration role's completion
 * criteria are met:
 *   - member:        patientId is defined
 *   - serviceProvider: providerType is defined
 *   - staff:         staffApprovalStatus is 'approved'
 * Authenticated-but-incomplete users stay on the landing page / are sent to
 * /register so they can finish registration. Consolidates the previously
 * duplicated copies in AppLayout.tsx, SignInPage.tsx, and LandingPage.tsx.
 */
export function isFullyRegistered(user: {
  registrationRole?: RegistrationRole | string | null;
  patientId?: unknown;
  providerType?: unknown;
  staffApprovalStatus?: StaffRegistrationStatus | string | null;
}): boolean {
  switch (user.registrationRole) {
    case "member":
      return user.patientId !== undefined && user.patientId !== null;
    case "serviceProvider":
      return user.providerType !== undefined && user.providerType !== null;
    case "staff":
      return user.staffApprovalStatus === "approved";
    default:
      return false;
  }
}

/**
 * Resolve the role-appropriate home route for a fully-registered user.
 * Returns `null` when the user is not fully registered (caller should send
 * them to /register instead). Providers route to their type-specific
 * dashboard via getProviderDashboardRoute; if providerType is missing they
 * are sent back to /register/provider rather than defaulting to doctor.
 */
export function getRoleHomeRoute(user: {
  registrationRole?: RegistrationRole | string | null;
  patientId?: unknown;
  providerType?: ProviderType | unknown;
  staffApprovalStatus?: StaffRegistrationStatus | string | null;
}): string | null {
  if (!isFullyRegistered(user)) return null;
  if (user.registrationRole === "serviceProvider") {
    return (
      getProviderDashboardRoute(
        user.providerType as ProviderType | undefined | null,
      ) ?? "/register/provider"
    );
  }
  const iface = interfaceFromRole(
    user.registrationRole as RegistrationRole | undefined,
  );
  return `/${iface}`;
}

/**
 * Map a providerType to its dedicated dashboard route. Returns null when the
 * providerType is undefined — callers MUST treat null as "not fully
 * registered" and redirect to /register/provider instead of defaulting to a
 * provider type. This is the single source of truth for provider dashboard
 * routing; RegisterProviderPage, AppLayout, ProviderHomePage, and navigation
 * all consume it so the post-registration redirect never silently defaults to
 * doctor.
 */
export function getProviderDashboardRoute(
  providerType: ProviderType | undefined | null,
): string | null {
  switch (providerType) {
    case ProviderType.doctor:
      return "/provider/doctor";
    case ProviderType.pharmacy:
      return "/provider/pharmacy";
    case ProviderType.hospital:
      return "/provider/hospital";
    case ProviderType.ambulance:
      return "/provider/ambulance";
    default:
      return null;
  }
}

/**
 * useAuth — derives the authenticated user from Internet Identity + backend role.
 * On login: fetches the caller's UserRole and patient profile (if any) and
 * hydrates the auth store. On logout: clears the store.
 */
export function useAuth(): {
  user: AuthUser | null;
  isAuthenticated: boolean;
  /**
   * True when the current session was authenticated via the phone + password
   * path. The II path leaves this false. Pages that gate on "is the user
   * signed in" (e.g. SignInPage's post-auth redirect) MUST treat
   * isAuthenticated || isPhoneAuthenticated as the effective authenticated
   * signal — otherwise phone+password sign-ins never redirect.
   */
  isPhoneAuthenticated: boolean;
  /**
   * True while the boot hydration from the session cookie is in flight.
   * AppLayout reads this to render a loading/splash state so the landing
   * page / registration screen does not flash for a returning authenticated
   * device. Flips back to false once validateSession resolves (or the
   * absence of a session cookie short-circuits hydration).
   */
  isHydrating: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  login: () => void;
  signOut: () => void;
  /**
   * The caller-role React Query (getCallerUserRole). Exposed so pages that
   * gate on `user?.patientId` (e.g. TriagePage's auto-fire effect) can
   * distinguish "account data still loading" from "account load failed"
   * from "no patient account on file" — and surface a distinct, actionable
   * error state instead of hanging silently on "Preparing your session...".
   * `refetch` re-runs getCallerUserRole (and downstream queries re-run via
   * their own enabled gates) so a Retry button can re-trigger the fetch.
   */
  roleQuery: typeof roleQuery;
  /**
   * The patient-profile React Query (getMyPatientProfile). Exposed for the
   * same reason as roleQuery: pages need to know whether the patient profile
   * lookup errored, succeeded with no profile, or is still loading, so they
   * can surface the right recovery state. `refetch` re-runs the lookup.
   */
  patientQuery: typeof patientQuery;
} {
  // In mock mode, useInternetIdentity() is called outside any
  // InternetIdentityProvider (main.tsx skips the wrapper when useMock is true)
  // and would throw synchronously during render — breaking React hydration
  // (buttons dead, navigation dead, images fail to load) and crashing to the
  // ErrorBoundary. Provide a stub matching the exact destructure shape so the
  // mock path never touches the II delegation. The non-mock path stays
  // byte-for-byte identical.
  //
  // The mock login() now simulates a successful II delegation: it flips
  // isLoggingIn -> true (so the SignInPage button briefly shows "Opening
  // Internet Identity…"), then after a short delay flips isAuthenticated to
  // true and provides a non-null mock identity. This unblocks the hydration
  // effect (guarded by `isAuthenticated && identity && roleQuery.data`), which
  // then queries the mock backend (already wired via mockBackend) and hydrates
  // the user, which then triggers the SignInPage redirect effect — so the
  // full sign-in -> hydrate -> redirect pipeline runs end-to-end in mock mode.
  const [mockAuthed, setMockAuthed] = useState(false);
  const [mockLoggingIn, setMockLoggingIn] = useState(false);
  type InternetIdentityResult = ReturnType<typeof useInternetIdentity>;
  const mockIdentity = useMemo<InternetIdentityResult["identity"]>(
    () =>
      ({
        getPrincipal: () => ({ toText: () => "mock-principal" }),
      }) as InternetIdentityResult["identity"],
    [],
  );
  const mockLogin = useCallback(() => {
    setMockLoggingIn(true);
    window.setTimeout(() => {
      setMockAuthed(true);
      setMockLoggingIn(false);
    }, 400);
  }, []);
  const mockClear = useCallback(() => {
    setMockAuthed(false);
    setMockLoggingIn(false);
  }, []);
  const {
    identity,
    isAuthenticated,
    isInitializing,
    isLoggingIn,
    login,
    clear,
  } = useMock
    ? {
        identity: mockAuthed ? mockIdentity : null,
        isAuthenticated: mockAuthed,
        isInitializing: false,
        isLoggingIn: mockLoggingIn,
        login: mockLogin,
        clear: mockClear,
      }
    : useInternetIdentity();
  const { actor: liveActor, isFetching } = useActor(
    useMock ? stubCreateActor : createActor,
  );
  // Use the mock backend when no canister is configured so the auth queries
  // resolve against sample data instead of throwing during actor init.
  const actor: Backend | null = useMock
    ? (mockBackend as unknown as Backend)
    : (liveActor as Backend | null);
  const {
    user,
    setUser,
    signOut,
    pendingRegistrationRole,
    pendingProviderType,
    isPhoneAuthenticated,
    isHydrating,
    hydrationAttempted,
    setHydrating,
    markHydrationAttempted,
  } = useAuthStore();

  const roleQuery = useQuery<UserRole>({
    queryKey: ["caller-role", identity?.getPrincipal().toText()],
    queryFn: async () => {
      if (!actor) return UserRole.guest;
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  const patientQuery = useQuery<Patient | null>({
    queryKey: ["my-patient-profile", identity?.getPrincipal().toText()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyPatientProfile();
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  /**
   * Staff registration lookup — returns the caller's pending/approved/rejected
   * StaffRegistrationRequest if one exists. Used to derive registrationRole
   * "staff" + staffApprovalStatus for returning staff users so they skip
   * /register and land on their staff dashboard. Result__15 variant: {__kind__:
   * "ok", ok: StaffRegistrationRequest} | {__kind__: "err", err: Error_}. The
   * "err" branch means "no staff registration on file" — treated as null.
   */
  const staffQuery = useQuery<StaffRegistrationRequest | null>({
    queryKey: ["my-staff-registration", identity?.getPrincipal().toText()],
    queryFn: async () => {
      if (!actor) return null;
      const res = await actor.getMyStaffRegistration(null);
      if (res.__kind__ === "ok") return res.ok;
      return null;
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  /**
   * Doctor lookup — listDoctors() returns every doctor record; we filter to the
   * one whose `principal` field matches the caller's principal to detect
   * returning doctor-role providers. Pharmacy/Hospital/Ambulance records lack a
   * principal field, so provider-type detection for those relies on the
   * persisted pendingProviderType (set during the provider registration form).
   */
  const callerPrincipal = identity?.getPrincipal().toText() ?? null;
  const doctorQuery = useQuery<Doctor | null>({
    queryKey: ["my-doctor-record", callerPrincipal],
    queryFn: async () => {
      if (!actor || !callerPrincipal) return null;
      const doctors = await actor.listDoctors();
      return (
        doctors.find((d) => d.principal?.toText?.() === callerPrincipal) ?? null
      );
    },
    enabled: !!actor && !isFetching && isAuthenticated && !!callerPrincipal,
  });

  /**
   * Master-credential recognition — probe the backend with the patient's
   * phone (or the canonical master phone as a fallback) to detect whether the
   * caller is the master credential. Returns `#master` with role metadata or
   * `#regular` for normal accounts. Enabled only once the patient profile has
   * resolved (so we have a phone to probe with) OR after a short delay when no
   * patient profile exists (the master may sign in before registering).
   */
  const probePhone = patientQuery.data?.phone ?? MASTER_PROBE_PHONE;
  const masterQuery = useQuery<MasterRecognition>({
    queryKey: [
      "master-recognition",
      identity?.getPrincipal().toText(),
      probePhone,
    ],
    queryFn: async () => {
      if (!actor) return { __kind__: "regular" as const };
      return asNewFeatures(actor).recognizeMaster(probePhone);
    },
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  // Hydrate user when authenticated and role/profile resolve.
  // Run as an effect (not during render) to avoid the React anti-pattern of
  // updating a component (the Zustand store) while rendering a different one,
  // which causes "Cannot update a component while rendering a different
  // component" errors or infinite re-render loops that blank the page.
  //
  // LOOP FIX (#185): the previous version listed `user` in this effect's own
  // dependency array while calling setUser(...) inside the body. Every setUser
  // allocates a new object → the `user` reference changes → useAuth re-renders
  // → the effect re-runs → setUser fires again → infinite loop. We now:
  //   1. Read `user` from the store via a ref (hydratedUserRef) instead of
  //      listing it as a dep, so setUser no longer re-triggers this effect.
  //   2. Track the last-hydrated principal in a ref so we only re-hydrate when
  //      the principal actually changes — not on every store update.
  //   3. Make the late-master branch idempotent: it only patches the user when
  //      isMaster is genuinely undefined AND masterQuery resolved to #master.
  //      After the patch isMaster becomes true (not undefined), so the branch
  //      never re-enters.
  const hydratedUserRef = useRef<AuthUser | null>(null);
  useEffect(() => {
    hydratedUserRef.current = user;
  }, [user]);
  useEffect(() => {
    if (!isAuthenticated || !identity || !roleQuery.data) return;
    const principal = identity.getPrincipal().toText();
    const currentUser = hydratedUserRef.current;
    const storedPrincipal = currentUser?.principal;
    if (storedPrincipal !== principal || !currentUser) {
      // Purge any prior credential's React Query profile caches + the
      // persisted "phelp-auth" localStorage entry BEFORE hydrating the new
      // principal. Without this, switching II identities (or signing in
      // after a prior session) would mix the previous user's
      // patient/staff/doctor/master data with the new credential's
      // hydration. The queries below will re-fetch against the new
      // principal once setUser flips the enabled gates.
      clearPriorSession();
      const role: AppRole = patientQuery.data
        ? HealthcareRole.patient
        : roleQuery.data;
      // Resolve master-credential fields from the recognition result. The
      // backend returns `#master: { name, phone, currentRole,
      // availableRoles }` for the master credential and `#regular` for
      // everyone else. We hydrate isMaster / masterRole /
      // masterAvailableRoles only when the variant is `#master`.
      const masterData =
        masterQuery.data?.__kind__ === "master"
          ? masterQuery.data.master
          : null;
      // Derive registrationRole from the caller's existing backend profile
      // so returning users skip /register and land on their role dashboard.
      // Precedence: staffRequest → "staff"; patientProfile → "member";
      // matchedDoctor → "serviceProvider"; otherwise fall back to the
      // persisted pendingRegistrationRole (first-time users who haven't
      // completed registration yet). Provider-type detection for
      // pharmacy/hospital/ambulance relies on pendingProviderType since those
      // records lack a principal field on the Doctor type.
      const staffRequest = staffQuery.data ?? null;
      const patientProfile = patientQuery.data ?? null;
      const matchedDoctor = doctorQuery.data ?? null;
      const derivedRegistrationRole: RegistrationRole | undefined = staffRequest
        ? "staff"
        : patientProfile
          ? "member"
          : matchedDoctor
            ? "serviceProvider"
            : (pendingRegistrationRole ?? undefined);
      const derivedStaffApprovalStatus = staffRequest?.status;
      const derivedProviderType = matchedDoctor
        ? ProviderType.doctor
        : (pendingProviderType ?? undefined);
      setUser({
        principal,
        role,
        name: masterData?.name ?? patientQuery.data?.name,
        patientId: patientQuery.data?.id,
        registrationRole: derivedRegistrationRole,
        providerType: derivedProviderType,
        staffApprovalStatus: derivedStaffApprovalStatus,
        isMaster: masterData !== null,
        masterRole: masterData?.currentRole,
        masterAvailableRoles: masterData?.availableRoles,
      });
      // II-path master-admin bootstrap. The phone path runs the bootstrap
      // inside signInWithPhone (gated by the National ID the caller supplied).
      // II does not collect a National ID at sign-in, so the II hydration
      // path gates the bootstrap on the master National ID 22932481 — the
      // consistent credential-verification gate — and only fires when the
      // hydrated user's phone matches the canonical master probe phone. This
      // closes the fresh-canister gap for a master signing in via Internet
      // Identity: recognizeMaster confirms the phone, bootstrapMasterAdmin
      // grants #admin, and on #granted we re-fetch getCallerUserRole and
      // override the hydrated role to admin. The bootstrap is idempotent
      // (#alreadyAdmin is a no-op) and best-effort — failures fall through
      // so II sign-in still succeeds.
      const iiHydrationPhone =
        patientQuery.data?.phone ?? currentUser?.phone ?? "";
      if (
        iiHydrationPhone &&
        normalizePhone(String(iiHydrationPhone)) ===
          normalizePhone(MASTER_PROBE_PHONE)
      ) {
        // Wrap the async bootstrap in an IIFE so `await` is legal inside the
        // synchronous useEffect. The bootstrap is best-effort; any failure
        // falls through so II sign-in still succeeds.
        void (async () => {
          try {
            const probePhone = MASTER_PROBE_PHONE;
            const iiActor = resolveActor(identity);
            if (iiActor) {
              const iiRecognition =
                await asNewFeatures(iiActor).recognizeMaster(probePhone);
              if (iiRecognition.__kind__ === "master") {
                const iiBootstrap: BootstrapResult = await asNewFeatures(
                  iiActor,
                ).bootstrapMasterAdmin("22932481", probePhone);
                if (iiBootstrap.__kind__ === "granted") {
                  try {
                    const iiRefreshedRole = await iiActor.getCallerUserRole();
                    const refreshedUser = hydratedUserRef.current;
                    if (
                      refreshedUser &&
                      refreshedUser.principal === principal
                    ) {
                      setUser({
                        ...refreshedUser,
                        role: iiRefreshedRole as AppRole,
                      });
                    }
                  } catch {
                    // Re-fetch failed — the bootstrap still succeeded on the
                    // backend; the next hydration will pick up the admin role.
                  }
                }
              }
            }
          } catch {
            // Bootstrap is best-effort on the II path. If the actor does not
            // implement bootstrapMasterAdmin (older canister) or the call
            // fails, fall through so II sign-in still succeeds.
          }
        })();
      }
    } else if (
      currentUser &&
      currentUser.isMaster === undefined &&
      masterQuery.data?.__kind__ === "master"
    ) {
      // Late-arriving master recognition (the query resolved after the
      // initial hydration). Patch the master fields onto the existing user
      // without clobbering the rest. Idempotent: after this patch
      // isMaster becomes true (not undefined), so this branch never re-enters
      // even if the effect re-runs.
      const masterData = masterQuery.data.master;
      setUser({
        ...currentUser,
        isMaster: true,
        masterRole: masterData.currentRole,
        masterAvailableRoles: masterData.availableRoles,
      });
    }
    // NOTE: `user` is intentionally NOT in the dep array — reading it via
    // hydratedUserRef breaks the self-retriggering loop. setUser is stable.
  }, [
    isAuthenticated,
    identity,
    roleQuery.data,
    patientQuery.data,
    staffQuery.data,
    doctorQuery.data,
    masterQuery.data,
    pendingRegistrationRole,
    pendingProviderType,
    setUser,
  ]);

  // Clear on logout. Also moved into an effect to keep store mutations out of
  // the render body.
  //
  // GATE: only fire when the session was authenticated via II (NOT a phone
  // + password session). The phone+password path (signInWithPhone /
  // registerAndSignIn) sets isPhoneAuthenticated=true on the store and never
  // touches the II provider, so II's isAuthenticated is always false for phone
  // sessions. Without this gate the effect would fire immediately after
  // signInWithPhone succeeds (because !isAuthenticated is true) and wipe the
  // user the phone path just hydrated — freezing the member on the sign-in
  // page and blocking them from reaching /member. The II path keeps
  // isPhoneAuthenticated=false, so II logout still clears the store as before.
  useEffect(() => {
    if (!isAuthenticated && user && !isPhoneAuthenticated) {
      signOut();
    }
  }, [isAuthenticated, user, isPhoneAuthenticated, signOut]);

  // Boot hydration from the server-issued session cookie. Runs ONCE on mount
  // (gated by hydrationAttempted) so a returning authenticated device never
  // sees the landing page flash before the session is validated. The effect
  // is skipped when the user is already authenticated (II path hydrated them)
  // or when hydration has already been attempted (prevents re-running on
  // every re-render). The setHydrating(true)/setHydrating(false) wrapper lets
  // the app render a loading/splash state while the validateSession query is
  // in flight — AppLayout reads isHydrating from useAuth() and short-circuits
  // the router outlet with a centered Clinical Crimson spinner.
  //
  // Deps: actor (the resolved Backend actor — mock or live), hydrationAttempted
  // (the once-per-load gate). We intentionally do NOT list user /
  // isPhoneAuthenticated in the dep array: the effect's guard reads them via
  // the closure at mount time, and listing them would re-trigger the effect
  // when signInWithPhone hydrates the user (post-hydration we don't want to
  // re-run boot hydration). The hydrationAttempted flag is the single
  // re-entry guard.
  useEffect(() => {
    if (hydrationAttempted) return;
    if (user || isPhoneAuthenticated) {
      // Already authenticated (II path or a prior in-memory hydration) —
      // mark attempted so the effect never re-runs, and skip the cookie
      // probe.
      markHydrationAttempted();
      return;
    }
    let cancelled = false;
    setHydrating(true);
    void (async () => {
      try {
        await hydrateFromSession(actor);
      } finally {
        if (!cancelled) {
          setHydrating(false);
          markHydrationAttempted();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    actor,
    hydrationAttempted,
    user,
    isPhoneAuthenticated,
    setHydrating,
    markHydrationAttempted,
  ]);

  const handleSignOut = () => {
    // Fire-and-forget backend session revocation. revokeBackendSession is
    // synchronous-void and swallows all errors, so it never blocks the
    // local sign-out. The local store + cookie are cleared by signOut()
    // below regardless of whether the backend revocation succeeds.
    revokeBackendSession(user?.phone, actor);
    signOut();
    clear();
  };

  return {
    user,
    isAuthenticated,
    isPhoneAuthenticated,
    isHydrating,
    isInitializing,
    isLoggingIn,
    login,
    signOut: handleSignOut,
    roleQuery,
    patientQuery,
  };
}

/* ------------------------------------------------------------------ */
/* Phone + password auth actions                                      */
/* ------------------------------------------------------------------ */
/*
 * Standalone actions for the phone + password sign-in flow. These are
 * module-level functions (not Zustand store methods) because they need
 * to call the backend actor and then patch the persisted user — the same
 * pattern useAuth uses for the II flow. Pages import them directly via
 * useAuth (re-exported from hooks/useAuth.ts).
 *
 * Mock-mode bootstrapping still uses the mock identity + mock login()
 * above for the II path; these actions are the user-facing phone +
 * password path and never surface an II button or label.
 *
 * All four actions resolve the actor the same way useAuth does: mock
 * backend when no canister is configured, live actor otherwise. They
 * return typed Result variants so pages can pattern-match on __kind__.
 */

// No-op upload/download stubs for the live-actor factory. The auth actions
// (signInWithPhone, registerAndSignIn, requestPasswordReset, resetPassword)
// never call uploadFile/downloadFile, so these are never invoked — but
// createActor's signature requires them. Synchronous stubs match the
// sync createActor factory in backend.ts.
const noopUpload = async (): Promise<Uint8Array> => new Uint8Array();
const noopDownload = async (): Promise<ExternalBlob> => ({}) as ExternalBlob;

/**
 * Resolve the backend actor (mock or live) for the phone+password flow.
 * In mock mode returns the mock backend; in live mode constructs a real
 * actor via createActor(canisterId, ...) using the same canisterId
 * resolution as use-backend.ts. Pages may also pass a useBackend()-derived
 * actor as the liveActor argument to the auth actions, which takes
 * precedence over this resolver.
 *
 * When an `identity` is supplied (the II-authenticated identity), the
 * constructed actor carries that identity in its agentOptions so backend
 * calls that gate on the caller principal (e.g. registerStaff, which
 * requires a signed-in principal) succeed. Without an identity the actor
 * is anonymous and the backend rejects principal-gated calls.
 *
 * Exported so RegisterStaffPage (and other pages that need an
 * authenticated actor for principal-gated backend calls) can build one
 * from the current II identity exposed by useAuth().
 */
export function resolveActor(identity?: Identity): Backend | null {
  if (useMock) return mockBackend as unknown as Backend;
  if (!canisterId) return null;
  try {
    return createActor(
      canisterId,
      noopUpload,
      noopDownload,
      identity ? { agentOptions: { identity } } : {},
    );
  } catch {
    return null;
  }
}

/**
 * Sign in a member with phone + password (+ national ID for staff). On
 * success, hydrates the auth store with the MemberSession's principal +
 * patientId + name so the router guards redirect to /member. Returns
 * the SignInResult variant so the page can show the right error message.
 *
 * The `nationalId` parameter is required for staff sign-in (the backend
 * validates it against the stored MemberCredential) and optional for
 * patient/member sign-in — patients pass an empty string and the
 * backend skips the ID check for non-staff credentials. A wrong ID
 * reuses the generic `invalidCredentials` error (no field-specific
 * message), matching the product spec.
 *
 * In mock mode the actor is the mock backend; in live mode the page
 * must pass the actor from useActor(createActor) via the optional
 * fourth argument (the hook can't call useActor outside a component).
 */
export async function signInWithPhone(
  phone: string,
  password: string,
  nationalId: string,
  liveActor?: Backend | null,
): Promise<SignInError | null> {
  const actor = liveActor ?? resolveActor();
  // When the actor cannot be constructed (resolveActor returns null because
  // createActor threw, or no canister id is configured), this is a
  // CONNECTION failure — NOT a "no account found" condition. Returning
  // #memberNotFound here would mislead the user into thinking their phone
  // is unregistered when the real problem is that the service could not be
  // reached. Return the distinct #backendUnavailable variant so the page
  // surfaces a "service could not be reached, try again" message instead.
  if (!actor) return { __kind__: "backendUnavailable" };
  // Defense-in-depth: normalize the phone to canonical +254XXXXXXXXX form
  // before sending to the backend. The backend (and mock) also normalize
  // internally at every lookup site, so this is belt-and-suspenders — but
  // it guarantees the staff lookup below (which keys off the phone) and the
  // hydrated `phone` field on the auth user use the same canonical key the
  // backend stored the credential under.
  const normalizedPhone = normalizePhone(String(phone ?? ""));
  const result = await asNewFeatures(actor).signInWithPassword(
    normalizedPhone,
    String(password ?? ""),
    String(nationalId ?? ""),
  );
  if (result.__kind__ === "err") {
    // Failed sign-in does not touch the session cookie — the existing
    // cookie (if any) belongs to a prior session and is left untouched so
    // a wrong password does not silently de-hydrate a returning device.
    return result.err;
  }
  // Unpack the new SignInResult shape: { session: MemberSession;
  // sessionToken: Text }. The sessionToken is the opaque server-issued
  // token the backend stores in its sessions stable table keyed by phone;
  // the frontend persists it in a secure cookie so the next boot can
  // hydrate via validateSession(token) without re-prompting for the
  // password.
  const { session, sessionToken } = result.ok;
  // session.role is the authoritative role signal from the backend's
  // signInWithPassword dispatch (member / provider / staff). We hydrate the
  // auth store directly from it instead of inferring the role from
  // getMyStaffRegistration / patientQuery / doctorQuery lookups, which was
  // fragile and conflated member + staff + provider credentials.
  //
  //   #member   → registrationRole "member"
  //   #provider → registrationRole "serviceProvider" + providerType (resolved
  //               via a doctor phone-lookup so isFullyRegistered admits them;
  //               falls back to pendingProviderType for pharmacy/hospital/
  //               ambulance, whose records lack a principal field)
  //   #staff    → registrationRole "staff" + staffApprovalStatus fetched via
  //               getMyStaffRegistration (the ONLY remaining use of that
  //               lookup on the phone path — role detection itself comes from
  //               session.role, so a missing staff record no longer surfaces
  //               staffDetectionFailed for non-staff callers)
  const sessionRole = session.role;
  let staffApprovalStatus: StaffRegistrationStatus | undefined;
  if (sessionRole === "staff") {
    try {
      // Staff registration is keyed by normalized phone (not caller
      // principal), so phone-authenticated staff are recognized even though
      // their phone session principal differs from the II principal stored at
      // registration. We only need the approval status here — the role itself
      // is already authoritative from session.role.
      const staffRes = await actor.getMyStaffRegistration(normalizedPhone);
      if (staffRes.__kind__ === "ok") {
        staffApprovalStatus = staffRes.ok.status;
      }
    } catch {
      // Swallow — a missing/throwing staff lookup no longer misroutes the
      // caller: session.role already committed them to the staff interface.
      // The pending/approved gate in SignInPage will send them to
      // /staff/pending when status is undefined (treated as not-yet-approved).
    }
  }
  let providerType: ProviderType | undefined;
  if (sessionRole === "provider") {
    // Resolve the provider's type so isFullyRegistered admits them. The Doctor
    // record has no phone field, so we rely solely on the persisted
    // pendingProviderType set during the provider registration form.
    providerType = useAuthStore.getState().pendingProviderType ?? undefined;
  }
  // NOTE: `role` stays HealthcareRole.patient for non-master callers. The
  // HealthcareRole enum has no `staff` variant, and isFullyRegistered /
  // interfaceFromRole / getRoleHomeRoute all key off `registrationRole` +
  // staffApprovalStatus / providerType, not `role`. The II hydration effect
  // (lines 506-592) sets `role` from roleQuery.data (the backend's
  // authoritative UserRole), which the phone path does not run; patient is
  // the safe baseline that matches the original member behavior.
  let hydratedRole: AppRole = HealthcareRole.patient;
  // Master-admin bootstrap: when the caller supplied a National ID AND the
  // supplied phone matches the master credential (Antony James), call
  // bootstrapMasterAdmin so the backend grants #admin on first sign-in
  // (closing the fresh-canister gap where no one could approve the first
  // admin). On #granted, re-fetch the caller's role via getCallerUserRole so
  // the auth store reflects the newly granted admin role instead of the
  // patient baseline. The bootstrap is idempotent — #alreadyAdmin is a
  // no-op. We probe with the supplied phone (the master's canonical number)
  // so recognizeMaster matches even before a patient profile exists.
  //
  // Gating: runs whenever a National ID is supplied, INDEPENDENT of whether a
  // staff registration record exists. A master signing in before registering
  // as staff must still bootstrap #admin; recognizeMaster gates the actual
  // grant on the phone matching the master credential, so non-master callers
  // with a National ID are no-ops.
  if (nationalId) {
    try {
      const probePhone = normalizedPhone;
      const recognition =
        await asNewFeatures(actor).recognizeMaster(probePhone);
      if (recognition.__kind__ === "master") {
        const bootstrap: BootstrapResult = await asNewFeatures(
          actor,
        ).bootstrapMasterAdmin(String(nationalId ?? ""), probePhone);
        if (bootstrap.__kind__ === "granted") {
          // Re-fetch the authoritative role so the store reflects #admin.
          try {
            const refreshedRole = await actor.getCallerUserRole();
            hydratedRole = refreshedRole as AppRole;
          } catch {
            // Keep the patient baseline if the re-fetch fails — the
            // bootstrap still succeeded on the backend; the next II
            // hydration will pick up the admin role.
          }
        }
      }
    } catch {
      // Bootstrap is best-effort on the phone path. If the actor does not
      // implement bootstrapMasterAdmin (older canister) or the call fails,
      // fall through with the patient baseline so sign-in still succeeds.
    }
  }
  // Purge any prior credential's React Query profile caches + the persisted
  // "phelp-auth" localStorage entry BEFORE hydrating the new phone session.
  // Without this, signing in with a different phone+password (or after a
  // prior II session) would mix the previous user's patient/staff/doctor/
  // master data with the new credential's hydration. The auth-keyed
  // queries will re-fetch against the new principal on next read.
  clearPriorSession();
  // ATOMIC HYDRATION: set the user AND isPhoneAuthenticated=true in a SINGLE
  // Zustand set() call. The previous version called setUser(...) then a
  // separate setState({ isPhoneAuthenticated: true }). Because
  // signInWithPhone is async, those two writes run OUTSIDE React's batching
  // boundary (after the awaited actor call), so Zustand notified
  // subscribers synchronously after setUser — useAuth re-rendered with
  // `user` set but `isPhoneAuthenticated` still false — and the logout
  // effect (gated on `!isAuthenticated && user && !isPhoneAuthenticated`)
  // fired between the two writes, nulling the user before the
  // isPhoneAuthenticated flag could flip. The member was then frozen on the
  // sign-in page (or bounced to /register by the redirect effect seeing a
  // null user). Combining both into one set() guarantees the logout effect
  // never observes the intermediate state.
  useAuthStore.setState({
    user: {
      principal: session.principal.toText(),
      role: hydratedRole,
      name: session.name,
      patientId: session.patientId,
      registrationRole:
        sessionRole === "member"
          ? "member"
          : sessionRole === "provider"
            ? "serviceProvider"
            : "staff",
      providerType,
      staffApprovalStatus,
      phone: normalizedPhone,
    },
    isPhoneAuthenticated: true,
  });
  // Persist the server-issued session token in a secure cookie so the next
  // app boot can hydrate the auth store from validateSession(token) without
  // re-prompting for the password. This replaces the removed plaintext
  // "remember me" localStorage blob — no phone+password is ever stored in
  // the browser; only the opaque server-issued token is persisted, and the
  // backend owns the session record (keyed by phone in stable storage).
  setSessionCookie(sessionToken);
  return null;
}

/**
 * hydrateFromSession — boot-time hydration from the server-issued session
 * cookie. Reads the session cookie; if absent, returns immediately (no
 * cookie = no prior session = render the landing/registration screen). If
 * a token is present, calls the backend's validateSession(token) query;
 * on #ok, hydrates the auth store with the returned MemberSession
 * (deriving registrationRole from session.role/credentialKind exactly as
 * signInWithPhone does) and flips isPhoneAuthenticated=true so the logout
 * effect does not wipe the just-hydrated user. On #err (expired / revoked
 * / not-found / invalid), clears the stale cookie and leaves the store
 * unauthenticated so the user lands on the sign-in page.
 *
 * This runs ONCE on app boot from useAuth()'s mount effect (gated by
 * hydrationAttempted) so a returning authenticated device never sees the
 * landing page flash before the session is validated. The caller wraps
 * the call in setHydrating(true)/setHydrating(false) so the app can
 * render a loading/splash state while the validateSession query is in
 * flight.
 *
 * The actor argument is the same Backend actor useAuth() resolves (mock
 * or live); pages do not call this directly — useAuth()'s boot effect
 * does. Returns a promise so the caller can await it before flipping
 * isHydrating back to false.
 */
export async function hydrateFromSession(actor: Backend | null): Promise<void> {
  const token = getSessionCookie();
  if (!token) return;
  if (!actor) {
    // No actor yet (agent still initializing). Leave the cookie in place;
    // the next boot will retry. Do not clear it — the session may still
    // be valid once the agent is ready.
    return;
  }
  try {
    // The backend is moving validateSession from a query to an update
    // (shared) func so the 90-day rolling expiry refresh is legal on
    // mainnet IC (query calls cannot mutate stable state). Once the
    // backend lands, asNewFeatures(actor).validateSession(token) becomes
    // an update call. Until the regenerated bindings ship the new
    // signature, the call may throw a TypeError ("method not a
    // function" / signature mismatch) — fall back to the existing query
    // path so hydration keeps working across the rollout boundary.
    let result: ValidateSessionResult;
    try {
      result = await asNewFeatures(actor).validateSession(token);
    } catch (e) {
      if (e instanceof TypeError) {
        result = (await actor.validateSession(
          token,
        )) as unknown as ValidateSessionResult;
      } else {
        throw e;
      }
    }
    if (result.__kind__ === "err") {
      // Stale / expired / revoked token — clear the cookie so the next
      // boot does not re-attempt hydration with the same dead token.
      clearSessionCookie();
      return;
    }
    const session: MemberSession = result.ok;
    const sessionRole = session.role;
    // Derive registrationRole from the validated session's role — the
    // authoritative signal from the backend, NOT from per-device pending
    // state. This closes the re-registration bug where registrationRole
    // was previously derived from pendingProviderType / profile lookups
    // that only ran when already authenticated.
    const derivedRegistrationRole: RegistrationRole =
      sessionRole === "member"
        ? "member"
        : sessionRole === "provider"
          ? "serviceProvider"
          : "staff";
    // For staff, fetch the approval status so the pending/approved gate
    // works on the hydrated session (mirrors signInWithPhone). For
    // providers, resolve the providerType from the persisted
    // pendingProviderType (the only source on the phone path for
    // pharmacy/hospital/ambulance, whose records lack a principal field).
    let staffApprovalStatus: StaffRegistrationStatus | undefined;
    if (sessionRole === "staff") {
      try {
        const staffRes = await actor.getMyStaffRegistration(session.phone);
        if (staffRes.__kind__ === "ok") {
          staffApprovalStatus = staffRes.ok.status;
        }
      } catch {
        // Swallow — session.role already committed the caller to the
        // staff interface; the pending/approved gate treats undefined as
        // not-yet-approved and routes to /staff/pending.
      }
    }
    let providerType: ProviderType | undefined;
    if (sessionRole === "provider") {
      providerType = useAuthStore.getState().pendingProviderType ?? undefined;
    }
    // Purge any prior credential's React Query profile caches + the
    // persisted "phelp-auth" localStorage entry BEFORE hydrating the
    // re-validated session so a prior user's profile data does not mix
    // with this session's hydration.
    clearPriorSession();
    useAuthStore.setState({
      user: {
        principal: session.principal.toText(),
        // HealthcareRole.patient is the safe baseline for non-master
        // callers on the phone path (mirrors signInWithPhone). The II
        // hydration effect (lines 506-592) sets `role` from roleQuery.data
        // for II-authenticated sessions; the phone/hydration path does
        // not run that effect.
        role: HealthcareRole.patient,
        name: session.name,
        patientId: session.patientId,
        registrationRole: derivedRegistrationRole,
        providerType,
        staffApprovalStatus,
        phone: session.phone,
      },
      isPhoneAuthenticated: true,
    });
  } catch {
    // validateSession threw (network / agent error) — clear the cookie so
    // a corrupt token does not block the next boot, and leave the store
    // unauthenticated. The user will land on the sign-in page.
    clearSessionCookie();
  }
}

/**
 * revokeBackendSession — fire-and-forget helper that calls the backend's
 * signOut(phone) to revoke the session record in stable storage. Called
 * from useAuth()'s handleSignOut wrapper as a side effect of the
 * synchronous signOut() — the backend revocation is NOT awaited so
 * signOut() stays synchronous void (TopNav/Sidebar/StaffPendingPage's
 * handleSignOut depend on that signature). Errors are swallowed silently
 * so a backend revocation failure does not block the local sign-out
 * (the local store + cookie are already cleared by signOut()).
 */
export function revokeBackendSession(
  phone: string | undefined,
  actor: Backend | null,
): void {
  if (!phone || !actor) return;
  void asNewFeatures(actor)
    .signOut(phone)
    .catch(() => {
      // Swallow — backend revocation is best-effort. The local session
      // state + cookie are already cleared by signOut(); a backend
      // revocation failure does not block the local sign-out.
    });
}

/**
 * Register a member and immediately sign them in. Mirrors the product
 * spec: "After Register as member, immediately sign the user in to
 * member home." Calls registerMember with the optional password (or
 * defaults to the national ID when omitted), then signInWithPassword
 * to hydrate the store. Returns null on success, a SignInError on
 * sign-in failure, or a RegistrationError when the backend rejects the
 * registration (duplicate phone / duplicate national ID / weak password /
 * missing field). The page maps each variant to a user-facing message.
 */
export async function registerAndSignIn(
  name: string,
  phone: string,
  nationalId: string,
  password: string | null,
  liveActor?: Backend | null,
): Promise<SignInError | RegistrationError | null> {
  const actor = liveActor ?? resolveActor();
  // When the actor cannot be constructed (resolveActor returns null because
  // createActor threw, or no canister id is configured), this is a
  // CONNECTION failure — NOT a registration field-validation failure and
  // NOT a "no account found" condition. Returning #memberNotFound (or any
  // RegistrationError variant) here would confuse the user into thinking
  // their registration details are wrong when the real problem is that the
  // service could not be reached. Return the distinct #backendUnavailable
  // variant so the page surfaces a "service could not be reached, try
  // again" message instead.
  if (!actor) return { __kind__: "backendUnavailable" };
  // registerMember accepts { name, phone, nationalId, password: ?Text }.
  // When password is null/empty we pass undefined so the backend defaults
  // to the national ID (mirrors the mock's registerMember logic).
  const pw = password !== null && password !== "" ? password : undefined;
  const regResult: RegistrationResult = await asNewFeatures(
    actor,
  ).registerMember({
    name,
    phone,
    nationalId,
    password: pw,
  });
  if (regResult.__kind__ === "err") return regResult.err;
  // Immediately sign in with the credential we just stored. The
  // effective password is the supplied password or the national ID when
  // the user left it blank. nationalId is passed through so the backend
  // can validate it for staff credentials (members pass it through too —
  // the backend skips the ID check for non-staff credentials).
  const effectivePassword = pw ?? nationalId;
  return signInWithPhone(phone, effectivePassword, nationalId, actor);
}

/**
 * Request a password reset token for the given phone. Returns the
 * ResetToken on success or a ResetError variant on failure. Does NOT
 * mutate the auth store — the ForgotPasswordPage drives the second
 * step (resetPassword) after the user pastes the token.
 */
export async function requestPasswordReset(
  phone: string,
  liveActor?: Backend | null,
): Promise<{ token?: ResetToken; error?: ResetError }> {
  const actor = liveActor ?? resolveActor();
  if (!actor) return { error: { __kind__: "memberNotFound" } };
  const result = await asNewFeatures(actor).requestPasswordReset(
    String(phone ?? ""),
  );
  if (result.__kind__ === "err") return { error: result.err };
  return { token: result.ok };
}

/**
 * Consume a reset token and set a new password. Returns null on
 * success or a ResetError variant on failure. Does NOT sign the user
 * in — the ForgotPasswordPage redirects to /signin after success so
 * the user signs in with the new password.
 */
export async function resetPassword(
  token: string,
  newPassword: string,
  liveActor?: Backend | null,
): Promise<ResetError | null> {
  const actor = liveActor ?? resolveActor();
  if (!actor) return { __kind__: "tokenInvalid" };
  const result = await asNewFeatures(actor).resetPassword(
    String(token ?? ""),
    String(newPassword ?? ""),
  );
  if (result.__kind__ === "err") return result.err;
  return null;
}

/**
 * useAuthenticatedBackend — returns a backend actor that carries the
 * current Internet Identity identity (when authenticated), so backend
 * calls that gate on the caller principal (e.g. registerStaff, which
 * requires a signed-in principal) succeed.
 *
 * This is the authenticated counterpart of hooks/use-backend.ts's
 * useBackend(), which returns an ANONYMOUS actor (useActor(createActor)
 * with no identity injected) and therefore fails principal-gated calls
 * with the backend's "You must be signed in" rejection.
 *
 * Resolves the actor via the same resolveActor(identity) factory the
 * master-admin bootstrap path uses (Version 120 fix): in mock mode
 * returns the mock backend; in live mode constructs a real actor via
 * createActor(canisterId, noopUpload, noopDownload,
 * {agentOptions:{identity}}) so the agent signs calls with the II
 * identity.
 *
 * Returns:
 *   - actor: the authenticated Backend actor, or null when no canister
 *     is configured AND mock mode is off, or when the II identity is not
 *     yet available (not authenticated). In mock mode the mock backend is
 *     returned regardless of auth state so the page renders.
 *   - isAuthenticated: whether the II identity is present (the caller
 *     should gate the submit on this and prompt sign-in when false).
 *   - isInitializing: from the II provider (true while the II agent is
 *     booting).
 *   - login: the II login trigger (so the page can render a sign-in
 *     button that kicks off the II flow without importing useAuth).
 *
 * Pages that need an authenticated actor for principal-gated backend
 * calls should use this hook instead of useBackend(). Pages that only
 * need anonymous reads (e.g. public list queries) can keep useBackend().
 */
export function useAuthenticatedBackend(): {
  actor: Backend | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  login: () => void;
  /**
   * The current Internet Identity principal identity (or undefined in mock
   * mode / before hydration). Pages that gate principal-gated backend
   * calls MUST treat a null/undefined identity as "authenticated actor not
   * ready" — even when isAuthenticated is true — because there is a
   * hydration window where II reports isAuthenticated=true but the
   * identity object has not yet been handed to this hook. Building an
   * actor in that window would produce an ANONYMOUS actor and the backend
   * would reject principal-gated calls (e.g. registerStaff) with
   * #unauthorized. The memoized `actor` below is null until identity is
   * present, so callers can also gate on `actor` directly.
   */
  identity: Identity | undefined;
} {
  // Mirror useAuth()'s mock-mode stub so this hook can be called outside
  // an InternetIdentityProvider in mock mode without throwing. The
  // non-mock path is byte-for-byte identical to useInternetIdentity().
  const [mockAuthed, setMockAuthed] = useState(false);
  const [mockLoggingIn, setMockLoggingIn] = useState(false);
  type InternetIdentityResult = ReturnType<typeof useInternetIdentity>;
  const mockLogin = useCallback(() => {
    setMockLoggingIn(true);
    window.setTimeout(() => {
      setMockAuthed(true);
      setMockLoggingIn(false);
    }, 400);
  }, []);
  const { identity, isAuthenticated, isInitializing, isLoggingIn, login } =
    useMock
      ? {
          identity: undefined as InternetIdentityResult["identity"],
          isAuthenticated: mockAuthed,
          isInitializing: false,
          isLoggingIn: mockLoggingIn,
          login: mockLogin,
        }
      : useInternetIdentity();
  // Build the authenticated actor from the current II identity. In mock
  // mode resolveActor returns the mock backend regardless of identity.
  // useMemo so the actor is stable across re-renders that don't change
  // the identity reference (avoids re-allocating the agent on every
  // render, which would re-trigger any query/mutation keyed on it).
  //
  // MOCK MODE: return the mock backend unconditionally so admin-only
  // hooks (useDataVaultConfig, useSetDataVaultConfig, generateClientApiKey,
  // testApiGatewayConnection, validateQuerySslMode, routeTokenizedPayload)
  // actually fire against the mock backend. Previously the memo gated on
  // `identity ? resolveActor(identity) : null`, but in mock mode identity is
  // always undefined (the mock useAuth stub at line 1443 sets
  // identity: undefined), so the actor was null and every admin-only
  // mutationFn threw "Authentication required" — the Data Vault Save
  // Configuration button appeared dead. resolveActor() already returns the
  // mock backend in mock mode (line 921), so we just need to call it
  // without the identity gate.
  //
  // LIVE MODE HARDENING: return null when identity is absent. There is a
  // hydration window where useInternetIdentity reports isAuthenticated=true
  // but the identity object has not yet been handed to this hook. Previously
  // resolveActor(identity ?? undefined) received undefined in that window
  // and built an ANONYMOUS actor (createActor with no agentOptions.identity),
  // so principal-gated backend calls (registerStaff) were rejected with
  // #unauthorized even though the user believed they were signed in. By
  // gating the live-mode memo on identity presence, the actor stays null
  // until the authenticated identity is actually available — the
  // mutationFn's existing `if (!actor) throw new Error("Backend not ready")`
  // guard then prevents the call from firing with a stale anonymous actor.
  // Callers can also gate the submit button on `actor` (or `identity`)
  // directly.
  const actor = useMemo(
    () => (useMock ? resolveActor() : identity ? resolveActor(identity) : null),
    [identity],
  );
  return {
    actor,
    isAuthenticated,
    isInitializing,
    isLoggingIn,
    login,
    identity: identity ?? undefined,
  };
}
