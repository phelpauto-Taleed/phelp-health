import type { Ambulance } from "@/backend";
/**
 * RegionalAmbulanceDirectoryPage — full regional ambulance services
 * directory page (e.g. /ambulance/mombasa).
 *
 * Reads the `$region` route param, fetches the regional directory metadata
 * via `useListRegions` and the ambulances serving that region via
 * `useListAmbulancesByRegion`, then renders:
 *   - SeoMeta with a keyword-targeted title, local-search description,
 *     canonical URL, OG tags, geo.region=KE, geo.placename, geo.position,
 *     ICBM, and bilingual keywords (incl. Swahili voice-search terms).
 *   - EmergencyService JSON-LD via JsonLd (service type, coverage, 24/7).
 *   - BreadcrumbList JSON-LD via JsonLd (Home > Ambulance > Region).
 *   - A hero section using `bg-directory-hero` with the region name +
 *     description (locale-aware) and stat pills using `bg-directory-stat`.
 *   - Breadcrumb navigation using the shared Breadcrumb component.
 *   - A 2-column grid of DirectoryCards using `bg-directory-card`.
 *   - A link to the "What to Do in a Medical Emergency" patient guide.
 *
 * All visible text is bilingual EN/SW via `useT()` and the i18n dictionary.
 * Loading and empty states are handled gracefully.
 */
import { Breadcrumb } from "@/components/Breadcrumb";
import type { BreadcrumbItem } from "@/components/Breadcrumb";
import { DirectoryCard } from "@/components/DirectoryCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoMeta } from "@/components/seo/SeoMeta";
import {
  useListAmbulancesByRegion,
  useListRegions,
} from "@/hooks/use-seo-content";
import { useT } from "@/hooks/use-t";
import { useI18nStore } from "@/stores/i18n-store";
import type { RegionalDirectory } from "@/types/seo-content";
import { Link, useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  Ambulance as AmbulanceIcon,
  Clock,
  Loader2,
} from "lucide-react";
import type { JSX } from "react";

/** Patient guide slug for the "What to Do in a Medical Emergency" article. */
const EMERGENCY_GUIDE_SLUG = "medical-emergency-ambulance-dispatch-kwale-coast";

/** Canonical origin for SEO tags. Falls back to window.location.origin at runtime. */
const SITE_ORIGIN =
  typeof window !== "undefined" && window.location
    ? window.location.origin
    : "https://phelp.health";

/**
 * Convert a RegionalDirectory.geoPoint (latE7 / lngE7, fixed-point degrees
 * scaled by 1e7) into a "lat,lng" string for geo.position / ICBM meta tags.
 * Returns an empty string when the geoPoint is missing or zeroed.
 */
function formatGeoPosition(
  geo: RegionalDirectory["geoPoint"] | undefined,
): string {
  if (!geo) return "";
  const lat = geo.latE7 / 1e7;
  const lng = geo.lngE7 / 1e7;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return "";
  if (lat === 0 && lng === 0) return "";
  return `${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/** Title-case a region slug (e.g. "mombasa" -> "Mombasa") for fallback labels. */
function titleCaseSlug(slug: string): string {
  return slug
    .split(/[-_]/)
    .map((part) =>
      part.length > 0 ? part[0].toUpperCase() + part.slice(1) : part,
    )
    .join(" ");
}

/** Build the localized display name for a region, falling back to the slug. */
function regionDisplayName(
  region: RegionalDirectory | undefined,
  locale: "english" | "swahili",
  slug: string,
): string {
  if (region?.displayName) {
    return locale === "swahili" ? region.displayName.sw : region.displayName.en;
  }
  return titleCaseSlug(slug);
}

/** Build the localized description for a region. */
function regionDescription(
  region: RegionalDirectory | undefined,
  locale: "english" | "swahili",
): string {
  if (!region?.description) return "";
  return locale === "swahili" ? region.description.sw : region.description.en;
}

/** Derive a human-readable services list for an ambulance unit. */
function ambulanceServices(
  unit: Ambulance,
  locale: "english" | "swahili",
): string[] {
  const services: string[] = [];
  const statusLabel =
    locale === "swahili" ? "Huduma ya Dharura" : "Emergency Response";
  services.push(statusLabel);
  if (unit.attendantName) {
    const attendantLabel = locale === "swahili" ? "Muuguzi" : "Attendant";
    services.push(`${attendantLabel}: ${unit.attendantName}`);
  }
  if (unit.driverName) {
    const driverLabel = locale === "swahili" ? "Dereva" : "Driver";
    services.push(`${driverLabel}: ${unit.driverName}`);
  }
  return services;
}

/** Derive a contact string for an ambulance unit (unit id + plate). */
function ambulanceContact(unit: Ambulance): string {
  const parts: string[] = [];
  if (unit.unitId) parts.push(`Unit ${unit.unitId}`);
  if (unit.registrationPlate) parts.push(unit.registrationPlate);
  return parts.join(" · ");
}

export function RegionalAmbulanceDirectoryPage(): JSX.Element {
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const { region: regionParam } = useParams({ strict: false });
  const regionSlug = typeof regionParam === "string" ? regionParam : "";

  // Fetch regional directory metadata (all regions, then filter by slug).
  const regionsQuery = useListRegions();
  const ambulancesQuery = useListAmbulancesByRegion(regionSlug || undefined);

  const regions = regionsQuery.data ?? [];
  const regionMeta: RegionalDirectory | undefined = regions.find(
    (r) => r.slug === regionSlug,
  );
  const ambulances = ambulancesQuery.data ?? [];

  const regionName = regionDisplayName(regionMeta, locale, regionSlug);
  const description = regionDescription(regionMeta, locale);
  const geoPosition = formatGeoPosition(regionMeta?.geoPoint);
  const canonicalUrl = `${SITE_ORIGIN}/ambulance/${regionSlug}`;

  // SEO strings — keyword-targeted title + local-search-intent description.
  const seoTitle = `Emergency Ambulance Services in ${regionName} | Phelp Health Kenya`;
  const seoDescription =
    locale === "swahili"
      ? `Huduma za ambulansi ya dharura huko ${regionName}, Kenya. Ambulansi ya dharura karibu nami, utumaji wa ambulansi wa saa 24/7. Pata usaidizi wa haraka wa dharura na Phelp Health.`
      : `Emergency ambulance services in ${regionName}, Kenya. Emergency ambulance near me, 24/7 ambulance dispatch. Get fast emergency response with Phelp Health.`;
  const seoKeywords =
    locale === "swahili"
      ? `ambulansi ya dharura ${regionName}, ambulansi karibu, utumaji wa ambulansi 24/7, huduma ya dharura ${regionName}, Phelp Health, ambulansi Kenya, emergency ambulance ${regionName}`
      : `emergency ambulance ${regionName}, ambulance near me, 24/7 ambulance dispatch, emergency response ${regionName}, Phelp Health, ambulance services Kenya, Ambulance ya dharura ${regionName}`;

  // Breadcrumb items: Home > Ambulance > Region
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: t("emergency.title"), href: "/ambulances" },
    { label: regionName },
  ];

  // EmergencyService JSON-LD structured data.
  const emergencyServiceLd = {
    "@context": "https://schema.org",
    "@type": "EmergencyService",
    name: `Phelp Health Ambulance Services — ${regionName}`,
    description: seoDescription,
    url: canonicalUrl,
    areaServed: {
      "@type": "AdministrativeArea",
      name: regionName,
      containedInPlace: {
        "@type": "Country",
        name: "Kenya",
      },
    },
    provider: {
      "@type": "MedicalOrganization",
      name: "Phelp Health",
      url: SITE_ORIGIN,
      telephone: "+254700000000",
    },
    serviceType:
      locale === "swahili"
        ? "Huduma ya Ambulansi ya Dharura"
        : "Emergency Ambulance Service",
    availableService: {
      "@type": "MedicalProcedure",
      name:
        locale === "swahili"
          ? "Utumaji wa Ambulansi wa Saa 24/7"
          : "24/7 Ambulance Dispatch",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "00:00",
      closes: "23:59",
    },
  };

  // BreadcrumbList JSON-LD structured data.
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("seo.breadcrumb.home"),
        item: SITE_ORIGIN,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("emergency.title"),
        item: `${SITE_ORIGIN}/ambulances`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: regionName,
        item: canonicalUrl,
      },
    ],
  };

  const isLoading =
    regionsQuery.isLoading ||
    ambulancesQuery.isLoading ||
    (!regionsQuery.data && regionsQuery.isFetching);
  const ambulanceCount = ambulances.length;

  return (
    <div className="bg-background min-h-screen">
      <SeoMeta
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={canonicalUrl}
        ogType="website"
        geoPlacename={regionName}
        geoPosition={geoPosition}
        keywords={seoKeywords}
      />
      <JsonLd data={emergencyServiceLd} />
      <JsonLd data={breadcrumbLd} />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Breadcrumb navigation */}
        <Breadcrumb items={breadcrumbItems} />

        {/* Hero section */}
        <section
          className="bg-directory-hero seo-card-enter mt-6 rounded-2xl border border-border p-6 sm:p-10"
          data-ocid="ambulance_directory.hero"
        >
          <div className="flex items-start gap-3">
            <span
              className="bg-directory-region-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              data-ocid="ambulance_directory.hero.region_pill"
            >
              <AmbulanceIcon className="size-3.5" aria-hidden="true" />
              {t("emergency.title")}
            </span>
          </div>

          <h1
            className="font-display mt-4 text-3xl font-bold text-foreground sm:text-4xl"
            data-ocid="ambulance_directory.hero.title"
          >
            {t("seo.directory.ambulanceIn").replace("{region}", regionName)}
          </h1>

          {description && (
            <p
              className="mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg"
              data-ocid="ambulance_directory.hero.description"
            >
              {description}
            </p>
          )}

          {/* Stat pills */}
          <div
            className="mt-6 flex flex-wrap gap-3"
            data-ocid="ambulance_directory.hero.stats"
          >
            <div
              className="bg-directory-stat inline-flex items-center gap-2 rounded-xl px-4 py-2.5"
              data-ocid="ambulance_directory.hero.stat.count"
            >
              <AmbulanceIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {isLoading
                  ? "—"
                  : `${ambulanceCount} ${
                      locale === "swahili"
                        ? ambulanceCount === 1
                          ? "ambulansi"
                          : "ambulansi"
                        : ambulanceCount === 1
                          ? "ambulance"
                          : "ambulances"
                    }`}
              </span>
            </div>
            <div
              className="bg-directory-stat inline-flex items-center gap-2 rounded-xl px-4 py-2.5"
              data-ocid="ambulance_directory.hero.stat.availability"
            >
              <Clock className="size-4 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {locale === "swahili"
                  ? "Huduma ya saa 24/7"
                  : "24/7 availability"}
              </span>
            </div>
          </div>
        </section>

        {/* Ambulance listings */}
        <section
          className="mt-10"
          data-ocid="ambulance_directory.listings"
          aria-label={t("seo.directory.ambulanceIn").replace(
            "{region}",
            regionName,
          )}
        >
          <h2
            className="font-display text-xl font-semibold text-foreground sm:text-2xl"
            data-ocid="ambulance_directory.listings.title"
          >
            {locale === "swahili"
              ? `Ambulansi zinazopatikana katika ${regionName}`
              : `Available ambulances in ${regionName}`}
          </h2>

          {isLoading ? (
            <div
              className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16"
              data-ocid="ambulance_directory.loading_state"
            >
              <Loader2
                className="text-primary size-6 animate-spin"
                aria-hidden="true"
              />
              <p className="text-sm text-muted-foreground">
                {locale === "swahili"
                  ? "Inapakia ambulansi..."
                  : "Loading ambulances..."}
              </p>
            </div>
          ) : ambulanceCount === 0 ? (
            <div
              className="mt-6 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center"
              data-ocid="ambulance_directory.empty_state"
            >
              <AlertCircle
                className="text-muted-foreground size-6"
                aria-hidden="true"
              />
              <p className="font-medium text-foreground">
                {locale === "swahili"
                  ? "Hakuna ambulansi zilizoorodhwa katika eneo hili kwa sasa."
                  : "No ambulances listed in this region yet."}
              </p>
              <p className="max-w-md text-sm text-muted-foreground">
                {locale === "swahili"
                  ? "Kwa dharura, tuma ambulansi moja kwa moja kupitia kituo cha dharura cha Phelp Health."
                  : "For emergencies, dispatch an ambulance directly through the Phelp Health emergency center."}
              </p>
              <Link
                to="/ambulances"
                className="bg-primary text-primary-foreground mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors hover:opacity-90"
                data-ocid="ambulance_directory.empty_state.cta"
              >
                <AmbulanceIcon className="size-4" aria-hidden="true" />
                {locale === "swahili"
                  ? "Tuma Ambulansi ya Dharura"
                  : t("emergency.dispatch")}
              </Link>
            </div>
          ) : (
            <div
              className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
              data-ocid="ambulance_directory.listings.grid"
            >
              {ambulances.map((unit) => (
                <DirectoryCard
                  key={String(unit.id)}
                  name={
                    locale === "swahili"
                      ? `Ambulansi ${unit.unitId}`
                      : `Ambulance ${unit.unitId}`
                  }
                  region={regionName}
                  services={ambulanceServices(unit, locale)}
                  contact={ambulanceContact(unit)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Patient guide link */}
        <section
          className="mt-12 rounded-2xl border border-border bg-card p-6 sm:p-8"
          data-ocid="ambulance_directory.guide"
        >
          <h2
            className="font-display text-lg font-semibold text-foreground sm:text-xl"
            data-ocid="ambulance_directory.guide.title"
          >
            {locale === "swahili"
              ? "Nini cha kufanya katika dharura ya matibabu"
              : "What to Do in a Medical Emergency"}
          </h2>
          <p
            className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base"
            data-ocid="ambulance_directory.guide.description"
          >
            {locale === "swahili"
              ? "Jifunze hatua za harafa za kuchukua wakati wa dharura ya matibabu — kutoka kwa huduma ya kwanza hadi utumaji wa ambulansi."
              : "Learn the immediate steps to take during a medical emergency — from first aid to ambulance dispatch."}
          </p>
          <Link
            to="/resources/$slug"
            params={{ slug: EMERGENCY_GUIDE_SLUG }}
            className="bg-primary text-primary-foreground mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors hover:opacity-90"
            data-ocid="ambulance_directory.guide.link"
          >
            {t("seo.category.patientGuide")}
          </Link>
        </section>
      </div>
    </div>
  );
}

export default RegionalAmbulanceDirectoryPage;
