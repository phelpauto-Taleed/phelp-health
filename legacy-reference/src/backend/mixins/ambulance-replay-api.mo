import AmbulanceReplayLib "../lib/ambulance-replay";
import AmbulanceReplayTypes "../types/ambulance-replay";
import Common "../types/common";
import Map "mo:core/Map";

mixin (tripReplays : Map.Map<Text, AmbulanceReplayTypes.TripReplay>) {
  public shared func buildTripReplay(tripId : Text, routePoints : [AmbulanceReplayTypes.RoutePoint]) : async Common.Result<(), Common.Error> {
    AmbulanceReplayLib.recordTripRoute(tripId, routePoints, tripReplays);
    #ok;
  };

  public query func getTripReplay(tripId : Text) : async ?AmbulanceReplayTypes.TripReplay {
    AmbulanceReplayLib.getTripReplay(tripId, tripReplays);
  };

  public query func listTripReplays() : async [AmbulanceReplayTypes.TripReplay] {
    AmbulanceReplayLib.listTripReplays(tripReplays);
  };
};
