// Emergency ambulance dispatch domain types.
//
// This domain implements an Uber/ride-hailing-style broadcast dispatch model:
// an emergency request broadcasts an alert to ALL available ambulances within
// a configurable nearby radius simultaneously; the first ambulance to accept
// within a 60-second window is assigned; if none accepts, the system
// auto-assigns to the nearest available ambulance. Each dispatch carries a
// unique evacuation tracking code (EVAC-XXXXXX) for billing and payment
// tracking. Both the dispatched ambulance and the patient see a live status
// timeline: accepted → enRoute → arrived → transporting → completed.

import Common "common";

module {
  public type AmbulanceId = Common.AmbulanceId;
  public type PatientId = Common.PatientId;
  public type HospitalId = Common.HospitalId;
  public type Timestamp = Common.Timestamp;
  public type GeoPoint = Common.GeoPoint;
  public type Vitals = Common.Vitals;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Who triggered the ambulance dispatch.
  public type DispatchTrigger = {
    #patient;
    #doctor;
    #caseHandler;
  };

  /// Ambulance unit status. The broadcast dispatch model drives the unit
  /// through these states: `#available` (idle, eligible to receive alerts),
  /// `#dispatched` (assigned to an active evacuation), `#enRoute` (heading to
  /// pickup), `#onScene` (arrived at pickup), `#arrived` (on scene, ready to
  /// load patient), `#transporting` (moving patient to destination), and
  /// `#offline` (manually taken out of rotation).
  public type AmbulanceStatus = {
    #available;
    #dispatched;
    #enRoute;
    #onScene;
    #arrived;
    #transporting;
    #offline;
  };

  /// Live status of an evacuation dispatch, shown to the patient, the
  /// dispatched ambulance, and admin. This is the ride-hailing-style status
  /// timeline: `#broadcasting` (alert sent to nearby ambulances, awaiting
  /// first accept), `#accepted` (an ambulance has accepted), `#enRoute`
  /// (ambulance heading to pickup), `#arrived` (ambulance on scene), and
  /// `#transporting` (ambulance moving patient to destination), `#completed`
  /// (evacuation finished), `#autoAssigned` (60s timeout expired, system
  /// auto-assigned to nearest), `#canceled` (request withdrawn before
  /// assignment).
  public type DispatchStatus = {
    #broadcasting;
    #accepted;
    #enRoute;
    #arrived;
    #transporting;
    #completed;
    #autoAssigned;
    #canceled;
  };

  /// Severity of the emergency case, surfaced to ambulances in the incoming
  /// alert so they can prioritize.
  public type CaseSeverity = {
    #low;
    #moderate;
    #severe;
    #critical;
  };

  /// Ambulance unit record. `attendantName` is the rescue personnel riding
  /// the unit; `registrationPlate` is the vehicle registration plate. Both
  /// are surfaced on the live tracking page alongside the driver name.
  ///
  /// `currentLocation` is the ambulance's live device location, reported by
  /// the operator's device via `updateAmbulanceLocation`. It is optional:
  /// newly registered ambulances start with `null` until the first live
  /// coordinate update arrives. There is no static "home" pin seeded at
  /// registration time — ambulances are located exclusively by live device
  /// coordinates, not a fixed GPS pin.
  public type Ambulance = {
    id : AmbulanceId;
    unitId : Text;
    driverName : Text;
    attendantName : Text;
    registrationPlate : Text;
    currentLocation : ?GeoPoint;
    homeRegion : Text;
    status : AmbulanceStatus;
    createdAt : Timestamp;
  };

  /// Input used by `registerAmbulance`. Carries the driver name, the
  /// rescue attendant name, and the vehicle registration plate required by
  /// the live tracking page.
  ///
  /// `homeLocation` is optional: ambulances no longer require a static GPS
  /// pin at registration time. When omitted, the ambulance starts with
  /// `currentLocation = null` until the operator's device reports live
  /// coordinates via `updateAmbulanceLocation`.
  public type AmbulanceRegistrationInput = {
    unitId : Text;
    driverName : Text;
    attendantName : Text;
    registrationPlate : Text;
    homeLocation : ?GeoPoint;
    homeRegion : Text;
  };

  /// Emergency dispatch request that triggers a broadcast to all nearby
  /// available ambulances. `nearbyRadiusMeters` is the configurable radius
  /// within which ambulances receive the alert simultaneously.
  public type DispatchRequest = {
    patientId : PatientId;
    pickupLocation : GeoPoint;
    trigger : DispatchTrigger;
    vitals : Vitals;
    treatmentNeeds : Text;
    specializedCare : Text;
    caseSeverity : CaseSeverity;
    nearbyRadiusMeters : Nat;
  };

  /// A matched ambulance with estimated time of arrival. Used both for the
  /// pre-broadcast nearby scan and for the auto-assign fallback when no
  /// ambulance accepts within the 60-second window.
  public type AmbulanceMatch = {
    ambulanceId : AmbulanceId;
    unitId : Text;
    distanceMeters : Nat;
    etaMinutes : Nat;
  };

  /// An incoming alert as seen by an ambulance driver in their queue. Carries
  /// everything the driver needs to decide whether to accept: the dispatch
  /// id, the unique evacuation tracking code, the patient pickup location,
  /// the case severity, the distance from the ambulance's current location to
  /// the pickup, the ETA, and the 60-second countdown deadline (absolute
  /// timestamp). `dispatchedAt` is when the broadcast started.
  public type IncomingAlert = {
    dispatchId : Nat;
    trackingCode : Text;
    patientId : PatientId;
    pickupLocation : GeoPoint;
    caseSeverity : CaseSeverity;
    distanceMeters : Nat;
    etaMinutes : Nat;
    acceptDeadline : Timestamp;
    broadcastedAt : Timestamp;
  };

  /// A status timeline event on a dispatch. Each transition
  /// (broadcasting → accepted → enRoute → arrived → transporting →
  /// completed, plus autoAssigned / canceled) appends an entry so the admin
  /// interface can render the full status history per evacuation.
  public type DispatchStatusEvent = {
    id : Nat;
    dispatchId : Nat;
    status : DispatchStatus;
    timestamp : Timestamp;
    note : Text;
  };

  /// Active evacuation dispatch record. This is the Uber-style ride record:
  /// it starts in `#broadcasting` with `assignedAmbulanceId = null` while
  /// the alert is open to all nearby ambulances; the first to accept within
  /// the 60-second window sets `assignedAmbulanceId` and moves status to
  /// `#accepted`. If the window expires with no accept, the system
  /// auto-assigns the nearest available ambulance and sets `autoAssigned =
  /// true`. The status then advances through `#enRoute`, `#arrived`,
  /// `#transporting`, to `#completed`.
  ///
  /// `trackingCode` is the unique evacuation tracking code (EVAC-XXXXXX)
  /// shown to the patient, the ambulance, and admin for billing and payment
  /// tracking. `acceptDeadline` is the absolute timestamp by which an
  /// ambulance must accept; `broadcastedAt` is when the broadcast started.
  /// `routePoints` is the straight-line interpolated path the ambulance
  /// travels; `currentRouteIndex` is the progress index along `routePoints`;
  /// `lastUpdatedAt` is the freshness timestamp of the last location update.
  public type AmbulanceDispatch = {
    id : Nat;
    trackingCode : Text;
    patientId : PatientId;
    pickupLocation : GeoPoint;
    destinationHospitalId : ?HospitalId;
    trigger : DispatchTrigger;
    vitals : Vitals;
    treatmentNeeds : Text;
    specializedCare : Text;
    caseSeverity : CaseSeverity;
    nearbyRadiusMeters : Nat;
    assignedAmbulanceId : ?AmbulanceId;
    autoAssigned : Bool;
    status : DispatchStatus;
    etaMinutes : ?Nat;
    broadcastedAt : Timestamp;
    acceptDeadline : Timestamp;
    acceptedAt : ?Timestamp;
    completedAt : ?Timestamp;
    routePoints : [GeoPoint];
    currentRouteIndex : Nat;
    lastUpdatedAt : ?Timestamp;
  };

  /// Live tracking view of a dispatch, returned by `getAmbulanceDispatchLive`.
  /// Carries everything the Uber/Bolt-style tracking page needs: current
  /// ambulance location, the route polyline, ETA, the live status, and the
  /// driver name, attendant name, and registration plate of the assigned
  /// ambulance. `assignedAmbulanceId` is `null` while the alert is still
  /// broadcasting (no ambulance has accepted yet); the patient UI shows a
  /// "searching for ambulance" state in that case.
  ///
  /// `currentLocation` is optional: it is `null` when the assigned ambulance
  /// has not yet reported a live device location. The tracking page should
  /// show a "waiting for location" state in that case.
  public type AmbulanceDispatchLive = {
    dispatchId : Nat;
    trackingCode : Text;
    patientId : PatientId;
    pickupLocation : GeoPoint;
    destinationHospitalId : ?HospitalId;
    assignedAmbulanceId : ?AmbulanceId;
    currentLocation : ?GeoPoint;
    routePoints : [GeoPoint];
    currentRouteIndex : Nat;
    etaMinutes : ?Nat;
    status : DispatchStatus;
    driverName : Text;
    attendantName : Text;
    registrationPlate : Text;
    unitId : Text;
    lastUpdatedAt : ?Timestamp;
  };

  /// Admin view of a dispatch with its full status timeline. Returned by
  /// `listAmbulanceDispatches` and `getAmbulanceDispatch` so the admin
  /// interface can show all active and historical dispatches with their
  /// tracking codes and status timelines.
  public type AmbulanceDispatchAdminView = {
    dispatch : AmbulanceDispatch;
    statusTimeline : [DispatchStatusEvent];
  };

  /// Result of an ambulance accepting a broadcast alert. `#assigned` means
  /// this ambulance won the race (first-respond-wins) and is now the
  /// assigned unit; `#lost` means another ambulance accepted first; `#expired`
  /// means the 60-second window has elapsed; `#notFound` means the dispatch
  /// id is unknown; `#invalidInput` means the ambulance is not eligible
  /// (e.g. not available, or not in the broadcast set).
  public type AcceptResult = {
    #assigned : AmbulanceDispatch;
    #lost;
    #expired;
    #notFound;
    #invalidInput;
  };

  /// Pre-admission notification to a hospital (re-exported from common).
  public type PreAdmissionNotification = Common.PreAdmissionNotification;

  /// Bed availability board entry (re-exported from common).
  public type BedAvailability = Common.BedAvailability;
};
