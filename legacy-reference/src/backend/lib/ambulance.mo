import Map "mo:core/Map";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Char "mo:core/Char";
import Runtime "mo:core/Runtime";

import Common "../types/common";
import AmbulanceTypes "../types/ambulance";

module {
  public type Ambulance = AmbulanceTypes.Ambulance;
  public type AmbulanceId = AmbulanceTypes.AmbulanceId;
  public type AmbulanceDispatch = AmbulanceTypes.AmbulanceDispatch;
  public type AmbulanceDispatchLive = AmbulanceTypes.AmbulanceDispatchLive;
  public type AmbulanceDispatchAdminView = AmbulanceTypes.AmbulanceDispatchAdminView;
  public type AmbulanceMatch = AmbulanceTypes.AmbulanceMatch;
  public type AmbulanceRegistrationInput = AmbulanceTypes.AmbulanceRegistrationInput;
  public type IncomingAlert = AmbulanceTypes.IncomingAlert;
  public type DispatchStatusEvent = AmbulanceTypes.DispatchStatusEvent;
  public type AcceptResult = AmbulanceTypes.AcceptResult;
  public type PreAdmissionNotification = AmbulanceTypes.PreAdmissionNotification;
  public type BedAvailability = AmbulanceTypes.BedAvailability;
  public type Result<T> = AmbulanceTypes.Result<T>;
  public type GeoPoint = Common.GeoPoint;

  // --- Internal helpers ---

  /// Haversine distance between two GeoPoints (latE7/lngE7) in meters.
  /// Earth radius = 6,371,000 m. Uses Float math; returns Nat (meters).
  func distanceMeters(a : GeoPoint, b : GeoPoint) : Nat {
    let earthRadiusM = 6371000.0;
    let lat1 = a.latE7.toFloat() / 10000000.0;
    let lng1 = a.lngE7.toFloat() / 10000000.0;
    let lat2 = b.latE7.toFloat() / 10000000.0;
    let lng2 = b.lngE7.toFloat() / 10000000.0;
    let toRad = Float.pi / 180.0;
    let dLat = (lat2 - lat1) * toRad;
    let dLng = (lng2 - lng1) * toRad;
    let sLat1 = Float.sin(lat1 * toRad);
    let sLat2 = Float.sin(lat2 * toRad);
    let cLat1 = Float.cos(lat1 * toRad);
    let cLat2 = Float.cos(lat2 * toRad);
    let sDLat = Float.sin(dLat / 2.0);
    let sDLng = Float.sin(dLng / 2.0);
    let h = sDLat * sDLat + cLat1 * cLat2 * sDLng * sDLng;
    let c = 2.0 * Float.arctan2(Float.sqrt(h), Float.sqrt(1.0 - h));
    let meters = earthRadiusM * c;
    if (meters < 0.0) { 0 } else { Int.abs(meters.toInt()) };
  };

  /// Rough ETA in minutes from distance in meters. Assumes an average
  /// ambulance speed of 40 km/h (~667 m/min) in urban emergency response.
  func etaMinutes(distanceM : Nat) : Nat {
    distanceM / 667;
  };

  /// Generate a unique evacuation tracking code: EVAC-XXXXXX (6-digit zero-padded).
  /// Uses the dispatch id as the source of uniqueness.
  func trackingCode(dispatchId : Nat) : Text {
    // Hash-ish: use the dispatch id modulo 1,000,000 for the 6-digit suffix.
    let suffix = dispatchId % 1000000;
    let suffixText = suffix.toText();
    let padded =
      if (suffixText.size() >= 6) { suffixText }
      else {
        let needed = 6 - suffixText.size();
        let prefix = Text.fromArray(Array.tabulate(needed, func(_i) = '0'));
        prefix # suffixText;
      };
    "EVAC-" # padded;
  };

  /// Append a status event to the timeline and bump the counter.
  func appendStatusEvent(
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
    dispatchId : Nat,
    status : AmbulanceTypes.DispatchStatus,
    note : Text,
  ) : () {
    let id = nextStatusEventId.next;
    nextStatusEventId.next += 1;
    let event : DispatchStatusEvent = {
      id; dispatchId; status;
      timestamp = Int.abs(Time.now());
      note;
    };
    statusEvents.add(id, event);
  };

  // --- Public API ---

  /// Register a new ambulance unit. Stores the driver name, attendant
  /// (rescue personnel) name, and vehicle registration plate so the live
  /// tracking page can display them. The ambulance starts with
  /// `currentLocation = input.homeLocation` (now `?GeoPoint`): when the
  /// caller omits a home pin, the ambulance starts with `null` until the
  /// operator's device reports live coordinates via `updateAmbulanceLocation`.
  public func registerAmbulance(
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    nextId : { var next : Nat },
    input : AmbulanceRegistrationInput,
  ) : Result<Ambulance> {
    let id = nextId.next;
    nextId.next += 1;
    let ambulance : Ambulance = {
      id;
      unitId = input.unitId;
      driverName = input.driverName;
      attendantName = input.attendantName;
      registrationPlate = input.registrationPlate;
      currentLocation = input.homeLocation;
      homeRegion = input.homeRegion;
      status = #available;
      createdAt = Int.abs(Time.now());
    };
    ambulances.add(id, ambulance);
    #ok(ambulance);
  };

  /// Update an ambulance's current location. This is the mechanism by which
  /// the operator's device pushes live coordinates as `currentLocation`.
  public func updateAmbulanceLocation(
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    ambulanceId : AmbulanceId,
    location : GeoPoint,
  ) : Result<Ambulance> {
    switch (ambulances.get(ambulanceId)) {
      case null { #err(#notFound) };
      case (?amb) {
        let updated : Ambulance = { amb with currentLocation = ?location };
        ambulances.add(ambulanceId, updated);
        #ok(updated);
      };
    };
  };

  /// Get an ambulance by id.
  public func getAmbulance(
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    ambulanceId : AmbulanceId,
  ) : ?Ambulance {
    ambulances.get(ambulanceId);
  };

  /// List all ambulances.
  public func listAmbulances(
    ambulances : Map.Map<AmbulanceId, Ambulance>,
  ) : [Ambulance] {
    ambulances.values().toArray();
  };

  /// Find nearby available ambulances with ETA (geospatial matching).
  /// Ambulances that have not yet reported a live `currentLocation` are
  /// skipped rather than matched on a stale static pin. Used both for the
  /// pre-broadcast nearby scan and for the auto-assign fallback.
  public func findNearbyAmbulances(
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    pickup : GeoPoint,
    maxResults : Nat,
  ) : [AmbulanceMatch] {
    let all = ambulances.values().toArray();
    let eligible = all.filter(func(a : Ambulance) : Bool {
      a.status == #available and a.currentLocation != null;
    });
    let matched = eligible.map(func(a : Ambulance) : AmbulanceMatch {
      let loc = switch (a.currentLocation) {
        case null { pickup }; // unreachable due to filter above
        case (?l) { l };
      };
      let dist = distanceMeters(loc, pickup);
      { ambulanceId = a.id; unitId = a.unitId; distanceMeters = dist; etaMinutes = etaMinutes(dist) };
    });
    let sorted = matched.sort(func(a, b) {
      Nat.compare(a.distanceMeters, b.distanceMeters);
    });
    if (sorted.size() <= maxResults) { sorted }
    else { sorted.sliceToArray(0, maxResults) };
  };

  /// Broadcast an emergency dispatch alert to all available ambulances
  /// within `request.nearbyRadiusMeters` of the pickup location. Creates a
  /// new dispatch record in `#broadcasting` status with a unique evacuation
  /// tracking code (EVAC-XXXXXX), a 60-second accept deadline, and
  /// `assignedAmbulanceId = null`. Returns the new dispatch record so the
  /// caller can show the tracking code immediately.
  public func broadcastDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    nextDispatchId : { var next : Nat },
    request : AmbulanceTypes.DispatchRequest,
    acceptWindowSeconds : Nat,
  ) : Result<AmbulanceDispatch> {
    let id = nextDispatchId.next;
    nextDispatchId.next += 1;
    let now = Int.abs(Time.now());
    let deadline = now + (acceptWindowSeconds * 1_000_000_000);
    let dispatch : AmbulanceDispatch = {
      id;
      trackingCode = trackingCode(id);
      patientId = request.patientId;
      pickupLocation = request.pickupLocation;
      destinationHospitalId = null;
      trigger = request.trigger;
      vitals = request.vitals;
      treatmentNeeds = request.treatmentNeeds;
      specializedCare = request.specializedCare;
      caseSeverity = request.caseSeverity;
      nearbyRadiusMeters = request.nearbyRadiusMeters;
      assignedAmbulanceId = null;
      autoAssigned = false;
      status = #broadcasting;
      etaMinutes = null;
      broadcastedAt = now;
      acceptDeadline = deadline;
      acceptedAt = null;
      completedAt = null;
      routePoints = [request.pickupLocation];
      currentRouteIndex = 0;
      lastUpdatedAt = null;
    };
    dispatches.add(id, dispatch);
    #ok(dispatch);
  };

  /// Get the queue of incoming broadcast alerts visible to a given
  /// ambulance driver. Returns all dispatches currently in `#broadcasting`
  /// status whose pickup location is within the dispatch's configured
  /// `nearbyRadiusMeters` of the ambulance's live `currentLocation`, with
  /// the distance and ETA computed for the driver's accept/decline UI.
  /// Ambulances without a live location or not in `#available` status get
  /// an empty queue.
  public func getIncomingAlerts(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    ambulanceId : AmbulanceId,
  ) : [IncomingAlert] {
    switch (ambulances.get(ambulanceId)) {
      case null { [] };
      case (?amb) {
        if (amb.status != #available) { return [] };
        let loc = switch (amb.currentLocation) {
          case null { return [] };
          case (?l) { l };
        };
        let now = Int.abs(Time.now());
        let all = dispatches.values().toArray();
        let broadcasting = all.filter(func(d : AmbulanceDispatch) : Bool {
          d.status == #broadcasting and now < d.acceptDeadline;
        });
        let alerts = broadcasting.map(func(d : AmbulanceDispatch) : IncomingAlert {
          let dist = distanceMeters(loc, d.pickupLocation);
          {
            dispatchId = d.id;
            trackingCode = d.trackingCode;
            patientId = d.patientId;
            pickupLocation = d.pickupLocation;
            caseSeverity = d.caseSeverity;
            distanceMeters = dist;
            etaMinutes = etaMinutes(dist);
            acceptDeadline = d.acceptDeadline;
            broadcastedAt = d.broadcastedAt;
          };
        });
        // Only include alerts within the dispatch's configured radius.
        alerts.filter(func(a : IncomingAlert) : Bool {
          switch (dispatches.get(a.dispatchId)) {
            case null { false };
            case (?d) { a.distanceMeters <= d.nearbyRadiusMeters };
          };
        });
      };
    };
  };

  /// An ambulance accepts a broadcast alert. First-respond-wins: the first
  /// ambulance to call this within the 60-second accept window is assigned
  /// the dispatch (status → `#accepted`, `assignedAmbulanceId` set, ambulance
  /// status → `#dispatched`); all later callers get `#lost`. If the window
  /// has expired, returns `#expired`. If the dispatch is unknown, returns
  /// `#notFound`. If the ambulance is not eligible (not available, no live
  /// location, or outside the broadcast radius), returns `#invalidInput`.
  public func acceptDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
    dispatchId : Nat,
    ambulanceId : AmbulanceId,
  ) : AcceptResult {
    switch (dispatches.get(dispatchId)) {
      case null { #notFound };
      case (?d) {
        if (d.status != #broadcasting) {
          // Already accepted/canceled/etc. — caller lost the race.
          return #lost;
        };
        let now = Int.abs(Time.now());
        if (now >= d.acceptDeadline) {
          return #expired;
        };
        // Validate the ambulance is eligible.
        switch (ambulances.get(ambulanceId)) {
          case null { return #invalidInput };
          case (?amb) {
            if (amb.status != #available) { return #invalidInput };
            let loc = switch (amb.currentLocation) {
              case null { return #invalidInput };
              case (?l) { l };
            };
            let dist = distanceMeters(loc, d.pickupLocation);
            if (dist > d.nearbyRadiusMeters) { return #invalidInput };
            // First-respond-wins: assign this ambulance.
            let updated : AmbulanceDispatch = {
              d with
              assignedAmbulanceId = ?ambulanceId;
              status = #accepted;
              acceptedAt = ?now;
              etaMinutes = ?etaMinutes(dist);
              lastUpdatedAt = ?now;
            };
            dispatches.add(dispatchId, updated);
            // Mark the ambulance as dispatched.
            let ambUpdated : Ambulance = { amb with status = #dispatched };
            ambulances.add(ambulanceId, ambUpdated);
            appendStatusEvent(statusEvents, nextStatusEventId, dispatchId, #accepted, "Ambulance " # amb.unitId # " accepted");
            #assigned(updated);
          };
        };
      };
    };
  };

  /// An ambulance declines a broadcast alert. This is informational only —
  /// declining does not affect the broadcast or other ambulances; it simply
  /// lets the driver clear the alert from their personal queue. Returns
  /// `#ok(())` on success, `#err(#notFound)` if the dispatch is unknown.
  public func declineDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    dispatchId : Nat,
    ambulanceId : AmbulanceId,
  ) : Result<()> {
    switch (dispatches.get(dispatchId)) {
      case null { #err(#notFound) };
      case (?_) {
        // Informational only — no state change. The driver's queue is
        // computed on demand from the dispatch's broadcasting status, so
        // there is nothing to persist here.
        #ok(());
      };
    };
  };

  /// Auto-assign a broadcast dispatch to the nearest available ambulance
  /// after the 60-second accept window expires with no accept. Sets status
  /// → `#autoAssigned`, `assignedAmbulanceId` to the nearest match,
  /// `autoAssigned = true`, and the assigned ambulance's status →
  /// `#dispatched`. Returns `#ok(dispatch)` on success, `#err(#notFound)`
  /// if the dispatch is unknown, `#err(#conflict)` if the dispatch is no
  /// longer in `#broadcasting` (already accepted or canceled), and
  /// `#err(#invalidInput)` if no available ambulance is within range.
  public func autoAssignDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
    dispatchId : Nat,
  ) : Result<AmbulanceDispatch> {
    switch (dispatches.get(dispatchId)) {
      case null { #err(#notFound) };
      case (?d) {
        if (d.status != #broadcasting) { return #err(#conflict) };
        let matches = findNearbyAmbulances(ambulances, d.pickupLocation, 1);
        if (matches.size() == 0) { return #err(#invalidInput) };
        let m = matches[0];
        let now = Int.abs(Time.now());
        switch (ambulances.get(m.ambulanceId)) {
          case null { #err(#internalError) };
          case (?amb) {
            let updated : AmbulanceDispatch = {
              d with
              assignedAmbulanceId = ?m.ambulanceId;
              autoAssigned = true;
              status = #autoAssigned;
              etaMinutes = ?m.etaMinutes;
              acceptedAt = ?now;
              lastUpdatedAt = ?now;
            };
            dispatches.add(dispatchId, updated);
            let ambUpdated : Ambulance = { amb with status = #dispatched };
            ambulances.add(m.ambulanceId, ambUpdated);
            appendStatusEvent(statusEvents, nextStatusEventId, dispatchId, #autoAssigned, "Auto-assigned to " # amb.unitId);
            #ok(updated);
          };
        };
      };
    };
  };

  /// Cancel a broadcast dispatch before any ambulance is assigned. Only
  /// dispatches still in `#broadcasting` status can be canceled; sets
  /// status → `#canceled`. Returns `#ok(dispatch)` on success,
  /// `#err(#notFound)` if unknown, `#err(#conflict)` if already assigned.
  public func cancelDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
    dispatchId : Nat,
  ) : Result<AmbulanceDispatch> {
    switch (dispatches.get(dispatchId)) {
      case null { #err(#notFound) };
      case (?d) {
        if (d.status != #broadcasting) { return #err(#conflict) };
        let now = Int.abs(Time.now());
        let updated : AmbulanceDispatch = {
          d with
          status = #canceled;
          lastUpdatedAt = ?now;
        };
        dispatches.add(dispatchId, updated);
        appendStatusEvent(statusEvents, nextStatusEventId, dispatchId, #canceled, "Dispatch canceled");
        #ok(updated);
      };
    };
  };

  /// Advance a dispatch's live status along the ride-hailing timeline:
  /// `#accepted` → `#enRoute` → `#arrived` → `#transporting` →
  /// `#completed`. Each transition appends a `DispatchStatusEvent` to the
  /// timeline and updates the assigned ambulance's `AmbulanceStatus` to
  /// match. `#completed` also stamps `completedAt` and returns the
  /// ambulance to `#available`. Returns `#ok(dispatch)` on success,
  /// `#err(#notFound)` if unknown, `#err(#conflict)` if the requested
  /// transition is invalid from the current status.
  public func advanceDispatchStatus(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
    dispatchId : Nat,
    nextStatus : AmbulanceTypes.DispatchStatus,
  ) : Result<AmbulanceDispatch> {
    switch (dispatches.get(dispatchId)) {
      case null { #err(#notFound) };
      case (?d) {
        // Validate the transition is legal from the current status.
        let valid : Bool = switch (d.status, nextStatus) {
          case (#accepted, #enRoute) { true };
          case (#autoAssigned, #enRoute) { true };
          case (#enRoute, #arrived) { true };
          case (#arrived, #transporting) { true };
          case (#transporting, #completed) { true };
          case _ { false };
        };
        if (not valid) { return #err(#conflict) };
        let now = Int.abs(Time.now());
        let updated : AmbulanceDispatch = {
          d with
          status = nextStatus;
          completedAt = if (nextStatus == #completed) { ?now } else { d.completedAt };
          lastUpdatedAt = ?now;
        };
        dispatches.add(dispatchId, updated);
        // Update the assigned ambulance's status to match.
        switch (d.assignedAmbulanceId) {
          case null {};
          case (?ambId) {
            switch (ambulances.get(ambId)) {
              case null {};
              case (?amb) {
                let newAmbStatus : AmbulanceTypes.AmbulanceStatus = switch (nextStatus) {
                  case (#enRoute) { #enRoute };
                  case (#arrived) { #arrived };
                  case (#transporting) { #transporting };
                  case (#completed) { #available };
                  case _ { amb.status };
                };
                let ambUpdated : Ambulance = { amb with status = newAmbStatus };
                ambulances.add(ambId, ambUpdated);
              };
            };
          };
        };
        let noteText = switch (nextStatus) {
          case (#enRoute) { "Ambulance en route" };
          case (#arrived) { "Ambulance arrived on scene" };
          case (#transporting) { "Transporting patient" };
          case (#completed) { "Dispatch completed" };
          case _ { "Status updated" };
        };
        appendStatusEvent(statusEvents, nextStatusEventId, dispatchId, nextStatus, noteText);
        #ok(updated);
      };
    };
  };

  /// Get a dispatch by id.
  public func getDispatch(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    dispatchId : Nat,
  ) : ?AmbulanceDispatch {
    dispatches.get(dispatchId);
  };

  /// Get a dispatch with its full status timeline (admin view). Returns
  /// `null` if the dispatch is unknown.
  public func getDispatchAdminView(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    dispatchId : Nat,
  ) : ?AmbulanceDispatchAdminView {
    switch (dispatches.get(dispatchId)) {
      case null { null };
      case (?d) {
        let all = statusEvents.values().toArray();
        let timeline = all.filter(func(e : DispatchStatusEvent) : Bool {
          e.dispatchId == dispatchId;
        });
        ?{ dispatch = d; statusTimeline = timeline };
      };
    };
  };

  /// List all dispatch records with their status timelines (for the admin
  /// interface to show all active and historical dispatches with their
  /// tracking codes and status timelines).
  public func listDispatches(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
  ) : [AmbulanceDispatchAdminView] {
    let allEvents = statusEvents.values().toArray();
    let all = dispatches.values().toArray();
    all.map(func(d : AmbulanceDispatch) : AmbulanceDispatchAdminView {
      let timeline = allEvents.filter(func(e) { e.dispatchId == d.id });
      { dispatch = d; statusTimeline = timeline };
    });
  };

  /// Get a dispatch with the live tracking view: current ambulance
  /// location, route points, ETA, driver name, attendant name, and
  /// registration plate. For the Uber/Bolt-style live tracking page.
  /// Returns `null` if the dispatch or its assigned ambulance cannot be
  /// found. While the dispatch is still `#broadcasting` (no ambulance
  /// assigned yet), `assignedAmbulanceId` and `currentLocation` are `null`.
  public func getDispatchLive(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    dispatchId : Nat,
  ) : ?AmbulanceDispatchLive {
    switch (dispatches.get(dispatchId)) {
      case null { null };
      case (?d) {
        switch (d.assignedAmbulanceId) {
          case null {
            ?{
              dispatchId = d.id;
              trackingCode = d.trackingCode;
              patientId = d.patientId;
              pickupLocation = d.pickupLocation;
              destinationHospitalId = d.destinationHospitalId;
              assignedAmbulanceId = null;
              currentLocation = null;
              routePoints = d.routePoints;
              currentRouteIndex = d.currentRouteIndex;
              etaMinutes = d.etaMinutes;
              status = d.status;
              driverName = "";
              attendantName = "";
              registrationPlate = "";
              unitId = "";
              lastUpdatedAt = d.lastUpdatedAt;
            };
          };
          case (?ambId) {
            switch (ambulances.get(ambId)) {
              case null { null };
              case (?amb) {
                ?{
                  dispatchId = d.id;
                  trackingCode = d.trackingCode;
                  patientId = d.patientId;
                  pickupLocation = d.pickupLocation;
                  destinationHospitalId = d.destinationHospitalId;
                  assignedAmbulanceId = ?ambId;
                  currentLocation = amb.currentLocation;
                  routePoints = d.routePoints;
                  currentRouteIndex = d.currentRouteIndex;
                  etaMinutes = d.etaMinutes;
                  status = d.status;
                  driverName = amb.driverName;
                  attendantName = amb.attendantName;
                  registrationPlate = amb.registrationPlate;
                  unitId = amb.unitId;
                  lastUpdatedAt = d.lastUpdatedAt;
                };
              };
            };
          };
        };
      };
    };
  };

  /// Periodically update a dispatch's ambulance location, advance
  /// `currentRouteIndex` along `routePoints`, recalculate ETA, and stamp
  /// `lastUpdatedAt`. Called by the frontend to simulate live movement
  /// (no real-time WebSocket streaming).
  public func updateDispatchLocation(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    dispatchId : Nat,
    newLocation : GeoPoint,
  ) : Result<AmbulanceDispatch> {
    switch (dispatches.get(dispatchId)) {
      case null { #err(#notFound) };
      case (?d) {
        let now = Int.abs(Time.now());
        // Update the assigned ambulance's live location.
        switch (d.assignedAmbulanceId) {
          case null {};
          case (?ambId) {
            switch (ambulances.get(ambId)) {
              case null {};
              case (?amb) {
                let ambUpdated : Ambulance = { amb with currentLocation = ?newLocation };
                ambulances.add(ambId, ambUpdated);
              };
            };
          };
        };
        // Advance the route index if there are more points.
        let nextIndex = if (d.currentRouteIndex + 1 < d.routePoints.size()) {
          d.currentRouteIndex + 1;
        } else { d.currentRouteIndex };
        // Recompute ETA from the new location to the next route point (or pickup).
        let target = if (nextIndex < d.routePoints.size()) {
          d.routePoints[nextIndex];
        } else { d.pickupLocation };
        let dist = distanceMeters(newLocation, target);
        let updated : AmbulanceDispatch = {
          d with
          currentRouteIndex = nextIndex;
          etaMinutes = ?etaMinutes(dist);
          lastUpdatedAt = ?now;
        };
        dispatches.add(dispatchId, updated);
        #ok(updated);
      };
    };
  };

  /// Send a pre-admission notification to a hospital.
  public func sendPreAdmission(
    notifications : Map.Map<Nat, PreAdmissionNotification>,
    nextId : { var next : Nat },
    ambulanceId : AmbulanceId,
    patientId : Common.PatientId,
    hospitalId : Common.HospitalId,
    vitals : Common.Vitals,
    etaMinutes : ?Nat,
    treatmentNeeds : Text,
    specializedCare : Text,
  ) : Result<PreAdmissionNotification> {
    let id = nextId.next;
    nextId.next += 1;
    let notif : PreAdmissionNotification = {
      id;
      ambulanceId;
      patientId;
      hospitalId;
      vitals;
      etaMinutes;
      treatmentNeeds;
      specializedCare;
      timestamp = Int.abs(Time.now());
    };
    notifications.add(id, notif);
    #ok(notif);
  };

  /// Update bed availability for a hospital.
  public func updateBedAvailability(
    bedBoard : Map.Map<Common.HospitalId, BedAvailability>,
    hospitalId : Common.HospitalId,
    totalBeds : Nat,
    availableBeds : Nat,
    icuAvailable : Nat,
  ) : Result<BedAvailability> {
    let entry : BedAvailability = {
      hospitalId;
      totalBeds;
      availableBeds;
      icuAvailable;
      lastUpdated = Int.abs(Time.now());
    };
    bedBoard.add(hospitalId, entry);
    #ok(entry);
  };

  /// Get bed availability for a hospital.
  public func getBedAvailability(
    bedBoard : Map.Map<Common.HospitalId, BedAvailability>,
    hospitalId : Common.HospitalId,
  ) : ?BedAvailability {
    bedBoard.get(hospitalId);
  };

  /// List bed availability across all hospitals.
  public func listBedAvailability(
    bedBoard : Map.Map<Common.HospitalId, BedAvailability>,
  ) : [BedAvailability] {
    bedBoard.values().toArray();
  };

  /// Heartbeat trigger: scan all dispatches currently in `#broadcasting`
  /// status whose `acceptDeadline` has passed (now >= acceptDeadline) and
  /// auto-assign each to its nearest available ambulance via
  /// `autoAssignDispatch`. This is a synchronous sweep — `autoAssignDispatch`
  /// returns a `Result` (not async), so it is called directly without await.
  /// Any caller (frontend polling `getIncomingAlerts`, or a provider
  /// dashboard) may invoke this to advance timed-out broadcasts. Dispatches
  /// that auto-assign fails on (no available ambulance in range, or already
  /// accepted/canceled concurrently) are silently skipped — they remain in
  /// `#broadcasting` and will be retried on the next heartbeat. Returns the
  /// count of dispatches successfully auto-assigned.
  public func checkDispatchTimeouts(
    dispatches : Map.Map<Nat, AmbulanceDispatch>,
    ambulances : Map.Map<AmbulanceId, Ambulance>,
    statusEvents : Map.Map<Nat, DispatchStatusEvent>,
    nextStatusEventId : { var next : Nat },
  ) : Nat {
    let now = Int.abs(Time.now());
    let all = dispatches.values().toArray();
    let timedOut = all.filter(func(d : AmbulanceDispatch) : Bool {
      d.status == #broadcasting and now >= d.acceptDeadline;
    });
    var assigned = 0;
    for (d in timedOut.vals()) {
      switch (autoAssignDispatch(dispatches, ambulances, statusEvents, nextStatusEventId, d.id)) {
        case (#ok _) { assigned += 1 };
        case (#err _) {};
      };
    };
    assigned;
  };
};
