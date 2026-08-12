// Hospitalization tracking domain types.

import Common "common";

module {
  public type HospitalizationId = Common.HospitalizationId;
  public type HospitalId = Common.HospitalId;
  public type PatientId = Common.PatientId;
  public type Timestamp = Common.Timestamp;
  public type BillingLineItem = Common.BillingLineItem;
  public type BranchEntry = Common.BranchEntry;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Hospital record (onboarded hospital). Carries a list of branches defined
  /// at registration time so doctors can select one when they register.
  /// `shaFid` carries the SHA-assigned Facility ID, captured at registration
  /// and surfaced on every SHA claim that bills this hospital. `gps` is
  /// OPTIONAL: a hospital may register without a pin and is excluded from
  /// nearest-hospital search when null.
  public type Hospital = {
    id : HospitalId;
    name : Text;
    region : Text;
    gps : ?Common.GeoPoint;
    registrationNumber : Text;
    branches : [BranchEntry];
    verificationStatus : Common.VerificationStatus;
    createdAt : Timestamp;
    shaFid : ?Text; // SHA-assigned Facility ID
  };

  /// A matched hospital with distance for geospatial suggestions.
  /// Mirrors PharmacyMatch {pharmacyId, name, distanceMeters, region} but
  /// with hospitalId instead of pharmacyId.
  public type HospitalMatch = {
    hospitalId : HospitalId;
    name : Text;
    distanceMeters : Nat;
    region : Text;
  };

  /// Hospitalization status.
  public type HospitalizationStatus = {
    #admitted;
    #inTreatment;
    #discharged;
    #transferred;
  };

  /// A medical procedure tracked during hospitalization.
  public type Procedure = {
    id : Nat;
    description : Text;
    performedAt : Timestamp;
    costKES : Nat;
  };

  /// Hospitalization tracking record with real-time ledger.
  ///
  /// `privateInsuranceApprovedKES` is the manually-entered approved amount
  /// from the patient's private health insurance (Jubilee, APA, AAR, Old
  /// Mutual, Britam, etc.) per the hospital-insurer MOU charter. It is the
  /// secondary payer after SHA. The 3-term deficit formula is:
  ///   patientOwesKES = max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
  /// Defaults to 0 for existing records (carried over by the stable
  /// migration).
  public type Hospitalization = {
    id : HospitalizationId;
    patientId : PatientId;
    hospitalId : HospitalId;
    caseId : ?Common.CaseId;
    status : HospitalizationStatus;
    procedures : [Procedure];
    lineItems : [BillingLineItem];
    totalBilledKES : Nat;
    shaCoveredKES : Nat;
    privateInsuranceApprovedKES : Nat;
    patientOwesKES : Nat;
    admittedAt : Timestamp;
    dischargedAt : ?Timestamp;
  };

  /// Input to add a billing line item to a hospitalization ledger.
  public type BillingLineItemInput = {
    hospitalizationId : HospitalizationId;
    description : Text;
    amountKES : Nat;
  };

  /// Input to add a procedure to a hospitalization.
  public type ProcedureInput = {
    hospitalizationId : HospitalizationId;
    description : Text;
    costKES : Nat;
  };

  /// Per-doctor SHA billing summary entry, returned by
  /// `getHospitalSHABilling`. Aggregates from hospitalizations + cases:
  /// for each doctor attached to the hospital, the number of cases treated,
  /// the total SHA-covered amount, and the total billable to SHA.
  public type DoctorSHABilling = {
    doctorId : Common.DoctorId;
    doctorName : Text;
    specialization : Text;
    branchName : ?Text;
    casesTreated : Nat;
    shaCoveredKES : Nat;
    billableToSHAKES : Nat;
  };

  /// Hospital-level SHA billing summary, returned by
  /// `getHospitalSHABilling`. Carries the hospital id/name and the per-doctor
  /// breakdown plus hospital-wide totals.
  public type HospitalSHABillingSummary = {
    hospitalId : HospitalId;
    hospitalName : Text;
    doctors : [DoctorSHABilling];
    totalCasesTreated : Nat;
    totalShaCoveredKES : Nat;
    totalBillableToSHAKES : Nat;
  };
};
