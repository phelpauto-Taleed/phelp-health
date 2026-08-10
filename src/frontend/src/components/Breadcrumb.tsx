import { useT } from "@/hooks/use-t";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
/**
 * Breadcrumb — shared breadcrumb navigation. Uses the `breadcrumb-trail` CSS
 * class already defined in index.css. Renders a Home link followed by each
 * item, separated by a chevron. The last item is rendered as plain text
 * (current page); earlier items are TanStack Router Links.
 */
import type { JSX } from "react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
}: { items: BreadcrumbItem[] }): JSX.Element {
  const t = useT();
  const home = { label: t("seo.breadcrumb.home"), href: "/" };

  const all = [home, ...items];

  return (
    <nav
      aria-label="Breadcrumb"
      className="breadcrumb-trail"
      data-ocid="breadcrumb"
    >
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {all.map((item, idx) => {
          const isLast = idx === all.length - 1;
          return (
            <li
              key={`${item.label}-${idx}`}
              className="flex items-center gap-1.5"
            >
              {idx > 0 && (
                <ChevronRight
                  className="text-muted-foreground/60 size-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.href ? (
                <span
                  className="text-muted-foreground font-medium"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-ocid={`breadcrumb.link.${idx}`}
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumb;
