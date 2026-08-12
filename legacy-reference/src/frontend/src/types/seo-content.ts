/**
 * seo-content.ts — local frontend types mirroring the backend SEO content
 * contract. The generated `backend.d.ts` does not yet expose the seo-content
 * mixin methods, so callers cast the actor via
 * `actor as unknown as SeoContentActor` (see hooks/use-seo-content.ts).
 *
 * These types intentionally match the Candid shapes in the backend contract:
 *   BilingualText { en: Text; sw: Text }
 *   FaqItem { question: BilingualText; answer: BilingualText }
 *   ArticleCategory variant union
 *   Article { id: Nat; slug: Text; ...; createdAt: Timestamp; updatedAt: Timestamp }
 *   RegionalDirectory { slug: Text; displayName: BilingualText; geoPoint: GeoPoint; description: BilingualText }
 *
 * `Nat` maps to `number` and `Timestamp` (nanoseconds since epoch) maps to
 * `number` on the frontend, matching the rest of the codebase.
 */

export interface BilingualText {
  en: string;
  sw: string;
}

export interface FaqItem {
  question: BilingualText;
  answer: BilingualText;
}

export type ArticleCategory =
  | "hospitalEmergency"
  | "shaFunding"
  | "telemedicineTriage"
  | "pharmacyDiagnostics"
  | "patientGuide";

export interface Article {
  id: number;
  slug: string;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText;
  category: ArticleCategory;
  faqItems: FaqItem[];
  relatedSlugs: string[];
  createdAt: number;
  updatedAt: number;
}

export interface RegionalDirectory {
  slug: string;
  displayName: BilingualText;
  geoPoint: { latE7: number; lngE7: number };
  description: BilingualText;
}
