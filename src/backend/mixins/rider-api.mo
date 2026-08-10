import Map "mo:core/Map";
import Result "mo:core/Result";
import Time "mo:core/Time";

import RiderTypes "../types/rider";
import RiderLib "../lib/rider";
import AuthRegistrationTypes "../types/auth-registration";

mixin (
  riders : Map.Map<RiderTypes.RiderId, RiderTypes.Rider>,
  nextRiderId : { var next : Nat },
  deliveries : Map.Map<RiderTypes.DeliveryId, RiderTypes.DeliveryRequest>,
  nextDeliveryId : { var next : Nat },
  deliveryHandovers : Map.Map<RiderTypes.DeliveryId, RiderTypes.DeliveryHandover>,
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {

  public shared ({ caller }) func registerRider(input : RiderTypes.RiderRegistrationInput) : async RiderTypes.Result<RiderTypes.Rider> {
    switch (masterRoleSelections.get(caller)) {
      case (?selection) {
        switch (selection.activeRole) {
          case (#driver) {
            RiderLib.registerRider(riders, nextRiderId, caller, input);
          };
          case (_) {
            #err(#forbidden);
          };
        };
      };
      case null {
        #err(#unauthorized);
      };
    };
  };

  public shared ({ caller }) func setRiderAvailability(isAvailable : Bool) : async RiderTypes.Result<RiderTypes.Rider> {
    switch (RiderLib.getRiderByPrincipal(riders, caller)) {
      case (?rider) {
        RiderLib.setRiderAvailability(riders, rider.id, isAvailable);
      };
      case null {
        #err(#notFound);
      };
    };
  };

  public shared ({ caller }) func getRiderQueue() : async [RiderTypes.DeliveryRequest] {
    switch (RiderLib.getRiderByPrincipal(riders, caller)) {
      case (?rider) {
        RiderLib.getRiderQueue(deliveries, rider.id);
      };
      case null {
        [];
      };
    };
  };

  public shared func requestDelivery(input : RiderTypes.DeliveryRequestInput) : async RiderTypes.Result<RiderTypes.DeliveryRequest> {
    RiderLib.requestDelivery(deliveries, nextDeliveryId, input);
  };

  public shared func assignRider(deliveryId : RiderTypes.DeliveryId, riderId : RiderTypes.RiderId) : async RiderTypes.Result<RiderTypes.DeliveryRequest> {
    RiderLib.assignRider(deliveries, deliveryId, riderId);
  };

  public shared func requestDeliveryOtp(deliveryId : RiderTypes.DeliveryId) : async RiderTypes.Result<Text> {
    RiderLib.requestDeliveryOtp(deliveries, deliveryId);
  };

  public shared func verifyDeliveryOtp(deliveryId : RiderTypes.DeliveryId, suppliedOtp : Text) : async RiderTypes.Result<RiderTypes.DeliveryHandover> {
    RiderLib.verifyDeliveryOtp(deliveries, deliveryHandovers, deliveryId, suppliedOtp);
  };

};
