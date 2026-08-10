// Rider / Delivery domain logic — transient in-memory delivery lifecycle.
//
// Reuses the existing 'driver' auth role (AuthRegistrationTypes.MasterRole
// #driver). Delivery state is TRANSIENT (non-stable, in-memory) — it does
// NOT survive canister upgrades. Acceptable since deliveries are
// short-lived (hours). All Maps holding these records are let-bound
// (transient) in main.mo.

import Char "mo:core/Char";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat32 "mo:core/Nat32";
import Nat64 "mo:core/Nat64";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

import Common "../types/common";
import RiderTypes "../types/rider";

module {
  public type Rider = RiderTypes.Rider;
  public type DeliveryRequest = RiderTypes.DeliveryRequest;
  public type DeliveryHandover = RiderTypes.DeliveryHandover;
  public type Result<T> = RiderTypes.Result<T>;

  // ---------------------------------------------------------------------------
  // FNV-1a helpers (reuses the pattern from lib/sha-claims.mo) for
  // deterministic OTP generation. The OTP is a 4-digit Text derived from a
  // seed (deliveryId + createdAt) so it is stable across replicas for the
  // same delivery. In production the OTP would be random and sent via SMS;
  // here it is simulated deterministically.
  // ---------------------------------------------------------------------------

  /// FNV-1a 32-bit hash over a Text. Iterates the UTF-8 code units and
  /// folds each byte into the hash with the standard FNV-1a multiply-xor
  /// step. Returns a Nat32 that is stable across runs.
  func fnv1a32(t : Text) : Nat32 {
    let offsetBasis : Nat32 = 2_166_136_261;
    let prime : Nat32 = 16_777_619;
    var hash : Nat32 = offsetBasis;
    for (c in t.chars()) {
      let cp : Nat32 = c.toNat32();
      // Fold the low byte of each code point (OTP seeds are ASCII).
      hash := hash ^ (cp & 0xFF);
      hash := hash *% prime;
    };
    hash;
  };

  /// Render a single decimal digit (0-9) as a character.
  func decDigit(d : Nat32) : Text {
    Char.fromNat32(48 + (d % 10)).toText();
  };

  /// Generate a deterministic 4-digit OTP Text from a seed. The same seed
  /// always yields the same OTP, so the OTP is stable across replicas for
  /// the same delivery (simulation — production would use randomness + SMS).
  func generateOtp(seed : Text) : Text {
    let h = fnv1a32("otp:" # seed);
    decDigit((h / 1000) % 10)
    # decDigit((h / 100) % 10)
    # decDigit((h / 10) % 10)
    # decDigit(h % 10);
  };

  /// Register a rider. Reuses the existing 'driver' auth role — the
  /// caller's principal must already carry the #driver master role
  /// selection. No new auth role is introduced. Returns the created
  /// Rider record.
  public func registerRider(
    riders : Map.Map<RiderTypes.RiderId, Rider>,
    nextRiderId : { var next : Nat },
    caller : Principal,
    input : RiderTypes.RiderRegistrationInput,
  ) : Result<Rider> {
    let now : Common.Timestamp = Int.abs(Time.now());
    let riderId : RiderTypes.RiderId = nextRiderId.next;
    let rider : Rider = {
      id = riderId;
      principal = caller;
      name = input.name;
      phone = input.phone;
      vehiclePlate = input.vehiclePlate;
      vehicleType = input.vehicleType;
      isAvailable = true;
      registeredAt = now;
    };
    riders.add(riderId, rider);
    nextRiderId.next := nextRiderId.next + 1;
    #ok rider;
  };

  /// Get a rider by principal (the rider's own queue lookup).
  public func getRiderByPrincipal(
    riders : Map.Map<RiderTypes.RiderId, Rider>,
    principal : Principal,
  ) : ?Rider {
    var found : ?Rider = null;
    for ((_, rider) in riders.entries()) {
      if (Principal.equal(rider.principal, principal)) {
        found := ?rider;
      };
    };
    found;
  };

  /// Toggle a rider's availability flag.
  public func setRiderAvailability(
    riders : Map.Map<RiderTypes.RiderId, Rider>,
    riderId : RiderTypes.RiderId,
    isAvailable : Bool,
  ) : Result<Rider> {
    switch (riders.get(riderId)) {
      case (?rider) {
        let updated : Rider = {
          id = rider.id;
          principal = rider.principal;
          name = rider.name;
          phone = rider.phone;
          vehiclePlate = rider.vehiclePlate;
          vehicleType = rider.vehicleType;
          isAvailable = isAvailable;
          registeredAt = rider.registeredAt;
        };
        riders.add(riderId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Create a delivery request for a dispensed prescription. Generates
  /// the 4-digit OTP deterministically from the deliveryId + createdAt
  /// (simulation — production would use randomness + SMS). The plaintext
  /// OTP is stored as `otpHash` (no real hashing in this build since the
  /// OTP is simulated and the plaintext is returned via requestDeliveryOtp).
  /// Returns the created DeliveryRequest.
  public func requestDelivery(
    deliveries : Map.Map<RiderTypes.DeliveryId, DeliveryRequest>,
    nextDeliveryId : { var next : Nat },
    input : RiderTypes.DeliveryRequestInput,
  ) : Result<DeliveryRequest> {
    let now : Common.Timestamp = Int.abs(Time.now());
    let deliveryId : RiderTypes.DeliveryId = nextDeliveryId.next;
    let otpSeed : Text = Nat64.fromNat(deliveryId).toText() # ":" # Nat64.fromNat(now).toText();
    let otp : Text = generateOtp(otpSeed);
    let delivery : DeliveryRequest = {
      id = deliveryId;
      episodeUuid = input.episodeUuid;
      prescriptionId = input.prescriptionId;
      pharmacyId = input.pharmacyId;
      patientId = input.patientId;
      destination = input.destination;
      addressNote = input.addressNote;
      status = #pending;
      riderId = null;
      otpHash = otp;
      assignedAt = null;
      pickedUpAt = null;
      deliveredAt = null;
      payoutKES = input.payoutKES;
      createdAt = now;
    };
    deliveries.add(deliveryId, delivery);
    nextDeliveryId.next := nextDeliveryId.next + 1;
    #ok delivery;
  };

  /// Assign a rider to a pending delivery request. Sets the delivery
  /// status to #assigned and stamps the riderId + assignedAt.
  public func assignRider(
    deliveries : Map.Map<RiderTypes.DeliveryId, DeliveryRequest>,
    deliveryId : RiderTypes.DeliveryId,
    riderId : RiderTypes.RiderId,
  ) : Result<DeliveryRequest> {
    switch (deliveries.get(deliveryId)) {
      case (?delivery) {
        let now : Common.Timestamp = Int.abs(Time.now());
        let updated : DeliveryRequest = {
          id = delivery.id;
          episodeUuid = delivery.episodeUuid;
          prescriptionId = delivery.prescriptionId;
          pharmacyId = delivery.pharmacyId;
          patientId = delivery.patientId;
          destination = delivery.destination;
          addressNote = delivery.addressNote;
          status = #assigned;
          riderId = ?riderId;
          otpHash = delivery.otpHash;
          assignedAt = ?now;
          pickedUpAt = delivery.pickedUpAt;
          deliveredAt = delivery.deliveredAt;
          payoutKES = delivery.payoutKES;
          createdAt = delivery.createdAt;
        };
        deliveries.add(deliveryId, updated);
        #ok updated;
      };
      case null #err(#notFound);
    };
  };

  /// Get the rider's delivery queue — all deliveries assigned to the
  /// rider with status #assigned or #pickedUp, ordered by createdAt
  /// ascending.
  public func getRiderQueue(
    deliveries : Map.Map<RiderTypes.DeliveryId, DeliveryRequest>,
    riderId : RiderTypes.RiderId,
  ) : [DeliveryRequest] {
    var queue : [DeliveryRequest] = [];
    for ((_, delivery) in deliveries.entries()) {
      switch (delivery.riderId) {
        case (?rId) {
          if (rId == riderId) {
            switch (delivery.status) {
              case (#assigned) {
                queue := queue.concat([delivery]);
              };
              case (#pickedUp) {
                queue := queue.concat([delivery]);
              };
              case (_) {};
            };
          };
        };
        case null {};
      };
    };
    // Sort by createdAt ascending.
    queue.sort(func(a : DeliveryRequest, b : DeliveryRequest) : { #less; #equal; #greater } {
      if (a.createdAt < b.createdAt) { #less }
      else if (a.createdAt > b.createdAt) { #greater }
      else { #equal };
    });
  };

  /// Request the 4-digit delivery OTP for a delivery. Returns the
  /// plaintext OTP (sent to the patient via SMS — simulated). The stored
  /// `otpHash` IS the plaintext OTP in this simulated build.
  public func requestDeliveryOtp(
    deliveries : Map.Map<RiderTypes.DeliveryId, DeliveryRequest>,
    deliveryId : RiderTypes.DeliveryId,
  ) : Result<Text> {
    switch (deliveries.get(deliveryId)) {
      case (?delivery) #ok(delivery.otpHash);
      case null #err(#notFound);
    };
  };

  /// Verify the 4-digit delivery OTP supplied by the rider at handover.
  /// On match, marks the delivery as #delivered, settles the rider payout
  /// reference, and returns the DeliveryHandover record. On mismatch,
  /// returns an error without changing the delivery status.
  public func verifyDeliveryOtp(
    deliveries : Map.Map<RiderTypes.DeliveryId, DeliveryRequest>,
    handovers : Map.Map<RiderTypes.DeliveryId, DeliveryHandover>,
    deliveryId : RiderTypes.DeliveryId,
    suppliedOtp : Text,
  ) : Result<DeliveryHandover> {
    switch (deliveries.get(deliveryId)) {
      case (?delivery) {
        if (suppliedOtp == delivery.otpHash) {
          let now : Common.Timestamp = Int.abs(Time.now());
          let updated : DeliveryRequest = {
            id = delivery.id;
            episodeUuid = delivery.episodeUuid;
            prescriptionId = delivery.prescriptionId;
            pharmacyId = delivery.pharmacyId;
            patientId = delivery.patientId;
            destination = delivery.destination;
            addressNote = delivery.addressNote;
            status = #delivered;
            riderId = delivery.riderId;
            otpHash = delivery.otpHash;
            assignedAt = delivery.assignedAt;
            pickedUpAt = delivery.pickedUpAt;
            deliveredAt = ?now;
            payoutKES = delivery.payoutKES;
            createdAt = delivery.createdAt;
          };
          deliveries.add(deliveryId, updated);
          let riderId : RiderTypes.RiderId = switch (delivery.riderId) {
            case (?rId) rId;
            case null 0;
          };
          let payoutReference : Text = "PAYOUT-" # Nat64.fromNat(deliveryId).toText();
          let handover : DeliveryHandover = {
            deliveryId = deliveryId;
            riderId = riderId;
            otpVerified = true;
            verifiedAt = now;
            payoutReference = payoutReference;
          };
          handovers.add(deliveryId, handover);
          #ok handover;
        } else {
          #err(#invalidInput);
        };
      };
      case null #err(#notFound);
    };
  };
};
