// Registration domain types.
// Consolidates the three registration flows (member, service provider, staff)
// behind a single "Get Started" gate. Member registration collapses the
// existing phase1 + phase2 patient signup into one step. Provider registration
// dispatches to the existing domain-specific registration logic. Staff
// registration is gated by admin approval before a role is assigned.

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type StaffRequestId = Common.StaffRequestId;
  public type Timestamp = Common.Timestamp;
  public type GeoPoint = Common.GeoPoint;
  public type HospitalId = Common.HospitalId;
  public type BranchEntry = Common.BranchEntry;
  public type ProviderType = Common.ProviderType;
  public type StaffRole = Common.StaffRole;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Outcome of `registerStaff`. Mirrors `Result<StaffRequestId, Common.Error>`
  /// but adds a distinct `#masterAdminGranted` success variant for the
  /// master-admin bypass path (Antony James, phone +254713053152 + national ID
  /// 22932481). The frontend branches on this variant to route straight to
  /// /admin with a "Super-admin access granted" message instead of routing to
  /// /staff/pending.
  ///
  /// Variants:
  ///   - `#ok : StaffRequestId` — normal pending-approval flow. A
  ///     `#pending` StaffRegistrationRequest was stored and a pending
  ///     MemberCredential was created; the staff member must wait for an
  ///     admin to approve.
  ///   - `#masterAdminGranted : StaffRequestId` — master-admin bypass. The
  ///     registrant matched BOTH the master phone and the master national ID,
  ///     so UserRole #admin was granted directly (no approval step), the
  ///     StaffRegistrationRequest was stored with status `#approved`, and an
  ///     active MemberCredential was created. The returned StaffRequestId is
  ///     the stored request id (for record-keeping / audit).
  ///   - `#err : Common.Error` — validation or duplicate error.
  public type StaffRegistrationResult = {
    #ok : StaffRequestId;
    #masterAdminGranted : StaffRequestId;
    #err : Common.Error;
  };

  /// Single-step member registration input. Consolidates the existing
  /// phase1 (phone + name + OTP) and phase2 (nationalId) patient signup
  /// into one call so the frontend can route directly to the AI triage
  /// agent after registration.
  ///
  /// `password` is optional: when null, the National ID is stored as the
  /// default password credential (hashed). When supplied, the custom
  /// password is stored instead. Internet Identity has been removed from
  /// the registration and sign-in flows; members sign in with phone +
  /// password only.
  public type MemberRegistrationInput = {
    name : Text;
    phone : Text;
    nationalId : Text;
    password : ?Text;
  };

  /// Provider registration input. The `providerType` field selects which
  /// existing domain registration runs. Type-specific fields are grouped
  /// per provider kind; only the group matching `providerType` is used.
  ///
  /// `gpsPin` is optional so doctors can omit it (doctors no longer carry a
  /// GPS pin); it remains required for hospital and ambulance providers and
  /// is validated in the dispatch logic rather than the type.
  ///
  /// `shaPuid` (doctor), `shaFid` (hospital), and `shaPharmacyId` (pharmacy)
  /// carry the SHA-assigned unique identifiers captured at registration time
  /// so they are present on every record and every claim that bills the
  /// provider. Each is optional and only the field matching `providerType`
  /// is consumed by the dispatch logic.
  public type ProviderRegistrationInput = {
    providerType : ProviderType;
    name : Text; // doctor name, pharmacy name, or hospital name
    regNumber : Text; // registration / license number
    region : Text;
    gpsPin : ?GeoPoint;
    // Doctor-specific: hospital reference + optional branch
    hospitalId : ?HospitalId;
    branchName : ?Text;
    specialization : ?Text;
    // Pharmacy-specific
    phone : ?Text;
    // Hospital-specific: branches defined at registration time
    branches : [BranchEntry];
    bedInventory : ?Nat;
    // Ambulance-specific
    vehicleCount : ?Nat;
    vehicleType : ?Text;
    // SHA-assigned unique identifiers (per provider kind)
    shaPuid : ?Text; // doctor — Practitioner Unique ID
    shaFid : ?Text; // hospital — Facility ID
    shaPharmacyId : ?Text; // pharmacy — pharmacy ID
  };

  /// Staff registration request input. Submitted by a caller requesting
  /// staff access; an admin must approve before a role is assigned.
  /// `nationalId` is captured at submission time so it persists through the
  /// pending -> approved lifecycle and is validated at staff sign-in.
  public type StaffRegistrationInput = {
    name : Text;
    phone : Text;
    nationalId : Text;
    staffRole : StaffRole;
  };

  /// Status of a staff registration request.
  public type StaffRegistrationStatus = {
    #pending;
    #approved;
    #rejected;
  };

  /// Staff registration request record (stored in stable storage).
  /// `nationalId` is captured at submission time and persists through the
  /// pending -> approved lifecycle so it can be validated at staff sign-in.
  public type StaffRegistrationRequest = {
    id : StaffRequestId;
    principal : ?Principal; // caller principal at submission time
    name : Text;
    phone : Text;
    nationalId : Text;
    staffRole : StaffRole;
    status : StaffRegistrationStatus;
    submittedAt : Timestamp;
    reviewedBy : ?Principal; // admin principal who approved/rejected
    reviewedAt : ?Timestamp;
  };
};
