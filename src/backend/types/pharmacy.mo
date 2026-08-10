// Pharmacy allocation domain types.

import Common "common";

module {
  public type PharmacyId = Common.PharmacyId;
  public type PrescriptionId = Common.PrescriptionId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type GeoPoint = Common.GeoPoint;
  public type VerificationStatus = Common.VerificationStatus;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Pharmacy registration input. The optional open24Hours and lateNight
  /// values default to false when omitted — a lightweight hours toggle
  /// (Open now / Open 24 hours / Late night) instead of full opening-hours
  /// schedules per pharmacy. `shaPharmacyId` carries the SHA-assigned
  /// pharmacy ID captured at registration time. `gps` is OPTIONAL: a
  /// pharmacy may register without a pin and is excluded from
  /// nearest-pharmacy search when null.
  public type PharmacyRegistrationInput = {
    name : Text;
    registrationNumber : Text;
    region : Text;
    gps : ?GeoPoint;
    phone : Text;
    open24Hours : ?Bool;
    lateNight : ?Bool;
    shaPharmacyId : ?Text; // SHA-assigned pharmacy ID
  };

  /// Pharmacy record. Carries the lightweight hours flags open24Hours and
  /// lateNight (both default false) so the frontend directory and hours
  /// filter work without extra fetches. `shaPharmacyId` carries the
  /// SHA-assigned pharmacy ID, captured at registration and surfaced on
  /// every SHA claim that bills this pharmacy. `gps` is OPTIONAL: a
  /// pharmacy may register without a pin and is excluded from
  /// nearest-pharmacy search when null.
  public type Pharmacy = {
    id : PharmacyId;
    name : Text;
    registrationNumber : Text;
    region : Text;
    gps : ?GeoPoint;
    phone : Text;
    open24Hours : Bool;
    lateNight : Bool;
    verificationStatus : VerificationStatus;
    createdAt : Timestamp;
    shaPharmacyId : ?Text; // SHA-assigned pharmacy ID
  };

  /// Allocation request mapping a prescription to the nearest pharmacy.
  public type AllocationRequest = {
    prescriptionId : PrescriptionId;
    patientId : PatientId;
    patientLocation : GeoPoint;
    medication : Text;
  };

  /// A matched pharmacy with distance for geospatial allocation.
  public type PharmacyMatch = {
    pharmacyId : PharmacyId;
    name : Text;
    distanceMeters : Nat;
    region : Text;
  };

  /// Allocation record linking a prescription to a pharmacy.
  public type PharmacyAllocation = {
    id : Nat;
    prescriptionId : PrescriptionId;
    pharmacyId : PharmacyId;
    patientId : PatientId;
    distanceMeters : Nat;
    allocatedAt : Timestamp;
    fulfilled : Bool;
  };

  /// A pharmacy dispense record. Auto-built from a dispense event so the
  /// pharmacy billing flow can construct an SHA claim directly from it:
  /// `medicationName` + `shaInterventionCode` + `servicedPeriodStart`/`End`
  /// are the three fields the SHA claim bundle needs, with the pharmacy as
  /// the billing organization. `claimRef` links back to the created SHA
  /// claim once the billing flow has run.
  public type PharmacyDispense = {
    id : Nat;
    pharmacyId : PharmacyId;
    patientId : PatientId;
    prescriptionRef : ?PrescriptionId;
    medicationName : Text;
    shaInterventionCode : Text;
    quantity : Nat;
    dispensedAt : Timestamp;
    servicedPeriodStart : Timestamp;
    servicedPeriodEnd : Timestamp;
    billedKES : Nat;
    claimRef : ?Text; // SHA claim reference once the billing flow has run
  };

  /// Input to the pharmacy billing endpoint. The pharmacy billing flow
  /// auto-builds an SHA claim directly from this dispense record (medication
  /// + SHA intervention code + servicedPeriod) with the pharmacy as the
  /// billing organization.
  public type PharmacyBillingInput = {
    pharmacyId : PharmacyId;
    patientId : PatientId;
    prescriptionRef : ?PrescriptionId;
    medicationName : Text;
    shaInterventionCode : Text;
    quantity : Nat;
    servicedPeriodStart : Timestamp;
    servicedPeriodEnd : Timestamp;
  };

  /// Result of a pharmacy billing flow. On `ok` the `claimRef` is the
  /// created SHA claim reference; on failure `error` carries the reason.
  public type PharmacyBillingResult = {
    ok : Bool;
    claimRef : ?Text;
    error : ?Text;
  };
};
