/**
 * Local VerificationStatus constants and helpers.
 *
 * The Candid codegen emits `VerificationStatus` only as a TypeScript *type*
 * (a variant union `{ 'verified': null } | { 'pending': null } | ...`) in
 * backend.d.ts — it does NOT export a runtime value/enum. Several pages
 * historically imported `{ VerificationStatus } from "@/backend"` and used
 * `VerificationStatus.verified` as a *value*, which is a build blocker.
 *
 * This module provides a stable runtime constant object keyed by the variant
 * tags, plus an `isVerified` helper that works against the Candid variant
 * object shape (`{ verified: null }`).
 *
 * The string values here are the variant tag names — useful for switch/case
 * comparisons via `statusTag(status)` and for building lookup maps. To check
 * whether a doctor/hospital/pharmacy is verified, prefer `isVerified(status)`.
 */

export const VerificationStatus = {
  verified: "verified",
  pending: "pending",
  rejected: "rejected",
  suspended: "suspended",
} as const;

export type VerificationStatusValue =
  (typeof VerificationStatus)[keyof typeof VerificationStatus];

/**
 * The Candid variant for verificationStatus is an object like
 * `{ verified: null } | { pending: null } | ...`. Returns true when the
 * `verified` tag is present.
 */
export function isVerified(status: unknown): boolean {
  return (
    status != null &&
    typeof status === "object" &&
    "verified" in (status as object) &&
    (status as { verified: unknown }).verified === null
  );
}

/**
 * Returns true when the status is anything other than `verified`
 * (pending / rejected / suspended / unknown).
 */
export function isNotVerified(status: unknown): boolean {
  return !isVerified(status);
}

/**
 * Extract the variant tag string ("verified" | "pending" | "rejected" |
 * "suspended") from a Candid VerificationStatus variant object. Falls back
 * to "pending" for unknown shapes so callers always get a usable key.
 */
export function statusTag(status: unknown): VerificationStatusValue {
  if (status == null || typeof status !== "object") return "pending";
  const obj = status as Record<string, unknown>;
  if (obj.verified === null) return "verified";
  if (obj.pending === null) return "pending";
  if (obj.rejected === null) return "rejected";
  if (obj.suspended === null) return "suspended";
  return "pending";
}
