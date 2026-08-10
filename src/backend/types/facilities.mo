// Facilities domain types.
//
// The "facilities" domain is the unified directory + geospatial suggestion
// layer over hospitals and pharmacies. It reuses the existing hospitalization
// and pharmacy storage (no new stable maps) and exposes:
//   - facility counters (registered hospitals / pharmacies counts)
//   - nearest-hospital suggestions (mirroring findNearbyPharmacies)
//   - nearest-pharmacy suggestions with simple hours filters
//     (open24Hours / lateNight booleans — no full opening-hours schedules)
//
// This module holds the cross-cutting types shared by lib/facilities.mo and
// mixins/facilities-api.mo. Domain-specific record types (Hospital, Pharmacy)
// stay in their own types/<domain>.mo files; this file only defines the
// facilities-specific view types and the hours filter.

import Common "common";
import PharmacyTypes "pharmacy";
import HospitalizationTypes "hospitalization";

module {
  public type GeoPoint = Common.GeoPoint;
  public type HospitalId = Common.HospitalId;
  public type PharmacyId = Common.PharmacyId;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// A matched hospital with distance for geospatial suggestions.
  /// Mirrors PharmacyMatch {pharmacyId, name, distanceMeters, region} but
  /// with hospitalId instead of pharmacyId.
  public type HospitalMatch = {
    hospitalId : HospitalId;
    name : Text;
    distanceMeters : Nat;
    region : Text;
  };

  /// A matched pharmacy with distance for geospatial suggestions.
  /// Mirrors PharmacyTypes.PharmacyMatch but is owned by the facilities
  /// domain so the unified directory layer has a single suggestion type.
  public type PharmacyMatch = {
    pharmacyId : PharmacyId;
    name : Text;
    distanceMeters : Nat;
    region : Text;
  };

  /// Simple hours filter for pharmacy suggestions. The user requested a
  /// lightweight toggle (Open now / Open 24 hours / Late night) — no full
  /// opening-hours schedules per pharmacy. Each flag is optional; when a
  /// flag is null it is ignored, when it is ?true only matching pharmacies
  /// are returned, when it is ?false the flag is ignored (treated as null).
  public type PharmacyHoursFilter = {
    open24Hours : ?Bool;
    lateNight : ?Bool;
  };

  /// Aggregate facility counts for the directory header counter.
  public type FacilityCounts = {
    hospitals : Nat;
    pharmacies : Nat;
  };
};
