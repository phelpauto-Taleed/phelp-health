// Subscription API mixin — subscription lifecycle and access checks.
//
// Exposes the public subscription endpoints. State (subscriptions, the
// per-patient index, id counter, settlement context, and platform
// access-control state) is injected from main.mo.
//
// Authorization model:
//   - createSubscription: any non-anonymous authenticated caller (creates
//     the caller's own subscription).
//   - updateSubscriptionStatus: admin only (e.g. from Stripe webhook sync).
//   - cancelSubscription: caller must be the subscription owner (matched
//     via the subscription's principal field) or an admin.
//   - getSubscription / getSubscriptionForPatient / checkSubscriptionAccess /
//     getActivePlan / getSubscriptionStatusForPatient: public query reads
//     (the access check is informational and never blocks care; the frontend
//     gates the UI on the caller's own patient id).

import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import SubscriptionTypes "../types/subscription";
import SubscriptionLib "../lib/subscription";

mixin (
  subscriptions : Map.Map<Common.SubscriptionId, SubscriptionTypes.Subscription>,
  subscriptionsByPatient : Map.Map<Common.PatientId, Common.SubscriptionId>,
  nextSubscriptionId : { var next : Nat },
  settlement : ?SubscriptionLib.SettlementCtx,
  accessControlState : AccessControl.AccessControlState,
) {
  /// Create/activate a subscription (Stripe-based, 182 KES/week).
  public shared ({ caller }) func createSubscription(
    input : SubscriptionTypes.SubscriptionCreateInput,
  ) : async SubscriptionTypes.Result<SubscriptionTypes.Subscription> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    await SubscriptionLib.createSubscription(subscriptions, subscriptionsByPatient, nextSubscriptionId, caller, input, settlement);
  };

  /// Update subscription status (e.g. from Stripe webhook sync). Admin only.
  public shared ({ caller }) func updateSubscriptionStatus(
    input : SubscriptionTypes.SubscriptionStatusUpdate,
  ) : async SubscriptionTypes.Result<SubscriptionTypes.Subscription> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("updateSubscriptionStatus: admin only");
    };
    await SubscriptionLib.updateStatus(subscriptions, subscriptionsByPatient, input, caller, settlement);
  };

  /// Cancel a subscription. Caller must be the subscription owner (matched
  /// via the subscription's principal field) or an admin.
  public shared ({ caller }) func cancelSubscription(
    subscriptionId : Common.SubscriptionId,
  ) : async SubscriptionTypes.Result<SubscriptionTypes.Subscription> {
    if (not subscriptionIsOwnerOrAdmin(caller, subscriptionId)) {
      return #err(#forbidden);
    };
    SubscriptionLib.cancelSubscription(subscriptions, subscriptionsByPatient, subscriptionId);
  };

  /// Get a subscription by id.
  public query func getSubscription(
    subscriptionId : Common.SubscriptionId,
  ) : async ?SubscriptionTypes.Subscription {
    SubscriptionLib.getSubscription(subscriptions, subscriptionId);
  };

  /// Get the active subscription for a patient.
  public query func getSubscriptionForPatient(
    patientId : Common.PatientId,
  ) : async ?SubscriptionTypes.Subscription {
    SubscriptionLib.getSubscriptionForPatient(subscriptionsByPatient, subscriptions, patientId);
  };

  /// Check gated access: does the patient have an active subscription?
  /// Care access must NOT be blocked by a lapsed status.
  public query func checkSubscriptionAccess(
    patientId : Common.PatientId,
  ) : async SubscriptionTypes.AccessCheck {
    SubscriptionLib.checkAccess(subscriptionsByPatient, subscriptions, patientId);
  };

  /// Get the active subscription plan details.
  public query func getActivePlan() : async SubscriptionTypes.ActivePlan {
    SubscriptionLib.getActivePlan();
  };

  /// Get the subscription for a patient with a computed `displayStatus`
  /// that distinguishes active, unpaid (pastDue day 0-1), and lapsed
  /// (pastDue day 2+) for the frontend indicator. The lapsed indicator is
  /// informational only and never blocks care access.
  public query func getSubscriptionStatusForPatient(
    patientId : Common.PatientId,
  ) : async ?SubscriptionTypes.SubscriptionStatusView {
    SubscriptionLib.getSubscriptionStatusForPatient(subscriptionsByPatient, subscriptions, patientId);
  };

  // --- Authorization helper ---

  /// True if the caller is the owner of the subscription identified by
  /// `subscriptionId` (matched via the subscription's principal field) or
  /// an admin.
  func subscriptionIsOwnerOrAdmin(
    caller : Principal,
    subscriptionId : Common.SubscriptionId,
  ) : Bool {
    if (AccessControl.isAdmin(accessControlState, caller)) {
      return true;
    };
    switch (subscriptions.get(subscriptionId)) {
      case null false;
      case (?s) Principal.equal(s.principal, caller);
    };
  };
};
