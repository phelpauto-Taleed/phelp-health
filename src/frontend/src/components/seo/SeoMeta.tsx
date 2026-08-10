/**
 * SeoMeta — imperative document.head manager for SEO + social + geo meta.
 *
 * Mounts once per page (or per route) and reactively updates head tags as the
 * component's props change on navigation. Each managed tag carries a
 * `data-seo` attribute so we can find/update/remove it without disturbing
 * tags owned by other systems (theme-color, manifest, favicons, etc.).
 *
 * Tags managed:
 *   document.title
 *   meta[name=description]
 *   link[rel=canonical]
 *   meta[property=og:title|og:description|og:image|og:url|og:type]
 *   meta[name=twitter:card|twitter:title|twitter:description|twitter:image]
 *   meta[name=geo.region]            (always "KE")
 *   meta[name=geo.placename]
 *   meta[name=geo.position]
 *   meta[name=ICBM]
 *   meta[name=keywords]
 *
 * Tags whose value is undefined/null/empty are removed (so a page that does
 * not pass `keywords` does not leave a stale keywords tag from the previous
 * page).
 */
import { useEffect } from "react";

export interface SeoMetaProps {
  title: string;
  description: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: string;
  geoPlacename?: string;
  geoPosition?: string;
  keywords?: string;
}

type TagKind = "meta" | "link";

interface TagSpec {
  kind: TagKind;
  /** Attribute used to find the tag: "name" or "property" or "rel". */
  keyAttr: "name" | "property" | "rel";
  keyVal: string;
  /** Content attribute holding the value (meta) — ignored for link (uses href). */
  contentAttr?: "content" | "href";
}

const SEO_ATTR = "data-seo";

const TAG_SPECS: TagSpec[] = [
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "description",
    contentAttr: "content",
  },
  { kind: "link", keyAttr: "rel", keyVal: "canonical", contentAttr: "href" },
  {
    kind: "meta",
    keyAttr: "property",
    keyVal: "og:title",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "property",
    keyVal: "og:description",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "property",
    keyVal: "og:image",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "property",
    keyVal: "og:url",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "property",
    keyVal: "og:type",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "twitter:card",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "twitter:title",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "twitter:description",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "twitter:image",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "geo.region",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "geo.placename",
    contentAttr: "content",
  },
  {
    kind: "meta",
    keyAttr: "name",
    keyVal: "geo.position",
    contentAttr: "content",
  },
  { kind: "meta", keyAttr: "name", keyVal: "ICBM", contentAttr: "content" },
  { kind: "meta", keyAttr: "name", keyVal: "keywords", contentAttr: "content" },
];

function findTag(spec: TagSpec): HTMLElement | null {
  const selector =
    spec.kind === "link"
      ? `link[${spec.keyAttr}="${spec.keyVal}"][${SEO_ATTR}]`
      : `meta[${spec.keyAttr}="${spec.keyVal}"][${SEO_ATTR}]`;
  return document.head.querySelector(selector);
}

function upsertTag(spec: TagSpec, value: string): void {
  const attr = spec.contentAttr ?? "content";
  let el = findTag(spec);
  if (!el) {
    el = document.createElement(spec.kind);
    el.setAttribute(spec.keyAttr, spec.keyVal);
    el.setAttribute(SEO_ATTR, "");
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function removeTag(spec: TagSpec): void {
  const el = findTag(spec);
  if (el) el.remove();
}

export function SeoMeta({
  title,
  description,
  canonicalUrl,
  ogImage,
  ogType = "website",
  geoPlacename,
  geoPosition,
  keywords,
}: SeoMetaProps): null {
  useEffect(() => {
    if (title) document.title = title;

    // description
    if (description) {
      upsertTag(TAG_SPECS[0], description);
    } else {
      removeTag(TAG_SPECS[0]);
    }

    // canonical
    if (canonicalUrl) {
      upsertTag(TAG_SPECS[1], canonicalUrl);
    } else {
      removeTag(TAG_SPECS[1]);
    }

    // og:title
    upsertTag(TAG_SPECS[2], title);
    // og:description
    if (description) {
      upsertTag(TAG_SPECS[3], description);
    } else {
      removeTag(TAG_SPECS[3]);
    }
    // og:image
    if (ogImage) {
      upsertTag(TAG_SPECS[4], ogImage);
    } else {
      removeTag(TAG_SPECS[4]);
    }
    // og:url
    if (canonicalUrl) {
      upsertTag(TAG_SPECS[5], canonicalUrl);
    } else {
      removeTag(TAG_SPECS[5]);
    }
    // og:type
    upsertTag(TAG_SPECS[6], ogType);

    // twitter:card (always summary_large_image when an image is present)
    upsertTag(TAG_SPECS[7], ogImage ? "summary_large_image" : "summary");
    // twitter:title
    upsertTag(TAG_SPECS[8], title);
    // twitter:description
    if (description) {
      upsertTag(TAG_SPECS[9], description);
    } else {
      removeTag(TAG_SPECS[9]);
    }
    // twitter:image
    if (ogImage) {
      upsertTag(TAG_SPECS[10], ogImage);
    } else {
      removeTag(TAG_SPECS[10]);
    }

    // geo.region — always KE for this Kenya-focused product
    upsertTag(TAG_SPECS[11], "KE");
    // geo.placename
    if (geoPlacename) {
      upsertTag(TAG_SPECS[12], geoPlacename);
    } else {
      removeTag(TAG_SPECS[12]);
    }
    // geo.position
    if (geoPosition) {
      upsertTag(TAG_SPECS[13], geoPosition);
      // ICBM mirrors geo.position (lat, lng) per legacy geo convention
      upsertTag(TAG_SPECS[14], geoPosition);
    } else {
      removeTag(TAG_SPECS[13]);
      removeTag(TAG_SPECS[14]);
    }
    // keywords
    if (keywords) {
      upsertTag(TAG_SPECS[15], keywords);
    } else {
      removeTag(TAG_SPECS[15]);
    }
  }, [
    title,
    description,
    canonicalUrl,
    ogImage,
    ogType,
    geoPlacename,
    geoPosition,
    keywords,
  ]);

  return null;
}

export default SeoMeta;
