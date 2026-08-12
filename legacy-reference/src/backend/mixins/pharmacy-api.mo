// Pharmacy API mixin — pharmacy directory and prescription allocations.
//
// Exposes the public pharmacy endpoints. State (pharmacies, allocations, id
// counters, and platform access-control state) is injected from main.mo.
//
// Authorization model:
//   - registerPharmacy: any non-anonymous authenticated caller (provider
//     registration flow gates this on the frontend; the pharmacy remains
//     #pending until an admin verifies).
//   - verifyPharmacy: admin only.
//   - getPharmacy / listPharmacies / findNearbyPharmacies: public directory
//     reads.
//   - allocatePrescription: admin only (allocations are routed by staff; a
//     pharmacy principal binding is future work).
//   - getPharmacyAllocation: public read (allocation tracking for the
//     patient and pharmacy).
//   - fulfillPharmacyAllocation: admin only (the fulfilling pharmacy's
//     principal binding is future work).

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PharmacyTypes "../types/pharmacy";
import HieTypes "../types/hie";
import ShaClaimsTypes "../types/sha-claims";
import PharmacyLib "../lib/pharmacy";

mixin (
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
  allocations : Map.Map<Nat, PharmacyTypes.PharmacyAllocation>,
  pharmacyDispenses : Map.Map<Nat, PharmacyTypes.PharmacyDispense>,
  nextPharmacyId : { var next : Nat },
  nextAllocationId : { var next : Nat },
  nextDispenseId : { var next : Nat },
  interventionCodes : Map.Map<Nat, HieTypes.InterventionCode>,
  shaCodeIndex : Map.Map<Text, Nat>,
  accessControlState : AccessControl.AccessControlState,
  createClaim : PharmacyLib.CreateClaimFromDispense,
) {
  /// Register a new pharmacy.
  public shared ({ caller }) func registerPharmacy(
    input : PharmacyTypes.PharmacyRegistrationInput,
  ) : async PharmacyTypes.Result<PharmacyTypes.Pharmacy> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    PharmacyLib.registerPharmacy(pharmacies, nextPharmacyId, input);
  };

  /// Verify a pharmacy (admin only).
  public shared ({ caller }) func verifyPharmacy(
    pharmacyId : Common.PharmacyId,
  ) : async PharmacyTypes.Result<PharmacyTypes.Pharmacy> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("verifyPharmacy: admin only");
    };
    PharmacyLib.verifyPharmacy(pharmacies, pharmacyId);
  };

  /// Get a pharmacy by id.
  public query func getPharmacy(
    pharmacyId : Common.PharmacyId,
  ) : async ?PharmacyTypes.Pharmacy {
    PharmacyLib.getPharmacy(pharmacies, pharmacyId);
  };

  /// List all pharmacies (directory).
  public query func listPharmacies() : async [PharmacyTypes.Pharmacy] {
    PharmacyLib.listPharmacies(pharmacies);
  };

  /// Find nearest verified pharmacies via geospatial queries. Accepts
  /// optional open24Hours and lateNight filter booleans; when either is
  /// ?true, only pharmacies matching that flag are returned (in addition
  /// to the existing verified-only and sorted-by-distance behavior).
  public query func findNearbyPharmacies(
    location : Common.GeoPoint,
    maxResults : Nat,
    open24Hours : ?Bool,
    lateNight : ?Bool,
  ) : async [PharmacyTypes.PharmacyMatch] {
    PharmacyLib.findNearbyPharmacies(pharmacies, location, maxResults, open24Hours, lateNight);
  };

  /// Allocate a prescription to the nearest verified pharmacy. Admin only.
  public shared ({ caller }) func allocatePrescription(
    request : PharmacyTypes.AllocationRequest,
  ) : async PharmacyTypes.Result<PharmacyTypes.PharmacyAllocation> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("allocatePrescription: admin only");
    };
    PharmacyLib.allocate(allocations, pharmacies, nextAllocationId, request);
  };

  /// Get an allocation by id.
  public query func getPharmacyAllocation(
    allocationId : Nat,
  ) : async ?PharmacyTypes.PharmacyAllocation {
    PharmacyLib.getAllocation(allocations, allocationId);
  };

  /// Mark an allocation as fulfilled. Admin only (the fulfilling pharmacy's
  /// principal binding is future work).
  public shared ({ caller }) func fulfillPharmacyAllocation(
    allocationId : Nat,
  ) : async PharmacyTypes.Result<PharmacyTypes.PharmacyAllocation> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("fulfillPharmacyAllocation: admin only");
    };
    PharmacyLib.fulfillAllocation(allocations, allocationId);
  };

  /// Bill a pharmacy dispense by auto-building an SHA claim directly from
  /// the dispense record (medication + SHA intervention code +
  /// servicedPeriod) with the pharmacy as the billing organization.
  /// Staff/admin only — pharmacy billing is a staff-only operation.
  public shared ({ caller }) func billPharmacyDispense(
    input : PharmacyTypes.PharmacyBillingInput,
  ) : async PharmacyTypes.PharmacyBillingResult {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("billPharmacyDispense: staff/admin only");
    };
    // Build the billing context from the injected intervention code catalog
    // (tariff lookup) and the createClaim callback.
    let ctx : PharmacyLib.PharmacyBillingCtx = {
      tariffFor = func(shaCode : Text) : ?Nat {
        switch (PharmacyLib.lookupTariff(interventionCodes, shaCodeIndex, shaCode)) {
          case null null;
          case (?code) ?code.tariffKES;
        };
      };
      createClaim = createClaim;
    };
    await PharmacyLib.billPharmacyDispense(
      pharmacies, pharmacyDispenses, nextDispenseId, ctx, input,
    );
  };

  /// List all dispense/billing records for a pharmacy so the pharmacy can
  /// view its dispense/billing history. Staff/admin only.
  public query ({ caller }) func listPharmacyDispenses(
    pharmacyId : Common.PharmacyId,
  ) : async [PharmacyTypes.PharmacyDispense] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listPharmacyDispenses: staff/admin only");
    };
    PharmacyLib.listPharmacyDispenses(pharmacyDispenses, pharmacyId);
  };
};
