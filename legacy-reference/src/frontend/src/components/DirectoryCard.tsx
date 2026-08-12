import { MapPin, Phone } from "lucide-react";
/**
 * DirectoryCard — shared card for hospital / ambulance directory listings.
 * Uses the `bg-directory-card` CSS class already defined in index.css.
 *
 * Layout: name (heading), region pill, services list, contact row. Designed
 * for the regional hospital and ambulance directory pages.
 */
import type { JSX } from "react";

export interface DirectoryCardProps {
  name: string;
  region: string;
  services?: string[];
  contact?: string;
}

export function DirectoryCard({
  name,
  region,
  services,
  contact,
}: DirectoryCardProps): JSX.Element {
  return (
    <article
      className="bg-directory-card seo-card-enter rounded-xl border border-border p-5"
      data-ocid="directory.card"
    >
      <header className="flex items-start justify-between gap-3">
        <h3 className="font-display text-base font-semibold text-foreground">
          {name}
        </h3>
      </header>

      <div className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="text-primary size-4 shrink-0" aria-hidden="true" />
        <span>{region}</span>
      </div>

      {services && services.length > 0 && (
        <ul
          className="mt-3 flex flex-wrap gap-1.5"
          data-ocid="directory.card.services"
        >
          {services.map((s) => (
            <li
              key={s}
              className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-0.5 text-xs font-medium"
            >
              {s}
            </li>
          ))}
        </ul>
      )}

      {contact && (
        <div className="mt-4 flex items-center gap-1.5 text-sm">
          <Phone className="text-primary size-4 shrink-0" aria-hidden="true" />
          <a
            href={`tel:${contact.replace(/\s+/g, "")}`}
            className="text-primary hover:underline"
            data-ocid="directory.card.contact"
          >
            {contact}
          </a>
        </div>
      )}
    </article>
  );
}

export default DirectoryCard;
