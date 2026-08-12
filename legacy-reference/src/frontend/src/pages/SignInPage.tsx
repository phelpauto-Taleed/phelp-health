import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { normalizePhone } from "@/lib/phone";
import {
  type InterfaceType,
  interfaceFromRole,
  isFullyRegistered,
  signInWithPhone,
  useAuth,
} from "@/stores/auth-store";
import type { SignInError } from "@/types/new-features";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  HeartPulse,
  IdCard,
  KeyRound,
  Loader2,
  LogIn,
  Phone,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * SignInPage — phone + password sign-in for phelp health members.
 *
 * The form has exactly two fields: phone number and password. There is no
 * Internet Identity button, label, or call-to-action anywhere on the page.
 *
 * On submit, the page calls `signInWithPhone(phone, password, nationalId,
 * actor)` from the auth store. On success the post-auth effect routes the
 * user:
 *   - Fully registered member          → /member (primary success path)
 *   - Authenticated but NOT registered → /register (role-selection gateway)
 *   - `returnTo` search param present  → that internal path (when valid)
 *
 * On failure an inline error is shown. The error is routed through the same
 * resolveRealError()/errorToString pattern used by the Dr. Love chat fix
 * (TriagePage): the SignInError variant is coerced to a human-readable string
 * via errorToString, then resolveRealError surfaces that REAL backend variant
 * unless it is a known non-actionable guard string OR one of the five known
 * SignInError variants (which have dedicated bilingual i18n keys and fall
 * back to those locale-resolved bodies). Unexpected backend variants (e.g.
 * #forbidden, #aiConfigError, or any future variant) are surfaced as-is
 * instead of being masked as generic "invalid credentials".
 *
 * A 'Forgot password?' link below the password field navigates to
 * /forgot-password, and the existing 'Create an account' link to /register is
 * preserved so visitors without an account can reach registration.
 *
 * Session persistence is handled SOLELY by the server-issued session cookie
 * (lib/session-cookie.ts): signInWithPhone persists the opaque server token
 * on success, and the auth store hydrates from validateSession(token) on the
 * next app boot. There is no "remember me" checkbox and no plaintext
 * phone+password is ever stored in the browser.
 */

/**
 * Strings that should NOT be surfaced as the real backend error. These are
 * frontend-side guard strings (the auth store / actor-not-ready path) and the
 * five known SignInError variants that already have dedicated bilingual i18n
 * keys. When errorToString() returns one of these, we fall back to the
 * locale-resolved i18n body for that variant instead of echoing the raw
 * string. Unexpected backend variants (e.g. #forbidden, #aiConfigError, or any
 * future variant) are NOT in this set, so they are surfaced as-is — mirroring
 * the Dr. Love chat (TriagePage) fix so the member sees the REAL backend
 * rejection reason instead of a generic "invalid credentials" mask.
 */
const NON_ACTIONABLE_SIGNIN_ERRORS = new Set([
  // Frontend guard strings (actor-not-ready / no-session path).
  "Backend not ready",
  "No patient profile",
  "No session",
  // Known SignInError variants with dedicated bilingual i18n keys.
  "invalidCredentials",
  "memberNotFound",
  "accountIncomplete",
  "staffDetectionFailed",
  "backendUnavailable",
]);

/**
 * resolveRealError — mirrors the TriagePage/Dr. Love chat fix.
 *
 * If `realError` (the errorToString() output for the SignInError variant) is a
 * known non-actionable guard string OR one of the five known SignInError
 * variants, return the locale-resolved `fallbackBody` (the bilingual i18n
 * string for that variant). Otherwise surface `realError` as-is so the member
 * sees the REAL backend variant (#forbidden, #aiConfigError, future variants)
 * instead of a generic mask.
 */
function resolveRealError(realError: string, fallbackBody: string): string {
  return NON_ACTIONABLE_SIGNIN_ERRORS.has(realError) ? fallbackBody : realError;
}

export function SignInPage() {
  const t = useT();
  const { isAuthenticated, isPhoneAuthenticated, user } = useAuth();
  const { actor } = useBackend();
  const navigate = useNavigate();
  const redirectedRef = useRef(false);
  // returnTo is set by route guards when bouncing an unauthenticated user to
  // sign-in; we send them back to it after a successful login (when fully
  // registered). useSearch is typed via the router's Register interface.
  const search = useSearch({ strict: false }) as { returnTo?: string };
  const returnTo = search.returnTo;

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [nationalId, setNationalId] = useState("");
  // Staff sign-in reveals the National ID field; patient/member sign-in
  // (the default) shows only phone + password and passes an empty nationalId
  // to signInWithPhone so the backend skips the ID check.
  const [isStaffSignIn, setIsStaffSignIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Once authenticated and the auth store has hydrated the user object,
  // decide the destination from the user's actual backend profile state.
  // The primary success path for a registered member is /member.
  //
  // GATE: the effective authenticated signal is `isAuthenticated || isPhoneAuthenticated`.
  // The II path sets isAuthenticated=true; the phone+password path sets
  // isPhoneAuthenticated=true (and leaves isAuthenticated=false because it
  // never touches the II provider). Without the isPhoneAuthenticated branch
  // this effect never fires for phone+password sign-ins, leaving the member
  // frozen on the sign-in page even though the auth store has a hydrated user.
  useEffect(() => {
    if (redirectedRef.current) return;
    const authed = isAuthenticated || isPhoneAuthenticated;
    if (!authed || !user) return;

    // Staff pending/rejected → staff pending page. This MUST come before the
    // isFullyRegistered check below: pending/rejected staff are not "fully
    // registered" by that gate's definition, so without this early branch they
    // would be bounced to /register instead of /staff/pending. Approved staff
    // (staffApprovalStatus === 'approved') fall through to the normal
    // interfaceFromRole routing below, which sends them to /staff.
    if (
      user.registrationRole === "staff" &&
      user.staffApprovalStatus !== "approved"
    ) {
      redirectedRef.current = true;
      navigate({ to: "/staff/pending" });
      return;
    }

    // Authenticated but NOT registered → role-selection gateway so they can
    // pick Member / Service Provider / Phelp Staff and complete registration.
    if (!isFullyRegistered(user)) {
      redirectedRef.current = true;
      navigate({ to: "/register" });
      return;
    }

    // Fully registered → return to the guarded route they came from, or
    // their interface dashboard if no returnTo was set. Only honor internal
    // paths (must start with "/" and not be the sign-in/landing page itself)
    // to avoid open-redirect style surprises.
    if (
      returnTo?.startsWith("/") &&
      returnTo !== "/" &&
      returnTo !== "/signin" &&
      !returnTo.startsWith("//")
    ) {
      redirectedRef.current = true;
      navigate({ to: returnTo });
      return;
    }

    // Fully registered → their interface dashboard (member / provider / staff).
    const target: InterfaceType = interfaceFromRole(user.registrationRole);
    redirectedRef.current = true;
    navigate({ to: `/${target}` });
  }, [isAuthenticated, isPhoneAuthenticated, user, navigate, returnTo]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      // Defense-in-depth: normalize the phone to canonical +254XXXXXXXXX
      // form before sending to the auth store / backend. The backend (and
      // mock) also normalize internally at every lookup site, so this is
      // belt-and-suspenders — but it guarantees the phone the user typed
      // (e.g. "0712345678" or "712345678") matches the canonical key the
      // credential was stored under.
      const normalizedPhone = normalizePhone(phone.trim());
      const err: SignInError | null = await signInWithPhone(
        normalizedPhone,
        // Trim the password so the national ID default password matches the
        // trimmed hash stored at registration (normalizeNationalId trims).
        // Custom passwords with intentional surrounding whitespace are not a
        // real-world concern for this healthcare platform; trimming is the
        // standard, safe behavior and mirrors the phone normalization above.
        password.trim(),
        // National ID is only sent for staff sign-in. Patient/member sign-in
        // passes an empty string so the backend skips the ID check and
        // validates phone + password only. Staff sign-in sends the entered
        // ID, which the backend validates against the stored credential
        // (wrong ID reuses the generic invalid-credentials error — no
        // field-specific message).
        isStaffSignIn ? nationalId.trim() : "",
        actor,
      );
      if (err) {
        // Route the SignInError through the same resolveRealError()/
        // errorToString pattern used by the Dr. Love chat fix (TriagePage):
        // errorToString() coerces the variant __kind__ to a human-readable
        // string, then resolveRealError() surfaces that REAL backend variant
        // unless it is a known non-actionable guard string OR one of the five
        // known SignInError variants (which have dedicated bilingual i18n keys
        // and fall back to those locale-resolved bodies). Unexpected backend
        // variants (e.g. #forbidden, #aiConfigError, or any future variant)
        // are surfaced as-is instead of being masked as generic
        // "invalid credentials".
        const realError = errorToString(err);
        const fallbackBody =
          err.__kind__ === "memberNotFound"
            ? t("signin.error.memberNotFound")
            : err.__kind__ === "accountIncomplete"
              ? t("signin.error.accountIncomplete")
              : err.__kind__ === "staffDetectionFailed"
                ? t("signin.error.staffDetectionFailed")
                : err.__kind__ === "backendUnavailable"
                  ? t("signin.error.backendUnavailable")
                  : t("signin.error.invalidCredentials");
        setError(resolveRealError(realError, fallbackBody));
      }
      // On success the auth store hydrates the user and the post-auth effect
      // above routes to /member (or returnTo / register). No explicit
      // navigate() here — the effect is the single source of truth so the
      // isFullyRegistered + returnTo logic stays consistent.
    } catch (caught) {
      // Route thrown errors through the same resolveRealError()/errorToString
      // path so unexpected backend variants are surfaced as-is rather than
      // masked as generic "invalid credentials". errorToString() handles both
      // Error_-shaped objects ({ __kind__ }) and plain Error/string throws;
      // for unknown shapes it falls back to a readable string. The fallback
      // body is the locale-resolved invalid-credentials i18n key, matching the
      // known-variant path above.
      const realError = errorToString(caught);
      setError(
        resolveRealError(realError, t("signin.error.invalidCredentials")),
      );
    } finally {
      // ALWAYS reset the submitting state — including on the success path.
      // The previous version only reset submitting in the error and catch
      // branches, so on success the spinner stayed up forever (the redirect
      // effect navigates asynchronously and the button never got a chance to
      // re-render un-disabled). The finally block guarantees the loading
      // state is cleared regardless of how the promise resolved.
      setSubmitting(false);
    }
  };

  const accentSoft = "bg-member-soft text-member border-member";
  const AccentIcon = HeartPulse;

  return (
    <div className="bg-gradient-subtle relative min-h-svh overflow-hidden">
      <div className="bg-primary/5 absolute -top-24 -right-24 size-96 rounded-full blur-3xl" />
      <div className="bg-primary/5 absolute -bottom-32 -left-24 size-96 rounded-full blur-3xl" />
      <div className="relative mx-auto flex min-h-svh max-w-md flex-col items-center justify-center px-6 py-16">
        <div className="absolute top-6 left-6">
          <BackButton fallback="/" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full"
        >
          <Card className="bg-gateway-card border-gateway shadow-gateway border">
            <CardHeader className="text-center">
              <div
                className={`mx-auto flex size-14 items-center justify-center rounded-2xl border ${accentSoft}`}
              >
                <AccentIcon className="size-7" />
              </div>
              <CardTitle className="mt-4 text-2xl">
                {t("signin.title")}
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {t("signin.subtitle")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="signin-phone" className="text-sm font-medium">
                    {t("signin.phone")}
                  </Label>
                  <div className="relative">
                    <Phone className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                      id="signin-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t("signin.phonePlaceholder")}
                      required
                      disabled={submitting}
                      className="pl-9"
                      data-ocid="signin.phone.input"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="signin-password"
                    className="text-sm font-medium"
                  >
                    {t("signin.password")}
                  </Label>
                  <div className="relative">
                    <KeyRound className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                      id="signin-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t("signin.passwordPlaceholder")}
                      required
                      disabled={submitting}
                      className="pl-9"
                      data-ocid="signin.password.input"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/forgot-password" })}
                    className="text-primary hover:text-primary/80 self-end text-sm font-medium transition-colors"
                    data-ocid="signin.forgot_password.link"
                  >
                    {t("signin.forgotPassword")}
                  </button>
                </div>

                {isStaffSignIn ? (
                  <div className="flex flex-col gap-2">
                    <Label
                      htmlFor="signin-nationalid"
                      className="text-sm font-medium"
                    >
                      {t("signin.nationalid.label")}
                    </Label>
                    <div className="relative">
                      <IdCard className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <Input
                        id="signin-nationalid"
                        type="text"
                        autoComplete="off"
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value)}
                        placeholder={t("signin.nationalid.placeholder")}
                        required
                        disabled={submitting}
                        className="pl-9"
                        data-ocid="signin.nationalid.input"
                      />
                    </div>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {t("signin.staff.hint")}
                    </p>
                  </div>
                ) : null}

                {error ? (
                  <p
                    role="alert"
                    className="text-destructive text-sm leading-relaxed"
                    data-ocid="signin.error_state"
                  >
                    {error}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="shadow-crimson w-full"
                  data-ocid="signin.submit_button"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t("signin.submitting")}
                    </>
                  ) : (
                    <>
                      {t("signin.submit")}
                      <LogIn className="size-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsStaffSignIn((prev) => !prev);
                    // Clear any lingering error when switching modes so the
                    // user isn't shown a stale invalid-credentials message
                    // from the previous mode's submission.
                    setError(null);
                    // Reset the nationalId when leaving staff mode so a
                    // previously entered value doesn't leak into a later
                    // member sign-in submission.
                    if (isStaffSignIn) setNationalId("");
                  }}
                  className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                  data-ocid="signin.staff.toggle"
                  aria-pressed={isStaffSignIn}
                >
                  {isStaffSignIn
                    ? t("signin.member.toggle")
                    : t("signin.staff.toggle")}
                </button>
                {/* Distinct "Create Account" path — presented as a parallel
                    option to Sign In so visitors without an account can reach
                    the registration gateway without confusion. The primary
                    Sign In submit button above handles existing accounts; this
                    outline button is the equivalent CTA for new accounts. */}
                <div className="border-border/60 -mt-1 flex w-full items-center gap-3 py-1 text-center">
                  <div className="border-border/60 h-px flex-1 bg-border/40" />
                  <span className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                    {t("signin.or")}
                  </span>
                  <div className="border-border/60 h-px flex-1 bg-border/40" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => navigate({ to: "/register" })}
                  className="border-primary/40 text-primary hover:bg-primary/5 w-full"
                  data-ocid="signin.register.link"
                >
                  {t("signin.createAccount")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
