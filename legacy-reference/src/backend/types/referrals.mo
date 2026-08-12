// Referrals domain types.
//
// Models inter-doctor referrals within the phelp.ai health platform: a
// referring doctor sends a patient to another doctor for specialist
// consultation, with a priority and a tracked lifecycle (pending →
// accepted / declined → completed). Referrals are keyed by a Text id and
// reference the from/to doctor ids, the patient id, and a free-text
// reason. The lifecycle status is tracked separately from the priority
// so the receiving doctor can accept/decline independent of urgency.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type PatientId = Common.PatientId;
  public type DoctorId = Common.DoctorId;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Referral priority. `#routine` is a non-urgent specialist referral;
  /// `#urgent` should be actioned within 24h; `#emergency` should be
  /// actioned immediately and may bypass normal scheduling.
  public type ReferralPriority = {
    #routine;
    #urgent;
    #emergency;
  };

  /// Referral lifecycle status. `#pending` is the initial state when the
  /// referring doctor creates the referral; `#accepted` means the
  /// receiving doctor has acknowledged and will schedule; `#declined`
  /// means the receiving doctor rejected the referral (with a reason
  /// captured in the referral record's `reason` or a follow-up note);
  /// `#completed` means the receiving doctor has seen the patient and
  /// closed the referral loop.
  public type ReferralStatus = {
    #pending;
    #accepted;
    #declined;
    #completed;
  };

  /// A referral record. `id` is the unique Text identifier; `fromDoctorId`
  /// is the referring doctor; `toDoctorId` is the receiving (specialist)
  /// doctor; `patientId` is the patient being referred; `reason` is the
  /// free-text clinical reason for the referral; `priority` and `status`
  /// track urgency and lifecycle; `createdAt` / `updatedAt` are the
  /// nanosecond timestamps of creation and last status change.
  public type Referral = {
    id : Text;
    fromDoctorId : DoctorId;
    toDoctorId : DoctorId;
    patientId : PatientId;
    reason : Text;
    priority : ReferralPriority;
    status : ReferralStatus;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// Input for creating a referral. The lib assigns the id and timestamps
  /// on create; on update the id is required and the lib refreshes
  /// `updatedAt`.
  public type ReferralInput = {
    fromDoctorId : DoctorId;
    toDoctorId : DoctorId;
    patientId : PatientId;
    reason : Text;
    priority : ReferralPriority;
  };
};
