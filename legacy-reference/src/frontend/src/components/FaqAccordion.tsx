import { ChevronDown } from "lucide-react";
/**
 * FaqAccordion — shared FAQ accordion. Uses the `bg-faq-panel`,
 * `bg-faq-trigger`, and `bg-faq-content` CSS classes already defined in
 * index.css. Local useState controls expand/collapse; only one item open at a
 * time is allowed (clicking an open item closes it).
 */
import { type JSX, useId, useState } from "react";

export interface FaqAccordionItem {
  question: string;
  answer: string;
}

export function FaqAccordion({
  items,
}: { items: FaqAccordionItem[] }): JSX.Element {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const baseId = useId();

  if (items.length === 0) return <></>;

  return (
    <div className="flex flex-col gap-3" data-ocid="faq.accordion">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const btnId = `${baseId}-trigger-${idx}`;
        const panelId = `${baseId}-panel-${idx}`;
        return (
          <div
            key={`${item.question}-${idx}`}
            className="bg-faq-panel overflow-hidden rounded-xl border border-border"
            data-ocid={`faq.panel.${idx}`}
          >
            <h3>
              <button
                type="button"
                id={btnId}
                aria-controls={panelId}
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="bg-faq-trigger flex w-full items-center justify-between gap-3 px-5 py-4 text-left focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2"
                data-ocid={`faq.trigger.${idx}`}
              >
                <span className="font-display text-sm font-semibold text-foreground">
                  {item.question}
                </span>
                <ChevronDown
                  className={`text-muted-foreground size-4 shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <section
              id={panelId}
              aria-labelledby={btnId}
              hidden={!isOpen}
              className="bg-faq-content px-5 pb-4 pt-1 text-sm text-muted-foreground"
              data-ocid={`faq.content.${idx}`}
            >
              {item.answer}
            </section>
          </div>
        );
      })}
    </div>
  );
}

export default FaqAccordion;
