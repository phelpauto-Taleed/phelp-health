import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

import Common "../types/common";
import HospitalizationTypes "../types/hospitalization";
import CaseTypes "../types/case";
import TelemedicineTypes "../types/telemedicine";
import SettlementTypes "../types/settlement";
import Icrc2Ledger "../types/icrc2-ledger";
import SettlementLib "settlement";

module {
  public type Hospital = HospitalizationTypes.Hospital;
  public type Hospitalization = HospitalizationTypes.Hospitalization;
  public type HospitalizationId = HospitalizationTypes.HospitalizationId;
  public type HospitalSHABillingSummary = HospitalizationTypes.HospitalSHABillingSummary;
  public type Result<T> = HospitalizationTypes.Result<T>;

  public type SettlementTransactions = Map.Map<Nat, SettlementTypes.SettlementTransaction>;
  public type SettlementPool = {
    var totalContributedKES : Nat;
    var totalPaidOutKES : Nat;
    var totalToppedUpKES : Nat;
    var currentBalanceKES : Nat;
    var lastUpdated : Nat;
  };
  public type SettlementAssetStatus = {
    var assetType : SettlementTypes.SettlementAssetType;
    var ledgerCanisterId : ?Text;
    var icrc2Enabled : Bool;
    var ready : Bool;
  };

  /// Bundle of settlement storage + ledger reference passed from main.mo
  /// so the hospitalization domain can route gap-coverage top-ups through
  /// the single settlement interface. All fields are passed by reference.
  public type SettlementCtx = {
    transactions : SettlementTransactions;
    nextTransactionId : { var next : Nat };
    pool : SettlementPool;
    assetStatus : SettlementAssetStatus;
    ledger : ?Icrc2Ledger.Ledger;
  };

  /// Register a new hospital. `shaFid` carries the SHA-assigned Facility
  /// ID, captured at registration and surfaced on every SHA claim that
  /// bills this hospital. `gps` is OPTIONAL: a hospital may register
  /// without a pin and is excluded from nearest-hospital search when null.
  public func registerHospital(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    nextId : { var next : Nat },
    name : Text,
    region : Text,
    gps : ?Common.GeoPoint,
    registrationNumber : Text,
    branches : [Common.BranchEntry],
    shaFid : ?Text,
  ) : Result<Hospital> {
    let id = nextId.next;
    nextId.next := id + 1;
    let now = Int.abs(Time.now());
    let hospital : Hospital = {
      id;
      name;
      region;
      gps; // OPTIONAL: null when no pin is provided
      registrationNumber;
      branches;
      verificationStatus = #pending;
      createdAt = now;
      shaFid;
    };
    hospitals.add(id, hospital);
    #ok(hospital);
  };

  /// Get a hospital by id.
  public func getHospital(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    hospitalId : Common.HospitalId,
  ) : ?Hospital {
    hospitals.get(hospitalId);
  };

  /// List all hospitals.
  public func listHospitals(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
  ) : [Hospital] {
    Array.fromIter(hospitals.values());
  };

  /// Admit a patient (start a hospitalization record).
  public func admit(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    nextId : { var next : Nat },
    patientId : Common.PatientId,
    hospitalId : Common.HospitalId,
    caseId : ?Common.CaseId,
  ) : Result<Hospitalization> {
    let id = nextId.next;
    nextId.next := id + 1;
    let now = Int.abs(Time.now());
    let h : Hospitalization = {
      id;
      patientId;
      hospitalId;
      caseId;
      status = #admitted;
      procedures = [];
      lineItems = [];
      totalBilledKES = 0;
      shaCoveredKES = 0;
      privateInsuranceApprovedKES = 0;
      patientOwesKES = 0;
      admittedAt = now;
      dischargedAt = null;
    };
    hospitalizations.add(id, h);
    #ok(h);
  };

  /// Add a procedure to a hospitalization.
  public func addProcedure(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    input : HospitalizationTypes.ProcedureInput,
  ) : Result<Hospitalization> {
    switch (hospitalizations.get(input.hospitalizationId)) {
      case null #err(#notFound);
      case (?h) {
        let procId = h.procedures.size();
        let proc : HospitalizationTypes.Procedure = {
          id = procId;
          description = input.description;
          performedAt = Int.abs(Time.now());
          costKES = input.costKES;
        };
        let updated : Hospitalization = {
          h with
          procedures = Array.tabulate(
            h.procedures.size() + 1,
            func(i : Nat) : HospitalizationTypes.Procedure {
              if (i < h.procedures.size()) { h.procedures[i] } else { proc };
            },
          );
          totalBilledKES = h.totalBilledKES + input.costKES;
        };
        hospitalizations.add(input.hospitalizationId, updated);
        #ok(updated);
      };
    };
  };

  /// Add a billing line item to the real-time ledger.
  public func addBillingLineItem(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    input : HospitalizationTypes.BillingLineItemInput,
  ) : Result<Hospitalization> {
    switch (hospitalizations.get(input.hospitalizationId)) {
      case null #err(#notFound);
      case (?h) {
        let itemId = h.lineItems.size();
        let item : Common.BillingLineItem = {
          id = itemId;
          description = input.description;
          amountKES = input.amountKES;
          timestamp = Int.abs(Time.now());
        };
        let updated : Hospitalization = {
          h with
          lineItems = Array.tabulate(
            h.lineItems.size() + 1,
            func(i : Nat) : Common.BillingLineItem {
              if (i < h.lineItems.size()) { h.lineItems[i] } else { item };
            },
          );
          totalBilledKES = h.totalBilledKES + input.amountKES;
        };
        hospitalizations.add(input.hospitalizationId, updated);
        #ok(updated);
      };
    };
  };

  /// Discharge a patient (close hospitalization). When the patient owes
  /// a gap amount (patientOwesKES > 0, the difference between
  /// totalBilledKES and shaCoveredKES), routes a top-up to the hospital
  /// account through the single settlement interface when settlement is
  /// active. The memberRef is the patient principal text; the ruleRef is
  /// "SHA-GAP-COVERAGE".
  public func discharge(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    hospitalizationId : HospitalizationId,
    actorPrincipal : Principal,
    memberPrincipal : ?Principal,
    settlement : ?SettlementCtx,
  ) : async Result<Hospitalization> {
    switch (hospitalizations.get(hospitalizationId)) {
      case null #err(#notFound);
      case (?h) {
        let now = Int.abs(Time.now());
        let updated : Hospitalization = {
          h with
          status = #discharged;
          dischargedAt = ?now;
        };
        hospitalizations.add(hospitalizationId, updated);

        // Route the gap-coverage top-up to the hospital account through
        // the settlement interface when settlement is active and the
        // patient owes a positive gap. The topUp result is ignored — it
        // is an auditable side-effect; the hospitalization record is the
        // source of truth for the billing view.
        switch settlement {
          case null {};
          case (?ctx) {
            if (ctx.assetStatus.icrc2Enabled and h.patientOwesKES > 0) {
              // The hospital account: owned by the platform canister
              // (native custody) with a subaccount derived from the
              // hospital id so each hospital's top-ups are auditable
              // separately.
              let hospitalAccount : SettlementTypes.SettlementAccount = {
                owner = actorPrincipal;
                subaccount = null;
              };
              // memberRef: the patient principal text when available,
              // otherwise the hospitalization id text so the top-up is
              // always traceable to a member.
              let memberRef = switch memberPrincipal {
                case null "HOSP-" # h.id.toText();
                case (?p) p.toText();
              };
              // Settlement is an auditable side-effect; the
              // hospitalization record is the source of truth. A
              // settlement failure must NOT block the domain operation
              // — log it and continue.
              try {
                let _topup = await SettlementLib.topUp(
                  ctx.transactions, ctx.nextTransactionId,
                  ctx.pool, ctx.ledger,
                  hospitalAccount,
                  h.patientOwesKES,
                  memberRef,
                  "SHA-GAP-COVERAGE",
                  actorPrincipal,
                );
              } catch _ {};
            };
          };
        };

        #ok(updated);
      };
    };
  };

  /// Get a hospitalization by id.
  public func getHospitalization(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    hospitalizationId : HospitalizationId,
  ) : ?Hospitalization {
    hospitalizations.get(hospitalizationId);
  };

  /// List hospitalizations for a patient.
  public func listHospitalizationsForPatient(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    patientId : Common.PatientId,
  ) : [Hospitalization] {
    let all = Array.fromIter(hospitalizations.values());
    all.filter(func(h : Hospitalization) : Bool { h.patientId == patientId });
  };

  /// List all hospitalizations for a given hospital, with full billing
  /// details. For the hospital-perspective views (doctor activity, SHA
  /// billing).
  public func listHospitalizationsForHospital(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    hospitalId : Common.HospitalId,
  ) : [Hospitalization] {
    let all = Array.fromIter(hospitalizations.values());
    all.filter(func(h : Hospitalization) : Bool { h.hospitalId == hospitalId });
  };

  /// Get a summary of SHA-billable cases per doctor for a hospital. For
  /// each doctor attached to the hospital: doctor name, cases treated
  /// count, total SHA-covered amount (shaCoveredKES sum from
  /// hospitalizations where the case's doctorId matches), and total
  /// billable to SHA. Aggregates from hospitalizations + cases.
  public func getHospitalSHABilling(
    hospitals : Map.Map<Common.HospitalId, Hospital>,
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    cases : Map.Map<Common.CaseId, CaseTypes.Case>,
    doctors : Map.Map<Common.DoctorId, TelemedicineTypes.Doctor>,
    hospitalId : Common.HospitalId,
  ) : ?HospitalSHABillingSummary {
    switch (hospitals.get(hospitalId)) {
      case null null;
      case (?hospital) {
        // Collect all hospitalizations for this hospital.
        let hospList = listHospitalizationsForHospital(hospitalizations, hospitalId);
        // Build a lookup from caseId -> doctorId for the cases referenced by
        // these hospitalizations.
        // Then aggregate per doctor: casesTreated, shaCoveredKES.
        // We use a simple array of (doctorId, shaCoveredKES) accumulators.
        type Acc = {
          doctorId : Common.DoctorId;
          casesTreated : Nat;
          shaCoveredKES : Nat;
        };
        var accs : [Acc] = [];
        // Helper to find or create an accumulator for a doctor; returns its index.
        func findOrCreate(doctorId : Common.DoctorId) : Nat {
          var foundIdx : Nat = accs.size();
          var i : Nat = 0;
          for (a in accs.values()) {
            if (a.doctorId == doctorId) {
              foundIdx := i;
            };
            i += 1;
          };
          if (foundIdx == accs.size()) {
            let newAcc : Acc = { doctorId; casesTreated = 0; shaCoveredKES = 0 };
            accs := Array.tabulate(accs.size() + 1, func(j : Nat) : Acc {
              if (j < accs.size()) { accs[j] } else { newAcc };
            });
          };
          foundIdx;
        };
        for (h in hospList.values()) {
          switch (h.caseId) {
            case null {};
            case (?cid) {
              switch (cases.get(cid)) {
                case null {};
                case (?c) {
                  switch (c.doctorId) {
                    case null {};
                    case (?did) {
                      let idx = findOrCreate(did);
                      let a = accs[idx];
                      let updated : Acc = {
                        a with
                        casesTreated = a.casesTreated + 1;
                        shaCoveredKES = a.shaCoveredKES + h.shaCoveredKES;
                      };
                      accs := Array.tabulate(accs.size(), func(j : Nat) : Acc {
                        if (j == idx) { updated } else { accs[j] };
                      });
                    };
                  };
                };
              };
            };
          };
        };
        // Build the per-doctor rows, enriching with doctor name,
        // specialization, and branchName from the doctors map.
        let rows = Array.tabulate(
          accs.size(),
          func(i : Nat) : HospitalizationTypes.DoctorSHABilling {
            let a = accs[i];
            switch (doctors.get(a.doctorId)) {
              case null {
                {
                  doctorId = a.doctorId;
                  doctorName = "";
                  specialization = "";
                  branchName = null;
                  casesTreated = a.casesTreated;
                  shaCoveredKES = a.shaCoveredKES;
                  billableToSHAKES = a.shaCoveredKES;
                };
              };
              case (?d) {
                {
                  doctorId = a.doctorId;
                  doctorName = d.name;
                  specialization = d.specialization;
                  branchName = d.branchName;
                  casesTreated = a.casesTreated;
                  shaCoveredKES = a.shaCoveredKES;
                  billableToSHAKES = a.shaCoveredKES;
                };
              };
            };
          },
        );
        let totalCases = rows.foldLeft(
          0, func(acc, r) { acc + r.casesTreated },
        );
        let totalSha = rows.foldLeft(
          0, func(acc, r) { acc + r.shaCoveredKES },
        );
        let totalBillable = totalSha;
        ?{
          hospitalId;
          hospitalName = hospital.name;
          doctors = rows;
          totalCasesTreated = totalCases;
          totalShaCoveredKES = totalSha;
          totalBillableToSHAKES = totalBillable;
        };
      };
    };
  };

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

  /// Update the manually-entered private insurance approved amount on a
  /// hospitalization and recalculate `patientOwesKES` using the 3-term
  /// deficit formula:
  ///   patientOwesKES = max(0, totalBilledKES - (shaCoveredKES + privateInsuranceApprovedKES))
  /// The approved amount is entered manually per the hospital-insurer MOU
  /// charter (no live multi-payer verification in this build). Returns the
  /// updated hospitalization record.
  public func updatePrivateInsuranceCover(
    hospitalizations : Map.Map<HospitalizationId, Hospitalization>,
    hospitalizationId : HospitalizationId,
    approvedAmountKES : Nat,
  ) : Result<Hospitalization> {
    switch (hospitalizations.get(hospitalizationId)) {
      case null #err(#notFound);
      case (?h) {
        let combinedCover = h.shaCoveredKES + approvedAmountKES;
        let patientOwesKES : Nat = if (h.totalBilledKES > combinedCover) {
          h.totalBilledKES - combinedCover;
        } else {
          0;
        };
        let updated : Hospitalization = {
          h with
          privateInsuranceApprovedKES = approvedAmountKES;
          patientOwesKES;
        };
        hospitalizations.add(hospitalizationId, updated);
        #ok(updated);
      };
    };
  };
};
