import { ArticleBody } from "@/components/ArticleBody";
import { Breadcrumb, type BreadcrumbItem } from "@/components/Breadcrumb";
import { FaqAccordion, type FaqAccordionItem } from "@/components/FaqAccordion";
import { SocialShareButtons } from "@/components/marketing/SocialShareButtons";
import { JsonLd, type JsonLdData } from "@/components/seo/JsonLd";
import { SeoMeta } from "@/components/seo/SeoMeta";
import { useGetArticleBySlug, useListArticles } from "@/hooks/use-seo-content";
import { useT } from "@/hooks/use-t";
import type { Locale } from "@/lib/i18n";
import { useI18nStore } from "@/stores/i18n-store";
import type { Article, BilingualText } from "@/types/seo-content";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import { type JSX, useMemo } from "react";

/**
 * ArticlePage — full individual SEO article page.
 *
 * Reads the `$slug` route param, fetches the article via the
 * `useGetArticleBySlug` React Query hook, and renders:
 *   - SeoMeta (title, summary, canonical /resources/$slug, OG tags, geo.region=KE)
 *   - FAQPage JSON-LD when the article has faqItems
 *   - BreadcrumbList JSON-LD (Home > Resources > Article title)
 *   - Breadcrumb navigation (Home > Resources > Article title)
 *   - ArticleBody with the locale-appropriate body
 *   - FaqAccordion with the article's FAQ items
 *   - Related articles section using bg-resource-guide-card
 *
 * All visible text is bilingual EN/SW via useT() + existing i18n keys. Loading
 * and not-found states are handled gracefully.
 */
function pickLocalized(text: BilingualText, locale: Locale): string {
  return locale === "swahili" ? text.sw : text.en;
}

function LoadingState(): JSX.Element {
  const t = useT();
  return (
    <div
      className="bg-background mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 px-4 py-24 sm:px-6"
      data-ocid="article.loading_state"
    >
      <Loader2
        className="text-primary size-8 animate-spin"
        aria-hidden="true"
      />
      <p className="text-muted-foreground text-sm">{t("common.loading")}</p>
    </div>
  );
}

function NotFoundState(): JSX.Element {
  const t = useT();
  return (
    <div
      className="bg-background mx-auto flex max-w-3xl flex-col items-center justify-center gap-5 px-4 py-24 text-center sm:px-6"
      data-ocid="article.not_found_state"
    >
      <div
        className="bg-primary/10 flex size-14 items-center justify-center rounded-full"
        aria-hidden="true"
      >
        <FileText className="text-primary size-7" />
      </div>
      <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
        {t("nav.resources")}
      </h1>
      <p className="text-muted-foreground max-w-md text-sm">
        {t("common.error")}
      </p>
      <Link
        to="/resources"
        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2"
        data-ocid="article.not_found_back_link"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("seo.breadcrumb.resources")}
      </Link>
    </div>
  );
}

export function ArticlePage(): JSX.Element {
  const { slug } = useParams({ strict: false });
  const t = useT();
  const locale = useI18nStore((s) => s.locale);

  const slugStr = typeof slug === "string" ? slug : undefined;
  const { data: article, isLoading, isError } = useGetArticleBySlug(slugStr);
  const { data: allArticles } = useListArticles();

  const canonicalUrl = useMemo(
    () =>
      slugStr
        ? `${typeof window !== "undefined" ? window.location.origin : ""}/resources/${slugStr}`
        : undefined,
    [slugStr],
  );

  const currentUrl = useMemo(
    () =>
      typeof window !== "undefined"
        ? window.location.href
        : (canonicalUrl ?? ""),
    [canonicalUrl],
  );

  // Related articles resolved from relatedSlugs against the full article list.
  const related = useMemo<Article[]>(() => {
    if (!article?.relatedSlugs?.length || !allArticles?.length) return [];
    const bySlug = new Map(allArticles.map((a) => [a.slug, a]));
    const out: Article[] = [];
    for (const s of article.relatedSlugs) {
      const found = bySlug.get(s);
      if (found && found.slug !== article.slug) out.push(found);
    }
    return out;
  }, [article, allArticles]);

  // ---- Loading / error / not-found guards ----
  if (isLoading) return <LoadingState />;
  if (isError || !article) return <NotFoundState />;

  const localizedTitle = pickLocalized(article.title, locale);
  const localizedSummary = pickLocalized(article.summary, locale);
  const localizedBody = pickLocalized(article.body, locale);

  // ---- Breadcrumb (Home > Resources > Article title) ----
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: t("seo.breadcrumb.resources"), href: "/resources" },
    { label: localizedTitle },
  ];

  // ---- FAQPage JSON-LD (only when faqItems exist) ----
  const faqJsonLd: JsonLdData | null =
    article.faqItems && article.faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faqItems.map((item) => ({
            "@type": "Question",
            name: pickLocalized(item.question, locale),
            acceptedAnswer: {
              "@type": "Answer",
              text: pickLocalized(item.answer, locale),
            },
          })),
        }
      : null;

  // ---- BreadcrumbList JSON-LD ----
  const breadcrumbJsonLd: JsonLdData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("seo.breadcrumb.home"),
        item: `${typeof window !== "undefined" ? window.location.origin : ""}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("seo.breadcrumb.resources"),
        item: `${typeof window !== "undefined" ? window.location.origin : ""}/resources`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: localizedTitle,
        item: canonicalUrl,
      },
    ],
  };

  // ---- FAQ accordion items (localized) ----
  const faqAccordionItems: FaqAccordionItem[] = (article.faqItems ?? []).map(
    (item) => ({
      question: pickLocalized(item.question, locale),
      answer: pickLocalized(item.answer, locale),
    }),
  );

  return (
    <div className="bg-background" data-ocid="article.page">
      <SeoMeta
        title={localizedTitle}
        description={localizedSummary}
        canonicalUrl={canonicalUrl}
        ogType="article"
      />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      <JsonLd data={breadcrumbJsonLd} />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {/* Breadcrumb */}
        <div className="mb-8" data-ocid="article.breadcrumb">
          <Breadcrumb items={breadcrumbItems} />
        </div>

        {/* Article header */}
        <header className="mb-8" data-ocid="article.header">
          <h1 className="font-display text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            {localizedTitle}
          </h1>
          {localizedSummary && (
            <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
              {localizedSummary}
            </p>
          )}
        </header>

        {/* Article body */}
        <div className="mb-12" data-ocid="article.content">
          <ArticleBody body={localizedBody} />
        </div>

        {/* FAQ section */}
        {faqAccordionItems.length > 0 && (
          <section
            className="mb-12"
            data-ocid="article.faq_section"
            aria-labelledby="article-faq-heading"
          >
            <h2
              id="article-faq-heading"
              className="font-display mb-5 text-2xl font-bold text-foreground"
            >
              {t("seo.faq.title")}
            </h2>
            <FaqAccordion items={faqAccordionItems} />
          </section>
        )}

        {/* Social share buttons */}
        <div className="mb-12" data-ocid="article.share_section">
          <SocialShareButtons
            title={localizedTitle}
            summary={localizedSummary}
            url={currentUrl}
          />
        </div>

        {/* Related articles */}
        {related.length > 0 && (
          <section
            className="border-border border-t pt-10"
            data-ocid="article.related_section"
            aria-labelledby="article-related-heading"
          >
            <h2
              id="article-related-heading"
              className="font-display mb-5 text-2xl font-bold text-foreground"
            >
              {t("seo.breadcrumb.resources")}
            </h2>
            <div
              className="grid gap-4 sm:grid-cols-2"
              data-ocid="article.related_list"
            >
              {related.map((rel, idx) => (
                <Link
                  key={rel.slug}
                  to="/resources/$slug"
                  params={{ slug: rel.slug }}
                  className="bg-resource-guide-card seo-card-enter group block rounded-xl border border-border p-5 transition-smooth hover:shadow-crimson focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2"
                  data-ocid={`article.related_item.${idx}`}
                >
                  <h3 className="font-display text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {pickLocalized(rel.title, locale)}
                  </h3>
                  <p className="text-muted-foreground mt-2 line-clamp-2 text-sm">
                    {pickLocalized(rel.summary, locale)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Back to resources */}
        <div
          className="border-border mt-12 border-t pt-8"
          data-ocid="article.footer"
        >
          <Link
            to="/resources"
            className="text-primary hover:text-primary/80 inline-flex items-center gap-2 text-sm font-semibold transition-colors focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2"
            data-ocid="article.back_link"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t("seo.breadcrumb.resources")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ArticlePage;
