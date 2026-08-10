// Doctor scheduling domain types.
//
// Models doctor availability slots and patient appointment requests.
// Doctors publish availability slots (open/booked/completed); patients
// request appointments against open slots (requested/confirmed/cancelled).
// The lib layer enforces slot capacity (one appointment per slot) and
// status transitions (a booked slot cannot accept new requests; a
/// cancelled request reopens the slot).

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type DoctorId = Common.DoctorId;
  public type PatientId = Common.PatientId;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Availability slot status. `#open` means the slot is available for
  /// booking; `#booked` means an appointment request has been confirmed
  /// against the slot; `#completed` means the appointment has concluded
  /// and the slot is no longer bookable.
  public type SlotStatus = {
    #open;
    #booked;
    #completed;
  };

  /// A doctor availability slot. `id` is the unique Text identifier;
  /// `doctorId` is the doctor offering the slot; `startTime` and
  /// `endTime` are the nanosecond timestamps bounding the slot window;
  /// `status` tracks open/booked/completed.
  public type AvailabilitySlot = {
    id : Text;
    doctorId : DoctorId;
    startTime : Timestamp;
    endTime : Timestamp;
    status : SlotStatus;
  };

  /// Appointment request lifecycle status. `#requested` is the initial
  /// state when a patient asks for the slot; `#confirmed` means the
  /// doctor (or auto-accept) has confirmed the appointment and the slot
  /// is marked #booked; `#cancelled` means the patient or doctor
  /// cancelled the request (the slot reverts to #open).
  public type AppointmentStatus = {
    #requested;
    #confirmed;
    #cancelled;
  };

  /// A patient appointment request against a slot. `id` is the unique
  /// Text identifier; `slotId` references the AvailabilitySlot;
  /// `patientId` is the requesting patient; `reason` is the free-text
  /// reason for the visit; `status` tracks the request lifecycle;
  /// `createdAt` is the nanosecond timestamp of the request.
  public type AppointmentRequest = {
    id : Text;
    slotId : Text;
    patientId : PatientId;
    reason : Text;
    status : AppointmentStatus;
    createdAt : Timestamp;
  };

  /// Input for creating an availability slot. The lib assigns the id.
  public type AvailabilitySlotInput = {
    doctorId : DoctorId;
    startTime : Timestamp;
    endTime : Timestamp;
  };

  /// Input for creating an appointment request. The lib assigns the id
  /// and createdAt.
  public type AppointmentRequestInput = {
    slotId : Text;
    patientId : PatientId;
    reason : Text;
  };
};
