/**
 * URL / hostname sanitization utilities for the Data Vault config form.
 *
 * These helpers exist to prevent the recurring
 * "Failed to parse URL: invalid uri character" backend error, which is caused
 * by stray invisible / smart characters (curly quotes, NBSP, zero-width chars,
 * newlines, tabs, angle brackets, backticks, pipes) sneaking into the
 * `apiEndpointUrl` or `databaseHost` fields via paste or autocorrect on
 * mobile keyboards.
 *
 * Two entry points are exported (thin wrappers returning the sanitized string):
 *
 *   - `sanitizeApiGatewayUrl(raw)` — full sanitization for the API Gateway
 *     Health URL input. Runs steps 1–7 (whitespace, smart quotes, invisible
 *     chars, newlines/tabs, dangerous punctuation, Markdown-link extraction
 *     with parenthesized-URL preference when the parenthesized URL is a valid
 *     http(s) URL, RFC 3986 character filter, adjacent `https://` dedup that
 *     runs anywhere in the string rather than only at the leading position,
 *     and a final defensive validation pass that aggressively re-extracts the
 *     URL if any Markdown structural char or doubled `https://` prefix
 *     survives). It does NOT auto-prepend or upgrade the scheme — a
 *     manually-typed `https://api.phelp-health.com/v1/health` passes through
 *     unchanged, and a bare host/path is left as-is so the live input field
 *     never hard-forces the `https://` prefix. The save/validation boundary
 *     in `DeveloperSuitePage` is responsible for ensuring the persisted
 *     value is an absolute URL. Use this on the
 *     `data-vault-api-gateway-health-url` input's onChange / onBlur and
 *     inside handleSave / handleTestConnection right before the value is
 *     used (defense in depth).
 *
 *   - `sanitizeDatabaseHost(raw)` — character-stripping sanitization for the
 *     Database Host input. Runs steps 1–5 ONLY (no https:// enforcement,
 *     because the database host is a raw RDS/Aurora TCP hostname with no
 *     scheme). Use this on the `data-vault-database-host` input's onChange /
 *     onBlur.
 *
 * Two detailed entry points are also exported (return a structured
 * SanitizeResult so callers can render a specific "Removed N invalid
 * characters: <categories>" indicator):
 *
 *   - `sanitizeApiGatewayUrlDetailed(raw)`
 *   - `sanitizeDatabaseHostDetailed(raw)`
 *
 * A predicate is also exported for downstream guards:
 *
 *   - `isMalformedApiGatewayUrl(value)` — returns `true` if a (typically
 *     already-sanitized) value still contains a Markdown structural char
 *     (`[` `]` `(` `)`), still starts with a doubled `https://https:` prefix,
 *     or contains any non-printable / invisible character. Used by the Test
 *     Connection guard and the persist-cache migrator to refuse / re-sanitize
 *     known-bad values before they reach the backend.
 *
 * All helpers are pure and side-effect free.
 */

/**
 * The ONE canonical, hardcoded API Gateway Health URL the frontend treats as
 * the source of truth for the correct value. This is a permanent hardwired
 * constant — not a sanitizer output, not a default, not a fallback. Every read
 * of `apiEndpointUrl` from the canister, every write to the Zustand store,
 * every save to the backend, and every Test Connection call hard-overrides the
 * stored value to this constant when it differs. The backend's
 * `testApiGatewayConnection` uses its own hardcoded constant, so the frontend
 * stored value is purely for display consistency — but we still force it to the
 * constant everywhere so a malformed value can never be re-polluted into
 * localStorage, the store, or the canister.
 *
 * Keep this in sync with the backend's hardcoded constant in
 * `src/backend/lib/data-vault.mo` (the `testApiGatewayConnection` body).
 */
export const CANONICAL_API_ENDPOINT_URL =
  "https://api.phelp-health.com/v1/health";

/**
 * Smart / curly quote characters that should be normalized to their ASCII
 * straight equivalents before any character-stripping pass.
 *
 *   U+2018  LEFT SINGLE QUOTATION MARK   '
 *   U+2019  RIGHT SINGLE QUOTATION MARK  '
 *   U+201C  LEFT DOUBLE QUOTATION MARK   "
 *   U+201D  RIGHT DOUBLE QUOTATION MARK  "
 */
const SMART_QUOTES: ReadonlyArray<[RegExp, string]> = [
  [/[\u2018\u2019]/g, "'"],
  [/[\u201C\u201D]/g, '"'],
];

/**
 * Invisible / whitespace characters that must be stripped entirely (not
 * replaced). These are the most common cause of the "invalid uri character"
 * error because they are visually undetectable in the input.
 *
 *   U+00A0  NO-BREAK SPACE (NBSP)
 *   U+200B  ZERO WIDTH SPACE
 *   U+200C  ZERO WIDTH NON-JOINER
 *   U+200D  ZERO WIDTH JOINER
 *   U+FEFF  ZERO WIDTH NO-BREAK SPACE / BOM
 *   \n     LINE FEED
 *   \r     CARRIAGE RETURN
 *   \t     CHARACTER TABULATION
 *
 * IMPORTANT: keep using the non-capturing alternation (?:...) — do NOT switch
 * to a character class [...]. Biome's noMisleadingCharacterClass lint rule
 * rejects ZWJ (U+200D) inside a character class because it composes emoji
 * sequences inside [...].
 */
const INVISIBLE_CHARS = /(?:\u00A0|\u200B|\u200C|\u200D|\uFEFF|\n|\r|\t)/g;

/**
 * Dangerous punctuation that has no place in a URL or hostname. These are
 * stripped (not escaped) because they are common paste artifacts and shell
 * metacharacters.
 *
 *   < >    angle brackets
 *   `      backtick
 *   |      pipe
 */
const DANGEROUS_PUNCT = /[<>`|]/g;

/**
 * Characters that are valid in a URI per RFC 3986. We keep the structural
 * delimiters (scheme, authority, path, query, fragment) intact while
 * stripping anything outside the unreserved + reserved sets.
 *
 * Unreserved: A-Z a-z 0-9 - . _ ~
 * Reserved (gen-delims): : / ? # [ ] @
 * Reserved (sub-delims): ! $ & ' ( ) * + , ; = %
 *
 * Anything not in this set is removed. Note that we deliberately keep the
 * single quote (') here because it is a valid sub-delim and is also the
 * straight-quote form produced by the smart-quote normalization above.
 */
const VALID_URI_CHARS = /[^A-Za-z0-9\-._~:\/?#\[\]@!$&'()*+,;=%]/g;

/**
 * Markdown link pattern — matches `[text](url)` and extracts the raw URL the
 * user intended to paste.
 *
 * This runs as a dedicated pass BEFORE the RFC 3986 catch-all (step 5) and
 * BEFORE the leading `https://` dedup (step 6), because `VALID_URI_CHARS`
 * deliberately keeps `[` `]` `(` `)` as valid sub-delims / gen-delims — so
 * without this pass a pasted Markdown link such as
 * `[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`
 * would survive step 5 unchanged and reach the backend as a malformed URL.
 *
 * The pattern is non-greedy on the link text (`[\s\S]+?`) and the URL
 * (`[^)]*?`) so it matches a single `[...](...)` pair. `[^)]*?` correctly
 * captures the URL inside the parens EVEN WHEN it starts with `https://`
 * (the scheme contains no `)`), which is the key robustness fix: a pasted
 * `[https://host/path](https://host/path)` yields the paren URL, not the
 * bracket text.
 *
 * The replacement logic (in `stripInvalidCharactersDetailed`) prefers the
 * paren URL when it is a valid `http(s)` URL (validated via the `URL()`
 * constructor); otherwise it falls back to the bracket text. This handles
 * both `[https://host](https://host)` (paren URL wins) and
 * `[click here](https://host)` (paren URL wins) and the rare
 * `[host](host)` where neither has a scheme (paren content kept). We count
 * the removed `[`, `]`, `(`, `)` characters (4 per Markdown link) under the
 * `markdown` autocorrect category so the inline indicator can report
 * "Removed N invalid character(s): markdown link".
 */
const MARKDOWN_LINK = /\[([\s\S]+?)\]\(([^)]*?)\)/g;

/**
 * Test whether a string is a well-formed `http:` or `https:` URL via the
 * `URL()` constructor. Used by the Markdown-link extraction pass to decide
 * whether the parenthesized content (or, failing that, the bracket text) is
 * the canonical URL the user intended to paste. Returns `false` for bare
 * hosts (no scheme), empty strings, and any value that throws in the
 * `URL()` constructor.
 */
function looksLikeHttpUrl(value: string): boolean {
  if (!value) return false;
  const lower = value.toLowerCase();
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Detect whether an API Gateway URL value is still malformed after
 * sanitization — i.e. it would reach the backend as an invalid URL if sent
 * as-is. Used by the Test Connection guard (to refuse testing a known-bad
 * URL before it hits the network) and by the persist-cache migrator (to
 * re-sanitize stale values that pre-date the sanitizer).
 *
 * Returns `true` when ANY of the following hold:
 *
 *   - The value contains a Markdown-link structural character `[`, `]`, `(`,
 *     or `)` (these survive the RFC 3986 catch-all because they are valid
 *     sub-delims / gen-delims, so their presence signals an un-extracted
 *     Markdown link remnant).
 *   - The value starts with a doubled scheme prefix `https://https:` (case-
 *     insensitive), which is the canonical paste/autocorrect artifact the
 *     sanitizer exists to collapse.
 *   - The value contains any non-printable or invisible character (NBSP,
 *     ZWSP, ZWNJ, ZWJ, BOM, or any C0 control / DEL), which is the most
 *     common cause of the backend "invalid uri character" error.
 *
 * Returns `false` for empty strings and for clean values that need no
 * further sanitization. This is a pure predicate — it never throws.
 *
 * @param value The value to test (typically the already-sanitized URL).
 * @returns `true` if the value is still malformed and should be re-sanitized
 *   or rejected before use.
 */
export function isMalformedApiGatewayUrl(value: string): boolean {
  if (typeof value !== "string") return false;
  if (!value) return false;
  if (/[\[\]()]/.test(value)) return true;
  if (/^https:\/\/https:/i.test(value)) return true;
  // Any non-printable / invisible character. Covers NBSP, ZWSP, ZWNJ, ZWJ,
  // BOM, and the C0 control range (U+0000–U+001F) plus DEL (U+007F). We use
  // a non-capturing alternation for the zero-width chars to satisfy Biome's
  // noMisleadingCharacterClass rule (ZWJ composes emoji inside a class). The
  // C0/DEL range is intentionally matched — detecting control characters is
  // the entire purpose of this predicate — so we suppress
  // noControlCharactersInRegex for that range only.
  const hasInvisibleOrControlChar =
    // biome-ignore lint/suspicious/noControlCharactersInRegex: intentionally detect C0 control chars and DEL to flag malformed URLs
    /(?:\u00A0|\u200B|\u200C|\u200D|\uFEFF)|[\u0000-\u001F\u007F]/.test(value);
  if (hasInvisibleOrControlChar) {
    return true;
  }
  return false;
}

/**
 * Human-readable category labels for the characters removed by the
 * sanitizer. These keys map to i18n entries
 * (`dataVault.autocorrect.char.<key>`) so the indicator renders in the user's
 * language. The order of this array is the canonical display order for the
 * "Removed N invalid characters: <categories>" indicator.
 */
export type AutocorrectCharCategory =
  | "smartQuote"
  | "nonBreakingSpace"
  | "zeroWidthSpace"
  | "zeroWidthNonJoiner"
  | "zeroWidthJoiner"
  | "bom"
  | "newline"
  | "carriageReturn"
  | "tab"
  | "angleBracket"
  | "backtick"
  | "pipe"
  | "markdown"
  | "other";

/**
 * Result of a detailed sanitization pass. The bare-string sanitizers
 * (`sanitizeApiGatewayUrl`, `sanitizeDatabaseHost`) return `value`; the
 * detailed sanitizers return the full struct so callers can render a
 * specific "Removed N invalid characters: <categories>" indicator.
 *
 *   - `value`: the sanitized string (same as the bare-string sanitizer).
 *   - `changed`: true if `value !== raw` (any pass modified the input,
 *     including the leading `https://` dedup for the API Gateway URL).
 *   - `removed`: per-category counts of the characters removed by the
 *     character-stripping passes (steps 2–5). The leading `https://` dedup
 *     (step 6) does NOT add to `removed` — it is a scheme fix, not a
 *     character removal. Empty when nothing was stripped.
 */
export interface SanitizeResult {
  value: string;
  changed: boolean;
  removed: ReadonlyArray<{ category: AutocorrectCharCategory; count: number }>;
}

/**
 * Run the shared character-stripping passes (steps 1–5) used by both
 * `sanitizeApiGatewayUrl` and `sanitizeDatabaseHost`, AND record what was
 * removed so callers can render a specific indicator.
 *
 *   1. Strip leading/trailing whitespace.
 *   2. Replace smart/curly quotes with straight quotes.
 *   3. Strip non-breaking spaces, zero-width characters, newlines, and tabs.
 *   4. Strip angle brackets, backticks, and pipes.
 *   5. Strip any character not valid in a URI per RFC 3986 (unreserved +
 *      reserved sets), preserving scheme/authority/path/query/fragment
 *      structure.
 *
 * This is the "character hygiene" baseline. The API Gateway URL helper adds
 * leading `https://` dedup (step 6) on top of this but does NOT enforce the
 * scheme — a manually-typed value is preserved as-is so the live input field
 * never hard-forces the `https://` prefix. The database host helper does not
 * dedup the scheme either, because a raw RDS/Aurora hostname has no scheme.
 *
 * Returns the sanitized string plus a per-category removal tally. The tally
 * counts characters removed by steps 2–5 (smart-quote normalization counts
 * each replaced curly quote as one "smartQuote" removal, since the curly
 * character is what the user typed and what we surface as "removed").
 */
function stripInvalidCharactersDetailed(raw: string): {
  value: string;
  removed: SanitizeResult["removed"];
} {
  const counts = new Map<AutocorrectCharCategory, number>();
  const bump = (cat: AutocorrectCharCategory, n: number) => {
    if (n <= 0) return;
    counts.set(cat, (counts.get(cat) ?? 0) + n);
  };

  // Step 1 — trim leading/trailing whitespace. We do not count trimmed
  // whitespace as a "removed invalid character" because ordinary surrounding
  // spaces are not surprising to the user; the indicator is meant to surface
  // invisible / smart / dangerous characters.
  let out = raw.trim();

  // Step 2 — normalize smart/curly quotes to straight ASCII quotes. Each
  // replaced curly quote counts as one smartQuote removal.
  for (const [pattern] of SMART_QUOTES) {
    const matches = out.match(pattern);
    if (matches) bump("smartQuote", matches.length);
    out = out.replace(pattern, (m) =>
      m === "\u2018" || m === "\u2019" ? "'" : '"',
    );
  }

  // Step 3 — strip invisible / whitespace characters (NBSP, ZWSP, ZWNJ, ZWJ,
  // BOM, newlines, tabs). Count each by its specific category.
  out = out.replace(INVISIBLE_CHARS, (m) => {
    switch (m) {
      case "\u00A0":
        bump("nonBreakingSpace", 1);
        break;
      case "\u200B":
        bump("zeroWidthSpace", 1);
        break;
      case "\u200C":
        bump("zeroWidthNonJoiner", 1);
        break;
      case "\u200D":
        bump("zeroWidthJoiner", 1);
        break;
      case "\uFEFF":
        bump("bom", 1);
        break;
      case "\n":
        bump("newline", 1);
        break;
      case "\r":
        bump("carriageReturn", 1);
        break;
      case "\t":
        bump("tab", 1);
        break;
    }
    return "";
  });

  // Step 4 — strip dangerous punctuation (angle brackets, backticks, pipes).
  out = out.replace(DANGEROUS_PUNCT, (m) => {
    if (m === "<" || m === ">") bump("angleBracket", 1);
    else if (m === "`") bump("backtick", 1);
    else if (m === "|") bump("pipe", 1);
    return "";
  });

  // Step 4.5 — strip Markdown link syntax. A pasted Markdown link such as
  // `[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`
  // is reduced to the raw URL the user intended to paste, dropping the
  // surrounding `[ ]` and the parenthesized duplicate `(url)`. This MUST run
  // before the RFC 3986 catch-all (step 5) AND before the `https://` dedup
  // (step 6), because `VALID_URI_CHARS` keeps `[` `]` `(` `)` as valid
  // sub-delims / gen-delims and would otherwise leave the Markdown link
  // intact, and because Markdown extraction can itself produce adjacent
  // `https://https://` prefixes (e.g. when the bracket text is a URL with a
  // scheme and the value is prefixed by a stray `https://`) that the dedup
  // pass must then collapse.
  //
  // The replacement prefers the parenthesized URL when it is a valid
  // `http(s)` URL (validated via `looksLikeHttpUrl` / the `URL()` constructor)
  // — this is the key robustness fix: it correctly handles
  // `[https://host](https://host)` (paren URL wins, even though it starts
  // with `https://`), `[click here](https://host)` (paren URL wins), and the
  // failing input
  // `https://https://[https://host](https://host)` (paren URL wins, then the
  // leading `https://https://https://` is collapsed by step 6). It falls
  // back to the bracket text only when the paren content is not a valid
  // `http(s)` URL. We count the 4 removed bracket/paren characters per match
  // under the `markdown` category.
  //
  // We loop up to 4 passes so nested Markdown links (e.g. `[a](b)` inside the
  // link text) are fully collapsed; each pass uses a fresh non-global test to
  // avoid the stateful `lastIndex` pitfall of /g regexes with `.test()`.
  let markdownPasses = 0;
  while (/\[[\s\S]+?\]\([^)]*?\)/.test(out) && markdownPasses < 4) {
    out = out.replace(
      MARKDOWN_LINK,
      (_m, linkText: string, parenUrl: string) => {
        // Count the 4 removed structural characters: `[`, `]`, `(`, `)`.
        bump("markdown", 4);
        const trimmedParen = (parenUrl ?? "").trim();
        const trimmedText = (linkText ?? "").trim();
        // Prefer the parenthesized URL when it is a valid http(s) URL — this
        // captures the raw URL even when it starts with `https://`. Fall back
        // to the bracket text only when the paren content is not a clean URL.
        if (looksLikeHttpUrl(trimmedParen)) return trimmedParen;
        if (looksLikeHttpUrl(trimmedText)) return trimmedText;
        // Neither side is a clean http(s) URL — keep whichever is non-empty
        // (prefer the paren content, which is the conventional link target).
        return trimmedParen || trimmedText;
      },
    );
    markdownPasses += 1;
  }

  // Step 5 — strip any character not valid in a URI per RFC 3986. This is the
  // catch-all that removes any remaining stray characters (e.g. emoji, control
  // chars, fullwidth forms) that would otherwise reach the backend and
  // trigger "invalid uri character".
  out = out.replace(VALID_URI_CHARS, () => {
    bump("other", 1);
    return "";
  });

  // Build the removed tally in the canonical display order, dropping zero
  // counts.
  const order: AutocorrectCharCategory[] = [
    "smartQuote",
    "nonBreakingSpace",
    "zeroWidthSpace",
    "zeroWidthNonJoiner",
    "zeroWidthJoiner",
    "bom",
    "newline",
    "carriageReturn",
    "tab",
    "angleBracket",
    "backtick",
    "pipe",
    "markdown",
    "other",
  ];
  const removed: SanitizeResult["removed"] = order
    .filter((cat) => counts.has(cat))
    .map((cat) => ({ category: cat, count: counts.get(cat) ?? 0 }));

  return { value: out, removed };
}

/**
 * Sanitize the API Gateway Health URL input value.
 *
 * Runs the shared character-stripping passes (steps 1–5) and then collapses
 * any duplicated leading `https://` prefix down to a single `https://`
 * (step 6). It does NOT auto-prepend `https://` and does NOT upgrade
 * `http://` to `https://` — a manually-typed value such as
 * `https://api.phelp-health.com/v1/health` passes through unchanged, and a
 * bare host/path (e.g. `api.phelp-health.com/v1/health`) is left as-is so
 * the live input field never hard-forces the scheme. The save/validation
 * boundary in `DeveloperSuitePage` is responsible for ensuring the
 * persisted value is an absolute URL.
 *
 *   - If the value is empty after stripping, returns "" (the caller's
 *     validation will reject an empty URL on save).
 *   - If the value starts with a duplicated `https://https://...`, the
 *     leading `https://` is stripped repeatedly until exactly one remains.
 *   - Otherwise the cleaned value is returned verbatim.
 *
 * @param raw The raw input value (may contain invalid characters).
 * @returns The sanitized URL with no scheme enforcement (only dedup).
 */
export function sanitizeApiGatewayUrl(raw: string): string {
  return sanitizeApiGatewayUrlDetailed(raw).value;
}

/**
 * Detailed variant of `sanitizeApiGatewayUrl`. Returns the sanitized URL plus
 * a per-category tally of the characters removed by the character-stripping
 * passes (steps 2–5). The leading `https://` dedup (step 6) is reflected in
 * `changed` but does NOT add to `removed` — it is a scheme fix, not a
 * character removal.
 *
 * @param raw The raw input value (may contain invalid characters).
 * @returns A SanitizeResult with the sanitized URL, changed flag, and
 *   per-category removal tally.
 */
export function sanitizeApiGatewayUrlDetailed(raw: string): SanitizeResult {
  const { value: stripped, removed } = stripInvalidCharactersDetailed(raw);
  if (!stripped) {
    return { value: "", changed: stripped !== raw, removed };
  }

  // Step 6 — `https://` scheme-prefix dedup. A paste or autocorrect can yield
  // a value with a duplicated scheme prefix (e.g.
  // "https://https://api.phelp-health.com/v1/health") which would otherwise
  // be sent to the backend as a malformed URL. The Markdown-link extraction
  // pass (step 4.5) can ALSO produce adjacent `https://https://` prefixes —
  // for example the failing input
  // `https://https://[https://api.phelp-health.com/v1/health](https://api.phelp-health.com/v1/health)`
  // is reduced by step 4.5 to `https://https://https://api.phelp-health.com/v1/health`
  // (the leading `https://https://` plus the paren URL's own `https://`),
  // which this pass must then collapse to a single `https://`.
  //
  // We repeatedly replace any adjacent `https://https://` pair (case-
  // insensitive) with a single `https://`, iterating until the string is
  // stable. This collapses doubled, tripled, or higher-multiplied `https://`
  // prefixes ANYWHERE in the string (leading or mid-string), leaving exactly
  // one `https://` at each occurrence site. A single, legitimate `https://`
  // that appears once is never touched, so a clean URL such as
  // `https://api.phelp-health.com/v1/health` passes through unchanged. This
  // is a scheme fix, not a character removal — it is reflected in `changed`
  // but does NOT add to `removed`.
  //
  // NOTE: This pass intentionally does NOT auto-prepend `https://` and does
  // NOT upgrade `http://` to `https://`. A manually-typed value must pass
  // through unchanged so the live input field never hard-forces the scheme.
  // The save/validation boundary in DeveloperSuitePage is responsible for
  // ensuring the persisted value is an absolute URL.
  let deduped = stripped;
  let prevDeduped: string;
  let dedupGuard = 0;
  do {
    prevDeduped = deduped;
    deduped = deduped.replace(/https:\/\/https:\/\//gi, "https://");
    dedupGuard += 1;
  } while (deduped !== prevDeduped && dedupGuard < 10);

  // Step 7 — final defensive validation. After steps 1–6 the value SHOULD be
  // clean, but the Markdown-link extraction (step 4.5) and the https:// dedup
  // (step 6) have historically left residual malformations that survived
  // multiple fix attempts. This pass is a guaranteed last-resort cleanup that
  // runs ONLY when a malformation is still detectable, so a clean URL passes
  // through untouched (no perf cost on the happy path, no risk of mangling a
  // valid value).
  //
  // The trigger conditions match `isMalformedApiGatewayUrl` exactly: the
  // value still contains a Markdown structural char `[` `]` `(` `)`, OR it
  // still starts with a doubled `https://https:` prefix. When triggered, we
  // run an aggressive extraction sequence and NEVER throw — if `new URL()`
  // rejects the final value we return the best-effort cleaned string anyway
  // (the caller's save/validation boundary will reject it, but we never
  // throw out of the sanitizer itself).
  if (/[\[\]()]/.test(deduped) || /^https:\/\/https:/i.test(deduped)) {
    let aggressive = deduped;

    // 7a — if a Markdown link shape is still present, extract the LAST
    // parenthesized http(s) URL. We pick the last (not the first) because
    // nested Markdown such as `[a](b)[c](d)` and the failing input
    // `https://https://[https://host](https://host)` both surface the
    // user's intended target as the final paren URL. Falls through if no
    // paren content parses as a valid http(s) URL.
    if (/\[[\s\S]+?\]\([^)]*?\)/.test(aggressive)) {
      const mdRe = /\[([\s\S]+?)\]\(([^)]*?)\)/g;
      let lastParenUrl: string | null = null;
      let mdMatch: RegExpExecArray | null = mdRe.exec(aggressive);
      while (mdMatch !== null) {
        const paren = (mdMatch[2] ?? "").trim();
        if (looksLikeHttpUrl(paren)) lastParenUrl = paren;
        mdMatch = mdRe.exec(aggressive);
      }
      if (lastParenUrl) aggressive = lastParenUrl;
    }

    // 7b — strip any remaining stray `[` `]` `(` `)` that survived
    // extraction (e.g. a bracket-only `[https://host]` or a trailing
    // paren `https://host)`). These are never valid in an API Gateway URL.
    aggressive = aggressive.replace(/[\[\]()]/g, "");

    // 7c — collapse any run of two or more `https://` prefixes (case-
    // insensitive) down to a single `https://`. We loop until stable so
    // overlapping pairs like `https://https://https://` fully collapse
    // (a single /g replace only collapses the first non-overlapping pair
    // per pass). This is the same loop-until-stable discipline as step 6,
    // generalized to collapse any 2+ run rather than only the exact
    // `https://https://` pair.
    let collapsePrev: string;
    let collapseGuard = 0;
    do {
      collapsePrev = aggressive;
      aggressive = aggressive.replace(
        /(?:https:\/\/)+https:\/\//gi,
        "https://",
      );
      collapseGuard += 1;
    } while (aggressive !== collapsePrev && collapseGuard < 20);

    // 7d — if two or more complete http(s) URLs are concatenated with no
    // separator (a pathological remnant of nested Markdown extraction such
    // as `https://a.comhttps://b.com`), keep only the LAST valid URL. We
    // split on the scheme boundary (a zero-width lookahead) so each
    // `https://` starts a new segment, then keep the final segment that
    // parses as a valid http(s) URL.
    const segments = aggressive.split(/(?=https?:\/\/)/i);
    const validSegments = segments
      .map((s) => s.trim())
      .filter((s) => looksLikeHttpUrl(s));
    if (validSegments.length >= 2) {
      aggressive = validSegments[validSegments.length - 1];
    }

    // 7e — validate via `new URL()`. If it throws, keep the best-effort
    // cleaned value anyway — the sanitizer NEVER throws. The caller's
    // save/validation boundary is responsible for rejecting an invalid URL.
    try {
      new URL(aggressive);
    } catch {
      /* keep best-effort value, never throw */
    }

    deduped = aggressive;
  }

  return { value: deduped, changed: deduped !== raw, removed };
}

/**
 * Sanitize the Database Host input value.
 *
 * Runs the shared character-stripping passes (steps 1–5) ONLY. Does NOT
 * enforce any scheme prefix, because the database host is a raw RDS/Aurora
 * TCP hostname (e.g. "database-1.cluster-cbeqqyqwogb1.af-south-1.rds
 * .amazonaws.com") with no http:// or https:// scheme. The canister never
 * opens a TCP socket to this host; downstream non-canister workers connect
 * to it over TCP 5432 with sslmode=require.
 *
 * @param raw The raw input value (may contain invalid characters).
 * @returns The sanitized hostname (no scheme enforcement).
 */
export function sanitizeDatabaseHost(raw: string): string {
  return sanitizeDatabaseHostDetailed(raw).value;
}

/**
 * Detailed variant of `sanitizeDatabaseHost`. Returns the sanitized hostname
 * plus a per-category tally of the characters removed by the
 * character-stripping passes (steps 2–5). No scheme enforcement is applied,
 * so `changed` reflects only character removal.
 *
 * @param raw The raw input value (may contain invalid characters).
 * @returns A SanitizeResult with the sanitized hostname, changed flag, and
 *   per-category removal tally.
 */
export function sanitizeDatabaseHostDetailed(raw: string): SanitizeResult {
  const { value, removed } = stripInvalidCharactersDetailed(raw);
  return { value, changed: value !== raw, removed };
}
