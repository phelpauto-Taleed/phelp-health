// Blog admin domain logic — admin CRUD for marketing articles.
//
// Implements the create / update / delete / publish / unpublish / list /
// get lifecycle for marketing blog articles. A parallel
// `marketingArticles` Map is used (NOT the seeded `seoArticles` Map) so
// the read-only seeded patient guides are not broken. The admin can
// draft AI-generated posts, publish them to the public /resources hub,
// and unpublish them later.
//
// All admin-write endpoints are super-admin only (guardSuperAdmin). The
// public-read endpoints (listPublishedArticles for published articles)
// are open so the /resources hub can render published marketing articles
// alongside the seeded patient guides.

import Array "mo:core/Array";
import Debug "mo:core/Debug";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Time "mo:core/Time";

import OutCall "mo:caffeineai-http-outcalls/outcall";

import MarketingTypes "../types/marketing-hub";
import BufferLib "../lib/buffer";

module {
  public type MarketingArticle = MarketingTypes.MarketingArticle;
  public type Result<T> = MarketingTypes.Result<T>;
  public type BufferPushResult = MarketingTypes.BufferPushResult;

  /// Create a new marketing article (draft by default). Assigns the next
  /// id and timestamps. The `isPublished` flag from the input is honored
  /// so the admin can publish on create.
  public func createArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    nextArticleId : { var next : Nat },
    input : MarketingTypes.MarketingArticleInput,
  ) : Result<MarketingArticle> {
    let id = nextArticleId.next;
    nextArticleId.next := id + 1;
    let now = Int.abs(Time.now());
    let article : MarketingArticle = {
      id;
      slug = input.slug;
      title = input.title;
      summary = input.summary;
      body = input.body;
      category = input.category;
      faqItems = input.faqItems;
      relatedSlugs = input.relatedSlugs;
      isPublished = input.isPublished;
      autoPublishEnabled = input.autoPublishEnabled;
      authorId = input.authorId;
      createdAt = now;
      updatedAt = now;
    };
    articles.add(id, article);
    #ok(article);
  };

  /// Update an existing marketing article. Refreshes `updatedAt`.
  public func updateArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    id : Nat,
    input : MarketingTypes.MarketingArticleInput,
  ) : Result<MarketingArticle> {
    switch (articles.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : MarketingArticle = {
          existing with
          slug = input.slug;
          title = input.title;
          summary = input.summary;
          body = input.body;
          category = input.category;
          faqItems = input.faqItems;
          relatedSlugs = input.relatedSlugs;
          isPublished = input.isPublished;
          autoPublishEnabled = input.autoPublishEnabled;
          authorId = input.authorId;
          updatedAt = Int.abs(Time.now());
        };
        articles.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// Delete a marketing article by id.
  public func deleteArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    id : Nat,
  ) : Result<()> {
    switch (articles.get(id)) {
      case null #err(#notFound);
      case (?_) {
        articles.remove(id);
        #ok(());
      };
    };
  };

  /// Publish a marketing article (set isPublished = true). Refreshes
  /// `updatedAt`. When the article has `autoPublishEnabled = true`, a
  /// Buffer push is triggered after the publish flag is set so the
  /// article is auto-pushed to social media. The Buffer push is
  /// best-effort: failures are swallowed (the article is still
  /// published) so a Buffer outage never blocks publication. The
  /// caller supplies the bufferPushResults map, nextBufferPushId
  /// counter, bufferCredentials record, and the http outcall
  /// transform so the auto-publish trigger can record the push
  /// result. The Buffer push uses the article title (English) as the
  /// post content and the article slug as the only hashtag.
  public func publishArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    id : Nat,
    bufferPushResults : Map.Map<Nat, BufferPushResult>,
    nextBufferPushId : { var next : Nat },
    bufferCredentials : { var value : MarketingTypes.BufferCredentials },
    transform : OutCall.Transform,
  ) : async Result<MarketingArticle> {
    switch (articles.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : MarketingArticle = {
          existing with
          isPublished = true;
          updatedAt = Int.abs(Time.now());
        };
        articles.add(id, updated);
        // Auto-publish trigger: when the article opted into
        // auto-publish, push a social post to Buffer. Best-effort —
        // failures are swallowed so a Buffer outage never blocks
        // publication of the article itself.
        if (updated.autoPublishEnabled) {
          let content = updated.title.en;
          let hashtags = ["#" # updated.slug];
          try {
            let pushResult = await BufferLib.pushPostToBuffer(
              bufferCredentials,
              0, // postId = 0 (no linked SocialPost for auto-publish)
              content,
              hashtags,
              null, // scheduledDate = null (publish now)
              transform,
            );
            switch (pushResult) {
              case (#ok(bufferResult)) {
                // BufferLib.pushPostToBuffer returns id = 0; assign the
                // real id here so the bufferPushResults map keys stay
                // unique and monotonic.
                let id2 = nextBufferPushId.next;
                nextBufferPushId.next := id2 + 1;
                let recorded : BufferPushResult = {
                  bufferResult with
                  id = id2;
                };
                bufferPushResults.add(id2, recorded);
              };
              case (#err(_)) {
                // Buffer push failed (e.g. no credentials configured) —
                // swallow so the article is still published.
                Debug.print("[blog-admin] auto-publish Buffer push returned err");
              };
            };
          } catch (e) {
            // Swallow the error — the article is still published.
            Debug.print("[blog-admin] auto-publish Buffer push failed: " # e.message());
          };
        };
        #ok(updated);
      };
    };
  };

  /// Unpublish a marketing article (set isPublished = false). Refreshes
  /// `updatedAt`.
  public func unpublishArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    id : Nat,
  ) : Result<MarketingArticle> {
    switch (articles.get(id)) {
      case null #err(#notFound);
      case (?existing) {
        let updated : MarketingArticle = {
          existing with
          isPublished = false;
          updatedAt = Int.abs(Time.now());
        };
        articles.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// List all marketing articles for the admin view (including drafts),
  /// newest-first by createdAt.
  public func listAdminArticles(
    articles : Map.Map<Nat, MarketingArticle>,
  ) : [MarketingArticle] {
    let arr = articles.values().toArray();
    arr.sort(func(a, b) {
      if (a.createdAt > b.createdAt) #less else if (a.createdAt < b.createdAt) #greater else #equal;
    });
  };

  /// Get a single marketing article by id (admin view — includes
  /// drafts).
  public func getAdminArticle(
    articles : Map.Map<Nat, MarketingArticle>,
    id : Nat,
  ) : ?MarketingArticle {
    articles.get(id);
  };

  /// List published marketing articles for the public /resources hub.
  /// Returns only articles with isPublished = true, newest-first by
  /// updatedAt. Public — no auth.
  public func listPublishedArticles(
    articles : Map.Map<Nat, MarketingArticle>,
  ) : [MarketingArticle] {
    let arr = articles.values().toArray();
    let published = arr.filter(func(a : MarketingArticle) : Bool { a.isPublished });
    published.sort(func(a, b) {
      if (a.updatedAt > b.updatedAt) #less else if (a.updatedAt < b.updatedAt) #greater else #equal;
    });
  };

  /// Get a single published marketing article by slug. Returns null
  /// when no published article matches. Public — no auth.
  public func getPublishedArticleBySlug(
    articles : Map.Map<Nat, MarketingArticle>,
    slug : Text,
  ) : ?MarketingArticle {
    let arr = articles.values().toArray();
    arr.find(func(a : MarketingArticle) : Bool { a.isPublished and a.slug == slug });
  };
};
