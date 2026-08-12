// Doctor scheduling domain logic.
//
// Implements doctor availability slots and patient appointment requests.
// Doctors publish availability slots (open / booked / completed); patients
// request appointments against open slots (requested / confirmed / cancelled).
// The lib enforces slot capacity (one appointment per slot — requesting a
// slot marks it #booked immediately) and status transitions (a cancelled
// request reopens the slot to #open; a completed slot is no longer
// bookable). Slot and appointment ids are Text generated from Nat counters.

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Array "mo:core/Array";

import SchedulingTypes "../types/doctor-scheduling";

module {
  public type AvailabilitySlot = SchedulingTypes.AvailabilitySlot;
  public type AppointmentRequest = SchedulingTypes.AppointmentRequest;
  public type SlotStatus = SchedulingTypes.SlotStatus;
  public type AppointmentStatus = SchedulingTypes.AppointmentStatus;
  public type AvailabilitySlotInput = SchedulingTypes.AvailabilitySlotInput;
  public type AppointmentRequestInput = SchedulingTypes.AppointmentRequestInput;
  public type Result<T> = SchedulingTypes.Result<T>;

  public type SlotMap = Map.Map<Text, AvailabilitySlot>;
  public type AppointmentMap = Map.Map<Text, AppointmentRequest>;

  /// Create a new availability slot. The lib assigns the id (Nat counter →
  /// Text) and sets status = #open.
  public func createSlot(slots : SlotMap, nextId : { var next : Nat }, input : AvailabilitySlotInput) : Result<AvailabilitySlot> {
    let id : Text = nextId.next.toText();
    nextId.next += 1;
    let slot : AvailabilitySlot = {
      id;
      doctorId = input.doctorId;
      startTime = input.startTime;
      endTime = input.endTime;
      status = #open;
    };
    slots.add(id, slot);
    #ok(slot);
  };

  /// List availability slots for a doctor, optionally filtered by status.
  /// Returns newest-first by startTime.
  public func listSlots(slots : SlotMap, doctorId : SchedulingTypes.DoctorId, status : ?SlotStatus) : [AvailabilitySlot] {
    let filtered = slots.entries().filterMap(
      func((_key, s)) {
        let doctorMatch = s.doctorId == doctorId;
        let statusMatch = switch (status) {
          case null true;
          case (?st) { s.status == st };
        };
        if (doctorMatch and statusMatch) { ?s } else { null };
      },
    );
    let arr = filtered.toArray();
    arr.sort(func(a, b) { Int.compare(b.startTime : Int, a.startTime : Int) });
  };

  /// Request an appointment against an open slot. The lib:
  ///   1. Looks up the slot by id; rejects #notFound if missing.
  ///   2. Rejects #conflict if the slot is not #open (already booked or
  ///      completed).
  ///   3. Creates the AppointmentRequest with id (Nat counter → Text),
  ///      status = #requested, createdAt = now.
  ///   4. Marks the slot #booked immediately (one appointment per slot).
  public func requestAppointment(slots : SlotMap, appointments : AppointmentMap, nextId : { var next : Nat }, input : AppointmentRequestInput) : Result<AppointmentRequest> {
    switch (slots.get(input.slotId)) {
      case null { #err(#notFound) };
      case (?slot) {
        if (slot.status != #open) {
          return #err(#conflict);
        };
        let id : Text = nextId.next.toText();
        nextId.next += 1;
        let now : SchedulingTypes.Timestamp = Int.abs(Time.now());
        let request : AppointmentRequest = {
          id;
          slotId = input.slotId;
          patientId = input.patientId;
          reason = input.reason;
          status = #requested;
          createdAt = now;
        };
        appointments.add(id, request);
        // Mark slot #booked immediately.
        let bookedSlot : AvailabilitySlot = { slot with status = #booked };
        slots.add(input.slotId, bookedSlot);
        #ok(request);
      };
    };
  };

  /// Confirm a pending appointment request. Sets the request status to
  /// #confirmed. The slot remains #booked (it was marked booked at request
  /// time). Returns #err(#notFound) when the request id does not exist;
  /// #err(#conflict) when the request is not in #requested status.
  public func confirmAppointment(slots : SlotMap, appointments : AppointmentMap, id : Text) : Result<AppointmentRequest> {
    ignore slots;
    switch (appointments.get(id)) {
      case null { #err(#notFound) };
      case (?existing) {
        if (existing.status != #requested) {
          return #err(#conflict);
        };
        let updated : AppointmentRequest = { existing with status = #confirmed };
        appointments.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// Cancel an appointment request. Sets the request status to #cancelled
  /// and reverts the slot to #open so it can be booked again. Returns
  /// #err(#notFound) when the request id does not exist; #err(#conflict)
  /// when the request is already #cancelled.
  public func cancelAppointment(slots : SlotMap, appointments : AppointmentMap, id : Text) : Result<AppointmentRequest> {
    switch (appointments.get(id)) {
      case null { #err(#notFound) };
      case (?existing) {
        if (existing.status == #cancelled) {
          return #err(#conflict);
        };
        let updated : AppointmentRequest = { existing with status = #cancelled };
        appointments.add(id, updated);
        // Reopen the slot.
        switch (slots.get(existing.slotId)) {
          case null {};
          case (?slot) {
            let reopened : AvailabilitySlot = { slot with status = #open };
            slots.add(existing.slotId, reopened);
          };
        };
        #ok(updated);
      };
    };
  };

  /// Mark a booked slot completed (the appointment has concluded). Sets
  /// the slot status to #completed. Returns #err(#notFound) when the slot
  /// id does not exist; #err(#conflict) when the slot is not #booked.
  public func completeSlot(slots : SlotMap, id : Text) : Result<AvailabilitySlot> {
    switch (slots.get(id)) {
      case null { #err(#notFound) };
      case (?slot) {
        if (slot.status != #booked) {
          return #err(#conflict);
        };
        let completed : AvailabilitySlot = { slot with status = #completed };
        slots.add(id, completed);
        #ok(completed);
      };
    };
  };
};
