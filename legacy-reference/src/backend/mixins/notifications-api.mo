// Notifications domain public API mixin.
//
// Exposes the notification send surface for outbound patient / staff
// notifications through the email extension (the only available channel
// in this build — SMS / WhatsApp gateways are excluded by the build
// contract). Delegates to NotificationLib for queue + send + log.
//
// The mixin owns the convenience notification helpers that compose a
// notification from a domain event (claim status change, OpenAI key
// missing alert, ambulance arrival) and route it through the email
// extension via NotificationLib.sendNotificationNow.

import Principal "mo:core/Principal";

import NotificationTypes "../types/notifications";
import NotificationLib "../lib/notifications";

mixin (
  notificationLogs : NotificationLib.NotificationMap,
  nextNotificationId : { var next : Nat },
) {
  /// Send a notification through the email extension. The caller is the
  /// recipient principal; the lib resolves the recipient address, queues
  /// the notification, sends it, and records the delivery status.
  /// Returns #ok(log) on success (the log entry carries the final
  /// #sent / #failed status), #err on failure.
  public shared ({ caller }) func sendNotification(
    channel : NotificationTypes.NotificationChannel,
    subject : Text,
    body : Text,
    relatedEntityType : Text,
    relatedEntityId : Text,
  ) : async NotificationTypes.Result<()> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    let result = await NotificationLib.sendNotificationNow(
      notificationLogs,
      nextNotificationId,
      caller,
      channel,
      subject,
      body,
      relatedEntityType,
      relatedEntityId,
    );
    switch (result) {
      case (#ok(_log)) #ok(());
      case (#err(e)) #err(e);
    };
  };

  /// Notify a recipient principal of a claim status change. Composes a
  /// notification with the old → new status transition and routes it
  /// through the email extension. The recipientPrincipal is the
  /// recipient (the patient or staff member who owns the claim).
  /// Returns #ok(()) on success.
  public shared ({ caller }) func notifyClaimStatusChange(
    claimId : Text,
    oldStatus : Text,
    newStatus : Text,
    recipientPrincipal : Principal,
  ) : async NotificationTypes.Result<()> {
    ignore caller; // any signed-in staff / system caller may trigger a status-change notification
    let subject = "phelp.ai health agent — claim status update";
    let body = "Your SHA claim " # claimId # " status has changed from " # oldStatus # " to " # newStatus # ". Open the claims panel for details.";
    let result = await NotificationLib.sendNotificationNow(
      notificationLogs,
      nextNotificationId,
      recipientPrincipal,
      #email,
      subject,
      body,
      "claim",
      claimId,
    );
    switch (result) {
      case (#ok(_log)) #ok(());
      case (#err(e)) #err(e);
    };
  };

  /// Notify staff that the OpenAI API key is missing. Sends an alert to
  /// the caller (the staff member who triggered the check). Does NOT
  /// change OpenAI key handling — the alert is informational so staff
  /// can configure the key in the AI Provider Settings panel. Returns
  /// #ok(()) on success.
  public shared ({ caller }) func notifyOpenAiKeyMissing() : async NotificationTypes.Result<()> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    let subject = "phelp.ai health agent — OpenAI API key missing";
    let body = "The OpenAI API key is not configured. The triage AI engine is unavailable until a valid key is set in the AI Provider Settings panel. Open /settings/ai to configure.";
    let result = await NotificationLib.sendNotificationNow(
      notificationLogs,
      nextNotificationId,
      caller,
      #email,
      subject,
      body,
      "ai-provider",
      "openai-key-missing",
    );
    switch (result) {
      case (#ok(_log)) #ok(());
      case (#err(e)) #err(e);
    };
  };

  /// Notify the patient (or relevant principal) that an ambulance has
  /// arrived on scene. Composes a notification with the trip id and
  /// routes it through the email extension. The recipient is the
  /// caller (the patient or staff member who should receive the
  /// arrival notification). Returns #ok(()) on success.
  public shared ({ caller }) func notifyAmbulanceArrival(tripId : Text) : async NotificationTypes.Result<()> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    let subject = "phelp.ai health agent — ambulance arrival";
    let body = "Your ambulance (trip " # tripId # ") has arrived on scene. Open the ambulance tracking panel for live status.";
    let result = await NotificationLib.sendNotificationNow(
      notificationLogs,
      nextNotificationId,
      caller,
      #email,
      subject,
      body,
      "ambulance-dispatch",
      tripId,
    );
    switch (result) {
      case (#ok(_log)) #ok(());
      case (#err(e)) #err(e);
    };
  };
};
