// Chat API mixin — single shared inbox helpdesk.
//
// Exposes the public chat endpoints. State (conversations map, principal
// index, next id counter, and the platform access-control state for staff
// authorization) is injected from main.mo.
//
// Authorization model: the platform AccessControl UserRole has only #admin,
// #user, #guest. Per the product spec, "all staff (admin, customer service)
// see all customer messages." Customer-service staff are modeled as #admin
// in this platform's role system, so the shared-inbox endpoints require
// #admin. Any logged-in (non-anonymous) principal can send a customer
// message and read their own conversation.

import Array "mo:core/Array";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";

import AccessControl "mo:caffeineai-authorization/access-control";

import Common "../types/common";
import ChatTypes "../types/chat";
import ChatLib "../lib/chat";

mixin (
  conversations : Map.Map<ChatTypes.ConversationId, ChatTypes.ChatConversation>,
  conversationsByPrincipal : Map.Map<Principal, ChatTypes.ConversationId>,
  nextConversationId : { var next : Nat },
  accessControlState : AccessControl.AccessControlState,
) {
  /// Send a customer message. Creates the conversation on first contact.
  /// `category` is the optional subject (registration, billing, dispatch,
  /// general). `displayName` is the user's name for the staff inbox list.
  public shared ({ caller }) func sendChatMessage(
    category : ChatTypes.ChatCategory,
    body : Text,
    displayName : Text,
  ) : async ChatTypes.ConversationView {
    if (caller.isAnonymous()) {
      Runtime.trap("sendChatMessage: anonymous caller");
    };
    if (body.size() == 0) {
      Runtime.trap("sendChatMessage: empty body");
    };
    let now = Time.now().toNat();
    let conv = switch (conversationsByPrincipal.get(caller)) {
      case null {
        // First contact — create the conversation.
        let id = nextConversationId.next;
        nextConversationId.next := id + 1;
        let newConv : ChatTypes.ChatConversation = {
          id;
          userPrincipal = caller;
          userName = displayName;
          createdAt = now;
          lastMessageAt = now;
          nextMessageId = { var next = 0 };
          messages = [];
        };
        conversations.add(id, newConv);
        conversationsByPrincipal.add(caller, id);
        newConv;
      };
      case (?id) {
        switch (conversations.get(id)) {
          case null Runtime.trap("sendChatMessage: conversation index stale");
          case (?c) c;
        };
      };
    };
    let messageId = conv.nextMessageId.next;
    let updated = ChatLib.appendCustomerMessage(
      conv, messageId, caller, displayName, category, body, now,
    );
    conversations.add(conv.id, updated);
    ChatLib.toConversationView(updated);
  };

  /// Get the caller's conversation (full message history). Returns null if
  /// the caller has never started a chat. Marks all staff replies as read
  /// by the customer, clearing their unread badge.
  public shared ({ caller }) func getMyChat() : async ?ChatTypes.ConversationView {
    if (caller.isAnonymous()) {
      Runtime.trap("getMyChat: anonymous caller");
    };
    switch (conversationsByPrincipal.get(caller)) {
      case null null;
      case (?id) {
        switch (conversations.get(id)) {
          case null Runtime.trap("getMyChat: conversation index stale");
          case (?conv) {
            let read = ChatLib.markReadByCustomer(conv);
            conversations.add(id, read);
            ?ChatLib.toConversationView(read);
          };
        };
      };
    };
  };

  /// Get the caller's unread count (number of staff replies they have not
  /// yet seen). Drives the floating-button unread badge. Returns 0 if the
  /// caller has no conversation.
  public shared ({ caller }) func getMyUnreadChatCount() : async Nat {
    if (caller.isAnonymous()) {
      return 0;
    };
    switch (conversationsByPrincipal.get(caller)) {
      case null 0;
      case (?id) {
        switch (conversations.get(id)) {
          case null 0;
          case (?conv) ChatLib.countUnreadByCustomer(conv);
        };
      };
    };
  };

  /// Staff: list all conversations as inbox rows (sender name, category,
  /// timestamp, unread indicators). This is the shared inbox — every staff
  /// member sees every customer conversation; there is no per-agent
  /// assignment. Authorization (admin) is enforced here.
  public shared ({ caller }) func listChatInbox() : async [ChatTypes.InboxRow] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("listChatInbox: admin only");
    };
    let rows = conversations.values().toArray().map(
      func(conv) { ChatLib.toInboxRow(conv) },
    );
    // Sort by lastMessageAt descending (most recent first) so staff see the
    // active conversations at the top of the shared inbox.
    rows.sort(
      func(a, b) {
        if (a.lastMessageAt > b.lastMessageAt) { #less } else if (a.lastMessageAt < b.lastMessageAt) {
          #greater;
        } else {
          #equal;
        };
      },
    );
  };

  /// Staff: open a conversation by id to see the full message history for
  /// context. Does not mutate state (staff reading does not clear the
  /// customer's unread badge). Authorization enforced here.
  public shared ({ caller }) func getChatConversation(
    conversationId : ChatTypes.ConversationId,
  ) : async ?ChatTypes.ConversationView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("getChatConversation: admin only");
    };
    switch (conversations.get(conversationId)) {
      case null null;
      case (?conv) ?ChatLib.toConversationView(conv);
    };
  };

  /// Staff: reply to a conversation. The reply appears in the user's chat
  /// widget conversation thread and increments their unread badge.
  /// `displayName` is the staff member's name for the user's view.
  /// Authorization (admin) is enforced here.
  public shared ({ caller }) func replyToChat(
    conversationId : ChatTypes.ConversationId,
    body : Text,
    displayName : Text,
  ) : async ChatTypes.ConversationView {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("replyToChat: admin only");
    };
    if (body.size() == 0) {
      Runtime.trap("replyToChat: empty body");
    };
    let conv = switch (conversations.get(conversationId)) {
      case null Runtime.trap("replyToChat: conversation not found");
      case (?c) c;
    };
    let now = Time.now().toNat();
    let messageId = conv.nextMessageId.next;
    let updated = ChatLib.appendStaffReply(
      conv, messageId, caller, displayName, body, now,
    );
    conversations.add(conversationId, updated);
    ChatLib.toConversationView(updated);
  };
};
