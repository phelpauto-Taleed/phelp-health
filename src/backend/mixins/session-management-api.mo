// Session management domain public API mixin.
//
// Instruments the session lifecycle beyond the auth-credentials
// SessionRecord: per-session activity events (login / logout / refresh /
// revoke) for audit and the member security dashboard, password-reset /
// account-recovery request tracking with email delivery via the email
// extension, the Dr. Love online status toggle (admin-only), and the
// notifyAdmin maintenance-notice email helper.
//
// The SessionRecord itself lives in the auth-credentials domain; this
// mixin delegates to SessionManagementLib for the activity event log,
// the session-management session table, and the recovery request table,
// and to NotificationLib for the admin notification email send.

import Principal "mo:core/Principal";

import SessionTypes "../types/session-management";
import SessionLib "../lib/session-management";
import NotificationLib "../lib/notifications";
import NotificationTypes "../types/notifications";
import AccessControl "mo:caffeineai-authorization/access-control";

mixin (
  sessionManagementRecords : SessionLib.SessionMap,
  nextSessionManagementId : { var next : Nat },
  sessionActivityEvents : SessionLib.ActivityMap,
  nextSessionActivityEventId : { var next : Nat },
  sessionRecoveryRequests : SessionLib.RecoveryMap,
  nextRecoveryRequestId : { var next : Nat },
  notificationLogs : NotificationLib.NotificationMap,
  nextNotificationId : { var next : Nat },
  drLoveOnlineStatus : { var online : Bool },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Record (or refresh) a session-management SessionRecord for the
  /// caller. The lib assigns the record id and timestamps. Returns #ok
  /// on success.
  public shared ({ caller }) func recordSession(tokenId : Text, deviceLabel : Text, ipAddress : Text) : async SessionTypes.Result<()> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    ignore SessionLib.recordSession(
      sessionManagementRecords,
      nextSessionManagementId,
      tokenId,
      caller,
      deviceLabel,
      ipAddress,
    );
    #ok(());
  };

  /// List the caller's active session-management records, newest
  /// lastActiveAt first.
  public shared ({ caller }) func listActiveSessions() : async SessionTypes.Result<[SessionTypes.SessionRecord]> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    #ok(SessionLib.listActiveSessions(sessionManagementRecords, caller));
  };

  /// Revoke a session-management record by tokenId. Removes the record
  /// and appends a #revoke activity event for the principal that owned
  /// the session. Returns #ok(()) if a record was removed, #err(#notFound)
  /// otherwise.
  public shared ({ caller }) func revokeSession(tokenId : Text) : async SessionTypes.Result<()> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    let removed = SessionLib.revokeSession(
      sessionManagementRecords,
      sessionActivityEvents,
      nextSessionActivityEventId,
      tokenId,
    );
    if (removed) { #ok(()) } else { #err(#notFound) };
  };

  /// Append a session activity event for the caller. The lib assigns the
  /// event id and the nanosecond timestamp. Returns #ok(event) on success.
  public shared ({ caller }) func logSessionEvent(eventType : SessionTypes.SessionEventType, deviceLabel : Text) : async SessionTypes.Result<SessionTypes.SessionActivityEvent> {
    if (caller.isAnonymous()) {
      return #err(#unauthorized);
    };
    let event = SessionLib.logSessionEvent(
      sessionActivityEvents,
      nextSessionActivityEventId,
      caller,
      eventType,
      deviceLabel,
    );
    #ok(event);
  };

  /// Request an account-recovery (password-reset) token. The lib creates
  /// a single-use recovery request with a random token and a 30-minute
  /// expiry, then emails the recovery link to the principalOrEmail if it
  /// looks like an email address. Returns #ok(recoveryLink) on success.
  /// The recovery link format is "/sessions/recovery?token=...".
  public shared ({ caller }) func requestSessionRecovery(principalOrEmail : Text) : async SessionTypes.Result<Text> {
    ignore caller; // recovery is self-service; the principalOrEmail identifies the account
    let request = await SessionLib.createRecoveryRequest(
      sessionRecoveryRequests,
      nextRecoveryRequestId,
      principalOrEmail,
      1800, // 30-minute TTL in seconds
    );
    let link = SessionLib.recoveryLink(request.token);
    await SessionLib.sendRecoveryEmail(principalOrEmail, link);
  };

  /// Consume a recovery token (mark used). Returns #ok(()) on success,
  /// #err(#notFound) if the token is unknown, already used, or expired.
  public shared ({ caller }) func completeSessionRecovery(token : Text) : async SessionTypes.Result<()> {
    ignore caller; // the token is the single-use bearer; the caller is the recovering user
    switch (SessionLib.completeSessionRecovery(sessionRecoveryRequests, token)) {
      case (?_request) #ok(());
      case null #err(#notFound);
    };
  };

  /// Set the Dr. Love (triage AI agent) online status. Admin-only via
  /// AccessControl.isAdmin. Returns #ok(()) on success, #err(#forbidden)
  /// if the caller is not an admin.
  public shared ({ caller }) func setDrLoveOnlineStatus(online : Bool) : async SessionTypes.Result<()> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      return #err(#forbidden);
    };
    drLoveOnlineStatus.online := online;
    #ok(());
  };

  /// Query the Dr. Love (triage AI agent) online status. Public query —
  /// the online flag is operational status surfaced on the triage UI, not
  /// per-user data.
  public query func getDrLoveOnlineStatus() : async Bool {
    drLoveOnlineStatus.online;
  };

  /// Notify the platform admin of a maintenance notice by email via the
  /// email extension. The maintenanceNoticeId links the notification log
  /// entry back to the maintenance notice record. Admin-only via
  /// AccessControl.isAdmin. Returns #ok(()) on success.
  public shared ({ caller }) func notifyAdmin(maintenanceNoticeId : Text) : async SessionTypes.Result<()> {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      return #err(#forbidden);
    };
    let adminPrincipal = caller;
    let result = await NotificationLib.sendNotificationNow(
      notificationLogs,
      nextNotificationId,
      adminPrincipal,
      #email,
      "phelp.ai health agent — maintenance notice",
      "A maintenance notice has been raised. Notice id: " # maintenanceNoticeId # ". Review the admin panel for details.",
      "maintenance-notice",
      maintenanceNoticeId,
    );
    switch (result) {
      case (#ok(_log)) #ok(());
      case (#err(e)) #err(e);
    };
  };
};
