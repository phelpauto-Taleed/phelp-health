/**
 * JsonLd — injects a Schema.org JSON-LD <script> tag into document.head.
 *
 * Each instance owns exactly one script tag, identified by a unique
 * per-instance `data-jsonld-id` attribute (derived from React's useId()).
 * On cleanup or re-render, an instance removes ONLY its own previous script —
 * never scripts owned by sibling JsonLd components on the same page. This lets
 * a page render multiple JsonLd components (e.g. MedicalOrganization +
 * FAQPage + BreadcrumbList) without one clobbering the others.
 *
 * Supports any Schema.org object or array of objects (MedicalOrganization,
 * EmergencyService, Hospital, FAQPage, BreadcrumbList, etc.).
 */
import { useEffect, useId } from "react";

export type JsonLdData = Record<string, unknown> | Record<string, unknown>[];

const JSONLD_ID_ATTR = "data-jsonld-id";

export function JsonLd({ data }: { data: JsonLdData }): null {
  // Stable, unique-per-instance id. SSR-safe (useId returns a deterministic
  // value on the server and the same value after hydration).
  const instanceId = useId();

  useEffect(() => {
    // Remove only the previous script owned by THIS instance (if any).
    const previous = document.head.querySelector(
      `script[type="application/ld+json"][${JSONLD_ID_ATTR}="${instanceId}"]`,
    );
    if (previous) {
      previous.remove();
    }

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute(JSONLD_ID_ATTR, instanceId);
    script.text = JSON.stringify(data);
    document.head.appendChild(script);

    return () => {
      // On unmount, remove only this instance's script.
      const own = document.head.querySelector(
        `script[type="application/ld+json"][${JSONLD_ID_ATTR}="${instanceId}"]`,
      );
      if (own) {
        own.remove();
      }
    };
  }, [data, instanceId]);

  return null;
}

export default JsonLd;
