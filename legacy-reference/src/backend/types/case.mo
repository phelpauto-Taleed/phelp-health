// Case handling (Medical Health Representatives) domain types.

import Common "common";

module {
  public type CaseId = Common.CaseId;
  public type PatientId = Common.PatientId;
  public type DoctorId = Common.DoctorId;
  public type AmbulanceId = Common.AmbulanceId;
  public type TriageSessionId = Common.TriageSessionId;
  public type Timestamp = Common.Timestamp;
  public type CaseStatus = Common.CaseStatus;
  public type CaseEvent = Common.CaseEvent;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A case tracking a patient's journey from triage through discharge.
  /// The Case record is the Episode-UUID carrier in the transient
  /// `episodeLinks` map (keyed by CaseId) — no episode fields live on the
  /// stable Case record itself, so no new stable types or migrations are
  /// introduced.
  public type Case = {
    id : CaseId;
    patientId : PatientId;
    caseHandlerId : ?Principal; // assigned MHR
    doctorId : ?DoctorId;
    ambulanceId : ?AmbulanceId;
    triageSessionId : ?TriageSessionId;
    status : CaseStatus;
    summary : Text;
    createdAt : Timestamp;
    updatedAt : Timestamp;
    closedAt : ?Timestamp;
  };

  /// Input to create a new case (auto-assigned to an MHR).
  public type CaseCreateInput = {
    patientId : PatientId;
    triageSessionId : ?TriageSessionId;
    summary : Text;
  };

  /// Input to update case status.
  public type CaseStatusUpdate = {
    caseId : CaseId;
    status : CaseStatus;
    note : ?Text;
  };

  /// Input to assign/reassign a case handler.
  public type CaseAssignmentInput = {
    caseId : CaseId;
    caseHandlerId : Principal;
  };

  /// Input to add a timeline event to a case.
  public type CaseEventInput = {
    caseId : CaseId;
    eventType : Text;
    description : Text;
  };
};
