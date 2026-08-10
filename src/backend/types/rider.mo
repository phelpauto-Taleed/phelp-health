// Rider / Delivery domain types.
//
// Transient (non-stable, in-memory) domain reusing the existing 'driver'
// auth role. Delivery state does NOT survive canister upgrades —
// acceptable since deliveries are short-lived (hours). All Maps holding
// these records are let-bound (transient) in main.mo, NOT stable vars.
//
// Out of scope (deferred per build exclusion contract): real-time GPS
// tracking, live rider payout settlement (settlement is recorded as a
// pending payout reference; the existing settlement seam handles the
// actual value movement).

import Common "common";

module {
  public type PatientId = Common.PatientId;
  public type PharmacyId = Common.PharmacyId;
  public type PrescriptionId = Common.PrescriptionId;
  public type Timestamp = Common.Timestamp;
  public type GeoPoint = Common.GeoPoint;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Stable identifier for a delivery request. Transient domain — ids are
  /// assigned from a transient counter in main.mo and reset on every
  /// canister (re)start. Short-lived (hours), so collisions across restarts
  /// are not a concern in practice.
  public type DeliveryId = Nat;

  /// Stable identifier for a rider. Reuses the existing 'driver' auth role
  /// (AuthRegistrationTypes.MasterRole #driver) — no new auth role is
  /// introduced. The rider principal is the join key to the master role
  /// selection. Transient domain — rider records do not survive upgrades.
  public type RiderId = Nat;

  /// A rider (delivery courier). Reuses the existing 'driver' auth role
  /// from AuthRegistrationTypes.MasterRole; no new auth role is added.
  /// `principal` is the rider's Internet Identity / master credential
  /// principal (matched against masterRoleSelections to confirm the
  /// #driver role). `vehiclePlate` and `vehicleType` are free-text for
  /// display. `isAvailable` is the rider's self-toggled availability flag
  /// surfaced in the rider queue. Transient — re-registered on every
  /// canister (re)start.
  public type Rider = {
    id : RiderId;
    principal : Principal;
    name : Text;
    phone : Text;
    vehiclePlate : ?Text;
    vehicleType : ?Text;
    isAvailable : Bool;
    registeredAt : Timestamp;
  };

  /// Lifecycle status of a delivery request. `#pending` awaits rider
  /// assignment; `#assigned` has a rider but is not yet picked up;
  /// `#pickedUp` is in transit; `#delivered` is handover-verified;
  /// `#canceled` was canceled before pickup.
  public type DeliveryStatus = {
    #pending;
    #assigned;
    #pickedUp;
    #delivered;
    #canceled;
  };

  /// A delivery request linking a dispensed prescription to a destination.
  /// `episodeUuid` is the Episode-UUID join key back to the originating
  /// Case so the full Triage -> Consultation -> e-Prescription -> Dispense
  /// -> Delivery timeline persists under one id. `pharmacyId` is the
  /// pickup pharmacy; `destination` is the patient's delivery address
  /// coordinates. `otpHash` is the hashed 4-digit OTP the patient supplies
  /// at handover (plaintext OTP is sent to the patient via SMS — simulated
  /// in this build). `riderId` is null until assignRider is called.
  /// Transient — does not survive canister upgrades.
  public type DeliveryRequest = {
    id : DeliveryId;
    episodeUuid : Text;
    prescriptionId : ?PrescriptionId;
    pharmacyId : PharmacyId;
    patientId : PatientId;
    destination : GeoPoint;
    addressNote : ?Text;
    status : DeliveryStatus;
    riderId : ?RiderId;
    otpHash : Text;
    assignedAt : ?Timestamp;
    pickedUpAt : ?Timestamp;
    deliveredAt : ?Timestamp;
    payoutKES : Nat;
    createdAt : Timestamp;
  };

  /// Handover verification record. Created when a rider enters the
  /// correct 4-digit OTP at the patient's location, marking the delivery
  /// as #delivered and settling the rider payout reference. `otpVerified`
  /// is true when the supplied OTP hash matched `DeliveryRequest.otpHash`.
  /// Transient — does not survive canister upgrades.
  public type DeliveryHandover = {
    deliveryId : DeliveryId;
    riderId : RiderId;
    otpVerified : Bool;
    verifiedAt : Timestamp;
    payoutReference : Text;
  };

  /// Input to request a delivery for a dispensed prescription. The
  /// `episodeUuid` links back to the originating Case so the delivery
  /// joins the full episode timeline. `payoutKES` is the rider payout
  /// amount recorded on the delivery (settlement is recorded as a
  /// pending payout reference; the existing settlement seam handles the
  /// actual value movement).
  public type DeliveryRequestInput = {
    episodeUuid : Text;
    prescriptionId : ?PrescriptionId;
    pharmacyId : PharmacyId;
    patientId : PatientId;
    destination : GeoPoint;
    addressNote : ?Text;
    payoutKES : Nat;
  };

  /// Input to register a rider. Reuses the existing 'driver' auth role —
  /// the caller's principal must already carry the #driver master role
  /// selection. No new auth role is introduced.
  public type RiderRegistrationInput = {
    name : Text;
    phone : Text;
    vehiclePlate : ?Text;
    vehicleType : ?Text;
  };

  /// Result of an OTP verification attempt. On `#ok` the delivery is
  /// marked #delivered and the `payoutReference` is the settlement
  /// payout reference; on `#err` the OTP did not match.
  public type OtpVerificationResult = {
    ok : Bool;
    deliveryId : DeliveryId;
    payoutReference : ?Text;
    error : ?Text;
  };
};
