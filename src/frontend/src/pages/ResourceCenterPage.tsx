import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { JSX } from "react";

import { Breadcrumb } from "@/components/Breadcrumb";
import type { BreadcrumbItem } from "@/components/Breadcrumb";
import { FaqAccordion } from "@/components/FaqAccordion";
import type { FaqAccordionItem } from "@/components/FaqAccordion";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoMeta } from "@/components/seo/SeoMeta";
import {
  useGetComplianceDocBySlug,
  useListComplianceDocs,
} from "@/hooks/use-data-vault";
import { useListArticles, useListFaqs } from "@/hooks/use-seo-content";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { useI18nStore } from "@/stores/i18n-store";
import type { ComplianceDoc, ComplianceDocCategory } from "@/types/data-vault";
import type {
  Article,
  ArticleCategory,
  BilingualText,
  FaqItem,
} from "@/types/seo-content";

/**
 * ResourceCenterPage — SEO Resource Center landing page.
 *
 * Surfaces patient guides, article categories, and health FAQs targeting
 * Kenyan health queries across Nairobi, Mombasa, Kwale, Diani, Kilifi,
 * Kisumu, Nakuru, and the Coast Region. Bilingual EN/SW throughout.
 */

const ARTICLE_CATEGORIES: ArticleCategory[] = [
  "hospitalEmergency",
  "shaFunding",
  "telemedicineTriage",
  "pharmacyDiagnostics",
  "patientGuide",
];

const CATEGORY_LABEL_KEYS: Record<ArticleCategory, TranslationKey> = {
  hospitalEmergency: "seo.category.hospitalEmergency",
  shaFunding: "seo.category.shaFunding",
  telemedicineTriage: "seo.category.telemedicineTriage",
  pharmacyDiagnostics: "seo.category.pharmacyDiagnostics",
  patientGuide: "seo.category.patientGuide",
};

/**
 * Ordered compliance categories displayed in the Compliance & Regulation
 * section. Each entry maps to its i18n title/summary key, used as a fallback
 * when the backend fetch is loading or returns no doc for that category.
 */
const COMPLIANCE_CATEGORIES: ComplianceDocCategory[] = [
  "dpa2019",
  "digitalHealthAct2023",
  "shaPrivacy",
  "aiTriageGovernance",
  "apiLayerReference",
];

const COMPLIANCE_TITLE_KEYS: Record<ComplianceDocCategory, TranslationKey> = {
  dpa2019: "compliance.dpa2019.title",
  digitalHealthAct2023: "compliance.digitalHealthAct2023.title",
  shaPrivacy: "compliance.shaPrivacy.title",
  aiTriageGovernance: "compliance.aiTriageGovernance.title",
  apiLayerReference: "compliance.apiLayerReference.title",
};

const COMPLIANCE_SUMMARY_KEYS: Record<ComplianceDocCategory, TranslationKey> = {
  dpa2019: "compliance.dpa2019.summary",
  digitalHealthAct2023: "compliance.digitalHealthAct2023.summary",
  shaPrivacy: "compliance.shaPrivacy.summary",
  aiTriageGovernance: "compliance.aiTriageGovernance.summary",
  apiLayerReference: "compliance.apiLayerReference.summary",
};

function pick(
  text: BilingualText | undefined,
  locale: "english" | "swahili",
): string {
  if (!text) return "";
  return locale === "swahili" ? text.sw || text.en : text.en || text.sw;
}

export function ResourceCenterPage(): JSX.Element {
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<ArticleCategory | null>(
    null,
  );

  const articlesQuery = useListArticles();
  const faqsQuery = useListFaqs();
  const complianceQuery = useListComplianceDocs();
  const [activeComplianceSlug, setActiveComplianceSlug] = useState<
    string | null
  >(null);
  const complianceDetailQuery = useGetComplianceDocBySlug(
    activeComplianceSlug ?? undefined,
  );

  const articles = articlesQuery.data ?? [];
  const faqs = faqsQuery.data ?? [];
  const complianceDocs = complianceQuery.data ?? [];

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a: Article) => {
      if (activeCategory && a.category !== activeCategory) return false;
      if (!q) return true;
      const title = pick(a.title, locale).toLowerCase();
      const summary = pick(a.summary, locale).toLowerCase();
      return title.includes(q) || summary.includes(q) || a.slug.includes(q);
    });
  }, [articles, search, activeCategory, locale]);

  const faqAccordionItems: FaqAccordionItem[] = useMemo(
    () =>
      faqs.map((f: FaqItem) => ({
        question: pick(f.question, locale),
        answer: pick(f.answer, locale),
      })),
    [faqs, locale],
  );

  /**
   * Group compliance docs by category, preserving the COMPLIANCE_CATEGORIES
   * order and keeping ALL docs that share a category (a category may have
   * more than one doc — e.g. the apiLayerReference category surfaces both
   * the AWS API Layer reference and the Terraform blueprint as separate
   * clickable cards). Categories with no docs are kept as empty arrays so
   * the i18n fallback card still renders for them.
   */
  const complianceDocsByCategory = useMemo(() => {
    const map = new Map<ComplianceDocCategory, ComplianceDoc[]>();
    for (const cat of COMPLIANCE_CATEGORIES) map.set(cat, []);
    for (const doc of complianceDocs) {
      const bucket = map.get(doc.category);
      if (bucket) bucket.push(doc);
    }
    return map;
  }, [complianceDocs]);

  /**
   * Flatten the grouped docs into a single ordered list of cards. Each
   * entry carries its category (for the i18n fallback when the bucket is
   * empty) and the doc itself (null when no doc exists for that slot).
   */
  const complianceCards = useMemo(() => {
    const cards: Array<{
      key: string;
      category: ComplianceDocCategory;
      doc: ComplianceDoc | null;
    }> = [];
    for (const cat of COMPLIANCE_CATEGORIES) {
      const bucket = complianceDocsByCategory.get(cat) ?? [];
      if (bucket.length === 0) {
        cards.push({ key: cat, category: cat, doc: null });
        continue;
      }
      for (const doc of bucket) {
        cards.push({ key: `${cat}-${doc.slug}`, category: cat, doc });
      }
    }
    return cards;
  }, [complianceDocsByCategory]);

  const activeComplianceDoc = complianceDetailQuery.data ?? null;

  const complianceFaqItems: FaqAccordionItem[] = useMemo(() => {
    if (!activeComplianceDoc) return [];
    return activeComplianceDoc.faqItems.map((f: FaqItem) => ({
      question: pick(f.question, locale),
      answer: pick(f.answer, locale),
    }));
  }, [activeComplianceDoc, locale]);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: t("seo.breadcrumb.resources") },
  ];

  const medicalOrganizationLd = {
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: "Phelp Health",
    url: "https://phelp.health/resources",
    description:
      "Universal health access platform offering 24/7 telemedicine, emergency ambulance dispatch, SHA medical coverage integration, and hospital bill gap-funding across Kenya.",
    areaServed: [
      { "@type": "AdministrativeArea", name: "Nairobi" },
      { "@type": "AdministrativeArea", name: "Mombasa" },
      { "@type": "AdministrativeArea", name: "Kwale" },
      { "@type": "AdministrativeArea", name: "Diani" },
      { "@type": "AdministrativeArea", name: "Kilifi" },
      { "@type": "AdministrativeArea", name: "Kisumu" },
      { "@type": "AdministrativeArea", name: "Nakuru" },
      { "@type": "AdministrativeArea", name: "Coast Region" },
    ],
    availableService: [
      { "@type": "MedicalService", name: "24/7 Telemedicine Consultations" },
      { "@type": "MedicalService", name: "Emergency Ambulance Dispatch" },
      { "@type": "MedicalService", name: "SHA Medical Coverage Integration" },
      { "@type": "MedicalService", name: "Hospital Bill Gap-Funding" },
      { "@type": "MedicalService", name: "Pharmacy & Diagnostics Network" },
      { "@type": "MedicalService", name: "AI Symptom Triage" },
    ],
  };

  const keywords =
    "patient guides Kenya, health FAQs Kenya, SHA funding Kenya, telemedicine Kenya, emergency ambulance Nairobi, hospital bill gap-funding, pharmacy diagnostics Mombasa, mwongozo wa afya, maswali ya afya Kenya, huduma ya dharura Kenya";

  const isLoading = articlesQuery.isLoading || faqsQuery.isLoading;
  const isSwahili = locale === "swahili";

  return (
    <>
      <SeoMeta
        title="Phelp Health Resource Center | Patient Guides & Health FAQs Kenya"
        description="Explore Kenyan patient guides, health FAQs, hospital emergency tips, SHA funding steps, telemedicine triage, and pharmacy diagnostics for Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru & Coast Region. Mwongozo wa afya kwa wagonjwa nchini Kenya."
        canonicalUrl="/resources"
        ogImage="/assets/generated/hero-illustration.dim_1200x800.png"
        ogType="website"
        geoPlacename="Kenya"
        geoPosition="-1.2864;36.8172"
        keywords={keywords}
      />
      <JsonLd data={medicalOrganizationLd} />

      <div className="bg-background">
        {/* Breadcrumb */}
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <Breadcrumb items={breadcrumbItems} />
        </div>

        {/* Hero */}
        <section
          className="bg-resource-hero mt-4"
          aria-labelledby="resource-hero-title"
        >
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <h1
              id="resource-hero-title"
              className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
            >
              {t("nav.resources")}
            </h1>
            <p className="text-muted-foreground mt-4 max-w-2xl text-base sm:text-lg">
              {isSwahili
                ? "Pata mwongozo wa wagonjwa, maswali ya mara kwa mara kuhusu afya, na rasilimali za SHA, telemedicine, na huduma za dharura nchini Kenya."
                : "Find patient guides, health FAQs, and resources on SHA funding, telemedicine, and emergency care across Kenya."}
            </p>

            <div className="bg-resource-search mt-8 max-w-2xl">
              <label htmlFor="resource-search" className="sr-only">
                {isSwahili ? "Tafuta mwongozo" : "Search guides"}
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="resource-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isSwahili
                      ? "Tafuta mwongozo wa afya..."
                      : "Search health guides..."
                  }
                  className="w-full rounded-xl border border-input bg-card py-3 pl-12 pr-4 text-base text-foreground shadow-subtle outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
                  data-ocid="resource.search_input"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Compliance & Regulation */}
        <section
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
          aria-labelledby="compliance-section-title"
        >
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="compliance-section-title"
                  className="font-display text-2xl font-bold text-foreground sm:text-3xl"
                >
                  {t("compliance.section.title")}
                </h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  {t("compliance.section.subtitle")}
                </p>
              </div>
            </div>

            {complianceQuery.isLoading ? (
              <div
                className="mt-8 flex items-center justify-center gap-3 py-12 text-muted-foreground"
                data-ocid="compliance.loading_state"
              >
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>
                  {isSwahili
                    ? "Inapakia nyaraka za uzingatishaji..."
                    : "Loading compliance documents..."}
                </span>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {complianceCards.map((card, idx) => {
                  const { category: cat, doc } = card;
                  const title = doc
                    ? pick(doc.title, locale)
                    : t(COMPLIANCE_TITLE_KEYS[cat]);
                  const summary = doc
                    ? pick(doc.summary, locale)
                    : t(COMPLIANCE_SUMMARY_KEYS[cat]);
                  return (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => setActiveComplianceSlug(doc?.slug ?? null)}
                      disabled={!doc}
                      data-ocid={`compliance.card.${idx}`}
                      className="seo-card-enter group flex flex-col items-start gap-3 rounded-2xl border border-border bg-background p-6 text-left transition hover:border-primary/50 hover:shadow-subtle focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="font-display text-lg font-semibold text-foreground group-hover:text-primary">
                        {title}
                      </span>
                      <p className="line-clamp-3 text-sm text-muted-foreground">
                        {summary}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-primary">
                        {t("compliance.viewDetails")}
                        <ArrowRight
                          className="h-4 w-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Compliance doc detail overlay */}
        {activeComplianceSlug && (
          <section
            className="mx-auto max-w-4xl px-4 pb-12 sm:px-6 sm:pb-16"
            aria-labelledby="compliance-detail-title"
            data-ocid="compliance.detail"
          >
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <button
                type="button"
                onClick={() => setActiveComplianceSlug(null)}
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                data-ocid="compliance.back_button"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("compliance.backToList")}
              </button>

              {complianceDetailQuery.isLoading ? (
                <div
                  className="mt-8 flex items-center justify-center gap-3 py-12 text-muted-foreground"
                  data-ocid="compliance.detail.loading_state"
                >
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>
                    {isSwahili ? "Inapakia nyaraka..." : "Loading document..."}
                  </span>
                </div>
              ) : complianceDetailQuery.isError || !activeComplianceDoc ? (
                <div
                  className="mt-8 rounded-2xl border border-dashed border-border bg-background py-12 text-center"
                  data-ocid="compliance.detail.error_state"
                >
                  <FileText
                    className="mx-auto h-10 w-10 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-4 font-medium text-foreground">
                    {isSwahili ? "Hati haipatikani" : "Document unavailable"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isSwahili
                      ? "Tafadhali jaribu tena baadaye."
                      : "Please try again later."}
                  </p>
                </div>
              ) : (
                <article className="mt-6">
                  <h2
                    id="compliance-detail-title"
                    className="font-display text-2xl font-bold text-foreground sm:text-3xl"
                  >
                    {pick(activeComplianceDoc.title, locale)}
                  </h2>
                  <p className="text-muted-foreground mt-3 text-base">
                    {pick(activeComplianceDoc.summary, locale)}
                  </p>
                  <div className="prose prose-sm mt-6 max-w-none whitespace-pre-line text-foreground">
                    {pick(activeComplianceDoc.body, locale)}
                  </div>

                  {complianceFaqItems.length > 0 && (
                    <div className="mt-8">
                      <h3 className="font-display text-lg font-semibold text-foreground">
                        {isSwahili
                          ? "Maswali ya Mara kwa Mara"
                          : "Frequently Asked Questions"}
                      </h3>
                      <div className="mt-4">
                        <FaqAccordion items={complianceFaqItems} />
                      </div>
                    </div>
                  )}
                </article>
              )}
            </div>
          </section>
        )}

        {/* Category cards */}
        <section
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
          aria-labelledby="resource-categories-title"
        >
          <h2
            id="resource-categories-title"
            className="font-display text-2xl font-bold text-foreground sm:text-3xl"
          >
            {isSwahili ? "Rasilimali kwa Kategoria" : "Resources by Category"}
          </h2>
          <p className="text-muted-foreground mt-2 max-w-2xl">
            {isSwahili
              ? "Chagua kategoria kuona mwongozo unaohusiana."
              : "Choose a category to see related guides."}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ARTICLE_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) => (prev === cat ? null : cat))
                  }
                  aria-pressed={isActive}
                  data-ocid={`resource.category_card.${cat}`}
                  className={`bg-resource-category-card seo-card-enter group flex flex-col items-start gap-3 rounded-2xl border p-6 text-left transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                    isActive
                      ? "border-primary ring-2 ring-primary"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-lg font-semibold text-foreground">
                    {t(CATEGORY_LABEL_KEYS[cat])}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
                    {isActive
                      ? isSwahili
                        ? "Ona zote"
                        : "Show all"
                      : isSwahili
                        ? "Soma zaidi"
                        : "Explore"}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent patient guides */}
        <section
          className="bg-muted/30 border-y border-border"
          aria-labelledby="resource-guides-title"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="resource-guides-title"
                  className="font-display text-2xl font-bold text-foreground sm:text-3xl"
                >
                  {isSwahili ? "Mwongozo wa Wagonjwa" : "Patient Guides"}
                </h2>
                <p className="text-muted-foreground mt-2 max-w-2xl">
                  {isSwahili
                    ? "Nakala za hivi karibuni za mwongozo wa afya."
                    : "Recent health guidance articles."}
                </p>
              </div>
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className="text-sm font-medium text-primary hover:underline"
                  data-ocid="resource.clear_filter_button"
                >
                  {isSwahili ? "Ondoa kichujio" : "Clear filter"}
                </button>
              )}
            </div>

            {isLoading ? (
              <div
                className="mt-8 flex items-center justify-center gap-3 py-16 text-muted-foreground"
                data-ocid="resource.loading_state"
              >
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>
                  {isSwahili ? "Inapakia mwongozo..." : "Loading guides..."}
                </span>
              </div>
            ) : filteredArticles.length === 0 ? (
              <div
                className="mt-8 rounded-2xl border border-dashed border-border bg-card py-16 text-center"
                data-ocid="resource.empty_state"
              >
                <FileText
                  className="mx-auto h-10 w-10 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="mt-4 font-medium text-foreground">
                  {isSwahili
                    ? "Hakuna mwongozo uliopatikana"
                    : "No guides found"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {search || activeCategory
                    ? isSwahili
                      ? "Jaribu kutafuta neno lingine au ondoa kichujio."
                      : "Try a different search or clear the filter."
                    : isSwahili
                      ? "Mwongozo mpya utaongezwa hivi karibuni."
                      : "New guides will be added soon."}
                </p>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredArticles.map((article, idx) => (
                  <Link
                    key={article.slug}
                    to="/resources/$slug"
                    params={{ slug: article.slug }}
                    className="bg-resource-guide-card seo-card-enter group flex flex-col rounded-2xl border border-border bg-card p-6 transition hover:border-primary/50 hover:shadow-subtle focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    data-ocid={`resource.guide_card.${idx}`}
                  >
                    <span className="bg-resource-tag inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium text-primary">
                      {t(CATEGORY_LABEL_KEYS[article.category])}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-semibold text-foreground group-hover:text-primary">
                      {pick(article.title, locale)}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                      {pick(article.summary, locale)}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-primary">
                      {isSwahili ? "Soma zaidi" : "Read more"}
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FAQ */}
        {faqAccordionItems.length > 0 && (
          <section
            className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16"
            aria-labelledby="resource-faq-title"
          >
            <h2
              id="resource-faq-title"
              className="font-display text-2xl font-bold text-foreground sm:text-3xl"
            >
              {t("seo.faq.title")}
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              {isSwahili
                ? "Majibu ya maswali ya mara kwa mara kuhusu afya nchini Kenya."
                : "Answers to common health questions in Kenya."}
            </p>
            <div className="mt-8">
              <FaqAccordion items={faqAccordionItems} />
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default ResourceCenterPage;
