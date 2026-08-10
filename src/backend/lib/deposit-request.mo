// Patient deposit request domain logic.
//
// Implements the MOU-compliant tabulated patient deposit request
// lifecycle: create a deposit request with an itemized breakdown
// (length of stay, surgical / intensive care, auxiliary services,
// deductible / out-of-pocket insurance gap), read it back, list the
// requests raised against a hospitalization, and update the deposit
// status through the #requested → #partiallyPaid → #fullyCovered
// lifecycle.
//
// The deposit request is distinct from settlement.mo's `deposit`
// (ICRC-2 token movement): this is the patient-facing deposit
// *request* record, not a value movement. It has its own stable map
// and lifecycle. The `id` is a zero-padded Text identifier generated
// by the lib (e.g. "DEP-000001").
//
// Contract stubs — the develop wave fills in the implementations.

import Array "mo:core/Array";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Time "mo:core/Time";

import Common "../types/common";
import DepositRequestTypes "../types/deposit-request";

module {
  public type DepositRequest = DepositRequestTypes.DepositRequest;
  public type DepositRequestInput = DepositRequestTypes.DepositRequestInput;
  public type DepositRequestStatus = DepositRequestTypes.DepositRequestStatus;
  public type DepositLineItem = DepositRequestTypes.DepositLineItem;
  public type Result<T> = DepositRequestTypes.Result<T>;

  /// Generate a zero-padded deposit request id: `DEP-XXXXXX` where
  /// `XXXXXX` is a 6-digit zero-padded id. Follows the SHA claim
  /// reference (`SHA-CLAIM-XXXXXX`) and EvacuationCode (`EVAC-XXXXXX`)
  /// conventions so all platform tracking codes share one zero-padded
  /// format.
  public func generateDepositRequestId(id : Nat) : Text {
    let suffix = id % 1_000_000;
    let suffixText = suffix.toText();
    let padded : Text =
      if (suffixText.size() >= 6) { suffixText }
      else {
        let needed = 6 - suffixText.size();
        let prefix = Text.fromArray(Array.tabulate(needed, func(_i : Nat) : Char { '0' }));
        prefix # suffixText;
      };
    "DEP-" # padded;
  };

  /// Sum the line item estimated costs to compute the total estimated
  /// deposit amount.
  func computeTotalEstimated(lineItems : [DepositLineItem]) : Nat {
    lineItems.foldLeft(0, func(acc, item) = acc + item.estimatedCostKES);
  };

  /// Create a new patient deposit request. Generates the zero-padded
  /// Text `id` (e.g. "DEP-000001") from the `nextId` counter, computes
  /// `totalEstimatedKES` as the sum of the line item costs, sets the
  /// initial status to `#requested`, and stamps `requestedAt` /
  /// `updatedAt` with the current time. Stores the record in the
  /// `depositRequests` map keyed by `id` and returns the created
  /// request.
  public func requestDeposit(
    depositRequests : Map.Map<Text, DepositRequest>,
    nextId : { var next : Nat },
    input : DepositRequestInput,
  ) : Result<DepositRequest> {
    let idNat = nextId.next;
    nextId.next := idNat + 1;
    let id = generateDepositRequestId(idNat);
    let now = Int.abs(Time.now());
    let totalEstimatedKES = computeTotalEstimated(input.lineItems);
    let request : DepositRequest = {
      id;
      hospitalizationId = input.hospitalizationId;
      lineItems = input.lineItems;
      totalEstimatedKES;
      status = #requested;
      requestedAt = now;
      updatedAt = now;
    };
    depositRequests.add(id, request);
    #ok(request);
  };

  /// Get a deposit request by its `id`.
  public func getDepositRequest(
    depositRequests : Map.Map<Text, DepositRequest>,
    id : Text,
  ) : ?DepositRequest {
    depositRequests.get(id);
  };

  /// List all deposit requests raised against a given hospitalization,
  /// newest-first by `requestedAt`.
  public func listDepositRequestsForHospitalization(
    depositRequests : Map.Map<Text, DepositRequest>,
    hospitalizationId : Common.HospitalizationId,
  ) : [DepositRequest] {
    let matched = depositRequests.values().toArray().filter(
      func(r : DepositRequest) : Bool { r.hospitalizationId == hospitalizationId },
    );
    matched.sort(func(a, b) {
      if (a.requestedAt > b.requestedAt) { #less } else if (a.requestedAt < b.requestedAt) {
        #greater;
      } else { #equal };
    });
  };

  /// Update the status of a deposit request. Appends the new status
  /// and stamps `updatedAt` with the current time. Used by the hospital
  /// billing module to advance the deposit through the
  /// #requested → #partiallyPaid → #fullyCovered lifecycle as the
  /// patient pays the deposit, SHA / private insurance cover is
  /// applied, or the deposit is otherwise fully covered. Returns the
  /// updated request.
  public func updateDepositStatus(
    depositRequests : Map.Map<Text, DepositRequest>,
    id : Text,
    newStatus : DepositRequestStatus,
  ) : Result<DepositRequest> {
    switch (depositRequests.get(id)) {
      case null #err(#notFound);
      case (?r) {
        let now = Int.abs(Time.now());
        let updated : DepositRequest = {
          r with
          status = newStatus;
          updatedAt = now;
        };
        depositRequests.add(id, updated);
        #ok(updated);
      };
    };
  };
};
