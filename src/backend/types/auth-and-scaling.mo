// Auth-and-scaling domain types.
//
// This domain layers production-correctness and client-side caching
// concerns on top of the existing auth-credentials and auth-registration
// domains WITHOUT changing any existing type, SessionRecord shape,
// SignInResult shape, or AuthError variant. Only NEW types and NEW
// endpoint variants are introduced here.
//
// Scope (per the build contract):
//   1. validateSession rolling-expiry refresh moves from a query func to
//      an update (shared) func so the sessions map mutation is legal on
//      mainnet IC. A read-only query variant `peekSession` returns the
//      session WITHOUT refreshing expiry, for non-mutating boot checks.
//   2. A unified instant duplicate-account query endpoint
//      `checkDuplicateAccount` covering member + provider + staff
//      account spaces in one fast query call (the existing
//      checkDuplicatePhone / checkMemberRegistrationDuplicates /
//      checkProviderRegistrationDuplicates remain unchanged).
//   3. A query-vs-update call-discipline contract note (see
//      lib/auth-and-scaling.mo `callKindNote`).
//   4. Cache-busting query endpoints that bulk-fetch ICD-11 codes, SHA
//      intervention codes (tariffs), and KMHFL facility lists for
//      client-side caching. These return the full dataset (or a
//      versioned snapshot) so the frontend can cache and refresh daily.
//      Existing single-item lookup endpoints are NOT changed.
//
// This module is purely additive — it re-exports the existing auth
// types so the lib/mixin can reference them through one import and
// declares only the new types the new endpoints need.

import AuthCredentialsTypes "auth-credentials";
import AuthRegistrationTypes "auth-registration";
import Common "common";
import HieTypes "hie";

module {
  // --- Re-exports of preserved existing types (no shape changes) ---
  public type Timestamp = Common.Timestamp;
  public type PatientId = Common.PatientId;
  public type PharmacyId = Common.PharmacyId;

  public type MemberCredential = AuthCredentialsTypes.MemberCredential;
  public type SessionRecord = AuthCredentialsTypes.SessionRecord;
  public type MemberSession = AuthCredentialsTypes.MemberSession;
  public type SignInResult = AuthCredentialsTypes.SignInResult;
  public type AuthError = AuthCredentialsTypes.AuthError;
  public type AuthResult<T> = AuthCredentialsTypes.AuthResult<T>;
  public type CredentialKind = AuthCredentialsTypes.CredentialKind;

  public type DuplicateCheckResult = AuthRegistrationTypes.DuplicateCheckResult;
  public type DuplicateField = AuthRegistrationTypes.DuplicateField;

  public type Icd11Code = HieTypes.Icd11Code;
  public type InterventionCode = HieTypes.InterventionCode;

  // --- New types introduced by this domain ---

  /// The account space a duplicate-account check should scan. The unified
  /// `checkDuplicateAccount` endpoint accepts this so the frontend can
  /// request a single combined scan (#all) or a targeted scan
  /// (#memberOnly / #providerOnly / #staffOnly) on field blur.
  public type AccountSpace = {
    #member;
    #provider;
    #staff;
    #all;
  };

  /// The identifier kind the frontend is checking on field blur. `#phone`
  /// covers the phone-number field; `#email` is reserved for the future
  /// email-based duplicate check (the current backend stores no email on
  /// member/provider/staff credentials, so an #email check returns #ok
  /// until email is added to the schema — the endpoint is wired now so
  /// the frontend does not need a second round-trip later).
  public type DuplicateIdentifier = {
    #phone;
    #email;
  };

  /// Input for the unified `checkDuplicateAccount` query. `identifier`
  /// names the field being checked; `value` is the raw user-entered
  /// value (the lib normalizes phone the same way the credential store
  /// does so the check matches stored keys); `space` selects which
  /// account spaces to scan.
  public type DuplicateAccountInput = {
    identifier : DuplicateIdentifier;
    value : Text;
    space : AccountSpace;
  };

  /// A versioned snapshot of a cacheable dataset. `version` is a
  /// monotonically increasing Nat the backend bumps whenever the
  /// underlying dataset changes (admin adds an intervention code, the
  /// ICD-11 seed table is re-seeded, the KMHFL facility list is
  /// refreshed). The frontend stores the last-seen `version` alongside
  /// its cached copy and passes it to the next `listXxxSnapshot` call
  /// so the backend can short-circuit with an empty payload when the
  /// client cache is already current (the `unchanged` flag is set to
  /// true and `entries` is empty in that case).
  public type Snapshot<T> = {
    version : Nat;
    unchanged : Bool;
    entries : [T];
  };

  /// A KMHFL facility list entry surfaced by the cache-busting
  /// `listKmhflFacilitiesSnapshot` query. The KMHFL facility list is
  /// sourced from the existing facility-onboarding registry lookups;
  /// this snapshot type carries the fields the frontend caches for the
  /// facility-onboarding wizard's Step A autocomplete (facility name,
  /// MFL/FID code, level, region, KEPH level). It is a flat,
  /// client-cacheable projection of the existing
  /// FacilityRegistryResult — no new backend storage is introduced.
  public type KmhflFacilityEntry = {
    fid : Text;
    facilityName : Text;
    facilityLevel : Text;
    region : Text;
    kephLevel : Text;
  };

  /// The call kind of a public canister function. Used by the
  /// `callKindNote` contract note so the frontend can audit which
  /// endpoints are query calls (read-only, replicated, fast) vs update
  /// calls (transactional, state-mutating, slower).
  public type CallKind = {
    #queryKind;
    #updateKind;
  };

  /// A single entry in the query-vs-update call-discipline contract
  /// note. `funcName` is the public canister method name; `kind` is its
  /// call kind; `rationale` is a short human-readable note explaining
  /// why the call kind is correct for that endpoint.
  public type CallKindEntry = {
    funcName : Text;
    kind : CallKind;
    rationale : Text;
  };

  /// The full query-vs-update call-discipline contract note. Lists
  /// every public function exposed by the auth-and-scaling domain
  /// mixins plus the relevant existing auth functions whose call kind
  /// changed in this build (validateSession moved from query to
  /// update). The frontend reads this once at boot so the
  /// AI Provider Status diagnostic card and the request-queue can
  /// route read-only actions to query calls and transactional state
  /// changes to update calls without a hardcoded mapping.
  public type CallKindNote = {
    entries : [CallKindEntry];
  };
};
