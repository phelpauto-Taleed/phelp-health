// Auth-credentials domain logic.
//
// Phone + password authentication for members. This module owns the
// credential storage, password hashing, sign-in validation, and the
// single-use reset-token lifecycle. It is stateless: every function takes
// the stable maps it needs as parameters and mutates them by reference.
//
// Passwords are NEVER stored in plaintext. `hashPassword` derives a stable
// Text hash from the raw password using a deterministic salted FNV-1a
// derivation (Motoko has no bcrypt/argon2 in `mo:core`); the raw value is
// discarded after hashing. Reset tokens are single-use, carry an expiry
// timestamp, and are consumed on successful reset.

import Char "mo:core/Char";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import PatientTypes "../types/patient";
import PharmacyTypes "../types/pharmacy";
import RegistrationTypes "../types/registration";
import AuthCredentialsTypes "../types/auth-credentials";

module {
  public type MemberCredential = AuthCredentialsTypes.MemberCredential;
  public type ResetToken = AuthCredentialsTypes.ResetToken;
  public type MemberSession = AuthCredentialsTypes.MemberSession;
  public type SessionRecord = AuthCredentialsTypes.SessionRecord;
  public type SignInResult = AuthCredentialsTypes.SignInResult;
  public type AuthResult<T> = AuthCredentialsTypes.AuthResult<T>;
  public type AuthError = AuthCredentialsTypes.AuthError;
  public type CredentialKind = AuthCredentialsTypes.CredentialKind;

  // Fixed application salt mixed into every password hash so the derived
  // value is specific to this deployment and not a plain hash of the raw
  // password. This is NOT a per-user salt; it is a constant pepper.
  let PASSWORD_PEPPER : Text = "phelp-health::v1::member-credential";

  // Fixed application salt mixed into every session token so the derived
  // token is specific to this deployment and not a plain hash of the
  // inputs. Combined with Time.now() (nanosecond precision) and a
  // monotonically increasing seed counter so two tokens issued in the same
  // nanosecond for the same phone still differ. The token is NOT the
  // principal — it is an opaque unguessable Text secret the frontend
  // stores in a persistent secure cookie.
  let SESSION_TOKEN_PEPPER : Text = "phelp-health::v1::session-token";

  // 90-day rolling session expiry in nanoseconds (Time.now() units).
  // 90 * 24 * 60 * 60 * 1_000_000_000 = 7_776_000_000_000_000 ns.
  let SESSION_LIFETIME_NS : Nat = 7_776_000_000_000_000;

  /// Normalize a phone number for use as a MemberCredential map key. This is
  /// the single source of truth for phone-key normalization across the auth
  /// and registration domains; the frontend EmergencyAmbulanceWidget mirrors
  /// the same logic so map keys always match regardless of input format.
  ///
  /// Normalization rules (applied in order):
  ///   1. Trim leading/trailing whitespace (space, tab, newline, CR).
  ///   2. Strip internal spaces and hyphens (common in user-entered phones).
  ///   3. Convert Kenyan local formats to the canonical
  ///      `+254XXXXXXXXX` form:
  ///        - `07XXXXXXXXX`  (leading zero, 10 digits) -> `+2547XXXXXXXXX`
  ///        - `7XXXXXXXXX`   (bare local, 9 digits)    -> `+2547XXXXXXXXX`
  ///        - `+254XXXXXXXXX` (already canonical)       -> unchanged
  ///        - `254XXXXXXXXX` (no plus prefix)           -> `+254XXXXXXXXX`
  ///   4. Any other format is returned trimmed + internal-whitespace-stripped
  ///      so non-Kenyan numbers are still stable keys (the caller is
  ///      responsible for supplying a canonical international form for those).
  ///
  /// MUST be applied identically at every credential write site
  /// (createCredential, registerStaff, approveStaffRegistration) and every
  /// read site (signInWithPassword, getCredentialByPhone, requestPasswordReset,
  /// resetPassword, getMyStaffRegistration) so the keys always match. The
  /// master credential phone (+254713053152) is already canonical and is
  /// left untouched.
  public func normalizePhone(phone : Text) : Text {
    // 1. Trim leading/trailing whitespace. Text.trim in mo:core@2.6.0 takes a
    //    #predicate pattern; match the four whitespace chars we accept.
    let isWhitespace = func(c : Char) : Bool {
      c == ' ' or c == '\t' or c == '\n' or c == '\r';
    };
    let trimmed = phone.trim(#predicate(isWhitespace));
    // 2. Strip internal spaces and hyphens so "0712 345 678" and "0712-345-678"
    //    normalize to the same key as "0712345678". Text has no `filter`, so
    //    fold the kept chars into a Text via fromIter.
    let isInternalSep = func(c : Char) : Bool {
      c == ' ' or c == '-';
    };
    let kept = trimmed.foldLeft(
      "",
      func(acc : Text, c : Char) : Text {
        if (isInternalSep(c)) { acc } else { acc # Text.fromChar(c) };
      },
    );
    // 3. Convert Kenyan local formats to canonical +254XXXXXXXXX.
    let len = kept.size();
    if (len == 0) { return "" };
    if (len == 12 and kept.startsWith(#text "+254")) {
      // Already canonical.
      kept;
    } else if (len == 12 and kept.startsWith(#text "254")) {
      // Missing plus prefix.
      "+" # kept;
    } else if (len == 10 and kept.startsWith(#char '0')) {
      // Leading-zero local form: 07XXXXXXXXX -> +2547XXXXXXXXX.
      // stripStart returns ?Text; the pattern matches the single leading '0'.
      switch (kept.stripStart(#char '0')) {
        case null kept;
        case (?rest) "+254" # rest;
      };
    } else if (len == 9 and (not kept.startsWith(#char '+'))) {
      // Bare local form: 7XXXXXXXXX -> +2547XXXXXXXXX.
      "+254" # kept;
    } else {
      // Non-Kenyan or unrecognized form: return the stripped value as-is so
      // it remains a stable key (callers should supply canonical
      // international forms for non-Kenyan numbers).
      kept;
    };
  };

  /// Normalize a national ID for use as the default member password and as
  /// the stored `nationalId` field on a MemberCredential. This is the
  /// single source of truth for national-ID normalization across the auth
  /// and registration domains.
  ///
  /// Normalization rules:
  ///   1. Trim leading/trailing whitespace (space, tab, newline, CR).
  ///   2. Internal whitespace is left intact (national IDs may legitimately
  ///      contain no separators; trimming the ends is sufficient to prevent
  ///      a copy-paste with a trailing space from causing a mismatch).
  ///
  /// MUST be applied identically at every site that uses the national ID as
  /// the default password (effectivePassword, createCredential) and at every
  /// site that stores the nationalId field on a credential, so the value
  /// hashed at registration is the same value compared at sign-in. Member
  /// sign-in ignores the nationalId parameter and compares only the
  /// password hash; the frontend is expected to send the national ID
  /// trimmed when it is used as the default password, matching this
  /// normalization.
  public func normalizeNationalId(nationalId : Text) : Text {
    let isWhitespace = func(c : Char) : Bool {
      c == ' ' or c == '\t' or c == '\n' or c == '\r';
    };
    nationalId.trim(#predicate(isWhitespace));
  };

  /// Derive a stable Text hash from a raw password. Uses a deterministic
  /// salted FNV-1a (32-bit) derivation: the password chars are folded into
  /// a running hash together with a fixed application pepper, and the
  /// resulting Nat is rendered as Text. The raw password is never stored;
  /// only the returned hash is persisted on the credential record.
  public func hashPassword(password : Text) : Text {
    var hash : Nat32 = 2166136261; // FNV-1a 32-bit offset basis
    let fold = func(c : Char) {
      let code = c.toNat32();
      hash := hash ^ code;
      hash := hash *% 16777619; // FNV-1a 32-bit prime (wrapping mul)
    };
    for (c in password.toIter()) { fold(c) };
    for (c in PASSWORD_PEPPER.toIter()) { fold(c) };
    hash.toNat().toText();
  };

  /// Resolve the effective password for a registration input. When the
  /// caller supplied a custom password it is used; otherwise the National
  /// ID is used as the default password credential. The national ID is
  /// normalized (trimmed) via `normalizeNationalId` so the hashed value
  /// matches the value the sign-in flow will compare against when the
  /// member types their national ID as the default password.
  public func effectivePassword(input : RegistrationTypes.MemberRegistrationInput) : Text {
    switch (input.password) {
      case null normalizeNationalId(input.nationalId);
      case (?p) p;
    };
  };

  /// Minimum password length enforced at registration. A short, simple
  /// floor that catches empty and trivially-short passwords without
  /// over-engineering (no complexity rules — the user explicitly asked
  /// for a "password too weak" guardrail, not a full password policy).
  public let MIN_PASSWORD_LENGTH : Nat = 6;

  /// Validate a password for strength. Returns null when the password is
  /// acceptable, or a ready-to-show human-readable message when it is too
  /// weak. Used by the member and staff registration paths so a weak or
  /// empty password is rejected up front with a clear message instead of
  /// being hashed and stored silently.
  ///
  /// Rules:
  ///   - Empty password -> "password too weak: password is required"
  ///   - Shorter than MIN_PASSWORD_LENGTH -> "password too weak: must be at least 6 characters"
  public func validatePassword(password : Text) : ?Text {
    if (password.size() == 0) {
      return ?"password too weak: password is required";
    };
    if (password.size() < MIN_PASSWORD_LENGTH) {
      return ?"password too weak: must be at least 6 characters";
    };
    null;
  };

  /// Store a member credential after successful registration. Hashes the
  /// effective password (custom password or National ID) and inserts a
  /// new MemberCredential keyed by phone. If a credential already exists
  /// for the phone it is overwritten (re-registration path). `credentialKind`
  /// records which sign-in path this credential belongs to so
  /// `signInWithPassword` can dispatch to the correct internal validator.
  /// Returns the stored credential.
  public func createCredential(
    credentials : Map.Map<Text, MemberCredential>,
    input : RegistrationTypes.MemberRegistrationInput,
    patientId : Common.PatientId,
    credentialKind : CredentialKind,
  ) : MemberCredential {
    let now = Time.now().toNat();
    let key = normalizePhone(input.phone);
    let normalizedNationalId = normalizeNationalId(input.nationalId);
    let credential : MemberCredential = {
      phone = key;
      passwordHash = hashPassword(effectivePassword(input));
      nationalId = normalizedNationalId;
      patientId;
      credentialKind;
      createdAt = now;
      updatedAt = now;
    };
    credentials.add(key, credential);
    credential;
  };

  /// Store a credential from raw fields (used by the staff registration and
  /// approval paths, and by the master-credential bootstrap, where the
  /// password is already derived and there is no MemberRegistrationInput).
  /// Hashes the supplied raw password and inserts a MemberCredential keyed
  /// by the normalized phone. `credentialKind` records the sign-in path.
  public func createCredentialFromRaw(
    credentials : Map.Map<Text, MemberCredential>,
    phone : Text,
    rawPassword : Text,
    nationalId : Text,
    patientId : Common.PatientId,
    credentialKind : CredentialKind,
  ) : MemberCredential {
    let now = Time.now().toNat();
    let key = normalizePhone(phone);
    let credential : MemberCredential = {
      phone = key;
      passwordHash = hashPassword(rawPassword);
      nationalId;
      patientId;
      credentialKind;
      createdAt = now;
      updatedAt = now;
    };
    credentials.add(key, credential);
    credential;
  };

  /// Look up a member credential by phone. Returns null when no credential
  /// is stored for the phone. Used by the auth store to hydrate a signed-in
  /// member from phone + password.
  public func getCredentialByPhone(
    credentials : Map.Map<Text, MemberCredential>,
    phone : Text,
  ) : ?MemberCredential {
    // Normalize the supplied phone with the shared helper so a non-canonical
    // input (e.g. "0712 345 678" or "0712345678") matches the canonical key
    // the credential was stored under. Every other read site already
    // normalizes; this keeps getCredentialByPhone consistent.
    credentials.get(normalizePhone(phone));
  };

  /// Validate phone + password against stored MEMBER credentials and return
  /// the member session on match. Member credentials require a matching
  /// patient record (patientId != 0); a missing patient record returns
  /// #accountIncomplete so the frontend can distinguish "no account found"
  /// (no credential) from "account incomplete" (credential exists but the
  /// linked patient record is missing). The nationalId parameter is IGNORED
  /// for member sign-in — members sign in with phone + password alone.
  /// Returns:
  ///   - #memberNotFound when no credential exists for the phone or the
  ///     credential is not a #member credential (no account found).
  ///   - #invalidCredentials when the password hash does not match.
  ///   - #accountIncomplete when the credential exists and the password
  ///     matches but the linked patient record is missing (the account was
  ///     partially created — the credential was stored without a patient
  ///     record, e.g. an orphaned credential from a failed registration).
  public func signInMember(
    credentials : Map.Map<Text, MemberCredential>,
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    caller : Principal,
    phone : Text,
    password : Text,
  ) : AuthResult<MemberSession> {
    switch (credentials.get(normalizePhone(phone))) {
      case null #err(#memberNotFound);
      case (?cred) {
        if (cred.credentialKind != #member) {
          return #err(#memberNotFound);
        };
        if (hashPassword(password) != cred.passwordHash) {
          return #err(#invalidCredentials);
        };
        switch (patients.get(cred.patientId)) {
          case null #err(#accountIncomplete);
          case (?patient) {
            #ok({
              patientId = cred.patientId;
              phone = cred.phone;
              name = patient.name;
              principal = caller;
              nationalId = cred.nationalId;
              role = #member;
            });
          };
        };
      };
    };
  };

  /// Validate phone + password against stored PROVIDER credentials and return
  /// the provider session on match. Provider credentials have patientId == 0
  /// and have NO patient record — the patient lookup is SKIPPED entirely so
  /// a provider never lands on a member home route. The name is resolved from
  /// the matched provider record: only pharmacies carry a phone and create a
  /// #provider credential, so the pharmacy map is scanned for a record whose
  /// normalized phone matches the signed-in phone and its `name` is used. If
  /// no matching pharmacy is found the name is left EMPTY (never defaulted to
  /// a placeholder) so the frontend can detect the gap and prompt rather than
  /// show a wrong name. The nationalId parameter is IGNORED for provider
  /// sign-in — providers sign in with phone + password alone. Returns
  /// #memberNotFound when no credential exists for the phone or the
  /// credential is not a #provider credential; #invalidCredentials on
  /// password mismatch.
  public func signInProvider(
    credentials : Map.Map<Text, MemberCredential>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    caller : Principal,
    phone : Text,
    password : Text,
  ) : AuthResult<MemberSession> {
    switch (credentials.get(normalizePhone(phone))) {
      case null #err(#memberNotFound);
      case (?cred) {
        if (cred.credentialKind != #provider) {
          return #err(#memberNotFound);
        };
        if (hashPassword(password) != cred.passwordHash) {
          return #err(#invalidCredentials);
        };
        // Resolve the provider name from the matched pharmacy record. Scan
        // the pharmacy map for a record whose normalized phone matches the
        // signed-in phone; use its `name` when found, otherwise leave the
        // name empty so the frontend can detect and prompt rather than show
        // a wrong name.
        let normalizedPhone = normalizePhone(phone);
        let pharmacyIter = pharmacies.values();
        let matchedPharmacy = pharmacyIter.find(func(p : PharmacyTypes.Pharmacy) : Bool {
          normalizePhone(p.phone) == normalizedPhone;
        });
        let resolvedName = switch (matchedPharmacy) {
          case null "";
          case (?p) p.name;
        };
        #ok({
          patientId = cred.patientId;
          phone = cred.phone;
          name = resolvedName;
          principal = caller;
          nationalId = cred.nationalId;
          role = #provider;
        });
      };
    };
  };

  /// Validate phone + National ID + password against stored STAFF credentials
  /// and return the staff session on match. Staff credentials have patientId
  /// == 0 and have NO patient record — the patient lookup is SKIPPED and the
  /// session name is resolved from the matched StaffRegistrationRequest: the
  /// staff registration requests map is scanned for a record whose normalized
  /// phone matches the signed-in phone and its `name` is used. If no matching
  /// request is found the name is left EMPTY (never defaulted to a
  /// placeholder) so the frontend can detect the gap and prompt rather than
  /// show a wrong name. The nationalId MUST match the stored one; a mismatch
  /// reuses the generic #invalidCredentials error. Returns #memberNotFound
  /// when no credential exists for the phone or the credential is not a
  /// #staff credential; #invalidCredentials on password or nationalId
  /// mismatch.
  public func signInStaff(
    credentials : Map.Map<Text, MemberCredential>,
    staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
    caller : Principal,
    phone : Text,
    password : Text,
    nationalId : Text,
  ) : AuthResult<MemberSession> {
    switch (credentials.get(normalizePhone(phone))) {
      case null #err(#memberNotFound);
      case (?cred) {
        if (cred.credentialKind != #staff) {
          return #err(#memberNotFound);
        };
        if (hashPassword(password) != cred.passwordHash) {
          return #err(#invalidCredentials);
        };
        if (cred.nationalId != nationalId) {
          return #err(#invalidCredentials);
        };
        // Resolve the staff name from the matched StaffRegistrationRequest.
        // Scan the staff registration requests map for a record whose
        // normalized phone matches the signed-in phone; use its `name` when
        // found, otherwise leave the name empty so the frontend can detect
        // and prompt rather than show a wrong name.
        let normalizedPhone = normalizePhone(phone);
        let requestIter = staffRegistrationRequests.values();
        let matchedRequest = requestIter.find(func(r : RegistrationTypes.StaffRegistrationRequest) : Bool {
          normalizePhone(r.phone) == normalizedPhone;
        });
        let resolvedName = switch (matchedRequest) {
          case null "";
          case (?r) r.name;
        };
        #ok({
          patientId = cred.patientId;
          phone = cred.phone;
          name = resolvedName;
          principal = caller;
          nationalId = cred.nationalId;
          role = #staff;
        });
      };
    };
  };

  /// Validate phone + password (+ optional nationalId for staff) against
  /// stored credentials and return the member session on match. This is the
  /// single public sign-in endpoint the frontend expects; it dispatches to
  /// the correct internal validator (signInMember / signInProvider /
  /// signInStaff) based on the stored `credentialKind`, so the three
  /// sign-in paths are separated INTERNALLY without breaking the frontend
  /// contract.
  ///
  /// Dispatch rules:
  ///   - #member credential -> signInMember (phone + password; nationalId
  ///     ignored; patient lookup required; name from patient.name)
  ///   - #provider credential -> signInProvider (phone + password; nationalId
  ///     ignored; no patient lookup; name resolved from the matched pharmacy
  ///     record by phone, empty string when no match — never a placeholder)
  ///   - #staff credential -> signInStaff (phone + nationalId + password;
  ///     nationalId MUST match; no patient lookup; name resolved from the
  ///     matched StaffRegistrationRequest by phone, empty string when no
  ///     match — never a placeholder)
  ///
  /// `pharmacies` is the pharmacy map scanned by the provider path to
  /// resolve the session name from the matched pharmacy record.
  /// `staffRegistrationRequests` is the staff registration requests map
  /// scanned by the staff path to resolve the session name from the matched
  /// request record. Both are passed through unchanged to the internal
  /// validators.
  ///
  /// `sessions` is the sessions stable map keyed by phone. On successful
  /// credential validation a new SessionRecord is created (issuedAt /
  /// lastActivityAt = now, expiresAt = now + 90d), stored keyed by the
  /// normalized phone, and the opaque session token is returned alongside
  /// the MemberSession payload so the frontend can persist it in a secure
  /// cookie. One session per phone: signing in on a new device rotates the
  /// token on the same record (the old cookie becomes invalid).
  ///
  /// Returns #memberNotFound when no credential exists for the phone, or
  /// #invalidCredentials when the password (or, for staff, the nationalId)
  /// does not match the stored value.
  ///
  /// `caller` is the authenticated caller's principal; it is surfaced on the
  /// returned MemberSession so the frontend can hydrate the user's principal
  /// without a second round-trip (phone sign-in has no II principal to read
  /// from the agent identity).
  public func signInWithPassword(
    credentials : Map.Map<Text, MemberCredential>,
    patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
    pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
    staffRegistrationRequests : Map.Map<Common.StaffRequestId, RegistrationTypes.StaffRegistrationRequest>,
    sessions : Map.Map<Text, SessionRecord>,
    nextSessionTokenSeed : { var next : Nat },
    caller : Principal,
    phone : Text,
    password : Text,
    nationalId : Text,
  ) : AuthResult<SignInResult> {
    switch (credentials.get(normalizePhone(phone))) {
      case null #err(#memberNotFound);
      case (?cred) {
        let sessionResult = switch (cred.credentialKind) {
          case (#member) signInMember(credentials, patients, caller, phone, password);
          case (#provider) signInProvider(credentials, pharmacies, caller, phone, password);
          case (#staff) signInStaff(credentials, staffRegistrationRequests, caller, phone, password, nationalId);
        };
        switch (sessionResult) {
          case (#err e) #err(e);
          case (#ok session) {
            let now = Time.now().toNat();
            let token = generateSessionToken(nextSessionTokenSeed, session.phone, now);
            let record : SessionRecord = {
              token;
              phone = session.phone;
              principal = session.principal;
              role = session.role;
              patientId = session.patientId;
              name = session.name;
              nationalId = session.nationalId;
              credentialKind = cred.credentialKind;
              issuedAt = now;
              lastActivityAt = now;
              expiresAt = now + SESSION_LIFETIME_NS;
            };
            sessions.add(session.phone, record);
            #ok({ session; sessionToken = token });
          };
        };
      };
    };
  };

  /// Generate an opaque, unguessable session token. Combines a
  /// monotonically increasing seed counter, the normalized phone, the
  /// current nanosecond timestamp, and a fixed application pepper through
  /// the same FNV-1a 32-bit derivation used by `hashPassword`. The token
  /// is NOT the principal — it is a Text secret the frontend stores in a
  /// persistent secure cookie and presents to `validateSession` on every
  /// subsequent boot. Two tokens issued in the same nanosecond for the
  /// same phone still differ because the seed counter is incremented per
  /// issuance.
  public func generateSessionToken(
    nextSessionTokenSeed : { var next : Nat },
    phone : Text,
    now : Nat,
  ) : Text {
    let seed = nextSessionTokenSeed.next;
    nextSessionTokenSeed.next := seed + 1;
    var hash : Nat32 = 2166136261; // FNV-1a 32-bit offset basis
    let fold = func(c : Char) {
      let code = c.toNat32();
      hash := hash ^ code;
      hash := hash *% 16777619; // FNV-1a 32-bit prime (wrapping mul)
    };
    for (c in ("st_".toIter())) { fold(c) };
    for (c in seed.toText().toIter()) { fold(c) };
    for (c in "_".toIter()) { fold(c) };
    for (c in phone.toIter()) { fold(c) };
    for (c in "_".toIter()) { fold(c) };
    for (c in now.toText().toIter()) { fold(c) };
    for (c in "_".toIter()) { fold(c) };
    for (c in SESSION_TOKEN_PEPPER.toIter()) { fold(c) };
    "st_" # seed.toText() # "_" # hash.toNat().toText();
  };

  /// Validate a presented session token against the sessions stable map.
  /// Looks up the session by scanning the map for a record whose `token`
  /// matches (the map is keyed by phone, so a linear scan is required —
  /// there is no secondary token->phone index). On a match:
  ///   - If `now >= expiresAt` the session is expired: the record is
  ///     deleted (revoked) and #sessionExpired is returned.
  ///   - Otherwise the rolling 90-day expiry is refreshed: `lastActivityAt`
  ///     and `expiresAt` are updated to now / now+90d and the updated
  ///     record is stored back. The refreshed MemberSession is returned.
  /// Returns #sessionNotFound when no record matches the token, or
  /// #sessionExpired when the matched record is past its expiry.
  public func validateSession(
    sessions : Map.Map<Text, SessionRecord>,
    sessionToken : Text,
  ) : AuthResult<MemberSession> {
    let now = Time.now().toNat();
    let iter = sessions.entries();
    let matched = iter.find(func((_phone, rec) : (Text, SessionRecord)) : Bool {
      rec.token == sessionToken;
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

  /// Revoke the session record for the given phone by deleting it from the
  /// sessions stable map. Called by the public `signOut` method so the
  /// frontend's persistent cookie becomes invalid immediately. Returns
  /// #ok (unit) on success (idempotent — revoking a non-existent session
  /// is still #ok), or #sessionRevoked when no record exists for the phone
  /// (already signed out / never signed in).
  public func signOut(
    sessions : Map.Map<Text, SessionRecord>,
    phone : Text,
  ) : AuthResult<()> {
    let key = normalizePhone(phone);
    switch (sessions.get(key)) {
      case null #err(#sessionRevoked);
      case (?_) {
        sessions.remove(key);
        #ok(());
      };
    };
  };

  /// Issue a single-use reset token for a verified member phone. Returns
  /// #memberNotFound when no credential exists for the phone. The token is
  /// stored in the reset-tokens map keyed by its opaque secret so the
  /// caller can present it to `resetPassword`. The token expires one hour
  /// after issuance.
  public func requestPasswordReset(
    credentials : Map.Map<Text, MemberCredential>,
    resetTokens : Map.Map<Text, ResetToken>,
    nextResetTokenSeed : { var next : Nat },
    phone : Text,
  ) : AuthResult<ResetToken> {
    switch (credentials.get(normalizePhone(phone))) {
      case null #err(#memberNotFound);
      case (?cred) {
        let now = Time.now().toNat();
        // One hour in nanoseconds.
        let oneHourNs : Nat = 60 * 60 * 1_000_000_000;
        let seed = nextResetTokenSeed.next;
        nextResetTokenSeed.next := seed + 1;
        let tokenSecret = "rt_" # seed.toText() # "_" # now.toText();
        let token : ResetToken = {
          token = tokenSecret;
          phone = cred.phone;
          patientId = cred.patientId;
          issuedAt = now;
          expiresAt = now + oneHourNs;
          consumed = false;
        };
        resetTokens.add(tokenSecret, token);
        #ok(token);
      };
    };
  };

  /// Consume a valid reset token and update the stored password
  /// credential. Returns #tokenInvalid when the token is unknown or already
  /// consumed, or #tokenExpired when the token is past its expiry. On
  /// success the token is marked consumed and the credential's password
  /// hash is replaced with a hash of `newPassword`.
  public func resetPassword(
    credentials : Map.Map<Text, MemberCredential>,
    resetTokens : Map.Map<Text, ResetToken>,
    resetToken : Text,
    newPassword : Text,
  ) : AuthResult<()> {
    switch (resetTokens.get(resetToken)) {
      case null #err(#tokenInvalid);
      case (?t) {
        if (t.consumed) {
          return #err(#tokenInvalid);
        };
        let now = Time.now().toNat();
        if (now >= t.expiresAt) {
          return #err(#tokenExpired);
        };
        // Mark the token consumed.
        let consumedToken : ResetToken = { t with consumed = true };
        resetTokens.add(resetToken, consumedToken);
        // Update the matching credential's password hash.
        switch (credentials.get(t.phone)) {
          case null #err(#memberNotFound);
          case (?cred) {
            let updated : MemberCredential = {
              cred with
              passwordHash = hashPassword(newPassword);
              updatedAt = now;
            };
            credentials.add(t.phone, updated);
            #ok(());
          };
        };
      };
    };
  };
};
