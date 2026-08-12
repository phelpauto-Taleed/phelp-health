// Doctor scheduling domain public API mixin.
//
// Delegates to lib/doctor-scheduling.mo. The mixin receives the
// availabilitySlots and appointmentRequests stable maps plus the
// nextAvailabilitySlotId and nextAppointmentRequestId counters as parameters.
// Caller authentication is enforced on every update function via { caller };
// anonymous callers are rejected with #unauthorized. Query functions are
// open to any caller.

import Principal "mo:core/Principal";

import SchedulingTypes "../types/doctor-scheduling";
import SchedulingLib "../lib/doctor-scheduling";

mixin (
  availabilitySlots : SchedulingLib.SlotMap,
  appointmentRequests : SchedulingLib.AppointmentMap,
  nextSlotId : { var next : Nat },
  nextAppointmentId : { var next : Nat },
) {
  /// Create a new availability slot. Caller must be an authenticated
  /// (non-anonymous) doctor.
  public shared ({ caller }) func createAvailabilitySlot(input : SchedulingTypes.AvailabilitySlotInput) : async SchedulingTypes.Result<SchedulingTypes.AvailabilitySlot> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    SchedulingLib.createSlot(availabilitySlots, nextSlotId, input);
  };

  /// List availability slots for a doctor, optionally filtered by status.
  public query func listAvailabilitySlots(doctorId : SchedulingTypes.DoctorId, status : ?SchedulingTypes.SlotStatus) : async [SchedulingTypes.AvailabilitySlot] {
    SchedulingLib.listSlots(availabilitySlots, doctorId, status);
  };

  /// Request an appointment against an open slot. Caller must be an
  /// authenticated (non-anonymous) patient.
  public shared ({ caller }) func requestAppointment(input : SchedulingTypes.AppointmentRequestInput) : async SchedulingTypes.Result<SchedulingTypes.AppointmentRequest> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    SchedulingLib.requestAppointment(availabilitySlots, appointmentRequests, nextAppointmentId, input);
  };

  /// Confirm a pending appointment request. Caller must be an
  /// authenticated (non-anonymous) doctor — the slot's doctor.
  public shared ({ caller }) func confirmAppointment(id : Text) : async SchedulingTypes.Result<SchedulingTypes.AppointmentRequest> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    SchedulingLib.confirmAppointment(availabilitySlots, appointmentRequests, id);
  };

  /// Cancel an appointment request. Caller must be an authenticated
  /// (non-anonymous) patient or the slot's doctor.
  public shared ({ caller }) func cancelAppointment(id : Text) : async SchedulingTypes.Result<SchedulingTypes.AppointmentRequest> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    SchedulingLib.cancelAppointment(availabilitySlots, appointmentRequests, id);
  };

  /// Mark a booked slot completed (the appointment has concluded).
  /// Caller must be an authenticated (non-anonymous) doctor — the slot's
  /// doctor.
  public shared ({ caller }) func completeAvailabilitySlot(id : Text) : async SchedulingTypes.Result<SchedulingTypes.AvailabilitySlot> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    SchedulingLib.completeSlot(availabilitySlots, id);
  };
};
