// Ambulance replay domain types.
//
// Models the historical replay of a completed ambulance dispatch trip:
// the ordered route points the ambulance traversed, the fare breakdown
// text, and the start/completion timestamps. The dispatch itself (with
// its routePoints array) lives in the ambulance domain; this domain
// owns the replay view surfaced on the trip-history detail page so the
// admin / patient can replay the trip on a map.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;

  /// A single point on a trip replay route. `lat` and `lng` are the
  /// decimal latitude and longitude (Float for direct map rendering);
  /// `timestamp` is the nanosecond timestamp the point was recorded.
  public type RoutePoint = {
    lat : Float;
    lng : Float;
    timestamp : Timestamp;
  };

  /// A completed trip replay record. `tripId` is the unique Text
  /// identifier (typically the dispatch tracking code or id); `routePoints`
  /// is the ordered list of GPS points the ambulance traversed;
  /// `fareBreakdown` is the human-readable fare breakdown text (mirrors
  /// the evacuation bill line items); `startedAt` is the dispatch
  /// acceptance timestamp; `completedAt` is the dispatch completion
  /// timestamp.
  public type TripReplay = {
    tripId : Text;
    routePoints : [RoutePoint];
    fareBreakdown : Text;
    startedAt : Timestamp;
    completedAt : Timestamp;
  };
};
