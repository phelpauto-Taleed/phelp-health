// Session management domain logic.
//
// Implements the session lifecycle instrumentation beyond the
// auth-credentials SessionRecord: per-session activity events (login /
// logout / refresh / revoke) for audit and the member security dashboard,
// and password-reset / account-recovery request tracking with email
// delivery via the email extension. The SessionRecord itself lives in
// the auth-credentials domain; this domain adds the activity event log,
// the session-management session table, and the recovery request table.
//
// Email delivery (recovery links) is async — the requestSessionRecovery
// helper is async so it can await EmailClient.sendServiceEmail.

import Map "mo:core/Map";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Random "mo:core/Random";
import EmailClient "mo:caffeineai-email/emailClient";

import SessionTypes "../types/session-management";

module {
  public type SessionActivityEvent = SessionTypes.SessionActivityEvent;
  public type SessionEventType = SessionTypes.SessionEventType;
  public type SessionRecord = SessionTypes.SessionRecord;
  public type SessionRecoveryRequest = SessionTypes.SessionRecoveryRequest;
  public type Result<T> = SessionTypes.Result<T>;

  public type ActivityMap = Map.Map<Text, SessionActivityEvent>;
  public type SessionMap = Map.Map<Text, SessionRecord>;
  public type RecoveryMap = Map.Map<Text, SessionRecoveryRequest>;

  /// Recovery link format returned to the caller. The frontend hosts the
  /// /sessions/recovery page and consumes the token query param.
  public let recoveryLinkPath : Text = "/sessions/recovery?token=";

  /// Build a recovery link from a token.
  public func recoveryLink(token : Text) : Text {
    recoveryLinkPath # token;
  };

  /// Generate a Text id from a counter. Used for activity events,
  /// session-management records, and recovery requests.
  func nextTextId(nextId : { var next : Nat }) : Text {
    let id = nextId.next;
    nextId.next := id + 1;
    "evt-" # id.toText();
  };

  /// Record a session activity event (login / logout / refresh / revoke).
  /// The lib assigns the eventId and the nanosecond timestamp.
  public func logSessionEvent(
    events : ActivityMap,
    nextId : { var next : Nat },
    principal : Principal,
    eventType : SessionEventType,
    deviceLabel : Text,
  ) : SessionActivityEvent {
    let event : SessionActivityEvent = {
      eventId = nextTextId(nextId);
      principal;
      eventType;
      at = Int.abs(Time.now());
      deviceLabel;
    };
    events.add(event.eventId, event);
    event;
  };

  /// List activity events for a principal, newest-first.
  public func listActivityForPrincipal(events : ActivityMap, principal : Principal) : [SessionActivityEvent] {
    let matching = events.values().filterMap(
      func(e : SessionActivityEvent) : ?SessionActivityEvent {
        if (Principal.equal(e.principal, principal)) { ?e } else { null };
      },
    );
    let arr = matching.toArray();
    arr.sort(func(a, b) { Int.compare(b.at, a.at) });
  };

  /// Create or update a session-management SessionRecord for the given
  /// (tokenId, principal, deviceLabel, ipAddress). If a record with the
  /// same tokenId already exists, its lastActiveAt is refreshed; otherwise
  /// a new record is created. Returns the resulting record.
  public func recordSession(
    sessions : SessionMap,
    nextId : { var next : Nat },
    tokenId : Text,
    principal : Principal,
    deviceLabel : Text,
    ipAddress : Text,
  ) : SessionRecord {
    let now = Int.abs(Time.now());
    switch (sessions.get(tokenId)) {
      case (?existing) {
        let updated : SessionRecord = { existing with lastActiveAt = now };
        sessions.add(tokenId, updated);
        updated;
      };
      case null {
        let record : SessionRecord = {
          tokenId;
          principal;
          deviceLabel;
          lastActiveAt = now;
          createdAt = now;
          ipAddress;
        };
        ignore nextId; // counter reserved for future per-session id needs
        sessions.add(tokenId, record);
        record;
      };
    };
  };

  /// List active session-management records for a principal, newest
  /// lastActiveAt first.
  public func listActiveSessions(sessions : SessionMap, principal : Principal) : [SessionRecord] {
    let matching = sessions.values().filterMap(
      func(s : SessionRecord) : ?SessionRecord {
        if (Principal.equal(s.principal, principal)) { ?s } else { null };
      },
    );
    let arr = matching.toArray();
    arr.sort(func(a, b) { Int.compare(b.lastActiveAt, a.lastActiveAt) });
  };

  /// Revoke a session-management record by tokenId. Removes the record
  /// and appends a #revoke activity event for the principal that owned
  /// the session. Returns true if a record was removed.
  public func revokeSession(
    sessions : SessionMap,
    events : ActivityMap,
    nextEventId : { var next : Nat },
    tokenId : Text,
  ) : Bool {
    let removed = sessions.get(tokenId);
    sessions.remove(tokenId);
    switch (removed) {
      case (?r) {
        ignore logSessionEvent(events, nextEventId, r.principal, #revoke, r.deviceLabel);
        true;
      };
      case null false;
    };
  };

  /// Create an account-recovery request. The lib assigns the id and a
  /// random single-use token, sets used = false, and computes expiresAt
  /// from ttlSeconds. Returns the request (the caller is responsible for
  /// emailing the recovery link).
  public func createRecoveryRequest(
    recoveries : RecoveryMap,
    nextId : { var next : Nat },
    principalOrEmail : Text,
    ttlSeconds : Nat,
  ) : async SessionRecoveryRequest {
    let now = Int.abs(Time.now());
    let id = nextTextId(nextId);
    // Generate a random token from the management canister entropy
    // source. Random.natRange(fromInclusive, toExclusive) yields a
    // uniformly-sampled Nat in [fromInclusive, toExclusive).
    let tokenRaw = await Random.natRange(0, 1_000_000_000_000_000);
    let token = "rec-" # tokenRaw.toText() # "-" # now.toText();
    let request : SessionRecoveryRequest = {
      id;
      principalOrEmail;
      token;
      expiresAt = now + (ttlSeconds * 1_000_000_000);
      used = false;
      createdAt = now;
    };
    recoveries.add(id, request);
    request;
  };

  /// Consume a recovery token (mark used = true). Returns null if the
  /// token is unknown, already used, or expired. On success returns the
  /// updated request.
  public func completeSessionRecovery(recoveries : RecoveryMap, token : Text) : ?SessionRecoveryRequest {
    // Recovery requests are keyed by id, not by token — scan for the
    // matching token. The token is the single-use bearer; the id is the
    // stable row identifier.
    let found = recoveries.values().find(
      func(r : SessionRecoveryRequest) : Bool { r.token == token },
    );
    switch (found) {
      case null null;
      case (?r) {
        let now = Int.abs(Time.now());
        if (r.used or now > r.expiresAt) { return null };
        let updated : SessionRecoveryRequest = { r with used = true };
        recoveries.add(r.id, updated);
        ?updated;
      };
    };
  };

  /// Send a recovery email with the recovery link via the email extension.
  /// Returns #ok with the recovery link on success, #err with a message
  /// on failure. The recipient email is the principalOrEmail if it looks
  /// like an email; otherwise the recovery link is returned without an
  /// email send (the caller is expected to surface it through another
  /// channel — there is no SMS/WhatsApp gateway in this build).
  public func sendRecoveryEmail(
    principalOrEmail : Text,
    link : Text,
  ) : async Result<Text> {
    // Heuristic: treat as email if it contains "@".
    if (principalOrEmail.contains(#char '@')) {
      let result = await EmailClient.sendServiceEmail(
        "no-reply",
        [principalOrEmail],
        "phelp.ai health agent — account recovery",
        "Hello,\n\nWe received a request to recover your phelp.ai health agent account. Open the link below to reset your access. The link expires in 30 minutes and can be used only once.\n\n" # link # "\n\nIf you did not request this, you can safely ignore this email.\n\n— phelp.ai health agent",
      );
      switch (result) {
        case (#ok) #ok(link);
        case (#err(e)) #err(#internalError);
      };
    } else {
      // No email address supplied and no SMS gateway available — return
      // the link so the caller (admin / super-admin) can deliver it
      // through a manual channel.
      #ok(link);
    };
  };
};
