// SEO content public API mixin.
//
// All methods are public query (no auth) so the content can be crawled for
// SEO. Delegates to lib/seo-content.mo. Uses the documented lazy-seeding
// pattern (transient `seeded` flag, seeded on first query call) to avoid the
// M0014 enhanced-migration constraint that blocks actor-scope for loops at
// init time. The articles and regions maps are stable `let` fields owned by
// main.mo; this mixin seeds them on first access and then serves queries.

import Map "mo:core/Map";
import Time "mo:core/Time";

import Common "../types/common";
import SeoTypes "../types/seo-content";
import HospitalizationTypes "../types/hospitalization";
import AmbulanceTypes "../types/ambulance";
import SeoContentLib "../lib/seo-content";

mixin (
  articles : Map.Map<SeoTypes.ArticleId, SeoTypes.Article>,
  regions : Map.Map<Text, SeoTypes.RegionalDirectory>,
  hospitals : Map.Map<Common.HospitalId, HospitalizationTypes.Hospital>,
  ambulances : Map.Map<Common.AmbulanceId, AmbulanceTypes.Ambulance>,
) {
  // Lazy-seeding flag (M0014 workaround). Transient so it resets on every
  // (re)start; the first query call seeds the articles + regions maps if they
  // are empty, then flips the flag so subsequent calls skip seeding.
  transient let seeded : { var value : Bool } = { var value = false };
  // Article id counter for seeding. Transient because the seeded articles
  // persist in the stable `articles` map; on a fresh start the counter resets
  // and seeding is skipped (the articles already exist).
  transient let nextArticleId : { var next : Nat } = { var next = 1 };

  // Seed articles + regions on first query call. Idempotent: the lib's
  // seedArticles / seedRegions skip slugs that already exist.
  func ensureSeeded() {
    if (not seeded.value) {
      SeoContentLib.seedArticles(articles, nextArticleId);
      SeoContentLib.seedRegions(regions);
      seeded.value := true;
    };
  };

  /// List all published SEO articles. Public query, no auth — crawlable.
  public query func listArticles() : async [SeoTypes.Article] {
    ensureSeeded();
    SeoContentLib.listArticles(articles);
  };

  /// Fetch a single article by URL slug. Public query, no auth — crawlable.
  public query func getArticleBySlug(slug : Text) : async ?SeoTypes.Article {
    ensureSeeded();
    SeoContentLib.getArticleBySlug(articles, slug);
  };

  /// List all FAQ items across all articles (for FAQPage JSON-LD schema).
  /// Public query, no auth — crawlable.
  public query func listFaqs() : async [SeoTypes.FaqItem] {
    ensureSeeded();
    SeoContentLib.listFaqs(articles);
  };

  /// List FAQ items filtered by article category. Public query, no auth.
  public query func listFaqsByCategory(
    category : SeoTypes.ArticleCategory,
  ) : async [SeoTypes.FaqItem] {
    ensureSeeded();
    SeoContentLib.listFaqsByCategory(articles, category);
  };

  /// List all configured regional directories. Public query, no auth —
  /// crawlable. Drives auto-generated regional landing pages.
  public query func listRegions() : async [SeoTypes.RegionalDirectory] {
    ensureSeeded();
    SeoContentLib.listRegions(regions);
  };

  /// Filter hospitals by region slug, leveraging the existing hospitals map.
  /// Public query, no auth — crawlable. Used by /hospitals/<region-slug>.
  public query func listHospitalsByRegion(
    regionSlug : Text,
  ) : async [HospitalizationTypes.Hospital] {
    ensureSeeded();
    SeoContentLib.listHospitalsByRegion(hospitals, regionSlug);
  };

  /// Filter ambulances by region slug, leveraging the existing ambulances map.
  /// Public query, no auth — crawlable. Used by /ambulance/<region-slug>.
  public query func listAmbulancesByRegion(
    regionSlug : Text,
  ) : async [AmbulanceTypes.Ambulance] {
    ensureSeeded();
    SeoContentLib.listAmbulancesByRegion(ambulances, regionSlug);
  };
};
