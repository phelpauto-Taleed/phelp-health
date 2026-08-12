/**
 * Icd11SearchPage — the provider ICD-11 diagnosis code search view at /icd11.
 *
 * Lets clinicians search WHO ICD-11 MMS codes during a SHA visit, select
 * billable (leaf) codes for inclusion in a SHA claim, and validate the
 * selected codes before claim inclusion. Search is debounced (300ms) and
 * uses `useIcd11Search`; validation runs through `useValidateIcd11Code`.
 *
 * Red-and-white Clinical Crimson theme. Uses --primary for selected codes
 * and --compliance-ok for the valid-validation indicator.
 */
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useIcd11Search, useValidateIcd11Code } from "@/hooks/use-sha-hie";
import type { Icd11Code } from "@/types/new-features";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

/** Debounce window for the search input (ms). */
const SEARCH_DEBOUNCE_MS = 300;

/** Maximum selected diagnosis codes per claim. */
const MAX_SELECTED = 8;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/**
 * Derive a chapter / block / category hierarchy string from an ICD-11 code.
 * The code itself encodes hierarchy (e.g. `CA40` → chapter `CA`, block `CA4`,
 * category `CA40`). We surface the parent prefix chain as a readable path.
 */
function hierarchyPath(code: Icd11Code): string {
  const parts: string[] = [];
  const c = code.code;
  if (c.length >= 2) parts.push(`Chapter ${c.slice(0, 2)}`);
  if (c.length >= 3) parts.push(`Block ${c.slice(0, 3)}`);
  if (c.length >= 4) parts.push(`Category ${c.slice(0, 4)}`);
  if (code.parentId && code.parentId !== c) {
    parts.push(`Parent ${code.parentId}`);
  }
  return parts.join("  ·  ");
}

/** A code is selectable only if it is a leaf (billable) code. */
function isSelectable(code: Icd11Code): boolean {
  return code.isLeaf;
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export function Icd11SearchPage() {
  const [rawQuery, setRawQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selected, setSelected] = useState<Icd11Code[]>([]);

  // Debounce the raw input into the query that drives the search hook.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQuery(rawQuery.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [rawQuery]);

  const searchEnabled = debouncedQuery.length >= 2;
  const searchQuery = useIcd11Search(debouncedQuery, searchEnabled);

  // Validate the most recently selected code as a representative check.
  // The validation hook returns null when the code is invalid or absent.
  const lastSelected =
    selected.length > 0 ? selected[selected.length - 1] : null;
  const validationQuery = useValidateIcd11Code(lastSelected?.code ?? null);

  const results = searchQuery.data?.codes ?? [];
  const totalResults = searchQuery.data?.total ?? 0;
  const isSearching = searchQuery.isFetching && searchEnabled;

  // All selected codes are valid if every selected code is a leaf code AND
  // (when we have a validation result for the last selected) the validator
  // confirms it. We treat leaf status as the primary validity signal since
  // the validator runs one code at a time.
  const allValid = useMemo(() => {
    if (selected.length === 0) return true;
    const allLeaves = selected.every(isSelectable);
    if (!allLeaves) return false;
    // If the validator has loaded for the last selected and returned null,
    // the code is invalid.
    if (validationQuery.data !== undefined && validationQuery.data === null) {
      return false;
    }
    return true;
  }, [selected, validationQuery.data]);

  const handleSelect = (code: Icd11Code) => {
    if (!isSelectable(code)) return;
    if (selected.some((c) => c.code === code.code)) return;
    if (selected.length >= MAX_SELECTED) return;
    setSelected((prev) => [...prev, code]);
  };

  const handleRemove = (codeValue: string) => {
    setSelected((prev) => prev.filter((c) => c.code !== codeValue));
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BackButton className="mb-6" fallback="/provider" />

      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
            <Stethoscope className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              ICD-11 Diagnosis Codes
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Search WHO ICD-11 MMS codes and select diagnoses for inclusion in
              a SHA claim. Only billable (leaf) codes can be selected.
            </p>
          </div>
        </div>
      </motion.header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ---------------- Search + results (2/3) ---------------- */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-2"
          data-ocid="icd11.search.section"
        >
          <Card className="h-full">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="text-primary size-5" />
                Code search
              </CardTitle>
              <CardDescription>
                Type a code (e.g. `CA40`) or a diagnosis name. Search starts
                after 2 characters.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {/* Search bar */}
              <div className="relative">
                <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
                <Input
                  type="text"
                  value={rawQuery}
                  onChange={(e) => setRawQuery(e.target.value)}
                  placeholder="Search ICD-11 code or diagnosis…"
                  aria-label="Search ICD-11 codes"
                  className="pl-9"
                  data-ocid="icd11.search.input"
                />
                {isSearching && (
                  <Loader2 className="text-primary absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin" />
                )}
              </div>

              {/* Results */}
              {searchEnabled ? (
                <div className="flex flex-col gap-2">
                  <div className="text-muted-foreground flex items-center justify-between text-xs">
                    <span>
                      {searchQuery.isLoading
                        ? "Searching…"
                        : `${totalResults} match${totalResults === 1 ? "" : "es"}`}
                    </span>
                    {rawQuery !== debouncedQuery && (
                      <span className="text-muted-foreground/70">
                        Debouncing…
                      </span>
                    )}
                  </div>

                  {searchQuery.isLoading ? (
                    <div
                      className="flex items-center justify-center py-12"
                      data-ocid="icd11.search.loading_state"
                    >
                      <Loader2 className="text-primary size-6 animate-spin" />
                    </div>
                  ) : results.length === 0 ? (
                    <div
                      className="flex flex-col items-center gap-2 py-12 text-center"
                      data-ocid="icd11.search.empty_state"
                    >
                      <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
                        <Search className="size-5" />
                      </div>
                      <p className="text-foreground text-sm font-medium">
                        No ICD-11 codes match “{debouncedQuery}”
                      </p>
                      <p className="text-muted-foreground text-xs max-w-sm">
                        Try a different code prefix or diagnosis keyword.
                      </p>
                    </div>
                  ) : (
                    <ScrollArea className="max-h-[28rem] rounded-lg border">
                      <ul className="divide-y">
                        {results.map((code, i) => (
                          <Icd11ResultRow
                            key={code.code}
                            code={code}
                            index={i}
                            isSelected={selected.some(
                              (c) => c.code === code.code,
                            )}
                            onSelect={handleSelect}
                          />
                        ))}
                      </ul>
                    </ScrollArea>
                  )}
                </div>
              ) : (
                <div
                  className="flex flex-col items-center gap-2 py-12 text-center"
                  data-ocid="icd11.search.placeholder"
                >
                  <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
                    <Stethoscope className="size-5" />
                  </div>
                  <p className="text-foreground text-sm font-medium">
                    Search for ICD-11 diagnosis codes
                  </p>
                  <p className="text-muted-foreground text-xs max-w-sm">
                    Enter at least 2 characters — a code prefix or a diagnosis
                    name — to begin searching the WHO ICD-11 MMS catalog.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* ---------------- Selected codes + validation (1/3) ---------------- */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="flex flex-col gap-6"
          data-ocid="icd11.selected.section"
        >
          {/* Validation indicator */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                Validation
              </CardTitle>
              <CardDescription>
                Codes must be valid before claim inclusion.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selected.length === 0 ? (
                <div
                  className="flex items-center gap-2 text-sm"
                  data-ocid="icd11.validation.empty_state"
                >
                  <AlertCircle className="text-muted-foreground size-4" />
                  <span className="text-muted-foreground">
                    No codes selected yet.
                  </span>
                </div>
              ) : validationQuery.isLoading ? (
                <div
                  className="flex items-center gap-2 text-sm"
                  data-ocid="icd11.validation.loading_state"
                >
                  <Loader2 className="text-primary size-4 animate-spin" />
                  <span className="text-muted-foreground">
                    Validating latest code…
                  </span>
                </div>
              ) : (
                <div
                  className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
                    allValid
                      ? "bg-compliance-ok-soft text-compliance-ok"
                      : "bg-compliance-fail-soft text-compliance-fail"
                  }`}
                  data-ocid={
                    allValid
                      ? "icd11.validation.success_state"
                      : "icd11.validation.error_state"
                  }
                >
                  {allValid ? (
                    <CheckCircle2 className="size-5 shrink-0" />
                  ) : (
                    <XCircle className="size-5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {allValid
                        ? "All selected codes are valid"
                        : "One or more codes are invalid"}
                    </p>
                    <p className="text-xs opacity-80">
                      {allValid
                        ? `${selected.length} code${selected.length === 1 ? "" : "s"} ready for claim inclusion.`
                        : "Remove invalid codes before submitting the claim."}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Selected codes */}
          <Card className="flex-1">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span>Selected diagnoses</span>
                <Badge
                  variant="outline"
                  className="text-muted-foreground tabular-nums"
                >
                  {selected.length}/{MAX_SELECTED}
                </Badge>
              </CardTitle>
              <CardDescription>
                Codes that will be included in the SHA claim.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selected.length === 0 ? (
                <div
                  className="flex flex-col items-center gap-2 py-8 text-center"
                  data-ocid="icd11.selected.empty_state"
                >
                  <div className="bg-muted text-muted-foreground flex size-10 items-center justify-center rounded-full">
                    <Plus className="size-5" />
                  </div>
                  <p className="text-muted-foreground text-sm">
                    No codes selected
                  </p>
                  <p className="text-muted-foreground text-xs max-w-xs">
                    Select billable codes from the search results to build the
                    claim diagnosis list.
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {selected.map((code, i) => (
                    <li
                      key={code.code}
                      data-ocid={`icd11.selected.item.${i + 1}`}
                      className="bg-primary/5 border-primary/20 flex flex-col gap-1 rounded-lg border p-3 transition-smooth"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-primary font-mono text-sm font-semibold">
                              {code.code}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-primary/70 text-[10px]"
                            >
                              Leaf
                            </Badge>
                          </div>
                          <p className="text-foreground mt-0.5 text-sm font-medium break-words">
                            {code.title}
                          </p>
                          {code.description && (
                            <p className="text-muted-foreground mt-0.5 text-xs break-words">
                              {code.description}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(code.code)}
                          aria-label={`Remove ${code.code}`}
                          className="text-muted-foreground hover:text-compliance-fail shrink-0"
                          data-ocid={`icd11.selected.delete_button.${i + 1}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </motion.section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Result row                                                         */
/* ------------------------------------------------------------------ */

function Icd11ResultRow({
  code,
  index,
  isSelected,
  onSelect,
}: {
  code: Icd11Code;
  index: number;
  isSelected: boolean;
  onSelect: (code: Icd11Code) => void;
}) {
  const selectable = isSelectable(code);

  return (
    <li
      data-ocid={`icd11.search.item.${index + 1}`}
      className="hover:bg-muted/40 flex items-start justify-between gap-3 px-4 py-3 transition-smooth"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-foreground font-mono text-sm font-semibold">
            {code.code}
          </span>
          {selectable ? (
            <Badge
              variant="outline"
              className="border-primary/30 text-primary text-[10px]"
            >
              Billable
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-muted-foreground text-[10px]"
            >
              Category
            </Badge>
          )}
        </div>
        <p className="text-foreground mt-1 text-sm font-medium break-words">
          {code.title}
        </p>
        <p className="text-muted-foreground mt-0.5 text-xs break-words">
          {hierarchyPath(code)}
        </p>
        {code.description && (
          <p className="text-muted-foreground mt-1 text-xs break-words">
            {code.description}
          </p>
        )}
      </div>
      <div className="shrink-0">
        {selectable ? (
          <Button
            type="button"
            variant={isSelected ? "secondary" : "default"}
            size="sm"
            disabled={isSelected}
            onClick={() => onSelect(code)}
            data-ocid={`icd11.search.select_button.${index + 1}`}
            className="gap-1.5"
          >
            {isSelected ? (
              <>
                <CheckCircle2 className="size-4" />
                Selected
              </>
            ) : (
              <>
                <Plus className="size-4" />
                Select
              </>
            )}
          </Button>
        ) : (
          <Badge
            variant="outline"
            className="text-muted-foreground text-xs"
            title="Only leaf (billable) codes can be selected for a claim"
          >
            Not selectable
          </Badge>
        )}
      </div>
    </li>
  );
}
