// Notifications domain types.
//
// Models the notification log for outbound patient / staff notifications
// sent through the email extension (the only available notification
// channel in this build — SMS / WhatsApp gateways are explicitly
// excluded by the build contract). Each sent notification is recorded
// with its channel, subject, body, delivery status, and a link back to
// the related entity (e.g. a claim, an appointment, a registration) so
// the admin notification history view can filter by entity type / id.

import Common "common";

module {
  public type Timestamp = Common.Timestamp;
  public type Result<T> = Common.Result<T, Common.Error>;

  /// Notification delivery channel. `#email` is the only channel wired
  /// in this build (via the email extension). `#sms` is retained as a
  /// forward-compatible variant for the future SMS / WhatsApp plug-in
  /// (the build contract excludes the SMS / WhatsApp engine; this
  /// variant is a placeholder so the log schema is stable when the
  /// plug-in is added later).
  public type NotificationChannel = {
    #email;
    #sms;
  };

  /// Notification delivery status. `#queued` means the notification is
  /// pending send (e.g. waiting on the request-queue retry backoff);
  /// `#sent` means the email extension accepted the send request;
  /// `#failed` means the send ultimately failed after retries.
  public type NotificationStatus = {
    #queued;
    #sent;
    #failed;
  };

  /// A notification log entry. `id` is the unique Text identifier;
  /// `recipientPrincipal` is the recipient user principal; `channel`
  /// is the delivery channel; `subject` is the notification subject;
  /// `body` is the notification body; `status` is the delivery status;
  /// `sentAt` is the nanosecond timestamp of the send attempt;
  /// `relatedEntityType` is the type of the related entity (e.g.
  /// "claim", "appointment", "registration"); `relatedEntityId` is the
  /// id of the related entity so the admin view can deep-link.
  public type NotificationLog = {
    id : Text;
    recipientPrincipal : Principal;
    channel : NotificationChannel;
    subject : Text;
    body : Text;
    status : NotificationStatus;
    sentAt : Timestamp;
    relatedEntityType : Text;
    relatedEntityId : Text;
  };

  /// Input for queueing a notification. The lib assigns the id and
  /// sentAt on create (initial status #queued).
  public type NotificationInput = {
    recipientPrincipal : Principal;
    channel : NotificationChannel;
    subject : Text;
    body : Text;
    relatedEntityType : Text;
    relatedEntityId : Text;
  };
};
