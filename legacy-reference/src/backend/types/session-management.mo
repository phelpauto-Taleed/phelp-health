// Session management domain types.
//
// Models server-side session lifecycle instrumentation beyond the
// auth-credentials SessionRecord: per-session activity events (login /
// logout / refresh / revoke) for audit and the member security dashboard,
// and password-reset / account-recovery request tracking. The
// SessionRecord itself lives in the auth-credentials domain; this domain
// adds the activity event log and the recovery request table.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Session activity event type. `#login` is a successful
  /// signInWithPassword; `#logout` is a signOut; `#refresh` is a
  /// validateSession that refreshed the rolling expiry; `#revoke` is an
  /// admin or self-initiated session revocation.
  public type SessionEventType = {
    #login;
    #logout;
    #refresh;
    #revoke;
  };

  /// A session activity event. `eventId` is the unique Text identifier;
  /// `principal` is the user principal the event concerns; `eventType`
  /// classifies the event; `at` is the nanosecond timestamp; `deviceLabel`
  /// is the optional device label captured at sign-in (mirrors the
  /// SessionRecord deviceLabel).
  public type SessionActivityEvent = {
    eventId : Text;
    principal : Principal;
    eventType : SessionEventType;
    at : Timestamp;
    deviceLabel : Text;
  };

  /// A server-side session record instrumented for the session-management
  /// domain. Mirrors the auth-credentials SessionRecord shape but is
  /// owned by this domain so the session-management lib/mixin can append
  /// activity events and track device labels without coupling to the
  /// auth-credentials storage. `tokenId` is the opaque session token
  /// (SECRET — never surfaced via OQL); `principal` is the user; `deviceLabel`
  /// is the optional device label; `lastActiveAt` is the most recent
  /// activity timestamp; `createdAt` is the session issuance time;
  /// `ipAddress` is the optional client IP captured at sign-in.
  public type SessionRecord = {
    tokenId : Text;
    principal : Principal;
    deviceLabel : Text;
    lastActiveAt : Timestamp;
    createdAt : Timestamp;
    ipAddress : Text;
  };

  /// An account-recovery / password-reset request. `id` is the unique
  /// Text identifier; `principalOrEmail` is the user-supplied principal
  /// or email identifying the account to recover; `token` is the
  /// single-use recovery token (SECRET — never surfaced via OQL);
  /// `expiresAt` is the expiry timestamp; `used` is true once the token
  /// has been consumed; `createdAt` is the request issuance time.
  public type SessionRecoveryRequest = {
    id : Text;
    principalOrEmail : Text;
    token : Text;
    expiresAt : Timestamp;
    used : Bool;
    createdAt : Timestamp;
  };
};
