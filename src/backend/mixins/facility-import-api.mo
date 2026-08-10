import FacilityImportLib "../lib/facility-import";
import FacilityImportTypes "../types/facility-import";
import Common "../types/common";
import HospitalizationTypes "../types/hospitalization";
import PharmacyTypes "../types/pharmacy";
import AmbulanceTypes "../types/ambulance";
import Map "mo:core/Map";

mixin (
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  nextHospitalId : { var next : Nat },
  pharmacies : Map.Map<Common.PharmacyId, PharmacyTypes.Pharmacy>,
  nextPharmacyId : { var next : Nat },
  ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
  nextAmbulanceId : { var next : Nat },
) {
  public shared func importFacilities(facilityType : Text, payload : Text) : async FacilityImportTypes.ImportResult {
    FacilityImportLib.importFacilities(
      hospitals, pharmacies, ambulances,
      nextHospitalId, nextPharmacyId, nextAmbulanceId,
      facilityType, payload,
    );
  };
};
