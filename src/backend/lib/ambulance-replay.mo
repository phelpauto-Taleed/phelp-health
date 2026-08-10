// Ambulance replay domain logic.
//
// Records and retrieves completed ambulance dispatch trip replays:
// the ordered route points the ambulance traversed, the fare
// breakdown text, and the start/completion timestamps. The dispatch
// itself (with its routePoints array) lives in the ambulance domain;
// this domain owns the replay view surfaced on the trip-history
// detail page so the admin / patient can replay the trip on a map.
//
// The lib is stateless: the tripReplays map is injected from main.mo.

import Array "mo:core/Array";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Time "mo:core/Time";

import ReplayTypes "../types/ambulance-replay";

module {
  public type TripReplay = ReplayTypes.TripReplay;
  public type RoutePoint = ReplayTypes.RoutePoint;

  public type ReplayMap = Map.Map<Text, TripReplay>;

  /// Record a trip replay for a completed dispatch. `tripId` is the
  /// unique Text identifier (typically the dispatch tracking code or
  /// id); `routePoints` is the ordered list of GPS points the
  /// ambulance traversed. `startedAt` is set to the current time and
  /// `completedAt` is set to 0 (the caller can update it later when
  /// the trip is marked complete, or pass the completion time via a
  /// subsequent recordTripRoute call). The fare breakdown is left
  /// empty — the caller can compute it from the linked evacuation
  /// bill and update the record. If a replay with the same tripId
  /// already exists it is overwritten.
  public func recordTripRoute(
    tripId : Text,
    routePoints : [RoutePoint],
    tripReplays : ReplayMap,
  ) : () {
    let now = Int.abs(Time.now());
    let replay : TripReplay = {
      tripId;
      routePoints;
      fareBreakdown = "";
      startedAt = now;
      completedAt = 0;
    };
    tripReplays.add(tripId, replay);
  };

  /// Look up a trip replay by trip id. Returns null when no replay
  /// exists for the given tripId.
  public func getTripReplay(
    tripId : Text,
    tripReplays : ReplayMap,
  ) : ?TripReplay {
    tripReplays.get(tripId);
  };

  /// Calculate the fare for a trip given the distance in kilometers
  /// and the tariff per kilometer. Returns the fare as a Nat
  /// (distanceKm * tariffPerKm), rounding the distance to the nearest
  /// integer kilometer via Float.toInt / Int.abs.
  public func calculateFare(distanceKm : Float, tariffPerKm : Nat) : Nat {
    let kmAsInt = distanceKm.toInt();
    let kmAsNat = Int.abs(kmAsInt);
    kmAsNat * tariffPerKm;
  };

  /// List all trip replays, newest-first by completedAt (entries with
  /// completedAt = 0 sort last since they are still in progress).
  public func listTripReplays(tripReplays : ReplayMap) : [TripReplay] {
    let arr = tripReplays.values().toArray();
    arr.sort(func(a, b) {
      if (a.completedAt > b.completedAt) #less else if (a.completedAt < b.completedAt) #greater else #equal;
    });
  };
};
