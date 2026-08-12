import type { BranchEntry, GeoPoint, Hospital } from "@/backend";
import { Breadcrumb } from "@/components/Breadcrumb";
import { DirectoryCard } from "@/components/DirectoryCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoMeta } from "@/components/seo/SeoMeta";
import {
  useListHospitalsByRegion,
  useListRegions,
} from "@/hooks/use-seo-content";
import { useT } from "@/hooks/use-t";
import { isVerified } from "@/lib/verification-status";
import { useI18nStore } from "@/stores/i18n-store";
import { Link, useParams } from "@tanstack/react-router";
import {
  Building2,
  FileText,
  Loader2,
  MapPin,
  Navigation,
  Stethoscope,
} from "lucide-react";
import type { JSX } from "react";

/**
 * RegionalHospitalDirectoryPage — full SEO-optimized regional hospital
 * directory (e.g. /hospitals/nairobi). Reads the `$region` route param,
 * fetches hospitals for that region plus regional directory metadata,
 * renders a hero with stat pills, breadcrumb navigation, a 2-column
 * grid of DirectoryCards, JSON-LD for each hospital + a BreadcrumbList,
 * and a localized Swahili/English resource-center link block.
 */
export function RegionalHospitalDirectoryPage(): JSX.Element {
  const t = useT();
  const { region } = useParams({ strict: false });
  const regionSlug = typeof region === "string" ? region : "";

  const locale = useI18nStore((s) => s.locale);
  const isSw = locale === "swahili";

  const hospitalsQuery = useListHospitalsByRegion(regionSlug);
  const regionsQuery = useListRegions();

  const hospitals = (hospitalsQuery.data ?? []) as Hospital[];
  const regions = (regionsQuery.data ?? []) as unknown as RegionalDirectory[];
  const regionMeta = regions.find(
    (r) => slugify(r.slug ?? r.displayName?.en ?? "") === regionSlug,
  );

  const displayName = pickBilingual(regionMeta?.displayName, regionSlug, isSw);
  const description = pickBilingual(regionMeta?.description, "", isSw);

  const lat = regionMeta?.geoPoint
    ? Number(regionMeta.geoPoint.latE7) / 1e7
    : undefined;
  const lng = regionMeta?.geoPoint
    ? Number(regionMeta.geoPoint.lngE7) / 1e7
    : undefined;
  const geoPosition = lat != null && lng != null ? `${lat},${lng}` : undefined;

  const hospitalCount = hospitals.length;
  const verifiedCount = hospitals.filter((h) =>
    isVerified(h.verificationStatus),
  ).length;
  const branchCount = hospitals.reduce(
    (sum, h) => sum + (h.branches?.length ?? 0),
    0,
  );

  const title = isSw
    ? `Hospitali Bora huko ${displayName} | Phelp Health Kenya`
    : `Best Hospitals in ${displayName} | Phelp Health Kenya`;

  const metaDescription = isSw
    ? `Pata orodha ya hospitali bora huko ${displayName}, Kenya. Huduma za dharura, SHA, na wagonjwa wa nje. Pata maelezo ya kuwasiliana na maelekezo ya kufika.`
    : `Find the best hospitals in ${displayName}, Kenya. Emergency services, SHA coverage, outpatient care, contacts and directions. Verified listings for fast access to healthcare.`;

  const keywords = isSw
    ? `hospitali ${displayName}, hospitali Kenya, huduma za afya ${displayName}, SHA ${displayName}, dharura ${displayName}, madaktari ${displayName}, kliniki ${displayName}, afya ${displayName}`
    : `hospitals in ${displayName}, best hospital ${displayName} Kenya, ${displayName} hospital directory, SHA hospital ${displayName}, emergency care ${displayName}, doctors ${displayName}, healthcare ${displayName}, clinic ${displayName}`;

  const canonicalUrl = `/hospitals/${regionSlug}`;
  const ogImage = "/assets/generated/hero-illustration.dim_1200x800.png";

  const breadcrumbItems = [
    { label: t("seo.breadcrumb.home"), href: "/" },
    { label: t("seo.breadcrumb.hospitals"), href: "/resources" },
    { label: displayName },
  ];

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: `https://phelp.health${item.href}` } : {}),
    })),
  };

  const hospitalLdList = hospitals.map((h) => {
    const gps = h.gps?.[0];
    const hLat = gps ? Number(gps.latE7) / 1e7 : undefined;
    const hLng = gps ? Number(gps.lngE7) / 1e7 : undefined;
    const services = (h.branches ?? []).map((b) => b.name);
    return {
      "@context": "https://schema.org",
      "@type": "Hospital",
      name: h.name,
      address: {
        "@type": "PostalAddress",
        addressRegion: h.region,
        addressCountry: "KE",
      },
      ...(hLat != null && hLng != null
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: hLat,
              longitude: hLng,
            },
          }
        : {}),
      ...(services.length > 0 ? { medicalSpecialty: services } : {}),
    };
  });

  const resourceGuides = [
    {
      href: "/resources/how-to-use-sha-level-4-5-hospitals-kenya",
      titleEn: "How to Use SHA at Level 4 & 5 Hospitals in Kenya",
      titleSw: "Jinsi ya Kutumia SHA kwenye Hospitali za Level 4 & 5 Kenya",
      descEn:
        "Step-by-step guide to accessing Social Health Authority coverage at county and sub-county hospitals.",
      descSw:
        "Mwongozo wa hatua kwa hatua wa kupata huduma ya SHA kwenye hospitali za kaunti.",
    },
    {
      href: "/resources/medical-emergency-ambulance-dispatch-kwale-coast",
      titleEn: "When to Call an Emergency Ambulance in Kenya",
      titleSw: "Wakati wa Kupiga Simu ya Ambulansi ya Dharura Kenya",
      descEn:
        "Recognise the warning signs that mean you should call for an ambulance immediately.",
      descSw:
        "Tambua ishara za onyo zinazomaanisha unapaswa kupiga simu ya ambulansi mara moja.",
    },
  ];

  return (
    <div className="bg-background min-h-screen">
      <SeoMeta
        title={title}
        description={metaDescription}
        canonicalUrl={canonicalUrl}
        ogImage={ogImage}
        ogType="website"
        geoPlacename={displayName}
        geoPosition={geoPosition}
        keywords={keywords}
      />
      <JsonLd data={breadcrumbLd} />
      {hospitalLdList.map((ld) => (
        <JsonLd key={`hospital-ld-${ld.name}`} data={ld} />
      ))}

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav className="breadcrumb-trail mb-6" aria-label="Breadcrumb">
          <Breadcrumb items={breadcrumbItems} />
        </nav>
      </div>

      {/* Hero */}
      <section className="bg-directory-hero border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex items-center gap-2 text-primary mb-3">
            <MapPin className="h-5 w-5" aria-hidden />
            <span className="font-mono text-sm uppercase tracking-wider">
              {isSw ? "Mkoa wa Kenya" : "Kenya Region"}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
            {t("seo.directory.hospitalsIn").replace("{region}", displayName)}
          </h1>
          {description ? (
            <p className="mt-4 max-w-3xl text-base text-muted-foreground sm:text-lg">
              {description}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <StatPill
              icon={<Building2 className="h-4 w-4" aria-hidden />}
              value={hospitalCount}
              labelEn="Hospitals"
              labelSw="Hospitali"
              isSw={isSw}
            />
            <StatPill
              icon={<Stethoscope className="h-4 w-4" aria-hidden />}
              value={branchCount}
              labelEn="Branches"
              labelSw="Tawi"
              isSw={isSw}
            />
            <StatPill
              icon={<Navigation className="h-4 w-4" aria-hidden />}
              value={verifiedCount}
              labelEn="Verified"
              labelSw="Imethibitishwa"
              isSw={isSw}
            />
            {geoPosition ? (
              <span className="bg-directory-region-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
                <MapPin className="h-4 w-4" aria-hidden />
                {geoPosition}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Listings */}
        {hospitalsQuery.isLoading ? (
          <div
            className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground"
            data-ocid="regional_hospital.loading_state"
          >
            <Loader2
              className="h-8 w-8 animate-spin text-primary"
              aria-hidden
            />
            <p className="font-body">
              {isSw ? "Inapakia hospitali..." : "Loading hospitals..."}
            </p>
          </div>
        ) : hospitals.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center"
            data-ocid="regional_hospital.empty_state"
          >
            <Building2
              className="h-12 w-12 text-muted-foreground"
              aria-hidden
            />
            <h2 className="font-display text-xl font-semibold text-foreground">
              {isSw
                ? `Hakuna hospitali zilizoorodheshwa huko ${displayName}`
                : `No hospitals listed in ${displayName} yet`}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {isSw
                ? "Tunafanya kazi kuongeza hospitali zaidi katika mkoa huu. Rudia tena hivi karibuni."
                : "We're working to add more hospitals in this region. Check back soon."}
            </p>
            <Link
              to="/resources"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-ocid="regional_hospital.empty_state.browse_all_link"
            >
              {isSw ? "Tazama Mikoa Yote" : "Browse All Regions"}
            </Link>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 gap-6 md:grid-cols-2"
            data-ocid="regional_hospital.list"
          >
            {hospitals.map((hospital, idx) => (
              <div
                key={hospital.id ?? `hospital-${idx}`}
                className="bg-directory-card seo-card-enter rounded-2xl border border-border p-5 shadow-subtle"
                data-ocid={`regional_hospital.card.${idx}`}
              >
                <DirectoryCard
                  name={hospital.name}
                  region={hospital.region}
                  services={(hospital.branches ?? []).map((b) => b.name)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Resource Center guides */}
        <section
          className="mt-16 border-t border-border pt-10"
          data-ocid="regional_hospital.resource_guides"
        >
          <div className="flex items-center gap-2 mb-6">
            <FileText className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="font-display text-2xl font-semibold text-foreground">
              {isSw ? "Miongozo ya Mgonjwa" : "Patient Guides"}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {resourceGuides.map((guide, idx) => (
              <Link
                key={guide.href}
                to={guide.href}
                className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-ocid={`regional_hospital.resource_guide.${idx}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-foreground group-hover:text-primary">
                    {isSw ? guide.titleSw : guide.titleEn}
                  </h3>
                  <FileText
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {isSw ? guide.descSw : guide.descEn}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Localized voice-search keyword block */}
        <section
          className="mt-12 rounded-2xl bg-muted/40 p-6"
          data-ocid="regional_hospital.voice_search_keywords"
          aria-label={
            isSw
              ? "Maneno muhimu ya utafutaji wa sauti"
              : "Voice search keywords"
          }
        >
          <h2 className="font-display text-lg font-semibold text-foreground mb-3">
            {isSw ? "Tafuta kwa Sauti" : "Search by Voice"}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            {isSw
              ? "Jaribu kuuliza kwa Kiswahili:"
              : "Try asking in Swahili for local results:"}
          </p>
          <ul className="flex flex-wrap gap-2">
            {voiceSearchPhrases(displayName, isSw).map((phrase) => (
              <li
                key={phrase}
                className="bg-directory-region-pill rounded-full px-3 py-1.5 text-sm font-medium text-foreground"
              >
                {phrase}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ---------- helpers ---------- */

type BilingualText = { en: string; sw: string };
type RegionalDirectory = {
  slug?: string;
  displayName?: BilingualText;
  description?: BilingualText;
  geoPoint?: GeoPoint;
};

function pickBilingual(
  field: BilingualText | undefined,
  fallback: string,
  isSw: boolean,
): string {
  if (!field) return fallback;
  return isSw
    ? field.sw || field.en || fallback
    : field.en || field.sw || fallback;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function voiceSearchPhrases(region: string, isSw: boolean): string[] {
  if (isSw) {
    return [
      `Hospitali karibu naimi ${region}`,
      `Namba ya hospitali ya dharura ${region}`,
      `Hospitali inayokubali SHA ${region}`,
      `Madaktari wanaopatikana ${region}`,
      `Ambulansi ya haraka ${region}`,
    ];
  }
  return [
    `Hospitali karibu nami ${region}`,
    `Emergency hospital number ${region}`,
    `SHA accredited hospital ${region}`,
    `Doctors available ${region}`,
    `Fast ambulance ${region}`,
  ];
}

function StatPill({
  icon,
  value,
  labelEn,
  labelSw,
  isSw,
}: {
  icon: JSX.Element;
  value: number;
  labelEn: string;
  labelSw: string;
  isSw: boolean;
}): JSX.Element {
  return (
    <span className="bg-directory-stat inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
      {icon}
      <span className="tabular-nums">{value}</span>
      <span className="font-normal text-muted-foreground">
        {isSw ? labelSw : labelEn}
      </span>
    </span>
  );
}

export default RegionalHospitalDirectoryPage;
