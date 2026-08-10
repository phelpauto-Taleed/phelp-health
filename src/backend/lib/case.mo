import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import Common "../types/common";
import CaseTypes "../types/case";

module {
  public type Case = CaseTypes.Case;
  public type CaseId = CaseTypes.CaseId;
  public type CaseEvent = Common.CaseEvent;
  public type Result<T> = CaseTypes.Result<T>;

  /// Create a new case (auto-assigns to an available MHR).
  /// Simplified assignment: no employees map is passed, so the case is created
  /// unassigned (caseHandlerId = null). A handler can be assigned later via
  /// assignHandler. This keeps the lib decoupled from the ERP domain.
  public func createCase(
    cases : Map.Map<CaseId, Case>,
    nextId : { var next : Nat },
    input : CaseTypes.CaseCreateInput,
  ) : Result<Case> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let c : Case = {
      id;
      patientId = input.patientId;
      caseHandlerId = null; // unassigned until assignHandler is called
      doctorId = null;
      ambulanceId = null;
      triageSessionId = input.triageSessionId;
      status = #open;
      summary = input.summary;
      createdAt = now;
      updatedAt = now;
      closedAt = null;
    };
    cases.add(id, c);
    #ok(c);
  };

  /// Get a case by id.
  public func getCase(
    cases : Map.Map<CaseId, Case>,
    caseId : CaseId,
  ) : ?Case {
    cases.get(caseId);
  };

  /// List all cases (admin/MHR dashboard).
  public func listCases(
    cases : Map.Map<CaseId, Case>,
  ) : [Case] {
    let arr = cases.toArray();
    let n = arr.size();
    Array.tabulate(n, func(i : Nat) : Case { arr[i].1 });
  };

  /// List cases assigned to a specific case handler.
  public func listCasesForHandler(
    cases : Map.Map<CaseId, Case>,
    handler : Principal,
  ) : [Case] {
    let arr = cases.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      switch (arr[i].1.caseHandlerId) {
        case null ();
        case (?p) if (p == handler) { count := count + 1 };
      };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : Case {
      var found : ?Case = null;
      var j = idx;
      while (found == null and j < n) {
        switch (arr[j].1.caseHandlerId) {
          case null ();
          case (?p) if (p == handler) { found := ?arr[j].1 };
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null Runtime.trap("listForHandler: unreachable");
        case (?c) c;
      };
    });
  };

  /// List cases for a patient.
  public func listCasesForPatient(
    cases : Map.Map<CaseId, Case>,
    patientId : Common.PatientId,
  ) : [Case] {
    let arr = cases.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.patientId == patientId) { count := count + 1 };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : Case {
      var found : ?Case = null;
      var j = idx;
      while (found == null and j < n) {
        if (arr[j].1.patientId == patientId) {
          found := ?arr[j].1;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null Runtime.trap("listForPatient: unreachable");
        case (?c) c;
      };
    });
  };

  /// Update case status.
  public func updateStatus(
    cases : Map.Map<CaseId, Case>,
    input : CaseTypes.CaseStatusUpdate,
  ) : Result<Case> {
    switch (cases.get(input.caseId)) {
      case null #err(#notFound);
      case (?c) {
        let now = Time.now().toNat();
        let isClosed = switch (input.status) {
          case (#discharged) true;
          case _ false;
        };
        let updated : Case = {
          c with
          status = input.status;
          updatedAt = now;
          closedAt = if (isClosed) ?now else c.closedAt;
        };
        cases.add(input.caseId, updated);
        #ok(updated);
      };
    };
  };

  /// Assign/reassign a case handler.
  public func assignHandler(
    cases : Map.Map<CaseId, Case>,
    input : CaseTypes.CaseAssignmentInput,
  ) : Result<Case> {
    switch (cases.get(input.caseId)) {
      case null #err(#notFound);
      case (?c) {
        let now = Time.now().toNat();
        let updated : Case = {
          c with
          caseHandlerId = ?input.caseHandlerId;
          updatedAt = now;
        };
        cases.add(input.caseId, updated);
        #ok(updated);
      };
    };
  };

  /// Add a timeline event to a case.
  public func addEvent(
    events : Map.Map<Nat, CaseEvent>,
    nextId : { var next : Nat },
    input : CaseTypes.CaseEventInput,
    actorP : ?Principal,
  ) : Result<CaseEvent> {
    let now = Time.now().toNat();
    let id = nextId.next;
    nextId.next := id + 1;
    let ev : CaseEvent = {
      id;
      caseId = input.caseId;
      timestamp = now;
      eventType = input.eventType;
      description = input.description;
      actorPrincipal = actorP;
    };
    events.add(id, ev);
    #ok(ev);
  };

  /// List timeline events for a case.
  public func listEventsForCase(
    events : Map.Map<Nat, CaseEvent>,
    caseId : CaseId,
  ) : [CaseEvent] {
    let arr = events.toArray();
    let n = arr.size();
    var count = 0;
    for (i in Nat.range(0, n)) {
      if (arr[i].1.caseId == caseId) { count := count + 1 };
    };
    var idx = 0;
    Array.tabulate(count, func(_ : Nat) : CaseEvent {
      var found : ?CaseEvent = null;
      var j = idx;
      while (found == null and j < n) {
        if (arr[j].1.caseId == caseId) {
          found := ?arr[j].1;
        };
        j := j + 1;
      };
      idx := j;
      switch (found) {
        case null Runtime.trap("listEventsForCase: unreachable");
        case (?e) e;
      };
    });
  };
};
