import Map "mo:core/Map";

import Common "../types/common";
import FacilitiesTypes "../types/facilities";
import FacilitiesLib "../lib/facilities";

mixin (
  hospitals : Map.Map<Common.HospitalId, FacilitiesLib.Hospital>,
  pharmacies : Map.Map<Common.PharmacyId, FacilitiesLib.Pharmacy>,
) {
  /// Aggregate facility counts for the directory header counter.
  /// Query, no auth gate (matches listHospitals / listPharmacies).
  public query func getFacilityCounts() : async FacilitiesTypes.FacilityCounts {
    FacilitiesLib.getFacilityCounts(hospitals, pharmacies);
  };

  /// Find nearest verified hospitals via geospatial queries.
  /// Query, no auth gate (matches listHospitals).
  public query func findNearbyHospitals(
    location : Common.GeoPoint,
    maxResults : Nat,
  ) : async [FacilitiesTypes.HospitalMatch] {
    FacilitiesLib.findNearbyHospitals(hospitals, location, maxResults);
  };

  // findNearbyPharmacies is intentionally NOT re-declared here. The
  // pharmacy-domain mixin (mixins/pharmacy-api.mo) already exposes the
  // canonical findNearbyPharmacies(location, maxResults, open24Hours,
  // lateNight) query to the same actor, and lib/pharmacy.mo's allocate
  // function depends on that exact signature. Re-declaring it here would
  // trigger M0051 (duplicate definition in block). The facilities domain
  // reuses that endpoint as-is for the unified directory.
};
