// Ambulance API mixin — ambulance units, dispatch lifecycle, bed board.
//
// Exposes the public ambulance endpoints. State (ambulances, dispatches,
// dispatch status events, pre-admissions, bed board, id counters, platform
// access-control state, and the patient principal index for owner resolution)
// is injected from main.mo.
//
// Authorization model:
//   - registerAmbulance: admin only (provider registration flow creates the
//     ambulance record via the registration mixin; this admin endpoint is
//     for direct admin management).
//   - updateAmbulanceLocation: any authenticated (non-anonymous) caller may
//     push GPS. This is a deliberate permission relaxation so non-admin
//     operators/drivers can report live coordinates; principal-bound
//     operator identity authentication is future work (excluded from this
//     build).
//   - getAmbulance / listAmbulances / findNearbyAmbulances: public directory
//     reads.
//   - broadcastAmbulanceDispatch: caller must be the patient identified by
//     `request.patientId` or an admin.
//   - getIncomingAmbulanceAlerts: public query (ambulance drivers poll by
//     ambulance id; the dispatch broadcast is intentionally public to all
//     available units).
//   - acceptAmbulanceDispatch / declineAmbulanceDispatch: admin only (the
//     accept/decline action is recorded against an ambulance id; operator
//     principal binding is future work, so admin gates the action for now).
//   - autoAssignAmbulanceDispatch / cancelAmbulanceDispatch: admin only.
//   - advanceAmbulanceDispatchStatus: admin only (assigned-operator
//     principal binding is future work).
//   - updateAmbulanceDispatchLocation: any authenticated (non-anonymous)
//     caller may push GPS for the assigned ambulance. Deliberate permission
//     relaxation so the assigned operator/driver can advance live tracking;
//     principal-bound operator identity is future work (excluded from this
//     build).
//   - getAmbulanceDispatch / getAmbulanceDispatchAdminView /
//     listAmbulanceDispatches / getAmbulanceDispatchLive: admin only for the
//     admin views; getAmbulanceDispatch and getAmbulanceDispatchLive are
//     public for the patient tracking page.
//   - sendPreAdmissionNotification: admin only.
//   - updateBedAvailability: admin only.
//   - getBedAvailability / listBedAvailability: public (operational status
//     for emergency routing).

import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import AmbulanceTypes "../types/ambulance";
import AmbulanceLib "../lib/ambulance";

mixin (
  ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
  dispatches : Map.Map<Nat, AmbulanceTypes.AmbulanceDispatch>,
  dispatchStatusEvents : Map.Map<Nat, AmbulanceTypes.DispatchStatusEvent>,
  preAdmissions : Map.Map<Nat, AmbulanceTypes.PreAdmissionNotification>,
  bedBoard : Map.Map<Common.HospitalId, AmbulanceTypes.BedAvailability>,
  nextAmbulanceId : { var next : Nat },
  nextDispatchId : { var next : Nat },
  nextDispatchStatusEventId : { var next : Nat },
  nextPreAdmissionId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
  patientsByPrincipal : Map.Map<Principal, Common.PatientId>,
) {
  /// Register a new ambulance unit. Admin only.
  public shared ({ caller }) func registerAmbulance(
    input : AmbulanceTypes.AmbulanceRegistrationInput,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.Ambulance> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("registerAmbulance: admin only");
    };
    AmbulanceLib.registerAmbulance(ambulances, nextAmbulanceId, input);
  };

  /// Update an ambulance's current location. Any authenticated (non-anonymous)
  /// caller may push GPS — this is a deliberate permission relaxation so
  /// non-admin operators/drivers can report live coordinates. Principal-bound
  /// operator identity authentication is future work (excluded from this build).
  public shared ({ caller }) func updateAmbulanceLocation(
    ambulanceId : Common.AmbulanceId,
    location : Common.GeoPoint,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.Ambulance> {
    if (caller.isAnonymous()) {
      Runtime.trap("updateAmbulanceLocation: authentication required");
    };
    AmbulanceLib.updateAmbulanceLocation(ambulances, ambulanceId, location);
  };

  /// Get an ambulance by id.
  public query func getAmbulance(
    ambulanceId : Common.AmbulanceId,
  ) : async ?AmbulanceTypes.Ambulance {
    AmbulanceLib.getAmbulance(ambulances, ambulanceId);
  };

  /// List all ambulances.
  public query func listAmbulances() : async [AmbulanceTypes.Ambulance] {
    AmbulanceLib.listAmbulances(ambulances);
  };

  /// Find nearby available ambulances with ETA. Ambulances that have not yet
  /// reported a live location are skipped.
  public query func findNearbyAmbulances(
    pickup : Common.GeoPoint,
    maxResults : Nat,
  ) : async [AmbulanceTypes.AmbulanceMatch] {
    AmbulanceLib.findNearbyAmbulances(ambulances, pickup, maxResults);
  };

  /// Broadcast an emergency dispatch alert to all available ambulances
  /// within `request.nearbyRadiusMeters` of the pickup location. Caller must
  /// be the patient identified by `request.patientId` or an admin.
  public shared ({ caller }) func broadcastAmbulanceDispatch(
    request : AmbulanceTypes.DispatchRequest,
    acceptWindowSeconds : Nat,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.AmbulanceDispatch> {
    if (not ambulanceIsPatientOrAdmin(caller, request.patientId)) {
      return #err(#forbidden);
    };
    AmbulanceLib.broadcastDispatch(dispatches, ambulances, nextDispatchId, request, acceptWindowSeconds);
  };

  /// Get the queue of incoming broadcast alerts visible to a given
  /// ambulance driver. Returns all dispatches currently in `#broadcasting`
  /// status within the dispatch's configured radius of the ambulance's live
  /// location, with distance and ETA for the accept/decline UI.
  public query func getIncomingAmbulanceAlerts(
    ambulanceId : Common.AmbulanceId,
  ) : async [AmbulanceTypes.IncomingAlert] {
    AmbulanceLib.getIncomingAlerts(dispatches, ambulances, ambulanceId);
  };

  /// An ambulance accepts a broadcast alert. Any authenticated non-guest
  /// user (#admin OR #user) may accept; admin is the fallback authorized
  /// role. Operator principal binding is future work.
  public shared ({ caller }) func acceptAmbulanceDispatch(
    dispatchId : Nat,
    ambulanceId : Common.AmbulanceId,
  ) : async AmbulanceTypes.AcceptResult {
    if (caller.isAnonymous()) {
      Runtime.trap("acceptAmbulanceDispatch: authentication required");
    };
    let role = AccessControl.getUserRole(accessControlState, caller);
    if (role == #guest and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("acceptAmbulanceDispatch: authentication required");
    };
    AmbulanceLib.acceptDispatch(dispatches, ambulances, dispatchStatusEvents, nextDispatchStatusEventId, dispatchId, ambulanceId);
  };

  /// An ambulance declines a broadcast alert. Admin only.
  public shared ({ caller }) func declineAmbulanceDispatch(
    dispatchId : Nat,
    ambulanceId : Common.AmbulanceId,
  ) : async AmbulanceTypes.Result<()> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("declineAmbulanceDispatch: admin only");
    };
    AmbulanceLib.declineDispatch(dispatches, dispatchId, ambulanceId);
  };

  /// Auto-assign a broadcast dispatch to the nearest available ambulance
  /// after the 60-second accept window expires with no accept. Admin only.
  public shared ({ caller }) func autoAssignAmbulanceDispatch(
    dispatchId : Nat,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.AmbulanceDispatch> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("autoAssignAmbulanceDispatch: admin only");
    };
    AmbulanceLib.autoAssignDispatch(dispatches, ambulances, dispatchStatusEvents, nextDispatchStatusEventId, dispatchId);
  };

  /// Heartbeat trigger: sweep all `#broadcasting` dispatches whose
  /// 60-second accept window has expired and auto-assign each to its nearest
  /// available ambulance. Any authenticated non-guest user (#admin OR #user)
  /// may invoke this — frontend polling `getIncomingAmbulanceAlerts` and
  /// provider dashboards both call it to advance timed-out broadcasts. Does
  /// not change broadcast or accept logic; only triggers the timeout check.
  /// Returns the count of dispatches successfully auto-assigned.
  public shared ({ caller }) func checkAmbulanceDispatchTimeouts() : async Nat {
    if (caller.isAnonymous()) {
      Runtime.trap("checkAmbulanceDispatchTimeouts: authentication required");
    };
    let role = AccessControl.getUserRole(accessControlState, caller);
    if (role == #guest and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("checkAmbulanceDispatchTimeouts: authentication required");
    };
    AmbulanceLib.checkDispatchTimeouts(dispatches, ambulances, dispatchStatusEvents, nextDispatchStatusEventId);
  };

  /// Cancel a broadcast dispatch before any ambulance is assigned. Admin
  /// only.
  public shared ({ caller }) func cancelAmbulanceDispatch(
    dispatchId : Nat,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.AmbulanceDispatch> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("cancelAmbulanceDispatch: admin only");
    };
    AmbulanceLib.cancelDispatch(dispatches, dispatchStatusEvents, nextDispatchStatusEventId, dispatchId);
  };

  /// Advance a dispatch's live status along the ride-hailing timeline. Admin
  /// only (assigned-operator principal binding is future work).
  public shared ({ caller }) func advanceAmbulanceDispatchStatus(
    dispatchId : Nat,
    nextStatus : AmbulanceTypes.DispatchStatus,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.AmbulanceDispatch> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("advanceAmbulanceDispatchStatus: admin only");
    };
    AmbulanceLib.advanceDispatchStatus(dispatches, ambulances, dispatchStatusEvents, nextDispatchStatusEventId, dispatchId, nextStatus);
  };

  /// Get a dispatch by id. Public for the patient tracking page.
  public query func getAmbulanceDispatch(
    dispatchId : Nat,
  ) : async ?AmbulanceTypes.AmbulanceDispatch {
    AmbulanceLib.getDispatch(dispatches, dispatchId);
  };

  /// Get a dispatch with its full status timeline (admin view). Admin only.
  public query ({ caller }) func getAmbulanceDispatchAdminView(
    dispatchId : Nat,
  ) : async ?AmbulanceTypes.AmbulanceDispatchAdminView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getAmbulanceDispatchAdminView: admin only");
    };
    AmbulanceLib.getDispatchAdminView(dispatches, dispatchStatusEvents, dispatchId);
  };

  /// List all dispatch records with their status timelines (for the admin
  /// interface to show all active and historical dispatches with their
  /// tracking codes and status timelines). Admin only.
  public query ({ caller }) func listAmbulanceDispatches() : async [AmbulanceTypes.AmbulanceDispatchAdminView] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listAmbulanceDispatches: admin only");
    };
    AmbulanceLib.listDispatches(dispatches, dispatchStatusEvents);
  };

  /// Get a dispatch with the live tracking view: current ambulance
  /// location, route points, ETA, driver name, attendant name, and
  /// registration plate. Public for the patient live tracking page.
  public query func getAmbulanceDispatchLive(
    dispatchId : Nat,
  ) : async ?AmbulanceTypes.AmbulanceDispatchLive {
    AmbulanceLib.getDispatchLive(dispatches, ambulances, dispatchId);
  };

  /// Periodically update a dispatch's ambulance location, advance
  /// `currentRouteIndex` along `routePoints`, recalculate ETA, and stamp
  /// `lastUpdatedAt`. Any authenticated (non-anonymous) caller may push GPS
  /// for the assigned ambulance — deliberate permission relaxation so the
  /// assigned operator/driver can advance live tracking. Principal-bound
  /// operator identity is future work (excluded from this build).
  public shared ({ caller }) func updateAmbulanceDispatchLocation(
    dispatchId : Nat,
    newLocation : Common.GeoPoint,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.AmbulanceDispatch> {
    if (caller.isAnonymous()) {
      Runtime.trap("updateAmbulanceDispatchLocation: authentication required");
    };
    AmbulanceLib.updateDispatchLocation(dispatches, ambulances, dispatchId, newLocation);
  };

  /// Send a pre-admission notification to a hospital. Admin only.
  public shared ({ caller }) func sendPreAdmissionNotification(
    ambulanceId : Common.AmbulanceId,
    patientId : Common.PatientId,
    hospitalId : Common.HospitalId,
    vitals : Common.Vitals,
    etaMinutes : ?Nat,
    treatmentNeeds : Text,
    specializedCare : Text,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.PreAdmissionNotification> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("sendPreAdmissionNotification: admin only");
    };
    AmbulanceLib.sendPreAdmission(
      preAdmissions, nextPreAdmissionId,
      ambulanceId, patientId, hospitalId, vitals, etaMinutes,
      treatmentNeeds, specializedCare,
    );
  };

  /// Update bed availability for a hospital. Admin only.
  public shared ({ caller }) func updateBedAvailability(
    hospitalId : Common.HospitalId,
    totalBeds : Nat,
    availableBeds : Nat,
    icuAvailable : Nat,
  ) : async AmbulanceTypes.Result<AmbulanceTypes.BedAvailability> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("updateBedAvailability: admin only");
    };
    AmbulanceLib.updateBedAvailability(bedBoard, hospitalId, totalBeds, availableBeds, icuAvailable);
  };

  /// Get bed availability for a hospital.
  public query func getBedAvailability(
    hospitalId : Common.HospitalId,
  ) : async ?AmbulanceTypes.BedAvailability {
    AmbulanceLib.getBedAvailability(bedBoard, hospitalId);
  };

  /// List bed availability across all hospitals (real-time board).
  public query func listBedAvailability() : async [AmbulanceTypes.BedAvailability] {
    AmbulanceLib.listBedAvailability(bedBoard);
  };

  // --- Authorization helper ---

  /// True if the caller is the patient identified by `patientId` (matched
  /// via patientsByPrincipal) or an admin.
  func ambulanceIsPatientOrAdmin(
    caller : Principal,
    patientId : Common.PatientId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (patientsByPrincipal.get(caller)) {
      case (?pid) pid == patientId;
      case null false;
    };
  };
};
