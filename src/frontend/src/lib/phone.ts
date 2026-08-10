/**
 * Shared Kenyan phone-number normalization.
 *
 * Converts local Kenyan formats to the canonical +254XXXXXXXXX form while
 * trimming whitespace and stripping internal spaces/hyphens. Used by both
 * the auth flow and the EmergencyAmbulanceWidget so phone keys match across
 * the app and the backend.
 *
 * Accepted inputs:
 *   - "+254712345678"  -> "+254712345678"
 *   - "254712345678"    -> "+254712345678"
 *   - "0712345678"      -> "+254712345678"  (10 digits, leading 0)
 *   - "712345678"       -> "+254712345678"  (9 digits, bare local starting 7/8)
 *   - anything else     -> the stripped string as-is (caller decides validity)
 */
export function normalizePhone(raw: string): string {
  // Trim outer whitespace, then strip internal spaces and hyphens.
  const stripped = raw.trim().replace(/[\s-]/g, "");

  // Already in canonical +254 form.
  if (stripped.startsWith("+254")) {
    return stripped;
  }

  // 254712345678 (no plus) -> prepend "+".
  if (stripped.startsWith("254")) {
    return `+${stripped}`;
  }

  // 0712345678 (10 digits, leading 0) -> strip "0", prepend "+254".
  if (/^0\d{9}$/.test(stripped)) {
    return `+254${stripped.slice(1)}`;
  }

  // 712345678 / 812345678 (9 digits, bare local starting with 7 or 8).
  if (/^[78]\d{8}$/.test(stripped)) {
    return `+254${stripped}`;
  }

  // Unknown format — return the stripped string so callers can decide.
  return stripped;
}
