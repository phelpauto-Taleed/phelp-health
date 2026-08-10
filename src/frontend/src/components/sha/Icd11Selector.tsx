import { useIcd11Search, useValidateIcd11Code } from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import type { Icd11Code } from "@/types/new-features";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";

interface Icd11SelectorProps {
  value?: string;
  onChange: (code: Icd11Code | null) => void;
  label?: string;
  required?: boolean;
  className?: string;
  "data-ocid"?: string;
}

export function Icd11Selector({
  value,
  onChange,
  label,
  required,
  className,
  "data-ocid": dataOcid,
}: Icd11SelectorProps) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  const search = useIcd11Search(query);
  const validate = useValidateIcd11Code(value ?? null);

  const results = useMemo<Icd11Code[]>(() => {
    if (!query || query.trim().length < 2) return [];
    return (search.data ?? []) as Icd11Code[];
  }, [query, search.data]);

  const validation = validate.data as
    | { valid?: boolean; error?: string }
    | undefined;

  const handleSelect = (code: Icd11Code) => {
    onChange(code);
    setQuery(`${code.code} — ${code.title}`);
    setOpen(false);
    setTouched(true);
  };

  return (
    <div
      data-ocid={dataOcid}
      className={cn("flex flex-col gap-1.5", className)}
    >
      {label && (
        <label
          htmlFor="icd11-search-input"
          className="text-sm font-medium text-foreground"
        >
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </label>
      )}
      <div className="relative">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="icd11-search-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              if (!e.target.value) onChange(null);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder={t("sha.icd11.placeholder")}
            aria-label={label ?? t("sha.icd11.aria_label")}
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls="icd11-listbox"
            className={cn(
              "w-full rounded-md border bg-background py-2 pl-9 pr-9 text-sm shadow-sm transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
              touched && validation?.valid === false && "border-destructive",
              touched &&
                validation?.valid === true &&
                "border-[var(--sha-elig-verified)]",
            )}
          />
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>

        {open && query.trim().length >= 2 && (
          <div
            id="icd11-listbox"
            // biome-ignore lint/a11y/useSemanticElements: custom combobox pattern
            role="listbox"
            tabIndex={-1}
            className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-popover shadow-lg"
          >
            {search.isLoading && (
              <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t("sha.icd11.searching")}
              </div>
            )}
            {!search.isLoading && results.length === 0 && (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                {t("sha.icd11.no_results")}
              </div>
            )}
            {results.map((code) => (
              <div
                key={code.code}
                // biome-ignore lint/a11y/useSemanticElements: custom combobox pattern
                role="option"
                aria-selected={value === code.code}
                tabIndex={-1}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(code);
                }}
                className="cursor-pointer px-3 py-2 hover:bg-accent focus:bg-accent"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--sha-tariff-code)]">
                      {code.code}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {code.title}
                    </span>
                  </div>
                  {code.description && (
                    <span className="text-xs text-muted-foreground line-clamp-1">
                      {code.description}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {touched && validation?.valid === true && (
        <div className="flex items-center gap-1.5 text-xs text-[var(--sha-elig-verified)]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("sha.icd11.validated")}
        </div>
      )}
      {touched && validation?.valid === false && (
        <div className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {validation.error ?? t("sha.icd11.invalid")}
        </div>
      )}
    </div>
  );
}

export default Icd11Selector;
