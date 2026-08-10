import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import PharmacyTypes "../types/pharmacy";
import ShaClaimsTypes "../types/sha-claims";
import HieTypes "../types/hie";

module {
  public type Pharmacy = PharmacyTypes.Pharmacy;
  public type PharmacyId = PharmacyTypes.PharmacyId;
  public type PharmacyAllocation = PharmacyTypes.PharmacyAllocation;
  public type PharmacyMatch = PharmacyTypes.PharmacyMatch;
  public type PharmacyDispense = PharmacyTypes.PharmacyDispense;
  public type PharmacyBillingInput = PharmacyTypes.PharmacyBillingInput;
  public type PharmacyBillingResult = PharmacyTypes.PharmacyBillingResult;
  public type Result<T> = PharmacyTypes.Result<T>;

  /// Lookup callback for the intervention code tariff: given a SHA
  /// intervention code, return its tariff in KES (or null when the code
  /// is not in the catalog). Injected from main.mo so this module stays
  /// decoupled from the HIE intervention code catalog storage.
  public type TariffLookup = Text -> ?Nat;

  /// Callback that creates an SHA claim with the pharmacy as the billing
  /// organization. Injected from main.mo so this module stays decoupled
  /// from the SHA claims domain storage. The callback receives the
  /// pharmacy's SHA pharmacy ID (billing org reference), the patient id,
  /// the dispensed medication name, the SHA intervention code, the
  /// quantity, and the serviced period start/end. Returns the created
  /// claim reference on success.
  public type CreateClaimFromDispense = (
    Common.PharmacyId, ?Text, Common.PatientId, Text, Text, Nat, Nat, Nat,
  ) -> async Result<Text>;

  /// Bundle of injected dependencies for the pharmacy billing flow so
  /// the lib stays decoupled from the HIE intervention code catalog and
  /// the SHA claims domain storage. All fields are passed by reference.
  public type PharmacyBillingCtx = {
    tariffFor : TariffLookup;
    createClaim : CreateClaimFromDispense;
  };

  /// Register a new pharmacy. Stores the optional open24Hours and
  /// lateNight flags, defaulting to false when omitted, and persists the
  /// SHA-assigned pharmacy ID (`shaPharmacyId`) so it is present on every
  /// claim that bills this pharmacy. `gps` is OPTIONAL: a pharmacy may
  /// register without a pin and is excluded from nearest-pharmacy search
  /// when null.
  public func registerPharmacy(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    nextId : { var next : Nat },
    input : PharmacyTypes.PharmacyRegistrationInput,
  ) : Result<Pharmacy> {
    let id = nextId.next;
    nextId.next := id + 1;
    let now = Int.abs(Time.now());
    let pharmacy : Pharmacy = {
      id;
      name = input.name;
      registrationNumber = input.registrationNumber;
      region = input.region;
      gps = input.gps; // OPTIONAL: null when no pin is provided
      phone = input.phone;
      open24Hours = switch (input.open24Hours) { case (?v) v; case null false };
      lateNight = switch (input.lateNight) { case (?v) v; case null false };
      verificationStatus = #pending;
      createdAt = now;
      shaPharmacyId = input.shaPharmacyId;
    };
    pharmacies.add(id, pharmacy);
    #ok(pharmacy);
  };

  /// Verify a pharmacy (admin only).
  public func verifyPharmacy(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    pharmacyId : PharmacyId,
  ) : Result<Pharmacy> {
    switch (pharmacies.get(pharmacyId)) {
      case null #err(#notFound);
      case (?p) {
        let updated : Pharmacy = { p with verificationStatus = #verified };
        pharmacies.add(pharmacyId, updated);
        #ok(updated);
      };
    };
  };

  /// Get a pharmacy by id.
  public func getPharmacy(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    pharmacyId : PharmacyId,
  ) : ?Pharmacy {
    pharmacies.get(pharmacyId);
  };

  /// List all pharmacies (directory).
  public func listPharmacies(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
  ) : [Pharmacy] {
    let arr = pharmacies.toArray();
    let n = arr.size();
    Array.tabulate(n, func(i : Nat) : Pharmacy { arr[i].1 });
  };

  /// Find the nearest verified pharmacies via geospatial queries. Accepts
  /// optional open24Hours and lateNight filter booleans; when either is
  /// ?true, only pharmacies matching that flag are returned (in addition
  /// to the existing verified-only and sorted-by-distance behavior).
  /// Pharmacies with no gps pin (gps = null) are EXCLUDED from the
  /// nearest-search results so distances stay accurate.
  public func findNearbyPharmacies(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    location : Common.GeoPoint,
    maxResults : Nat,
    open24Hours : ?Bool,
    lateNight : ?Bool,
  ) : [PharmacyMatch] {
    // Collect verified pharmacies that have a gps pin and match the
    // optional open24Hours / lateNight filters. Pinless pharmacies
    // (gps = null) are EXCLUDED so distances stay accurate.
    var matches : [PharmacyMatch] = [];
    for ((id, p) in pharmacies.entries()) {
      if (p.verificationStatus != #verified) {
        continue;
      };
      switch (p.gps) {
        case null continue;
        case (?pin) {
          // Apply optional hours filters when ?true is requested.
          let openOk = switch (open24Hours) {
            case null true;
            case (?v) p.open24Hours == v;
          };
          let lateOk = switch (lateNight) {
            case null true;
            case (?v) p.lateNight == v;
          };
          if (openOk and lateOk) {
            let m : PharmacyMatch = {
              pharmacyId = id;
              name = p.name;
              distanceMeters = haversineMeters(location, pin);
              region = p.region;
            };
            matches := Array.tabulate(
              matches.size() + 1,
              func(i : Nat) : PharmacyMatch {
                if (i < matches.size()) { matches[i] } else { m };
              },
            );
          };
        };
      };
    };
    let sorted = sortMatches(matches);
    let n = sorted.size();
    if (n <= maxResults) { sorted } else {
      Array.tabulate(maxResults, func(i : Nat) : PharmacyMatch { sorted[i] });
    };
  };

  /// Allocate a prescription to the nearest verified pharmacy.
  public func allocate(
    allocations : Map.Map<Nat, PharmacyAllocation>,
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    nextId : { var next : Nat },
    request : PharmacyTypes.AllocationRequest,
  ) : Result<PharmacyAllocation> {
    // Find the nearest verified pharmacy to the patient location.
    let matches = findNearbyPharmacies(
      pharmacies, request.patientLocation, 1, null, null,
    );
    switch (matches.size()) {
      case 0 #err(#notFound);
      case _ {
        let m = matches[0];
        let id = nextId.next;
        nextId.next := id + 1;
        let alloc : PharmacyAllocation = {
          id;
          prescriptionId = request.prescriptionId;
          pharmacyId = m.pharmacyId;
          patientId = request.patientId;
          distanceMeters = m.distanceMeters;
          allocatedAt = Int.abs(Time.now());
          fulfilled = false;
        };
        allocations.add(id, alloc);
        #ok(alloc);
      };
    };
  };

  /// Get an allocation by id.
  public func getAllocation(
    allocations : Map.Map<Nat, PharmacyAllocation>,
    allocationId : Nat,
  ) : ?PharmacyAllocation {
    allocations.get(allocationId);
  };

  /// Mark an allocation as fulfilled.
  public func fulfillAllocation(
    allocations : Map.Map<Nat, PharmacyAllocation>,
    allocationId : Nat,
  ) : Result<PharmacyAllocation> {
    switch (allocations.get(allocationId)) {
      case null #err(#notFound);
      case (?a) {
        if (a.fulfilled) {
          return #err(#conflict);
        };
        let updated : PharmacyAllocation = { a with fulfilled = true };
        allocations.add(allocationId, updated);
        #ok(updated);
      };
    };
  };

  // ---------------------------------------------------------------------------
  // Pharmacy billing — auto-build an SHA claim from a dispense record
  // ---------------------------------------------------------------------------

  /// Bill a pharmacy dispense by auto-building an SHA claim directly from
  /// the dispense record. Steps:
  ///   1. Look up the pharmacy record and verify it has a shaPharmacyId.
  ///   2. Look up the intervention code tariff for the shaInterventionCode
  ///      via the injected tariff lookup callback.
  ///   3. Compute billedKES = tariff × quantity.
  ///   4. Create a PharmacyDispense record and store it in the
  ///      pharmacyDispenses map.
  ///   5. Call into the SHA claims domain (via the injected createClaim
  ///      callback) to create a claim with the pharmacy as the billing
  ///      organization, the dispensed medication as the claim item, the
  ///      shaInterventionCode as the procedure, and the servicedPeriod as
  ///      the item servicedPeriod.
  ///   6. Link the claim reference back onto the PharmacyDispense record.
  ///   7. Return PharmacyBillingResult with the claim reference.
  public func billPharmacyDispense(
    pharmacies : Map.Map<PharmacyId, Pharmacy>,
    dispenses : Map.Map<Nat, PharmacyDispense>,
    nextDispenseId : { var next : Nat },
    ctx : PharmacyBillingCtx,
    input : PharmacyBillingInput,
  ) : async PharmacyBillingResult {
    // (1) Look up the pharmacy record and verify it has a shaPharmacyId.
    let pharmacy = switch (pharmacies.get(input.pharmacyId)) {
      case null {
        return { ok = false; claimRef = null; error = ?"pharmacy not found" };
      };
      case (?p) p;
    };
    let shaPharmacyId = switch (pharmacy.shaPharmacyId) {
      case null {
        return {
          ok = false;
          claimRef = null;
          error = ?"pharmacy has no SHA pharmacy ID";
        };
      };
      case (?id) id;
    };

    // (2) Look up the intervention code tariff.
    let tariffKES = switch (ctx.tariffFor(input.shaInterventionCode)) {
      case null {
        return {
          ok = false;
          claimRef = null;
          error = ?"intervention code tariff not found";
        };
      };
      case (?t) t;
    };

    // (3) Compute billedKES = tariff × quantity.
    let billedKES = tariffKES * input.quantity;

    // (4) Create the PharmacyDispense record and store it.
    let id = nextDispenseId.next;
    nextDispenseId.next := id + 1;
    let now = Int.abs(Time.now());
    let dispense : PharmacyDispense = {
      id;
      pharmacyId = input.pharmacyId;
      patientId = input.patientId;
      prescriptionRef = input.prescriptionRef;
      medicationName = input.medicationName;
      shaInterventionCode = input.shaInterventionCode;
      quantity = input.quantity;
      dispensedAt = now;
      servicedPeriodStart = input.servicedPeriodStart;
      servicedPeriodEnd = input.servicedPeriodEnd;
      billedKES;
      claimRef = null;
    };
    dispenses.add(id, dispense);

    // (5) Call into the SHA claims domain to create a claim with the
    // pharmacy as the billing organization.
    let claimResult = await ctx.createClaim(
      input.pharmacyId,
      ?shaPharmacyId,
      input.patientId,
      input.medicationName,
      input.shaInterventionCode,
      input.quantity,
      input.servicedPeriodStart,
      input.servicedPeriodEnd,
    );
    switch (claimResult) {
      case (#err _) {
        // Claim creation failed; the dispense record is still stored with
        // claimRef = null so the pharmacy can retry billing later.
        return {
          ok = false;
          claimRef = null;
          error = ?"SHA claim creation failed";
        };
      };
      case (#ok claimRef) {
        // (6) Link the claim reference back onto the PharmacyDispense record.
        let updated : PharmacyDispense = { dispense with claimRef = ?claimRef };
        dispenses.add(id, updated);
        // (7) Return PharmacyBillingResult with the claim reference.
        { ok = true; claimRef = ?claimRef; error = null };
      };
    };
  };

  /// List all dispense/billing records for a pharmacy so the pharmacy can
  /// view its dispense/billing history.
  public func listPharmacyDispenses(
    dispenses : Map.Map<Nat, PharmacyDispense>,
    pharmacyId : PharmacyId,
  ) : [PharmacyDispense] {
    let all = Array.fromIter(dispenses.values());
    all.filter(func(d : PharmacyDispense) : Bool { d.pharmacyId == pharmacyId });
  };

  /// Look up an intervention code by its SHA code in the HIE intervention
  /// code catalog. Returns the full InterventionCode record (or null) so
  /// the caller can read the tariffKES. Exposed as a module-level helper so
  /// the pharmacy billing mixin can build a TariffLookup closure from the
  /// injected interventionCodes map without depending on the HIE lib
  /// directly. Uses the caller-supplied `shaCodeIndex` (a Map from SHA
  /// code → intervention id) for an O(log n) lookup instead of a linear
  /// scan over `interventionCodes.values()`. The caller is responsible
  /// for keeping `shaCodeIndex` in sync with `interventionCodes`.
  public func lookupTariff(
    interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
    shaCodeIndex : Map.Map<Text, Nat>,
    shaCode : Text,
  ) : ?HieTypes.InterventionCode {
    switch (shaCodeIndex.get(shaCode)) {
      case null null;
      case (?id) interventionCodes.get(id);
    };
  };

  // --- Haversine & helpers (same pattern as lib/ambulance.mo) ---

  func haversineMeters(p1 : Common.GeoPoint, p2 : Common.GeoPoint) : Nat {
    let lat1 = e7ToFloat(p1.latE7);
    let lng1 = e7ToFloat(p1.lngE7);
    let lat2 = e7ToFloat(p2.latE7);
    let lng2 = e7ToFloat(p2.lngE7);
    let dLat = lat2 - lat1;
    let dLng = lng2 - lng1;
    let sLat = Float.sin(dLat / 2.0);
    let sLng = Float.sin(dLng / 2.0);
    let a = sLat * sLat + Float.cos(lat1) * Float.cos(lat2) * sLng * sLng;
    let c = 2.0 * Float.arcsin(Float.sqrt(a));
    let d = 6371000.0 * c;
    floatToNat(d);
  };

  func e7ToFloat(e7 : Int) : Float {
    Float.fromInt(e7) / 10000000.0;
  };

  func floatToNat(f : Float) : Nat {
    if (f < 0.0) { 0 } else {
      let n = f.toInt();
      if (n < 0) { 0 } else { Int.abs(n) };
    };
  };

  func sortMatches(arr : [PharmacyMatch]) : [PharmacyMatch] {
    arr.sort(func(a, b) {
      Nat.compare(a.distanceMeters, b.distanceMeters);
    });
  };
};
