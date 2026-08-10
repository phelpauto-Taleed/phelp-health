// SEO content domain types.
//
// Stores bilingual (EN/SW) articles, FAQ items, and regional directory
// configuration for the Phelp Health Resource Center. All content is
// public-queryable (no auth) so it can be crawled for SEO. The Language
// variant (#english | #swahili) is reused from types/common.mo.

import Common "common";

module {
  public type ArticleId = Nat;
  public type Timestamp = Common.Timestamp;
  public type Language = Common.Language;
  public type GeoPoint = Common.GeoPoint;

  /// A bilingual text field. The frontend selects the active language at
  /// render time; both strings are stored so a single record serves EN and
  /// SW audiences without duplicate rows.
  public type BilingualText = {
    en : Text;
    sw : Text;
  };

  /// A single FAQ entry with bilingual question + answer.
  public type FaqItem = {
    question : BilingualText;
    answer : BilingualText;
  };

  /// Content category for an article. Drives the FAQ-by-category and
  /// article-listing filters. Variants mirror the SEO keyword clusters:
  /// hospital/emergency, SHA/funding, telemedicine/triage, pharmacy/diagnostics.
  public type ArticleCategory = {
    #hospitalEmergency;
    #shaFunding;
    #telemedicineTriage;
    #pharmacyDiagnostics;
    #patientGuide;
  };

  /// A published SEO article. `slug` is the URL-safe identifier used in the
  /// canonical route (e.g. /resources/<slug>). `relatedSlugs` links sibling
  /// articles for internal linking / "related reading" sections.
  public type Article = {
    id : ArticleId;
    slug : Text;
    title : BilingualText;
    summary : BilingualText;
    body : BilingualText;
    category : ArticleCategory;
    faqItems : [FaqItem];
    relatedSlugs : [Text];
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  /// A regional directory landing-page configuration. `slug` is the URL-safe
  /// region identifier (e.g. "kwale", "diani", "coast-region"). `geoPoint`
  /// is the representative centroid used for nearby-facility queries.
  public type RegionalDirectory = {
    slug : Text;
    displayName : BilingualText;
    geoPoint : GeoPoint;
    description : BilingualText;
  };

  /// Result type alias for this domain.
  public type Result<T> = Common.Result<T, Common.Error>;
};
