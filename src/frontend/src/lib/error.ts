import type { Error_ } from "@/backend";

/**
 * errorToString — coerce a backend `Error_` variant (or any thrown value) into a
 * human-readable string.
 *
 * The regenerated `backend.d.ts` declares `Error_` as a discriminated union of
 * `{ __kind__: ... }` variants rather than a string enum, so callers can no
 * longer pass `res.err` straight into `new Error(...)`. This helper reads the
 * `__kind__` discriminator and extracts the nested `message` for the variants
 * that carry one (`fieldError`, `weakPassword`, `duplicatePhone`,
 * `duplicateNationalId`), falling back to a readable label for the bare
 * variants and finally to `"Unknown error"`.
 *
 * Plain strings are returned unchanged so the helper is safe to use on any
 * error-shaped value.
 */
export function errorToString(e: Error_ | string | unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "__kind__" in e) {
    const v = e as { __kind__: string; [key: string]: unknown };
    switch (v.__kind__) {
      case "fieldError": {
        const fe = (v as { fieldError?: { field?: string; message?: string } })
          .fieldError;
        return fe?.message ?? fe?.field ?? "Invalid field";
      }
      case "weakPassword": {
        const wp = (v as { weakPassword?: { message?: string } }).weakPassword;
        return wp?.message ?? "Password is too weak";
      }
      case "duplicatePhone": {
        const dp = (v as { duplicatePhone?: { message?: string } })
          .duplicatePhone;
        return dp?.message ?? "Phone number is already registered";
      }
      case "duplicateNationalId": {
        const dn = (v as { duplicateNationalId?: { message?: string } })
          .duplicateNationalId;
        return dn?.message ?? "National ID is already registered";
      }
      case "conflict":
        return "Conflict";
      case "notImplemented":
        return "Not implemented";
      case "forbidden":
        return "Forbidden";
      case "alreadyExists":
        return "Already exists";
      case "invalidInput":
        return "Invalid input";
      case "paymentRequired":
        return "Payment required";
      case "notFound":
        return "Not found";
      case "internalError":
        return "Internal error";
      case "unauthorized":
        return "Unauthorized";
      default:
        return v.__kind__ || "Unknown error";
    }
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}
