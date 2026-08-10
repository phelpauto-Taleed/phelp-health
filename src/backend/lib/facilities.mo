import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";

import Common "../types/common";
import FacilitiesTypes "../types/facilities";
import HospitalizationTypes "../types/hospitalization";
import PharmacyTypes "../types/pharmacy";

module {
  public type Hospital = HospitalizationTypes.Hospital;
  public type Pharmacy = PharmacyTypes.Pharmacy;
  public type HospitalMatch = FacilitiesTypes.HospitalMatch;
  public type FacilityCounts = FacilitiesTypes.FacilityCounts;

  /// Count registered hospitals and pharmacies for the directory header
  /// counter. Reads the existing hospitalization + pharmacy storage; no
  /// new stable maps.
  public func getFacilityCounts(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    pharmacies : Map.Map<Common.PharmacyId, Pharmacy>,
  ) : FacilityCounts {
    { hospitals = hospitals.size(); pharmacies = pharmacies.size() };
  };

  /// Find the nearest verified hospitals via Haversine distance in meters
  /// using e7 fixed-point GeoPoint, verified-only, sorted ascending by
  /// distance, capped at maxResults. Mirrors findNearbyPharmacies exactly
  /// for consistency. Hospitals with no gps pin (gps = null) are EXCLUDED
  /// from the nearest-search results so distances stay accurate.
  public func findNearbyHospitals(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    location : Common.GeoPoint,
    maxResults : Nat,
  ) : [HospitalMatch] {
    // Collect verified hospitals that have a gps pin. Pinless hospitals
    // (gps = null) are EXCLUDED so distances stay accurate.
    var matches : [HospitalMatch] = [];
    for ((id, h) in hospitals.entries()) {
      if (h.verificationStatus != #verified) {
        continue;
      };
      switch (h.gps) {
        case null continue;
        case (?pin) {
          let m : HospitalMatch = {
            hospitalId = id;
            name = h.name;
            distanceMeters = haversineMeters(location, pin);
            region = h.region;
          };
          matches := Array.tabulate(
            matches.size() + 1,
            func(i : Nat) : HospitalMatch {
              if (i < matches.size()) { matches[i] } else { m };
            },
          );
        };
      };
    };
    let sorted = sortHospitalMatches(matches);
    capHospital(sorted, maxResults);
  };

  // findNearbyPharmacies is intentionally NOT defined here. The
  // pharmacy-domain lib (lib/pharmacy.mo) already implements the canonical
  // findNearbyPharmacies(pharmacies, location, maxResults, open24Hours,
  // lateNight) and its allocate function depends on that exact signature.
  // The facilities domain reuses that endpoint as-is for the unified
  // directory; re-implementing it here would duplicate the public query
  // (M0051) and the lib function.

  // --- Haversine & helpers (same pattern as lib/pharmacy.mo) ---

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

  func sortHospitalMatches(arr : [HospitalMatch]) : [HospitalMatch] {
    arr.sort(func(a, b) {
      Nat.compare(a.distanceMeters, b.distanceMeters);
    });
  };

  func capHospital(arr : [HospitalMatch], maxResults : Nat) : [HospitalMatch] {
    let n = arr.size();
    if (n <= maxResults) { arr } else {
      Array.tabulate(maxResults, func(i : Nat) : HospitalMatch { arr[i] });
    };
  };
};
