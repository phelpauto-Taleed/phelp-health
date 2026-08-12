// Pre-authorization domain logic.
//
// Implements the SHA pre-authorization request lifecycle: create a
// preauth request (initial status #pending), look it up by id, list with
// optional patient / status filters, and record a SHA decision
// (approved / denied) with a decision reason and timestamp. Per the
// Kenya DHA/SHA pathway, preauth is submitted before service delivery
// for high-cost investigations (CT, MRI), planned surgeries, and
// specialized inpatient admissions.

import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

import PreAuthTypes "../types/preauth";

module {
  public type PreAuthRequest = PreAuthTypes.PreAuthRequest;
  public type PreAuthProcedureType = PreAuthTypes.PreAuthProcedureType;
  public type PreAuthStatus = PreAuthTypes.PreAuthStatus;
  public type PreAuthInput = PreAuthTypes.PreAuthInput;
  public type Result<T> = PreAuthTypes.Result<T>;

  public type PreAuthMap = Map.Map<Text, PreAuthRequest>;

  /// Create a new pre-authorization request. The lib assigns the id
  /// (Nat.toText of the next counter), status = #pending, submittedAt
  /// (Int.abs(Time.now())), decidedAt = 0, and decisionReason = "".
  /// Stores the record in the map, increments the counter, and returns
  /// the created request.
  public func createPreAuth(preauths : PreAuthMap, nextId : { var next : Nat }, input : PreAuthInput) : Result<PreAuthRequest> {
    let id = nextId.next.toText();
    let request : PreAuthRequest = {
      id;
      patientId = input.patientId;
      clinicianId = input.clinicianId;
      procedureType = input.procedureType;
      procedureCode = input.procedureCode;
      clinicalJustification = input.clinicalJustification;
      estimatedCost = input.estimatedCost;
      status = #pending;
      submittedAt = Int.abs(Time.now());
      decidedAt = 0;
      decisionReason = "";
    };
    preauths.add(id, request);
    nextId.next += 1;
    #ok(request);
  };

  /// Look up a preauth request by id. Returns null when not found.
  public func getPreAuth(preauths : PreAuthMap, id : Text) : ?PreAuthRequest {
    preauths.get(id);
  };

  /// List preauth requests, optionally filtered by patient and / or
  /// status. Iterates the map values and applies the optional filters.
  public func listPreAuths(preauths : PreAuthMap, patientId : ?PreAuthTypes.PatientId, status : ?PreAuthStatus) : [PreAuthRequest] {
    let values = preauths.values();
    let filtered = values.filter(func(request : PreAuthRequest) : Bool {
      let patientMatch = switch (patientId) {
        case null true;
        case (?pid) request.patientId == pid;
      };
      let statusMatch = switch (status) {
        case null true;
        case (?s) request.status == s;
      };
      patientMatch and statusMatch;
    });
    filtered.toArray();
  };

  /// Record a SHA decision on a preauth request (approved / denied).
  /// Sets status, decidedAt (Int.abs(Time.now())), and decisionReason,
  /// stores the updated record, and returns it. Returns #err(#notFound)
  /// when the id does not exist.
  public func recordDecision(preauths : PreAuthMap, id : Text, status : PreAuthStatus, decisionReason : Text) : Result<PreAuthRequest> {
    switch (preauths.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : PreAuthRequest = {
          existing with
          status;
          decidedAt = Int.abs(Time.now());
          decisionReason;
        };
        preauths.add(id, updated);
        #ok(updated);
      };
    };
  };
};
