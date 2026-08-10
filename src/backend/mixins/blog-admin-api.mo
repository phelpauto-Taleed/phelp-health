// Blog admin API mixin — admin CRUD for marketing articles.
//
// Exposes the public blog admin endpoints: create / update / delete /
// publish / unpublish / list / get for marketing articles. All
// admin-write endpoints are super-admin only (guardSuperAdmin — Antony
// James nationalId 22932481 via the linked master principal in
// masterRoleSelections). The public-read listPublishedArticles /
// getPublishedArticleBySlug endpoints are open so the /resources hub
// can render published marketing articles alongside the seeded patient
// guides.
//
// State (marketingArticles map, article counter, master role
// selections) is injected from main.mo.

import Runtime "mo:core/Runtime";
import Map "mo:core/Map";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import MarketingTypes "../types/marketing-hub";
import BlogAdminLib "../lib/blog-admin";
import AuthRegistrationTypes "../types/auth-registration";
import StaffApprovalTypes "../types/staff-approval";

mixin (
  marketingArticles : Map.Map<Nat, MarketingTypes.MarketingArticle>,
  nextMarketingArticleId : { var next : Nat },
  masterRoleSelections : Map.Map<Principal, AuthRegistrationTypes.MasterRoleSelection>,
  bufferPushResults : Map.Map<Nat, MarketingTypes.BufferPushResult>,
  nextBufferPushId : { var next : Nat },
  bufferCredentials : { var value : MarketingTypes.BufferCredentials },
  transform : OutCall.Transform,
) {
  /// Super-admin only: create a new marketing article (draft by
  /// default). Assigns the next id and timestamps.
  public shared ({ caller }) func createArticle(
    input : MarketingTypes.MarketingArticleInput,
  ) : async MarketingTypes.Result<MarketingTypes.MarketingArticle> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.createArticle(marketingArticles, nextMarketingArticleId, input);
  };

  /// Super-admin only: update an existing marketing article. Refreshes
  /// `updatedAt`.
  public shared ({ caller }) func updateArticle(
    id : Nat,
    input : MarketingTypes.MarketingArticleInput,
  ) : async MarketingTypes.Result<MarketingTypes.MarketingArticle> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.updateArticle(marketingArticles, id, input);
  };

  /// Super-admin only: delete a marketing article by id.
  public shared ({ caller }) func deleteArticle(
    id : Nat,
  ) : async MarketingTypes.Result<()> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.deleteArticle(marketingArticles, id);
  };

  /// Super-admin only: publish a marketing article (set isPublished =
  /// true). Refreshes `updatedAt`.
  public shared ({ caller }) func publishArticle(
    id : Nat,
  ) : async MarketingTypes.Result<MarketingTypes.MarketingArticle> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    await BlogAdminLib.publishArticle(
      marketingArticles, id,
      bufferPushResults, nextBufferPushId, bufferCredentials, transform,
    );
  };

  /// Super-admin only: unpublish a marketing article (set isPublished =
  /// false). Refreshes `updatedAt`.
  public shared ({ caller }) func unpublishArticle(
    id : Nat,
  ) : async MarketingTypes.Result<MarketingTypes.MarketingArticle> {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.unpublishArticle(marketingArticles, id);
  };

  /// Super-admin only: list all marketing articles for the admin view
  /// (including drafts), newest-first by createdAt.
  public query ({ caller }) func listAdminArticles() : async [MarketingTypes.MarketingArticle] {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id, _)) id == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.listAdminArticles(marketingArticles);
  };

  /// Super-admin only: get a single marketing article by id (admin
  /// view — includes drafts).
  public query ({ caller }) func getAdminArticle(
    id : Nat,
  ) : async ?MarketingTypes.MarketingArticle {
    let isSuperAdmin = switch (masterRoleSelections.entries().next()) {
      case (?(id2, _)) id2 == caller;
      case null false;
    };
    if (not isSuperAdmin) Runtime.trap("Super admin only");
    BlogAdminLib.getAdminArticle(marketingArticles, id);
  };

  /// Public query: list published marketing articles for the /resources
  /// hub. No auth — crawlable. Returns only articles with isPublished =
  /// true, newest-first by updatedAt.
  public query func listPublishedArticles() : async [MarketingTypes.MarketingArticle] {
    BlogAdminLib.listPublishedArticles(marketingArticles);
  };

  /// Public query: fetch a single published marketing article by slug.
  /// No auth — crawlable. Returns null when no published article matches
  /// (the frontend renders a 404).
  public query func getPublishedArticleBySlug(
    slug : Text,
  ) : async ?MarketingTypes.MarketingArticle {
    BlogAdminLib.getPublishedArticleBySlug(marketingArticles, slug);
  };
};
