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
import { useT } from "@/hooks/use-t";
import { useAuthenticatedBackend } from "@/hooks/useAuth";
import { registerAndSignIn } from "@/stores/auth-store";
import type { RegistrationError, SignInError } from "@/types/new-features";
import { asNewFeatures } from "@/types/new-features";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { HeartPulse, Loader2, LogIn, MessageSquare } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

type FieldName = "name" | "phone" | "nationalId" | "password";

/**
 * Map a SignInError variant to a localized, user-facing message. Falls back
 * to a generic error string for unknown variants so the UI never shows a raw
 * __kind__ value.
 */
function describeSignInError(
  err: SignInError,
  t: (key: never) => string,
): string {
  switch (err.__kind__) {
    case "invalidCredentials":
      return t("signin.error.invalidCredentials" as never) as string;
    case "memberNotFound":
      return t("signin.error.memberNotFound" as never) as string;
    case "backendUnavailable":
      return t("signin.error.backendUnavailable" as never) as string;
    default:
      return t("signin.error.generic" as never) as string;
  }
}

/**
 * Apply a RegistrationError variant to the form's field-level and
 * form-level error state. Returns the variant mapped to a human-readable
 * message so the page can surface it. #fieldError wires its message into
 * fieldErrors keyed by the offending field; #duplicatePhone,
 * #duplicateNationalId, and #weakPassword surface as form-level banners
 * via duplicateError / submitError. #alreadyExists and #unauthorized are
 * surfaced as form-level submit errors with their real, localized
 * messages instead of falling through to a generic "Registration failed"
 * string that would hide the backend's actual rejection reason.
 */
function applyRegistrationError(
  err: RegistrationError,
  setFieldErrors: (
    updater: (
      prev: Partial<Record<FieldName, string>>,
    ) => Partial<Record<FieldName, string>>,
  ) => void,
  t: (key: never) => string,
): string {
  switch (err.__kind__) {
    case "fieldError": {
      const field = err.fieldError.field as FieldName;
      const message = err.fieldError.message;
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [field]: message }));
      }
      return message;
    }
    case "duplicatePhone":
      return "phone already registered";
    case "duplicateNationalId":
      return "national ID already registered";
    case "weakPassword":
      return "password too weak";
    case "alreadyExists":
      // Real backend reason: the caller's principal already has a member
      // registration on file. Surface the localized message instead of a
      // generic "Registration failed" string so the member knows to sign
      // in rather than re-register.
      return t("register.member.error.alreadyExists" as never) as string;
    case "unauthorized":
      // Real backend reason: the caller is anonymous; member registration
      // requires a signed-in principal. Surface the localized message
      // (with the sign-in entry point) instead of a generic string.
      return t("register.member.error.unauthorized" as never) as string;
    default:
      return t("register.error.connectionFailed" as never) as string;
  }
}

export function RegisterMemberPage() {
  const t = useT();
  // Use the AUTHENTICATED backend actor (carries the II identity) instead
  // of the anonymous useBackend() actor. registerMember is a principal-
  // gated backend call — an anonymous actor is rejected with
  // #unauthorized, no MemberCredential is stored, and the subsequent
  // sign-in returns #memberNotFound masked as "No account found". This
  // mirrors the staff registration path (RegisterStaffPage.tsx:133).
  const { actor, identity, isInitializing, isLoggingIn, login } =
    useAuthenticatedBackend();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { returnTo?: string };
  const returnTo = search.returnTo;

  // Authenticated-actor readiness gate. There is a hydration window where
  // useInternetIdentity reports isAuthenticated=true but the identity
  // object has not yet been handed to useAuthenticatedBackend, so the
  // memoized actor is still null. Gating the submit button AND the submit
  // handler on this flag guarantees registerAndSignIn can NEVER fire
  // while the authenticated identity is absent — closing the timing gap
  // that let resolveActor build an ANONYMOUS actor and the backend reject
  // the call with #unauthorized. Mirrors RegisterStaffPage.tsx:147.
  const actorReady = !!actor && !!identity;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [password, setPassword] = useState("");

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldName, string>>
  >({});
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phoneDuplicatePrompt, setPhoneDuplicatePrompt] = useState<
    string | null
  >(null);

  const validateFields = (): boolean => {
    const errors: Partial<Record<FieldName, string>> = {};
    if (!name.trim()) errors.name = "Please enter your full name";
    if (!phone.trim()) errors.phone = "Please enter your phone number";
    if (!nationalId.trim()) errors.nationalId = "Please enter your national ID";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    setDuplicateError(null);
    setSubmitError(null);
    // Authenticated-actor gate. The submit button is also disabled when
    // !actorReady, but handleSubmit can still be invoked from a stale
    // closure during the hydration window. Re-checking here and returning
    // early — WITHOUT firing the call — guarantees registerAndSignIn can
    // NEVER capture a stale anonymous actor. Surface the same actionable
    // "must be signed in" error the #unauthorized branch uses so the
    // sign-in banner below renders and the user has a clear next step
    // instead of a silent no-op. Mirrors RegisterStaffPage.tsx:301-304.
    if (!actorReady) {
      setSubmitError(
        t("register.member.error.unauthorized" as never) as string,
      );
      return;
    }
    if (!validateFields()) return;

    // Pre-submit duplicate phone/ID check (preserved from the prior
    // implementation). If the check itself fails, fall through to the
    // register call — the backend will reject if the values are truly
    // duplicate.
    if (actor) {
      setIsCheckingDuplicate(true);
      try {
        const newActor = asNewFeatures(actor);
        const dupRes = await newActor.checkMemberRegistrationDuplicates(
          phone,
          nationalId,
        );
        if (dupRes.__kind__ === "duplicate") {
          const field = dupRes.duplicate.field as FieldName | undefined;
          const message = dupRes.duplicate.message;
          if (field) {
            setFieldErrors((prev) => ({ ...prev, [field]: message }));
          }
          setDuplicateError(
            "This phone number or national ID is already registered. Please contact admin via chat for assistance.",
          );
          setIsCheckingDuplicate(false);
          return;
        }
      } catch {
        // Duplicate check unavailable — proceed; backend will reject if needed.
      }
      setIsCheckingDuplicate(false);
    }

    // registerAndSignIn calls registerMember then immediately signs the user
    // in, hydrating the persisted auth store so the /member route guard
    // admits them. password is null when the optional field is blank, which
    // the backend interprets as "use the national ID as the password".
    // The authenticated actor is passed through so registerMember sees a
    // signed-in principal and does not reject with #unauthorized.
    const pw = password.trim() === "" ? null : password.trim();
    setIsSubmitting(true);
    try {
      const err = await registerAndSignIn(
        name.trim(),
        phone.trim(),
        nationalId.trim(),
        pw,
        actor,
      );
      if (err) {
        // Distinguish registration errors (duplicate / weak password /
        // field / alreadyExists / unauthorized) from sign-in errors so the
        // right message surfaces.
        if (
          err.__kind__ === "fieldError" ||
          err.__kind__ === "duplicatePhone" ||
          err.__kind__ === "duplicateNationalId" ||
          err.__kind__ === "weakPassword" ||
          err.__kind__ === "alreadyExists" ||
          err.__kind__ === "unauthorized"
        ) {
          const message = applyRegistrationError(
            err as RegistrationError,
            setFieldErrors,
            t,
          );
          // Duplicate phone / national ID surface as the duplicate banner
          // (with the contact-admin action); #unauthorized surfaces as the
          // submit error so the sign-in banner (gated on !actorReady)
          // renders alongside it; everything else surfaces inline.
          if (
            err.__kind__ === "duplicatePhone" ||
            err.__kind__ === "duplicateNationalId"
          ) {
            setDuplicateError(
              "This phone number or national ID is already registered. Please contact admin via chat for assistance.",
            );
          } else {
            setSubmitError(message);
          }
        } else {
          setSubmitError(describeSignInError(err as SignInError, t));
        }
        setIsSubmitting(false);
        return;
      }
      toast.success(
        t("register.member.successToast")
          .replace("{name}", name.trim())
          .replace("{phone}", phone.trim()),
      );
      // Honor a returnTo search param (e.g. "/triage") so a registration
      // flow triggered from a guarded route bounces the user back there
      // instead of always landing on /member. Only honor internal paths
      // to avoid open-redirect surprises.
      if (
        returnTo?.startsWith("/") &&
        returnTo !== "/" &&
        returnTo !== "/signin" &&
        returnTo !== "/register" &&
        !returnTo.startsWith("//")
      ) {
        navigate({ to: returnTo });
      } else {
        navigate({ to: "/member" });
      }
    } catch (e) {
      // A thrown error here is a canister/agent-level failure (network
      // drop, replica unreachable, agent handshake error) — NOT a
      // recognizable AuthError / RegistrationError variant (those are
      // returned, not thrown). Surfacing the raw e.message is often
      // opaque to the user. Fall back to the localized connection-failure
      // string so the user sees a clear, actionable message indicating a
      // service problem rather than an opaque stack-derived string.
      void e;
      setSubmitError(t("register.error.connectionFailed" as never) as string);
      setIsSubmitting(false);
    }
  };

  const busy = isCheckingDuplicate || isSubmitting;

  return (
    <div className="bg-gradient-subtle flex min-h-svh items-center justify-center px-6 pt-16 pb-40">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="bg-gateway-card border-gateway shadow-gateway border">
          <CardHeader>
            <div className="bg-member-soft text-member border-member flex size-12 items-center justify-center rounded-xl border">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-3 text-2xl">
              {t("register.member.formTitle")}
            </CardTitle>
            <CardDescription className="leading-relaxed">
              {t("register.member.formDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Sign-in banner — shown when the authenticated actor is not
                ready. This covers two cases: (1) the user is genuinely not
                signed in, and (2) II reports isAuthenticated=true but the
                identity object has not yet hydrated into the memoized actor
                (the timing gap that previously produced a stale anonymous
                actor and a #unauthorized rejection). In both cases the user
                needs the same actionable next step: sign in (or wait for the
                in-flight sign-in to finish). The banner is hidden while
                isInitializing so it doesn't flash before II has settled.
                Mirrors RegisterStaffPage.tsx:341-382. */}
            {!actorReady && !isInitializing && (
              <output
                className="border-member bg-member-soft flex flex-col gap-3 rounded-lg border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                data-ocid="register.member.signin_required.banner"
              >
                <div className="flex items-start gap-2.5">
                  <LogIn className="text-member mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-foreground text-sm font-semibold leading-snug">
                      {t("register.member.signInRequiredTitle")}
                    </p>
                    <p className="text-foreground/80 mt-0.5 text-xs leading-relaxed">
                      {t("register.member.signInRequiredDesc")}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={login}
                  disabled={isLoggingIn}
                  className="shadow-crimson sm:shrink-0"
                  data-ocid="register.member.signin_required.button"
                >
                  {isLoggingIn ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogIn className="size-4" />
                  )}
                  {t("register.member.signInButton")}
                </Button>
              </output>
            )}
            {/* Waiting state — shown while II is initializing OR the
                authenticated actor is still hydrating (isInitializing true,
                or actorReady false because the identity hasn't landed yet
                but II reports it's working on it). Distinct from the
                sign-in banner above: this is a transient "hold on"
                indicator, not a call to action. Mirrors the staff path's
                disabled-button-while-initializing behavior. */}
            {isInitializing && !actorReady && (
              <output
                className="border-member bg-member-soft flex items-center gap-2.5 rounded-lg border px-4 py-3"
                data-ocid="register.member.actor_not_ready.loading_state"
                aria-live="polite"
              >
                <Loader2 className="text-member size-4 shrink-0 animate-spin" />
                <p className="text-foreground/80 text-sm leading-relaxed">
                  {t("register.member.actorNotReady")}
                </p>
              </output>
            )}
            <div>
              <Label
                htmlFor="member-name"
                className="mb-1.5 block text-sm font-medium"
              >
                {t("register.member.name")}
              </Label>
              <Input
                id="member-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name)
                    setFieldErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="Wanjiku Kamau"
                aria-invalid={!!fieldErrors.name}
                data-ocid="register.member.name.input"
              />
              {fieldErrors.name && (
                <p
                  className="text-destructive mt-1.5 text-sm"
                  data-ocid="register.member.name.field_error"
                  role="alert"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>
            <div>
              <Label
                htmlFor="member-phone"
                className="mb-1.5 block text-sm font-medium"
              >
                {t("register.member.phone")}
              </Label>
              <Input
                id="member-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setPhoneDuplicatePrompt(null);
                  if (fieldErrors.phone)
                    setFieldErrors((p) => ({ ...p, phone: undefined }));
                }}
                onBlur={async () => {
                  const trimmed = phone.trim();
                  if (!actor || !trimmed) return;
                  try {
                    const res = await actor.checkDuplicatePhone(trimmed);
                    if (res.__kind__ === "duplicate") {
                      const prompt = t(
                        "register.member.duplicatePhone.prompt" as never,
                      ) as string;
                      setPhoneDuplicatePrompt(prompt);
                      setFieldErrors((prev) => ({
                        ...prev,
                        phone: prompt,
                      }));
                    }
                  } catch {
                    // Duplicate check unavailable — fall through to the
                    // pre-submit backstop in handleSubmit.
                  }
                }}
                placeholder="+254 712 345 678"
                aria-invalid={!!fieldErrors.phone}
                data-ocid="register.member.phone.input"
              />
              {fieldErrors.phone && (
                <p
                  className="text-destructive mt-1.5 text-sm"
                  data-ocid="register.member.phone.field_error"
                  role="alert"
                >
                  {fieldErrors.phone}
                </p>
              )}
              {phoneDuplicatePrompt && (
                <p
                  className="text-destructive mt-1.5 text-sm font-medium"
                  data-ocid="register.member.phone.duplicate_prompt"
                  role="alert"
                >
                  {phoneDuplicatePrompt}
                </p>
              )}
            </div>
            <div>
              <Label
                htmlFor="member-id"
                className="mb-1.5 block text-sm font-medium"
              >
                {t("register.member.nationalId")}
              </Label>
              <Input
                id="member-id"
                value={nationalId}
                onChange={(e) => {
                  setNationalId(e.target.value);
                  if (fieldErrors.nationalId)
                    setFieldErrors((p) => ({ ...p, nationalId: undefined }));
                }}
                placeholder="12345678"
                aria-invalid={!!fieldErrors.nationalId}
                data-ocid="register.member.nationalid.input"
              />
              {fieldErrors.nationalId && (
                <p
                  className="text-destructive mt-1.5 text-sm"
                  data-ocid="register.member.nationalid.field_error"
                  role="alert"
                >
                  {fieldErrors.nationalId}
                </p>
              )}
            </div>
            <div>
              <Label
                htmlFor="member-password"
                className="mb-1.5 block text-sm font-medium"
              >
                {t("register.member.password")}
              </Label>
              <Input
                id="member-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password)
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder={t("register.member.passwordPlaceholder")}
                aria-invalid={!!fieldErrors.password}
                data-ocid="register.member.password.input"
              />
              {fieldErrors.password && (
                <p
                  className="text-destructive mt-1.5 text-sm"
                  data-ocid="register.member.password.field_error"
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              )}
              <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                {t("register.member.passwordHelper")}
              </p>
            </div>
            {duplicateError && (
              <div
                className="border-destructive/40 bg-destructive/10 flex flex-col gap-3 rounded-lg border px-4 py-3"
                data-ocid="register.member.duplicate.error_state"
                role="alert"
              >
                <p className="text-destructive text-sm leading-relaxed">
                  {duplicateError}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start"
                  onClick={() =>
                    navigate({
                      to: "/signin",
                      search: { returnTo: "/register/member" },
                    })
                  }
                  data-ocid="register.member.contact_admin_chat.button"
                >
                  <MessageSquare className="size-4" />
                  Contact admin via chat
                </Button>
              </div>
            )}
            {submitError && (
              <div
                className="border-destructive/40 bg-destructive/10 rounded-lg border px-4 py-3"
                data-ocid="register.member.submit.error_state"
                role="alert"
              >
                <p className="text-destructive text-sm leading-relaxed">
                  {submitError}
                </p>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <BackButton
                fallback="/register"
                label={t("register.back")}
                marker="register.member.back_button"
              />
              <Button
                onClick={handleSubmit}
                disabled={busy || !actorReady}
                className="shadow-crimson"
                data-ocid="register.member.submit_button"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <HeartPulse className="size-4" />
                )}
                {t("register.member.submit")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
