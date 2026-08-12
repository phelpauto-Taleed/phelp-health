// Patient deposit request API mixin — MOU-compliant tabulated deposit
// requests.
//
// Exposes the public patient deposit request endpoints. State
// (depositRequests map, nextDepositRequestId counter, and platform
// access-control state) is injected from main.mo.
//
// Authorization model:
//   - requestDeposit: admin only (hospital billing staff raise the
//     tabulated deposit request against an admission).
//   - getDepositRequest / listDepositRequestsForHospitalization:
//     public reads (the deposit breakdown is shared with the member
//     hospitalization UI so the patient can see the requested deposit,
//     the paid balance, and the remaining gap).
//   - updateDepositStatus: admin only (the hospital billing module
//     advances the deposit through the #requested → #partiallyPaid →
//     #fullyCovered lifecycle as the patient pays, SHA / private
//     insurance cover is applied, or the deposit is otherwise fully
//     covered).

import Debug "mo:core/Debug";
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import DepositRequestTypes "../types/deposit-request";
import DepositRequestLib "../lib/deposit-request";

mixin (
  depositRequests : Map.Map<Text, DepositRequestTypes.DepositRequest>,
  nextDepositRequestId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Raise a tabulated patient deposit request against an admission.
  /// Admin only. The lib computes `totalEstimatedKES` from the line
  /// items and assigns the zero-padded Text `id`.
  public shared ({ caller }) func requestDeposit(
    input : DepositRequestTypes.DepositRequestInput,
  ) : async DepositRequestTypes.Result<DepositRequestTypes.DepositRequest> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("requestDeposit: admin only");
    };
    DepositRequestLib.requestDeposit(depositRequests, nextDepositRequestId, input);
  };

  /// Get a deposit request by its `id`.
  public query func getDepositRequest(
    id : Text,
  ) : async ?DepositRequestTypes.DepositRequest {
    DepositRequestLib.getDepositRequest(depositRequests, id);
  };

  /// List all deposit requests raised against a given hospitalization,
  /// newest-first by `requestedAt`.
  public query func listDepositRequestsForHospitalization(
    hospitalizationId : Common.HospitalizationId,
  ) : async [DepositRequestTypes.DepositRequest] {
    DepositRequestLib.listDepositRequestsForHospitalization(depositRequests, hospitalizationId);
  };

  /// Update the status of a deposit request. Admin only. Advances the
  /// deposit through the #requested → #partiallyPaid → #fullyCovered
  /// lifecycle as the patient pays, SHA / private insurance cover is
  /// applied, or the deposit is otherwise fully covered.
  public shared ({ caller }) func updateDepositStatus(
    id : Text,
    newStatus : DepositRequestTypes.DepositRequestStatus,
  ) : async DepositRequestTypes.Result<DepositRequestTypes.DepositRequest> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("updateDepositStatus: admin only");
    };
    DepositRequestLib.updateDepositStatus(depositRequests, id, newStatus);
  };
};
