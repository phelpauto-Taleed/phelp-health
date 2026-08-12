// Notifications domain logic.
//
// Implements the notification log for outbound patient / staff
// notifications sent through the email extension (the only available
// notification channel in this build — SMS / WhatsApp gateways are
// explicitly excluded by the build contract). Each sent notification is
// recorded with its channel, subject, body, delivery status, and a link
// back to the related entity (e.g. a claim, an appointment, a
// registration) so the admin notification history view can filter by
// entity type / id.
//
// The lib queues a notification (initial status #queued), sends it
// through the email extension, and updates the status to #sent / #failed.
// The request-queue retry backoff is owned by lib/http-retry; this lib
// orchestrates the notification lifecycle.

import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import EmailClient "mo:caffeineai-email/emailClient";

import NotificationTypes "../types/notifications";

module {
  public type NotificationLog = NotificationTypes.NotificationLog;
  public type NotificationChannel = NotificationTypes.NotificationChannel;
  public type NotificationStatus = NotificationTypes.NotificationStatus;
  public type NotificationInput = NotificationTypes.NotificationInput;
  public type Result<T> = NotificationTypes.Result<T>;

  public type NotificationMap = Map.Map<Text, NotificationLog>;

  /// Generate a Text id from a counter.
  func nextTextId(nextId : { var next : Nat }) : Text {
    let id = nextId.next;
    nextId.next := id + 1;
    "notif-" # id.toText();
  };

  /// Resolve a recipient principal to a delivery address. The email
  /// extension requires a Text recipient; in this build the recipient
  /// principal is the only identifier we have, so we use the principal's
  /// text form as a placeholder recipient. The admin / super-admin is
  /// expected to configure real email addresses out-of-band; this helper
  /// keeps the send path uniform. Returns null when no address can be
  /// derived (the notification is recorded as #failed without a send).
  func recipientAddress(recipientPrincipal : Principal) : ?Text {
    let t = recipientPrincipal.toText();
    // Heuristic: a principal text is never an email address. We still
    // return it so the notification log records the attempted recipient;
    // the email extension will reject it and the status will flip to
    // #failed, which is the correct outcome for an unconfigured
    // recipient.
    ?t;
  };

  /// Queue a notification for sending. The lib assigns the id, sentAt,
  /// and initial status #queued. Returns the queued log entry.
  public func queueNotification(
    notifications : NotificationMap,
    nextId : { var next : Nat },
    input : NotificationInput,
  ) : Result<NotificationLog> {
    let id = nextTextId(nextId);
    let log : NotificationLog = {
      id;
      recipientPrincipal = input.recipientPrincipal;
      channel = input.channel;
      subject = input.subject;
      body = input.body;
      status = #queued;
      sentAt = Int.abs(Time.now());
      relatedEntityType = input.relatedEntityType;
      relatedEntityId = input.relatedEntityId;
    };
    notifications.add(id, log);
    #ok(log);
  };

  /// Send a queued notification through the email extension. Updates the
  /// status to #sent on success or #failed on failure. The #sms channel
  /// is a placeholder for the future SMS / WhatsApp plug-in (excluded by
  /// the build contract) — it is recorded as #failed without a send.
  public func sendNotification(notifications : NotificationMap, id : Text) : async Result<NotificationLog> {
    switch (notifications.get(id)) {
      case null #err(#notFound);
      case (?log) {
        if (log.status != #queued) {
          return #ok(log);
        };
        switch (log.channel) {
          case (#email) {
            switch (recipientAddress(log.recipientPrincipal)) {
              case null {
                let failed : NotificationLog = { log with status = #failed };
                notifications.add(id, failed);
                return #ok(failed);
              };
              case (?addr) {
                let result = await EmailClient.sendServiceEmail(
                  "no-reply",
                  [addr],
                  log.subject,
                  log.body,
                );
                let updated : NotificationLog = switch (result) {
                  case (#ok) {
                    let sent : NotificationLog = { log with status = #sent };
                    sent;
                  };
                  case (#err(_)) {
                    let failed : NotificationLog = { log with status = #failed };
                    failed;
                  };
                };
                notifications.add(id, updated);
                #ok(updated);
              };
            };
          };
          case (#sms) {
            // SMS / WhatsApp gateway is excluded by the build contract.
            // Record as #failed so the log reflects the unavailability.
            let failed : NotificationLog = { log with status = #failed };
            notifications.add(id, failed);
            #ok(failed);
          };
        };
      };
    };
  };

  /// Convenience: queue + send in one call. Returns the final log entry
  /// (status #sent or #failed).
  public func sendNotificationNow(
    notifications : NotificationMap,
    nextId : { var next : Nat },
    recipientPrincipal : Principal,
    channel : NotificationChannel,
    subject : Text,
    body : Text,
    relatedEntityType : Text,
    relatedEntityId : Text,
  ) : async Result<NotificationLog> {
    let input : NotificationInput = {
      recipientPrincipal; channel; subject; body;
      relatedEntityType; relatedEntityId;
    };
    switch (queueNotification(notifications, nextId, input)) {
      case (#err e) #err(e);
      case (#ok(log)) await sendNotification(notifications, log.id);
    };
  };

  /// Look up a notification by id.
  public func getNotification(notifications : NotificationMap, id : Text) : ?NotificationLog {
    notifications.get(id);
  };

  /// List notifications, optionally filtered by recipient and / or
  /// related entity. Newest sentAt first.
  public func listNotifications(
    notifications : NotificationMap,
    recipient : ?Principal,
    relatedEntityType : ?Text,
  ) : [NotificationLog] {
    let matching = notifications.values().filterMap(
      func(n : NotificationLog) : ?NotificationLog {
        let recOk = switch (recipient) {
          case null true;
          case (?p) Principal.equal(n.recipientPrincipal, p);
        };
        let typeOk = switch (relatedEntityType) {
          case null true;
          case (?t) n.relatedEntityType == t;
        };
        if (recOk and typeOk) { ?n } else { null };
      },
    );
    let arr = matching.toArray();
    arr.sort(func(a, b) { Int.compare(b.sentAt, a.sentAt) });
  };
};
