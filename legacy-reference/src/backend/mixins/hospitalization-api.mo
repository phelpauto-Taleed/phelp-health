// Hospitalization API mixin — hospital directory, admissions, billing, SHA view.
//
// Exposes the public hospitalization endpoints. State (hospitals,
// hospitalizations, cases, doctors, id counters, patient principal index,
// patients map, settlement context, and platform access-control state) is
// injected from main.mo.
//
// Authorization model:
//   - registerHospital: admin only (provider registration flow creates the
//     hospital record via the registration mixin; this admin endpoint is for
//     direct admin management).
//   - getHospital / listHospitals: public directory reads.
//   - admitPatient: admin only (admissions are routed by staff; a hospital
//     operator principal binding is future work).
//   - addProcedure / addBillingLineItem: admin only (inpatient clinical and
//     billing writes are staff-only).
//   - dischargePatient: admin only (discharge triggers settlement top-up;
//     staff-only).
//   - getHospitalization / listHospitalizationsForPatient /
//     listHospitalizationsForHospital: public reads (clinical context shared
//     with the patient tracking page and hospital-perspective views).
//   - getHospitalSHABilling: admin only (hospital-perspective SHA billing
//     summary is internal staff-only).

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import PatientTypes "../types/patient";
import HospitalizationTypes "../types/hospitalization";
import CaseTypes "../types/case";
import TelemedicineTypes "../types/telemedicine";
import HospitalizationLib "../lib/hospitalization";

mixin (
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  hospitalizations : Map.Map<Common.HospitalizationId, HospitalizationTypes.Hospitalization>,
  cases : Map.Map<Common.CaseId, CaseTypes.Case>,
  doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
  nextHospitalId : { var next : Nat },
  nextHospitalizationId : { var next : Nat },
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
  patients : Map.Map<Common.PatientId, PatientTypes.Patient>,
  settlement : ?HospitalizationLib.SettlementCtx,
  accessControlState : AccessControl.AccessControlState,
) {
  /// Register a new hospital. Admin only. `shaFid` carries the SHA-assigned
  /// Facility ID, captured at registration and surfaced on every SHA claim
  /// that bills this hospital. `gps` is OPTIONAL: a hospital may register
  /// without a pin and is excluded from nearest-hospital search when null.
  public shared ({ caller }) func registerHospital(
    name : Text,
    region : Text,
    gps : ?Common.GeoPoint,
    registrationNumber : Text,
    branches : [Common.BranchEntry],
    shaFid : ?Text,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospital> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("registerHospital: admin only");
    };
    HospitalizationLib.registerHospital(hospitals, nextHospitalId, name, region, gps, registrationNumber, branches, shaFid);
  };

  /// Get a hospital by id.
  public query func getHospital(
    hospitalId : Common.HospitalId,
  ) : async ?HospitalizationTypes.Hospital {
    HospitalizationLib.getHospital(hospitals, hospitalId);
  };

  /// List all hospitals.
  public query func listHospitals() : async [HospitalizationTypes.Hospital] {
    HospitalizationLib.listHospitals(hospitals);
  };

  /// Admit a patient (start a hospitalization record). Admin only.
  public shared ({ caller }) func admitPatient(
    patientId : Common.PatientId,
    hospitalId : Common.HospitalId,
    caseId : ?Common.CaseId,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospitalization> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("admitPatient: admin only");
    };
    HospitalizationLib.admit(hospitalizations, nextHospitalizationId, patientId, hospitalId, caseId);
  };

  /// Add a procedure to a hospitalization. Admin only.
  public shared ({ caller }) func addProcedure(
    input : HospitalizationTypes.ProcedureInput,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospitalization> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("addProcedure: admin only");
    };
    HospitalizationLib.addProcedure(hospitalizations, input);
  };

  /// Add a billing line item to the real-time ledger. Admin only.
  public shared ({ caller }) func addBillingLineItem(
    input : HospitalizationTypes.BillingLineItemInput,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospitalization> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("addBillingLineItem: admin only");
    };
    HospitalizationLib.addBillingLineItem(hospitalizations, input);
  };

  /// Discharge a patient. When the patient owes a gap amount
  /// (patientOwesKES > 0), routes a top-up to the hospital account
  /// through the settlement interface. Admin only.
  public shared ({ caller }) func dischargePatient(
    hospitalizationId : Common.HospitalizationId,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospitalization> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("dischargePatient: admin only");
    };
    // Resolve the patient's principal for the memberRef audit trail.
    // Explicit compare for Common.HospitalizationId (a cross-module Nat alias)
    // — moc cannot infer the implicit compare across module boundaries.
    let memberPrincipal = switch (hospitalizations.get(hospitalizationId)) {
      case null null;
      case (?h) switch (patientsByPrincipal.entries().find(func((_, pid)) = pid == h.patientId)) {
        case null null;
        case (?entry) ?entry.0;
      };
    };
    await HospitalizationLib.discharge(hospitalizations, hospitalizationId, caller, memberPrincipal, settlement);
  };

  /// Get a hospitalization by id.
  public query func getHospitalization(
    hospitalizationId : Common.HospitalizationId,
  ) : async ?HospitalizationTypes.Hospitalization {
    HospitalizationLib.getHospitalization(hospitalizations, hospitalizationId);
  };

  /// List hospitalizations for a patient.
  public query func listHospitalizationsForPatient(
    patientId : Common.PatientId,
  ) : async [HospitalizationTypes.Hospitalization] {
    HospitalizationLib.listHospitalizationsForPatient(hospitalizations, patientId);
  };

  /// List all hospitalizations for a given hospital, with full billing
  /// details. For the hospital-perspective views (doctor activity, SHA
  /// billing).
  public query func listHospitalizationsForHospital(
    hospitalId : Common.HospitalId,
  ) : async [HospitalizationTypes.Hospitalization] {
    HospitalizationLib.listHospitalizationsForHospital(hospitalizations, hospitalId);
  };

  /// Get a summary of SHA-billable cases per doctor for a hospital. For
  /// each doctor attached to the hospital: doctor name, cases treated
  /// count, total SHA-covered amount, and total billable to SHA. Admin
  /// only.
  public query ({ caller }) func getHospitalSHABilling(
    hospitalId : Common.HospitalId,
  ) : async ?HospitalizationTypes.HospitalSHABillingSummary {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getHospitalSHABilling: admin only");
    };
    HospitalizationLib.getHospitalSHABilling(hospitals, hospitalizations, cases, doctors, hospitalId);
  };

  /// Update the manually-entered private insurance approved amount on a
  /// hospitalization and recalculate `patientOwesKES` using the 3-term
  /// deficit formula:
  ///   patientOwesKES = max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
  /// The approved amount is entered manually per the hospital-insurer
  /// MOU charter (no live multi-payer verification in this build).
  /// Admin only (inpatient billing writes are staff-only). Returns the
  /// updated hospitalization record.
  public shared ({ caller }) func updatePrivateInsuranceCover(
    hospitalizationId : Common.HospitalizationId,
    approvedAmountKES : Nat,
  ) : async HospitalizationTypes.Result<HospitalizationTypes.Hospitalization> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      return #err(#unauthorized);
    };
    HospitalizationLib.updatePrivateInsuranceCover(hospitalizations, hospitalizationId, approvedAmountKES);
  };
};
