// Chat domain logic — single shared inbox helpdesk.
//
// This module holds the pure domain operations over chat conversations.
// State is injected by the mixin; this module is stateless. All operations
// produce new conversation records (immutable arrays + mutable counter
// wrapped in a record) so the mixin can store them back in the map.

import Array "mo:core/Array";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

import Common "../types/common";
import ChatTypes "../types/chat";

module {
  public type ConversationId = ChatTypes.ConversationId;
  public type MessageId = ChatTypes.MessageId;
  public type ChatCategory = ChatTypes.ChatCategory;
  public type ChatAuthor = ChatTypes.ChatAuthor;
  public type ChatMessage = ChatTypes.ChatMessage;
  public type ChatConversation = ChatTypes.ChatConversation;
  public type InboxRow = ChatTypes.InboxRow;
  public type ConversationView = ChatTypes.ConversationView;

  /// Build the inbox row projection for a conversation (sender name, category,
  /// timestamp, unread indicators) for the staff shared-inbox list.
  public func toInboxRow(conv : ChatConversation) : InboxRow {
    // Derive the last message (highest id) for the preview fields.
    let lastMsg = conv.messages.find(
      func(m) {
        // The last message is the one whose id equals nextMessageId.next - 1,
        // but it is simpler to scan for the maximum id.
        conv.messages.all(
          func(other) { other.id <= m.id },
        );
      },
    );
    let (lastCategory, lastMessageBody, lastMessageAt) = switch (lastMsg) {
      case null (#general, "", conv.lastMessageAt);
      case (?m) (m.category, m.body, m.timestamp);
    };
    {
      conversationId = conv.id;
      userPrincipal = conv.userPrincipal;
      userName = conv.userName;
      lastCategory;
      lastMessageBody;
      lastMessageAt;
      unreadByStaff = countUnreadByStaff(conv);
      unreadByCustomer = countUnreadByCustomer(conv);
    };
  };

  /// Build the full conversation view (with messages) for a user or staff.
  public func toConversationView(conv : ChatConversation) : ConversationView {
    {
      id = conv.id;
      userPrincipal = conv.userPrincipal;
      userName = conv.userName;
      createdAt = conv.createdAt;
      lastMessageAt = conv.lastMessageAt;
      messages = conv.messages;
    };
  };

  /// Count staff replies in a conversation that the customer has not yet
  /// seen — drives the user-facing unread badge.
  public func countUnreadByCustomer(conv : ChatConversation) : Nat {
    conv.messages.foldLeft(
      0,
      func(acc, m) {
        if (m.author == #staff and not m.readByCustomer) {
          acc + 1;
        } else {
          acc;
        };
      },
    );
  };

  /// Count customer messages in a conversation that staff have not yet
  /// replied to — drives the staff inbox "needs attention" indicator.
  /// A customer message is "unreplied" when no staff message with a higher
  /// id exists in the conversation (i.e. it is the tail of a customer run).
  public func countUnreadByStaff(conv : ChatConversation) : Nat {
    // Count customer messages that have no subsequent staff reply.
    conv.messages.foldLeft(
      0,
      func(acc, m) {
        if (m.author != #customer) {
          acc;
        } else {
          // Check whether any staff message has a higher id.
          let hasReply = conv.messages.any(
            func(other) {
              other.author == #staff and other.id > m.id;
            },
          );
          if (hasReply) { acc } else { acc + 1 };
        };
      },
    );
  };

  /// Append a customer-authored message to a conversation, marking it
  /// unread-by-staff (implicit — staff inbox recomputes) and read-by-customer
  /// (the customer wrote it). Returns the updated conversation.
  public func appendCustomerMessage(
    conv : ChatConversation,
    messageId : MessageId,
    authorPrincipal : Principal,
    authorName : Text,
    category : ChatCategory,
    body : Text,
    now : Common.Timestamp,
  ) : ChatConversation {
    let msg : ChatMessage = {
      id = messageId;
      conversationId = conv.id;
      author = #customer;
      authorPrincipal;
      authorName;
      category;
      body;
      timestamp = now;
      readByCustomer = true;
    };
    {
      conv with
      lastMessageAt = now;
      nextMessageId = { var next = messageId + 1 };
      messages = conv.messages.concat([msg]);
    };
  };

  /// Append a staff-authored reply to a conversation, marking it unread-by-
  /// customer (drives the user-facing unread badge). The category of the
  /// reply inherits the conversation's last customer-message category so the
  /// inbox grouping stays consistent. Returns the updated conversation.
  public func appendStaffReply(
    conv : ChatConversation,
    messageId : MessageId,
    authorPrincipal : Principal,
    authorName : Text,
    body : Text,
    now : Common.Timestamp,
  ) : ChatConversation {
    // Inherit the category from the last customer message, defaulting to
    // #general if the conversation has no customer messages yet.
    let lastCustomerCategory = conv.messages.foldLeft<ChatMessage, ?ChatCategory>(
      null,
      func(acc, m) {
        if (m.author == #customer) { ?m.category } else { acc };
      },
    );
    let category = switch (lastCustomerCategory) {
      case null #general;
      case (?c) c;
    };
    let msg : ChatMessage = {
      id = messageId;
      conversationId = conv.id;
      author = #staff;
      authorPrincipal;
      authorName;
      category;
      body;
      timestamp = now;
      readByCustomer = false;
    };
    {
      conv with
      lastMessageAt = now;
      nextMessageId = { var next = messageId + 1 };
      messages = conv.messages.concat([msg]);
    };
  };

  /// Mark all staff replies in a conversation as read by the customer.
  /// Returns the updated conversation. Called when the customer opens the
  /// chat widget, clearing their unread badge.
  public func markReadByCustomer(conv : ChatConversation) : ChatConversation {
    {
      conv with
      messages = conv.messages.map(
        func(m) {
          if (m.author == #staff and not m.readByCustomer) {
            { m with readByCustomer = true };
          } else {
            m;
          };
        },
      );
    };
  };
};
