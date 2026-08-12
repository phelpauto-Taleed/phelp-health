// Auth-and-scaling domain public API mixin.
//
// Exposes the new production-correctness and client-side caching
// endpoints as public canister methods. The mixin receives the stable
// maps it needs from the composition root (main.mo): the sessions map
// (for peekSession / validateSession), the patient / pharmacy / staff
// registration maps (for the unified duplicate-account check), and the
// ICD-11 / intervention-code / facility-onboarding maps (for the
// cache-busting bulk-fetch snapshots).
//
// Call-kind discipline (enforced here, documented in
// lib/auth-and-scaling.mo `callKindNote`):
//   - Query (read-only): peekSession, checkDuplicateAccount,
//     listIcd11Snapshot, listInterventionCodesSnapshot,
//     listKmhflFacilitiesSnapshot, callKindNote.
//   - Update (state-mutating): validateSession (MOVED from query so
//     the sessions map mutation is legal on mainnet IC).

import Map "mo:core/Map";

import Common "../types/common";
import PatientTypes "../types/patient";
import PharmacyTypes "../types/pharmacy";
import RegistrationTypes "../types/registration";
import AuthCredentialsTypes "../types/auth-credentials";
import AuthRegistrationTypes "../types/auth-registration";
import HieTypes "../types/hie";
import FacilityOnboardingTypes "../types/facility-onboarding";
import AuthAndScalingTypes "../types/auth-and-scaling";
import AuthAndScalingLib "../lib/auth-and-scaling";

mixin (
  sessions : Map.Map<Text, AuthCredentialsTypes.SessionRecord>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
  staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
  icd11Codes : Map.Map<Text, HieTypes.Icd11Code>,
  interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
  facilityOnboardings : Map.Map<FacilityOnboardingTypes.FacilityOnboardingId, FacilityOnboardingTypes.FacilityOnboarding>,
) {
  /// Read-only session lookup WITHOUT refreshing the rolling expiry.
  /// Returns the MemberSession payload when the token matches a live
  /// session record and `now < expiresAt`; returns #sessionExpired when
  /// the matched record is past its expiry (the record is NOT revoked
  /// here — only the update-path validateSession revokes expired
  /// records); returns #sessionNotFound when no record matches the
  /// token.
  ///
  /// This is the query the frontend calls on app boot for a
  /// non-mutating hydration check. The mutating validateSession
  /// (update call) remains the path that refreshes the 90-day rolling
  /// expiry.
  public query func peekSession(
    sessionToken : Text,
  ) : async AuthCredentialsTypes.AuthResult<AuthCredentialsTypes.MemberSession> {
    AuthAndScalingLib.peekSession(sessions, sessionToken);
  };

  /// Validate a presented session token AND refresh the 90-day rolling
  /// expiry. This is the UPDATE (shared) version of the former query
  /// `validateSession` — the sessions map mutation (refreshing
  /// lastActivityAt / expiresAt, revoking expired records) is now
  /// legal on mainnet IC because this is an update call, not a query.
  /// The SessionRecord return shape and the 90-day rolling expiry
  /// behavior are preserved exactly — only the call kind changed
  /// (query -> update).
  ///
  /// The frontend's persistent session cookie is presented to this
  /// method on every boot / page reload to hydrate the authenticated
  /// user AND keep active users logged in indefinitely. Use
  /// `peekSession` for non-mutating boot checks that must not refresh
  /// the expiry (e.g. the AI Provider Status diagnostic card).
  public shared func validateSession(
    sessionToken : Text,
  ) : async AuthCredentialsTypes.AuthResult<AuthCredentialsTypes.MemberSession> {
    AuthAndScalingLib.refreshSession(sessions, sessionToken);
  };

  /// Unified instant duplicate-account query. Scans the requested
  /// account spaces (member + provider + staff) for a collision on the
  /// supplied identifier (phone or email). Fast query call suitable
  /// for the frontend's on-field-blur duplicate check. Returns
  /// `#duplicate:{field,message}` with a ready-to-show message
  /// directing the user to sign in when a collision is found.
  public query func checkDuplicateAccount(
    input : AuthAndScalingTypes.DuplicateAccountInput,
  ) : async AuthRegistrationTypes.DuplicateCheckResult {
    AuthAndScalingLib.checkDuplicateAccount(
      patients, pharmacies, staffRegistrationRequests, input,
    );
  };

  /// Cache-busting bulk fetch of the ICD-11 code table. Returns a
  /// versioned snapshot of the full dataset so the frontend can cache
  /// it client-side and refresh daily. When the supplied `sinceVersion`
  /// matches the current backend version, `unchanged` is true and
  /// `entries` is empty so the client keeps its cached copy. Query
  /// call (read-only). Does NOT change the existing single-item
  /// `searchIcd11` / `validateIcd11Code` endpoints.
  public query func listIcd11Snapshot(
    sinceVersion : Nat,
  ) : async AuthAndScalingTypes.Snapshot<HieTypes.Icd11Code> {
    AuthAndScalingLib.listIcd11Snapshot(icd11Codes, sinceVersion);
  };

  /// Cache-busting bulk fetch of the SHA intervention code (tariff)
  /// table. Returns a versioned snapshot of the full dataset so the
  /// frontend can cache the SHA tariff schedule client-side and
  /// refresh daily. When the supplied `sinceVersion` matches the
  /// current backend version, `unchanged` is true and `entries` is
  /// empty. Query call (read-only). Does NOT change the existing
  /// single-item `getInterventionCode` / `listInterventionCodes`
  /// endpoints.
  public query func listInterventionCodesSnapshot(
    sinceVersion : Nat,
  ) : async AuthAndScalingTypes.Snapshot<HieTypes.InterventionCode> {
    AuthAndScalingLib.listInterventionCodesSnapshot(interventionCodes, sinceVersion);
  };

  /// Cache-busting bulk fetch of the KMHFL facility list. Returns a
  /// versioned snapshot of the cached facility-onboarding registry
  /// lookups so the frontend can cache the KMHFL facility list
  /// client-side and refresh daily. When the supplied `sinceVersion`
  /// matches the current backend version, `unchanged` is true and
  /// `entries` is empty. Query call (read-only). Does NOT change the
  /// existing single-item `lookupFacilityByMfl` endpoint.
  public query func listKmhflFacilitiesSnapshot(
    sinceVersion : Nat,
  ) : async AuthAndScalingTypes.Snapshot<AuthAndScalingTypes.KmhflFacilityEntry> {
    AuthAndScalingLib.listKmhflFacilitiesSnapshot(facilityOnboardings, sinceVersion);
  };

  /// The query-vs-update call-discipline contract note. Lists every
  /// public function exposed by the auth-and-scaling domain mixins
  /// plus the relevant existing auth functions whose call kind changed
  /// in this build (validateSession moved from query to update). The
  /// frontend reads this once at boot so the AI Provider Status
  /// diagnostic card and the request-queue can route read-only actions
  /// to query calls and transactional state changes to update calls
  /// without a hardcoded mapping. Query call (read-only).
  public query func callKindNote() : async AuthAndScalingTypes.CallKindNote {
    AuthAndScalingLib.callKindNote();
  };
};
