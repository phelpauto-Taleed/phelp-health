// Auth-credentials domain types.
//
// Phone + password authentication for members. Internet Identity has been
// removed from the registration and sign-in flows; members now sign in with
// their phone number and a password. The National ID is used as the default
// password when the member does not supply a custom one at registration time.
//
// Passwords are NEVER stored in plaintext. The stored `passwordHash` is a
// derived/hashed credential (Text) computed by the lib layer; the raw
// password is discarded after hashing. Reset tokens are single-use, carry an
// expiry timestamp, and are consumed on successful reset.
//
// Result variants distinguish the failure modes of sign-in and password
// reset so the frontend can show precise error messages.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;

  /// The kind of credential stored. Distinguishes the three sign-in paths
  /// (member, service provider, staff) so the auth store can dispatch to the
  /// correct validation path with no crossed lookups. The single public
  /// `signInWithPassword` endpoint reads this field off the stored credential
  /// and routes to the matching internal lib function — the frontend contract
  /// (one endpoint) is preserved while the backend logic is separated per role.
  public type CredentialKind = { #member; #provider; #staff };

  /// A stored member credential. Keyed by phone in stable storage so the
  /// auth store can hydrate a signed-in member from phone + password.
  /// `passwordHash` is a hashed/derived credential — never plaintext.
  /// `credentialKind` records which sign-in path this credential belongs to
  /// so `signInWithPassword` can dispatch to the correct internal validator
  /// (member, provider, or staff) without conflating the paths.
  public type MemberCredential = {
    phone : Text;
    passwordHash : Text;
    nationalId : Text;
    patientId : PatientId;
    credentialKind : CredentialKind;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// A single-use password reset token issued for a verified member phone.
  /// `token` is the opaque secret presented by the caller; `phone` and
  /// `patientId` identify the member the token was issued for; `expiresAt`
  /// is the absolute timestamp after which the token is invalid; `consumed`
  /// flips to true the moment `resetPassword` successfully applies it.
  public type ResetToken = {
    token : Text;
    phone : Text;
    patientId : PatientId;
    issuedAt : Timestamp;
    expiresAt : Timestamp;
    consumed : Bool;
  };

  /// The member profile returned on successful sign-in. Carries the patient
  /// id, phone, the caller's principal, the captured nationalId, and the
  /// resolved `role` (CredentialKind) so the frontend can route to the
  /// correct home screen (member / provider / staff) without role bleed.
  /// `principal` is the authenticated caller's principal (the actor identity
  /// for phone sign-in); `nationalId` is the credential's stored ID so staff
  /// sign-in can surface it without re-querying the credential store.
  public type MemberSession = {
    patientId : PatientId;
    phone : Text;
    name : Text;
    principal : Principal;
    nationalId : Text;
    role : CredentialKind;
  };

  /// A server-issued session record stored in the sessions stable map keyed
  /// by phone. Created on successful `signInWithPassword`, validated by
  /// `validateSession`, and revoked by `signOut`. The `token` is an opaque
  /// unguessable Text secret (NOT the principal) returned to the frontend so
  /// it can be stored in a persistent secure cookie and presented on every
  /// subsequent call to hydrate the authenticated user across devices,
  /// refreshes, and restarts.
  ///
  /// Lifecycle:
  ///   - issuedAt / lastActivityAt / expiresAt are nanosecond timestamps
  ///     (Time.now()).
  ///   - expiresAt is a 90-day ROLLING expiry: refreshed to now+90d on every
  ///     `validateSession` call so active users never get logged out.
  ///   - One session per phone: a single user has one active session across
  ///     all devices, so signing in on a new device refreshes the same record
  ///     (the token is rotated) and `signOut` deletes the record entirely.
  public type SessionRecord = {
    token : Text;
    phone : Text;
    principal : Principal;
    role : CredentialKind;
    patientId : PatientId;
    name : Text;
    nationalId : Text;
    credentialKind : CredentialKind;
    issuedAt : Timestamp;
    lastActivityAt : Timestamp;
    expiresAt : Timestamp;
  };

  /// The sign-in result returned by `signInWithPassword`. Carries the full
  /// `MemberSession` payload (so the frontend can route to the correct home
  /// screen) PLUS the opaque `sessionToken` the frontend stores in a
  /// persistent secure cookie and presents to `validateSession` on every
  /// subsequent boot / page reload to hydrate the authenticated user without
  /// re-prompting for credentials.
  public type SignInResult = {
    session : MemberSession;
    sessionToken : Text;
  };

  /// Result variants for the auth-credentials domain. Distinguishes the
  /// failure modes of sign-in, password reset, and session validation so
  /// the frontend can show precise error messages.
  public type AuthError = {
    #invalidCredentials; // wrong password / phone mismatch
    #memberNotFound; // no credential stored for the phone
    #accountIncomplete; // credential exists but the linked patient record is missing
    #tokenInvalid; // reset token unknown or already consumed
    #tokenExpired; // reset token present but past its expiry
    #sessionNotFound; // validateSession: no session record for the token
    #sessionExpired; // validateSession: session record exists but past expiresAt
    #sessionRevoked; // validateSession / signOut: session was revoked
  };

  public type AuthResult<T> = Common.Result<T, AuthError>;
};
