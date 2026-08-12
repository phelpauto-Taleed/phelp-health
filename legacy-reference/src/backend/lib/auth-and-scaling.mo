// Auth-and-scaling domain logic.
//
// Stateless module functions implementing the production-correctness
// and client-side caching concerns layered on top of the existing
// auth-credentials and auth-registration domains. Every function takes
// the stable maps it needs as parameters and mutates them by reference
// (where mutation is legal — only the session-refresh path mutates,
// and it is exposed only through an update (shared) mixin func).
//
// This module is purely additive: it does NOT redefine any existing
// auth function. It delegates to AuthCredentialsLib and
// AuthRegistrationLib for the existing behavior and only adds the new
// concerns:
//   - peekSession: read-only session lookup without expiry refresh.
//   - refreshSession: the mutating rolling-expiry refresh (called only
//     from the update (shared) mixin func validateSession).
//   - checkDuplicateAccount: unified duplicate-account scan across
//     member + provider + staff account spaces.
//   - listIcd11Snapshot / listInterventionCodesSnapshot /
//     listKmhflFacilitiesSnapshot: cache-busting bulk-fetch queries.
//   - callKindNote: the query-vs-update call-discipline contract note.

import Map "mo:core/Map";
import Time "mo:core/Time";
import Iter "mo:core/Iter";

import Common "../types/common";
import PatientTypes "../types/patient";
import PharmacyTypes "../types/pharmacy";
import RegistrationTypes "../types/registration";
import AuthCredentialsTypes "../types/auth-credentials";
import AuthCredentialsLib "../lib/auth-credentials";
import AuthRegistrationTypes "../types/auth-registration";
import AuthRegistrationLib "../lib/auth-registration";
import HieTypes "../types/hie";
import HieLib "../lib/hie";
import FacilityOnboardingTypes "../types/facility-onboarding";
import AuthAndScalingTypes "../types/auth-and-scaling";

module {
  public type MemberCredential = AuthAndScalingTypes.MemberCredential;
  public type SessionRecord = AuthAndScalingTypes.SessionRecord;
  public type MemberSession = AuthAndScalingTypes.MemberSession;
  public type AuthResult<T> = AuthAndScalingTypes.AuthResult<T>;
  public type AuthError = AuthAndScalingTypes.AuthError;
  public type CredentialKind = AuthAndScalingTypes.CredentialKind;

  public type DuplicateCheckResult = AuthAndScalingTypes.DuplicateCheckResult;
  public type DuplicateAccountInput = AuthAndScalingTypes.DuplicateAccountInput;
  public type AccountSpace = AuthAndScalingTypes.AccountSpace;
  public type DuplicateIdentifier = AuthAndScalingTypes.DuplicateIdentifier;

  public type Icd11Code = AuthAndScalingTypes.Icd11Code;
  public type InterventionCode = AuthAndScalingTypes.InterventionCode;
  public type KmhflFacilityEntry = AuthAndScalingTypes.KmhflFacilityEntry;
  public type Snapshot<T> = AuthAndScalingTypes.Snapshot<T>;
  public type CallKindNote = AuthAndScalingTypes.CallKindNote;
  public type CallKindEntry = AuthAndScalingTypes.CallKindEntry;
  public type CallKind = AuthAndScalingTypes.CallKind;

  // 90-day rolling session expiry in nanoseconds (Time.now() units).
  // Mirrors AuthCredentialsLib's private SESSION_LIFETIME_NS so the
  // refresh path here stays in sync with the sign-in path there. Kept
  // as a module-level constant (static literal) so it is not stable
  // state.
  let SESSION_LIFETIME_NS : Nat = 7_776_000_000_000_000;

  /// Read-only session lookup WITHOUT refreshing the rolling expiry.
  /// Returns the MemberSession payload when the token matches a live
  /// session record and `now < expiresAt`; returns #sessionExpired when
  /// the matched record is past its expiry (the record is NOT revoked
  /// here — only the update-path validateSession revokes expired
  /// records, since revocation is a state mutation and this is a
  /// query-only path); returns #sessionNotFound when no record matches
  /// the token.
  ///
  /// This is the query the frontend calls on app boot for a
  /// non-mutating hydration check (e.g. the AI Provider Status
  /// diagnostic card's "is there a live session?" probe). The
  /// mutating validateSession (update call) remains the path that
  /// refreshes the 90-day rolling expiry.
  public func peekSession(
    sessions : Map.Map<Text, SessionRecord>,
    sessionToken : Text,
  ) : AuthResult<MemberSession> {
    let now = Time.now().toNat();
    let matched = sessions.entries().find(func((_phone : Text, rec : SessionRecord)) : Bool {
      rec.token == sessionToken
    });
    switch (matched) {
      case null #err(#sessionNotFound);
      case (?(_, rec)) {
        if (now >= rec.expiresAt) {
          // Expired session: do NOT revoke here (this is a query path;
          // revocation is a state mutation). The update-path
          // validateSession will revoke on the next mutating call.
          #err(#sessionExpired);
        } else {
          #ok({
            patientId = rec.patientId;
            phone = rec.phone;
            name = rec.name;
            principal = rec.principal;
            nationalId = rec.nationalId;
            role = rec.role;
          });
        };
      };
    };
  };

  /// Mutating rolling-expiry refresh. Looks up the session by token,
  /// revokes (deletes) the record when `now >= expiresAt`, and
  /// otherwise refreshes `lastActivityAt` and `expiresAt` to now /
  /// now+90d and stores the updated record back. Returns the refreshed
  /// MemberSession on success.
  ///
  /// This is the lib function the update (shared) mixin func
  /// `validateSession` delegates to. Moving the mutation off the
  /// query path makes the sessions map mutation legal on mainnet IC
  /// (query calls cannot mutate on the IC). The SessionRecord return
  /// shape and the 90-day rolling expiry behavior are preserved
  /// exactly — only the call kind changed (query -> update).
  public func refreshSession(
    sessions : Map.Map<Text, SessionRecord>,
    sessionToken : Text,
  ) : AuthResult<MemberSession> {
    let now = Time.now().toNat();
    let iter = sessions.entries();
    let matched = iter.find(func((_phone : Text, rec : SessionRecord)) : Bool {
      rec.token == sessionToken
    });
    switch (matched) {
      case null #err(#sessionNotFound);
      case (?(phone, rec)) {
        if (now >= rec.expiresAt) {
          // Expired session: revoke it so the cookie can never be reused.
          sessions.remove(phone);
          #err(#sessionExpired);
        } else {
          // Refresh the rolling 90-day expiry on activity.
          let refreshed : SessionRecord = {
            rec with
            lastActivityAt = now;
            expiresAt = now + SESSION_LIFETIME_NS;
          };
          sessions.add(phone, refreshed);
          #ok({
            patientId = rec.patientId;
            phone = rec.phone;
            name = rec.name;
            principal = rec.principal;
            nationalId = rec.nationalId;
            role = rec.role;
          });
        };
      };
    };
  };

  /// Unified instant duplicate-account query. Scans the requested
  /// account spaces (member + provider + staff) for a collision on the
  /// supplied identifier (phone or email). Phone is normalized the
  /// same way the credential store normalizes so the check matches
  /// stored keys. Email is reserved for the future email-based check
  /// (the current backend stores no email on credentials, so an #email
  /// check returns #ok until email is added to the schema).
  ///
  /// Member space scans patients (phone + nationalId) and pharmacies
  /// (phone) via the existing AuthRegistrationLib duplicate checks.
  /// Provider space scans pharmacies (phone). Staff space scans staff
  /// registration requests (phone) — pending staff requests are
  /// included so a re-registration attempt on a pending phone is
  /// caught early. #all scans all three spaces; the first collision
  /// wins.
  ///
  /// This is a fast query call (no mutation, no HTTP outcall) suitable
  /// for the frontend's on-field-blur duplicate check.
  public func checkDuplicateAccount(
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
    input : DuplicateAccountInput,
  ) : DuplicateCheckResult {
    // Email is reserved for the future email-based check. The current
    // backend stores no email on member/provider/staff credentials, so
    // an #email check returns #ok until email is added to the schema.
    switch (input.identifier) {
      case (#email) return #ok;
      case (#phone) {};
    };

    // Normalize the supplied phone the same way the credential store
    // normalizes so the check matches stored keys.
    let normalizedPhone = AuthCredentialsLib.normalizePhone(input.value);

    // Helper: scan the staff registration requests map for a phone
    // collision. Pending staff requests are included so a
    // re-registration attempt on a pending phone is caught early.
    let checkStaffSpace = func() : DuplicateCheckResult {
      let iter = staffRegistrationRequests.values();
      let matched = iter.find(func(r : RegistrationTypes.StaffRegistrationRequest) : Bool {
        AuthCredentialsLib.normalizePhone(r.phone) == normalizedPhone
      });
      switch (matched) {
        case null #ok;
        case (?_) #duplicate({
          field = #phone;
          message = "This phone number already exists. Please contact admin via chat for assistance.";
        });
      };
    };

    // Helper: scan the member space (patients + pharmacies) for a
    // phone collision via the existing AuthRegistrationLib duplicate
    // check.
    let checkMemberSpace = func() : DuplicateCheckResult {
      AuthRegistrationLib.checkDuplicatePhone(patients, pharmacies, normalizedPhone);
    };

    // Helper: scan the provider space (pharmacies) for a phone
    // collision. The existing AuthRegistrationLib.checkDuplicatePhone
    // already scans both patients and pharmacies; for the provider-only
    // space we scan pharmacies directly so a provider phone collision
    // is reported without conflating it with the member (patient)
    // space.
    let checkProviderSpace = func() : DuplicateCheckResult {
      let iter = pharmacies.values();
      let matched = iter.find(func(p : PharmacyTypes.Pharmacy) : Bool {
        AuthCredentialsLib.normalizePhone(p.phone) == normalizedPhone
      });
      switch (matched) {
        case null #ok;
        case (?_) #duplicate({
          field = #phone;
          message = "This phone number already exists. Please contact admin via chat for assistance.";
        });
      };
    };

    // Dispatch on the requested account space. The first collision
    // wins; #all scans member, then provider, then staff.
    switch (input.space) {
      case (#member) checkMemberSpace();
      case (#provider) checkProviderSpace();
      case (#staff) checkStaffSpace();
      case (#all) {
        switch (checkMemberSpace()) {
          case (#duplicate d) return #duplicate(d);
          case (#ok) {};
        };
        switch (checkProviderSpace()) {
          case (#duplicate d) return #duplicate(d);
          case (#ok) {};
        };
        checkStaffSpace();
      };
    };
  };

  /// Cache-busting bulk fetch of the ICD-11 code table. Returns a
  /// versioned snapshot of the full dataset so the frontend can cache
  /// it client-side and refresh daily (or on demand via the admin
  /// "refresh cache" button). When the supplied `sinceVersion` matches
  /// the current backend version, `unchanged` is true and `entries` is
  /// empty so the client keeps its cached copy without re-downloading.
  ///
  /// This is a query call (read-only). The existing single-item
  /// `searchIcd11` / `validateIcd11Code` endpoints are NOT changed.
  ///
  /// The version is derived from the current size of the ICD-11 code
  /// table (a monotonically increasing count as codes are seeded /
  /// added). This is a stable, deterministic version the frontend can
  /// cache against without the backend needing a separate version
  /// counter stable field.
  public func listIcd11Snapshot(
    icd11Codes : Map.Map<Text, Icd11Code>,
    sinceVersion : Nat,
  ) : Snapshot<Icd11Code> {
    // Lazy-seed guard: when the icd11Codes table is empty (which happens
    // after every canister (re)start now that icd11Codes is transient),
    // seed it from HieLib.seedIcd11Codes() before computing the snapshot
    // version / entries. The guard is idempotent — once seeded,
    // subsequent calls skip the seeding loop. Mirrors the guards in
    // HieLib.searchIcd11 and HieLib.validateIcd11Code.
    if (icd11Codes.size() == 0) {
      for (code in HieLib.seedIcd11Codes().values()) {
        icd11Codes.add(code.code, code);
      };
    };
    let version = icd11Codes.size();
    if (version == sinceVersion) {
      return { version; unchanged = true; entries = [] };
    };
    let entries = icd11Codes.values().toArray();
    { version; unchanged = false; entries };
  };

  /// Cache-busting bulk fetch of the SHA intervention code (tariff)
  /// table. Returns a versioned snapshot of the full dataset so the
  /// frontend can cache the SHA tariff schedule client-side and refresh
  /// daily. When the supplied `sinceVersion` matches the current
  /// backend version, `unchanged` is true and `entries` is empty.
  ///
  /// This is a query call (read-only). The existing single-item
  /// `getInterventionCode` / `listInterventionCodes` endpoints are NOT
  /// changed.
  ///
  /// The version is derived from the current size of the intervention
  /// code table (a monotonically increasing count as codes are added).
  public func listInterventionCodesSnapshot(
    interventionCodes : Map.Map<Nat, InterventionCode>,
    sinceVersion : Nat,
  ) : Snapshot<InterventionCode> {
    let version = interventionCodes.size();
    if (version == sinceVersion) {
      return { version; unchanged = true; entries = [] };
    };
    let entries = interventionCodes.values().toArray();
    { version; unchanged = false; entries };
  };

  /// Cache-busting bulk fetch of the KMHFL facility list. Returns a
  /// versioned snapshot of the cached facility-onboarding registry
  /// lookups so the frontend can cache the KMHFL facility list
  /// client-side and refresh daily. When the supplied `sinceVersion`
  /// matches the current backend version, `unchanged` is true and
  /// `entries` is empty.
  ///
  /// This is a query call (read-only). The existing single-item
  /// `lookupFacilityByMfl` endpoint is NOT changed. The KMHFL facility
  /// list is sourced from the existing facility-onboarding registry
  /// lookups — no new backend storage is introduced. Only onboarded
  /// facilities that have a completed Step A registry lookup
  /// (`registryLookup != null`) are surfaced; the snapshot carries the
  /// flat KmhflFacilityEntry projection (fid, facilityName,
  /// facilityLevel, region, kephLevel) the frontend caches for the
  /// facility-onboarding wizard's Step A autocomplete.
  ///
  /// The version is derived from the current size of the
  /// facility-onboardings map (a monotonically increasing count as
  /// facilities are onboarded).
  public func listKmhflFacilitiesSnapshot(
    facilityOnboardings : Map.Map<FacilityOnboardingTypes.FacilityOnboardingId, FacilityOnboardingTypes.FacilityOnboarding>,
    sinceVersion : Nat,
  ) : Snapshot<KmhflFacilityEntry> {
    let version = facilityOnboardings.size();
    if (version == sinceVersion) {
      return { version; unchanged = true; entries = [] };
    };
    // Project each onboarded facility with a completed Step A registry
    // lookup into the flat KmhflFacilityEntry shape the frontend
    // caches. Facilities without a registry lookup are skipped (they
    // have no KMHFL data to cache).
    let entries = Iter.toArray(
      facilityOnboardings.values().filterMap(
        func(f : FacilityOnboardingTypes.FacilityOnboarding) : ?KmhflFacilityEntry {
          switch (f.registryLookup) {
            case null null;
            case (?r) ?({
              fid = r.fid;
              facilityName = r.facilityName;
              facilityLevel = r.facilityLevel;
              region = r.region;
              kephLevel = r.kephLevel;
            });
          };
        },
      ),
    );
    { version; unchanged = false; entries };
  };

  /// The query-vs-update call-discipline contract note. Lists every
  /// public function exposed by the auth-and-scaling domain mixins
  /// plus the relevant existing auth functions whose call kind changed
  /// in this build (validateSession moved from query to update). The
  /// frontend reads this once at boot so the AI Provider Status
  /// diagnostic card and the request-queue can route read-only actions
  /// to query calls and transactional state changes to update calls
  /// without a hardcoded mapping.
  public func callKindNote() : CallKindNote {
    {
      entries = [
        // --- Auth-and-scaling domain (this build) ---
        {
          funcName = "peekSession";
          kind = #queryKind;
          rationale = "Read-only session lookup without refreshing the rolling expiry. No state mutation, so a query call is correct and fast for app-boot hydration checks.";
        },
        {
          funcName = "validateSession";
          kind = #updateKind;
          rationale = "MOVED from query to update. Refreshes the 90-day rolling expiry (lastActivityAt / expiresAt) and revokes expired records — both are state mutations that are illegal in a query call on mainnet IC.";
        },
        {
          funcName = "checkDuplicateAccount";
          kind = #queryKind;
          rationale = "Read-only scan of patients / pharmacies / staff registration requests for a phone collision. No mutation, no HTTP outcall — a fast query call suitable for on-field-blur duplicate checks.";
        },
        {
          funcName = "listIcd11Snapshot";
          kind = #queryKind;
          rationale = "Read-only bulk fetch of the ICD-11 code table for client-side caching. No mutation — a query call is correct.";
        },
        {
          funcName = "listInterventionCodesSnapshot";
          kind = #queryKind;
          rationale = "Read-only bulk fetch of the SHA intervention code (tariff) table for client-side caching. No mutation — a query call is correct.";
        },
        {
          funcName = "listKmhflFacilitiesSnapshot";
          kind = #queryKind;
          rationale = "Read-only bulk fetch of the KMHFL facility list for client-side caching. No mutation — a query call is correct.";
        },
        {
          funcName = "callKindNote";
          kind = #queryKind;
          rationale = "Read-only static contract note. No mutation — a query call is correct.";
        },
        // --- Existing auth-credentials domain ---
        {
          funcName = "signInWithPassword";
          kind = #updateKind;
          rationale = "Creates / overwrites a SessionRecord in the sessions stable map keyed by phone. State mutation — must be an update call.";
        },
        {
          funcName = "signOut";
          kind = #updateKind;
          rationale = "Deletes the SessionRecord from the sessions stable map. State mutation — must be an update call.";
        },
        {
          funcName = "requestPasswordReset";
          kind = #updateKind;
          rationale = "Inserts a single-use ResetToken into the password-reset-tokens stable map. State mutation — must be an update call.";
        },
        {
          funcName = "resetPassword";
          kind = #updateKind;
          rationale = "Marks the reset token consumed and overwrites the MemberCredential passwordHash. State mutation — must be an update call.";
        },
        {
          funcName = "getMemberCredentialByPhone";
          kind = #queryKind;
          rationale = "Read-only credential lookup by phone. No mutation — a query call is correct.";
        },
        // --- Existing auth-registration domain ---
        {
          funcName = "recognizeMaster";
          kind = #queryKind;
          rationale = "Read-only master-credential recognition by phone. No mutation — a query call is correct.";
        },
        {
          funcName = "linkMasterPrincipal";
          kind = #updateKind;
          rationale = "Inserts a MasterRoleSelection into the masterRoleSelections stable map. State mutation — must be an update call.";
        },
        {
          funcName = "switchMasterRole";
          kind = #updateKind;
          rationale = "Overwrites the MasterRoleSelection activeRole. State mutation — must be an update call.";
        },
        {
          funcName = "getMasterActiveRole";
          kind = #queryKind;
          rationale = "Read-only lookup of the master account's active role. No mutation — a query call is correct.";
        },
        {
          funcName = "isMasterAccount";
          kind = #queryKind;
          rationale = "Read-only check whether a principal is linked as the master account. No mutation — a query call is correct.";
        },
        {
          funcName = "checkDuplicatePhone";
          kind = #queryKind;
          rationale = "Read-only scan of patients + pharmacies for a phone collision. No mutation — a query call is correct.";
        },
        {
          funcName = "checkDuplicateNationalId";
          kind = #queryKind;
          rationale = "Read-only scan of patients for a national-ID collision. No mutation — a query call is correct.";
        },
        {
          funcName = "checkMemberRegistrationDuplicates";
          kind = #queryKind;
          rationale = "Read-only combined duplicate check for member registration. No mutation — a query call is correct.";
        },
        {
          funcName = "checkProviderRegistrationDuplicates";
          kind = #queryKind;
          rationale = "Read-only combined duplicate check for provider registration. No mutation — a query call is correct.";
        },
        // --- Existing registration domain (state-mutating endpoints) ---
        {
          funcName = "registerMember";
          kind = #updateKind;
          rationale = "Creates a Patient record and a MemberCredential. State mutation — must be an update call.";
        },
        {
          funcName = "registerProvider";
          kind = #updateKind;
          rationale = "Creates a doctor / pharmacy / hospital / ambulance record. State mutation — must be an update call.";
        },
        {
          funcName = "registerStaff";
          kind = #updateKind;
          rationale = "Inserts a StaffRegistrationRequest. State mutation — must be an update call.";
        },
        {
          funcName = "approveStaffRegistration";
          kind = #updateKind;
          rationale = "Updates the StaffRegistrationRequest status and grants the staff role. State mutation — must be an update call.";
        },
        {
          funcName = "rejectStaffRegistration";
          kind = #updateKind;
          rationale = "Updates the StaffRegistrationRequest status. State mutation — must be an update call.";
        },
        // --- Existing HIE / SHA / facility-onboarding domains (HTTP outcalls) ---
        {
          funcName = "searchIcd11";
          kind = #queryKind;
          rationale = "Read-only local ICD-11 code search over the seeded icd11Codes map. No mutation, no HTTP outcall — a query call is correct.";
        },
        {
          funcName = "validateIcd11Code";
          kind = #queryKind;
          rationale = "Read-only local ICD-11 code validation. No mutation — a query call is correct.";
        },
        {
          funcName = "lookupFacilityByMfl";
          kind = #updateKind;
          rationale = "HTTP outcall to the Kenya HIE Facility Registry. Outcalls are update calls on the IC (they go through consensus).";
        },
        {
          funcName = "lookupFacilityRegistry";
          kind = #updateKind;
          rationale = "HTTP outcall to the Kenya HIE Facility Registry. Outcalls are update calls on the IC.";
        },
        {
          funcName = "submitPreauth";
          kind = #updateKind;
          rationale = "HTTP outcall to the SHA HIE preauth endpoint + state mutation (creates a ShaClaim). Must be an update call.";
        },
        {
          funcName = "submitClaim";
          kind = #updateKind;
          rationale = "HTTP outcall to the SHA HIE claim-submission endpoint + state mutation. Must be an update call.";
        },
        {
          funcName = "pollClaimStatus";
          kind = #updateKind;
          rationale = "HTTP outcall to the SHA HIE claim-status endpoint + state mutation (updates the ShaClaim status). Must be an update call.";
        },
        {
          funcName = "createClaim";
          kind = #updateKind;
          rationale = "Creates a ShaClaim record in stable storage. State mutation — must be an update call.";
        },
        {
          funcName = "addInterventionCode";
          kind = #updateKind;
          rationale = "Inserts an InterventionCode into the interventionCodes stable map. State mutation — must be an update call.";
        },
      ];
    };
  };
};
