// Chat domain types — single shared inbox helpdesk.
//
// All logged-in users (members, providers, drivers) can open a chat from any
// page via a floating button and send a message with an optional subject/
// category. All staff (admin, customer service) see every customer message
// in a single shared inbox — there is no per-agent assignment. Staff reply to
// any message; replies appear in the user's chat widget conversation thread.
// Conversation history persists per user so staff can see prior messages for
// context. An unread count badge surfaces new staff replies to the user.

import Common "common";

module ChatTypes {
  /// Unique identifier for a chat conversation (one per user principal).
  public type ConversationId = Nat;

  /// Unique identifier for a single chat message within a conversation.
  public type MessageId = Nat;

  /// Subject/category for a chat message. Lets the staff inbox filter and
  /// triage incoming customer queries by topic.
  public type ChatCategory = {
    #registration;
    #billing;
    #dispatch;
    #general;
  };

  /// Who authored a message — the customer who opened the chat, or a staff
  /// member replying from the shared inbox.
  public type ChatAuthor = {
    #customer;
    #staff;
  };

  /// A single message in a chat conversation. Authored either by the customer
  /// (opening / following up) or by staff (replying from the shared inbox).
  /// `readByCustomer` tracks whether the customer has seen a staff reply so
  /// the floating-button unread badge can be computed.
  public type ChatMessage = {
    id : MessageId;
    conversationId : ConversationId;
    author : ChatAuthor;
    /// Principal of the message author. For #customer this is the conversation
    /// owner; for #staff this is the staff member who replied.
    authorPrincipal : Principal;
    /// Display name of the author at send time (denormalized so the staff
    /// inbox list can show sender name without a join).
    authorName : Text;
    category : ChatCategory;
    body : Text;
    timestamp : Common.Timestamp;
    /// True once the customer has opened the chat widget and seen this staff
    /// reply. Customer-authored messages are always considered read by the
    /// customer (they wrote them).
    readByCustomer : Bool;
  };

  /// A chat conversation, scoped to a single user principal. Holds the
  /// running list of messages and a per-conversation message id counter.
  public type ChatConversation = {
    id : ConversationId;
    userPrincipal : Principal;
    /// Display name of the user (denormalized at first message time so the
    /// staff inbox list can show sender name without a join).
    userName : Text;
    createdAt : Common.Timestamp;
    lastMessageAt : Common.Timestamp;
    /// Next message id within this conversation (monotonic per conversation).
    nextMessageId : { var next : Nat };
    messages : [ChatMessage];
  };

  /// Lightweight inbox row for the staff shared-inbox list. Carries just
  /// enough to render the list (sender name, category, timestamp, unread
  /// indicator) without shipping the full message history.
  public type InboxRow = {
    conversationId : ConversationId;
    userPrincipal : Principal;
    userName : Text;
    lastCategory : ChatCategory;
    lastMessageBody : Text;
    lastMessageAt : Common.Timestamp;
    /// Number of customer messages in this conversation that staff have not
    /// yet replied to (i.e. the conversation needs attention).
    unreadByStaff : Nat;
    /// Number of staff replies the customer has not yet seen (drives the
    /// user-facing unread badge).
    unreadByCustomer : Nat;
  };

  /// Full conversation view returned to a user opening their chat widget,
  /// or to staff opening a conversation from the shared inbox.
  public type ConversationView = {
    id : ConversationId;
    userPrincipal : Principal;
    userName : Text;
    createdAt : Common.Timestamp;
    lastMessageAt : Common.Timestamp;
    messages : [ChatMessage];
  };
};
