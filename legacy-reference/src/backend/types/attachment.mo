// Doctor-hospital attachment domain types.
//
// Models the many-to-many relationship between doctors and hospitals. A doctor
// has a single primary `hospitalId` on the Doctor record (backward
// compatibility with the existing single-hospital registration path) PLUS a set
// of additional attachments recorded here. Each attachment carries its own
// verification status so a hospital can verify doctors attached to it
// independently of the doctor's primary verification.
//
// This module is type-only. Storage and logic live in lib/telemedicine.mo
// (attachment map keyed by (doctorId, hospitalId)) and is exposed via
// mixins/telemedicine-api.mo.

import Common "common";

module {
  public type DoctorId = Common.DoctorId;
  public type HospitalId = Common.HospitalId;
  public type Timestamp = Common.Timestamp;
  public type VerificationStatus = Common.VerificationStatus;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Status of a doctor-hospital attachment. Mirrors the doctor-level
  /// VerificationStatus but is tracked per-attachment so a hospital can
  /// verify a doctor attached to it independently of the doctor's primary
  /// verification. `#pending` is the initial state when a doctor is attached
  /// (by self-registration, hospital-initiated attach, or bulk registration
  /// of additional hospitals); `#verified` is set by the hospital via
  /// `verifyDoctorAttachment`; `#rejected` and `#suspended` allow a hospital
  /// to revoke an attachment without deleting it.
  public type AttachmentStatus = VerificationStatus;

  /// A single doctor-hospital attachment entry. One record per (doctorId,
  /// hospitalId) pair. `branchName` is the optional branch within the
  /// hospital the doctor is attached to (mirrors Doctor.branchName for the
  /// primary hospital). `attachedAt` is the nanosecond timestamp the
  /// attachment was created. `status` is the per-attachment verification
  /// status (independent of the doctor's primary verificationStatus).
  public type DoctorHospitalAttachment = {
    doctorId : DoctorId;
    hospitalId : HospitalId;
    branchName : ?Text;
    status : AttachmentStatus;
    attachedAt : Timestamp;
  };

  /// Input for attaching a doctor to a hospital. `hospitalId` is the hospital
  /// to attach to (must exist in the hospitals directory). `branchName` is
  /// the optional branch within the hospital. Used by:
  ///   - `attachDoctorToHospital(doctorId, input)` — hospital-initiated or
  ///     admin-initiated attach of an already-registered doctor.
  ///   - `DoctorRegistrationInput.additionalHospitals` — self-registration
  ///     attaching to multiple hospitals at once.
  public type DoctorAttachmentInput = {
    hospitalId : HospitalId;
    branchName : ?Text;
  };
};
