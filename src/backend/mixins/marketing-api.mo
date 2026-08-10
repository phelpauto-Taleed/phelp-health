// Marketing Hub API mixin — social posts + content calendar.
//
// Exposes the public marketing hub endpoints: AI post generation, post
// CRUD, calendar CRUD, and push-to-Buffer. All admin-write endpoints
// are super-admin only (guardSuperAdmin — Antony James nationalId
// 22932481 via the linked master principal in masterRoleSelections).
// The marketingHttpTransform query is the public IC transform callback
// for the OpenAI outcall.
//
// State (marketingPosts map, post counter, calendarEntries map, calendar
// counter, bufferPushResults map, buffer push counter, aiConfig, buffer
// credentials, master role selections) is injected from main.mo.

import Runtime "mo:core/Runtime";
import Map "mo:core/Map";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import MarketingTypes "../types/marketing-hub";
import TriageTypes "../types/triage";
import MarketingLib "../lib/marketing";
import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";

mixin (
  marketingPosts : Map.Map<Nat, MarketingTypes.SocialPost>,
  nextMarketingPostId : { var next : Nat },
  calendarEntries : Map.Map<Nat, MarketingTypes.CalendarEntry>,
  nextCalendarEntryId : { var next : Nat },
  bufferPushResults : Map.Map<Nat, MarketingTypes.BufferPushResult>,
  nextBufferPushId : { var next : Nat },
  aiConfig : { var value : TriageTypes.AiConfig },
  bufferCredentials : { var value : MarketingTypes.BufferCredentials },
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
) {
  /// Super-admin only: generate a formatted social post for a topic +
  /// platform using the admin-configured OpenAI (ChatGPT) provider.
  /// Returns the generated post content + suggested hashtags as a draft
  /// SocialPost (not yet persisted — call savePost to persist).
  public shared ({ caller }) func generateSocialPost(
    input : MarketingTypes.GeneratePostInput,
  ) : async MarketingTypes.Result<MarketingTypes.SocialPost> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    await MarketingLib.generateSocialPost(aiConfig, input, marketingHttpTransform);
  };

  /// Super-admin only: save a new social post (draft). Assigns the next
  /// id and timestamps.
  public shared ({ caller }) func savePost(
    input : MarketingTypes.SocialPostInput,
  ) : async MarketingTypes.Result<MarketingTypes.SocialPost> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.savePost(marketingPosts, nextMarketingPostId, input);
  };

  /// Super-admin only: list all social posts, newest-first by createdAt.
  public query ({ caller }) func listPosts() : async [MarketingTypes.SocialPost] {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.listPosts(marketingPosts);
  };

  /// Super-admin only: get a single social post by id.
  public query ({ caller }) func getPost(
    id : Nat,
  ) : async ?MarketingTypes.SocialPost {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.getPost(marketingPosts, id);
  };

  /// Super-admin only: update an existing social post. Refreshes
  /// `updatedAt`.
  public shared ({ caller }) func updatePost(
    id : Nat,
    input : MarketingTypes.SocialPostInput,
  ) : async MarketingTypes.Result<MarketingTypes.SocialPost> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.updatePost(marketingPosts, id, input);
  };

  /// Super-admin only: delete a social post by id.
  public shared ({ caller }) func deletePost(
    id : Nat,
  ) : async MarketingTypes.Result<()> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.deletePost(marketingPosts, id);
  };

  /// Super-admin only: list all calendar entries, ordered by
  /// scheduledDate ascending.
  public query ({ caller }) func listCalendarEntries() : async [MarketingTypes.CalendarEntry] {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.listCalendarEntries(calendarEntries);
  };

  /// Super-admin only: save a new calendar entry linking a scheduled
  /// post to a calendar slot.
  public shared ({ caller }) func saveCalendarEntry(
    input : MarketingTypes.CalendarEntryInput,
  ) : async MarketingTypes.Result<MarketingTypes.CalendarEntry> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.saveCalendarEntry(calendarEntries, nextCalendarEntryId, input);
  };

  /// Super-admin only: update an existing calendar entry.
  public shared ({ caller }) func updateCalendarEntry(
    id : Nat,
    input : MarketingTypes.CalendarEntryInput,
  ) : async MarketingTypes.Result<MarketingTypes.CalendarEntry> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.updateCalendarEntry(calendarEntries, id, input);
  };

  /// Super-admin only: delete a calendar entry by id.
  public shared ({ caller }) func deleteCalendarEntry(
    id : Nat,
  ) : async MarketingTypes.Result<()> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    MarketingLib.deleteCalendarEntry(calendarEntries, id);
  };

  /// Super-admin only: push a scheduled post to Buffer for publishing.
  /// Records the push result in the bufferPushResults map.
  public shared ({ caller }) func pushToBuffer(
    postId : Nat,
  ) : async MarketingTypes.Result<MarketingTypes.BufferPushResult> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    await MarketingLib.pushToBuffer(
      marketingPosts,
      bufferPushResults,
      nextBufferPushId,
      bufferCredentials,
      postId,
      marketingHttpTransform,
    );
  };

  /// The canister http_request transform callback for the marketing hub
  /// OpenAI outcall. Delegates to the caffeineai-http-outcalls helper to
  /// sanitize the response (strip headers) so the AI post generation
  /// outcall can be safely replicated. Mirrors triageHttpTransform.
  public query func marketingHttpTransform(
    input : OutCall.TransformationInput,
  ) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };
};
