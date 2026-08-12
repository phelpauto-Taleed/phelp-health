// Pre-authorization domain types.
//
// Models the SHA pre-authorization request lifecycle for high-cost
// investigations (CT, MRI), planned surgeries, and specialized inpatient
// admissions that require electronic pre-authorization submitted to SHA
// prior to procedure execution, per the Kenya DHA/SHA pathway. The
// preauth request is submitted before service delivery, carries an
// estimated cost rather than a computed total, and is tracked through
// pending → approved / denied with a decision reason and timestamps.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type PatientId = Common.PatientId;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// The kind of procedure a pre-authorization request covers.
  /// `#investigation` is a high-cost diagnostic investigation (CT, MRI);
  /// `#surgery` is a planned surgical procedure; `#admission` is a
  /// specialized inpatient admission (ICU, renal dialysis, oncology).
  public type PreAuthProcedureType = {
    #investigation;
    #surgery;
    #admission;
  };

  /// Pre-authorization request lifecycle status. `#pending` is the
  /// initial state after submission to SHA; `#approved` means SHA has
  /// approved the preauth and the procedure may proceed; `#denied` means
  /// SHA has denied the preauth (with a `decisionReason`).
  public type PreAuthStatus = {
    #pending;
    #approved;
    #denied;
  };

  /// A pre-authorization request record. `id` is the unique Text
  /// identifier; `patientId` is the patient; `clinicianId` is the
  /// requesting clinician (Text to mirror the doctor identifier
  /// convention); `procedureType` classifies the procedure kind;
  /// `procedureCode` is the SHA intervention / procedure code;
  /// `clinicalJustification` is the free-text clinical justification
  /// for the preauth; `estimatedCost` is the estimated cost in KES;
  /// `status` tracks the lifecycle; `submittedAt` is the submission
  /// timestamp; `decidedAt` is the SHA decision timestamp (0 while
  /// pending); `decisionReason` is the SHA decision reason (empty while
  /// pending).
  public type PreAuthRequest = {
    id : Text;
    patientId : PatientId;
    clinicianId : Text;
    procedureType : PreAuthProcedureType;
    procedureCode : Text;
    clinicalJustification : Text;
    estimatedCost : Nat;
    status : PreAuthStatus;
    submittedAt : Timestamp;
    decidedAt : Timestamp;
    decisionReason : Text;
  };

  /// Input for creating a pre-authorization request. The lib assigns the
  /// id, status (#pending), submittedAt, decidedAt (0), and
  /// decisionReason (empty) on create.
  public type PreAuthInput = {
    patientId : PatientId;
    clinicianId : Text;
    procedureType : PreAuthProcedureType;
    procedureCode : Text;
    clinicalJustification : Text;
    estimatedCost : Nat;
  };
};
