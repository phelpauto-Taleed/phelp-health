import {
  type StaffRegistrationInput,
  StaffRegistrationStatus,
  StaffRole,
  UserRole,
} from "@/backend";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/hooks/use-t";
import { useAuthenticatedBackend } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/auth-store";
import type {
  RegistrationError,
  StaffRegistrationResult,
} from "@/types/new-features";
import { asNewFeatures } from "@/types/new-features";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Briefcase,
  Clock,
  IdCard,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type StaffFieldName = "name" | "phone" | "nationalId" | "staffRole";

/**
 * Map a RegistrationError variant to a human-readable message per the
 * product spec. #fieldError returns its carried message; the duplicate /
 * weak-password variants return the inline English strings the spec
 * requires. The caller decides whether to wire the message into
 * field-level state (for #fieldError) or a form-level banner (for the
 * duplicate / weak-password variants).
 */
function describeStaffRegistrationError(err: RegistrationError): string {
  switch (err.__kind__) {
    case "fieldError":
      return err.fieldError.message;
    case "duplicatePhone":
      return "phone already registered";
    case "duplicateNationalId":
      return "national ID already registered";
    case "weakPassword":
      return "password too weak";
    default:
      return "Registration failed. Please check your details and try again.";
  }
}

type StaffFormValues = {
  name: string;
  phone: string;
  nationalId: string;
};

interface StaffRoleOption {
  role: StaffRole;
  labelKey:
    | "register.staff.role.caseHandler"
    | "register.staff.role.ceo"
    | "register.staff.role.hr"
    | "register.staff.role.accountant"
    | "register.staff.role.marketing"
    | "register.staff.role.sales"
    | "register.staff.role.admin";
  marker: string;
}

const staffRoleOptions: StaffRoleOption[] = [
  {
    role: StaffRole.caseHandler,
    labelKey: "register.staff.role.caseHandler",
    marker: "register.staff.role.option.1",
  },
  {
    role: StaffRole.ceo,
    labelKey: "register.staff.role.ceo",
    marker: "register.staff.role.option.2",
  },
  {
    role: StaffRole.hr,
    labelKey: "register.staff.role.hr",
    marker: "register.staff.role.option.3",
  },
  {
    role: StaffRole.accountant,
    labelKey: "register.staff.role.accountant",
    marker: "register.staff.role.option.4",
  },
  {
    role: StaffRole.marketing,
    labelKey: "register.staff.role.marketing",
    marker: "register.staff.role.option.5",
  },
  {
    role: StaffRole.sales,
    labelKey: "register.staff.role.sales",
    marker: "register.staff.role.option.6",
  },
  {
    role: StaffRole.admin,
    labelKey: "register.staff.role.admin",
    marker: "register.staff.role.option.7",
  },
];

export function RegisterStaffPage() {
  const t = useT();
  const { actor, identity, isInitializing, isLoggingIn, login } =
    useAuthenticatedBackend();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<StaffRole | null>(null);

  // Authenticated-actor readiness gate. There is a hydration window where
  // useInternetIdentity reports isAuthenticated=true but the identity
  // object has not yet been handed to useAuthenticatedBackend, so the
  // memoized actor is still null (the hook now returns null until identity
  // is present). Gating the submit button AND the submit handler on this
  // flag guarantees the registerStaff mutation can NEVER fire while the
  // authenticated identity is absent — closing the timing gap that let
  // resolveActor build an ANONYMOUS actor and the backend reject the call
  // with #unauthorized ("You must be signed in") even though the user
  // believed they were signed in.
  const actorReady = !!actor && !!identity;

  // Field-level errors surfaced from backend #fieldError variants (and
  // the duplicate / weak-password variants when they map to a specific
  // field). Cleared on input change so the user can correct and retry.
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<StaffFieldName, string>>
  >({});
  // Form-level banner for variants that don't map to a single field
  // (#duplicatePhone / #duplicateNationalId / #weakPassword when the
  // backend doesn't pin a field, plus unexpected errors).
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Controls the pending-approval info box. Defaults to true so the
  // hint is visible on first render, but is reset to false at the start
  // of every submit attempt so a stale pending box never shows alongside
  // a fresh red auth error (e.g. when an unauthenticated submit hits the
  // backend's "You must be signed in" rejection).
  const [showPendingNotice, setShowPendingNotice] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StaffFormValues>();

  const registerStaff = useMutation<
    StaffRegistrationResult,
    Error,
    StaffRegistrationInput
  >({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Backend not ready");
      // Use the typed new-features overload so the RegistrationError
      // variants (#fieldError / #duplicatePhone / #duplicateNationalId /
      // #weakPassword) are surfaced as typed values instead of the raw
      // Error_ string the generated binding still returns, and so the
      // #masterAdminGranted bypass variant is surfaced for onSuccess to
      // branch on.
      const res = await asNewFeatures(actor).registerStaff(input);
      if (res.__kind__ === "err") {
        // Throw the typed variant so onError can pattern-match on
        // __kind__ and route the message to field vs. form state.
        throw res.err as unknown as Error;
      }
      // Return the full variant (#ok | #masterAdminGranted) so onSuccess
      // can branch on the master bypass and route the master credential
      // straight to /admin instead of /staff/pending.
      return res;
    },
    onSuccess: (res, input) => {
      if (res.__kind__ === "masterAdminGranted") {
        // Master-admin bypass: Antony James (+254713053152, nationalId
        // 22932481) was auto-granted #admin at registration time. Route
        // straight to the admin dashboard with the bilingual
        // "Super-admin access granted" success message instead of the
        // standard /staff/pending flow.
        useAuthStore.getState().setUser({
          principal: "pending-staff",
          role: UserRole.admin,
          name: input.name,
          registrationRole: "staff",
          staffApprovalStatus: StaffRegistrationStatus.approved,
        });
        toast.success(t("register.staff.masterAdminGrantedToast"));
        navigate({ to: "/admin" });
        return;
      }
      // Standard pending registration (#ok): keep the existing behavior
      // — set staffApprovalStatus=pending and navigate to /staff/pending.
      useAuthStore.getState().setUser({
        principal: "pending-staff",
        role: UserRole.user,
        name: input.name,
        registrationRole: "staff",
        staffApprovalStatus: StaffRegistrationStatus.pending,
      });
      toast.success(
        t("register.staff.successToast")
          .replace("{name}", input.name.trim())
          .replace("{phone}", input.phone.trim())
          .replace("{nationalId}", input.nationalId.trim()),
      );
      navigate({ to: "/staff/pending" });
    },
    onError: (e) => {
      // The mutationFn throws the RegistrationError variant (cast to
      // Error). Pattern-match on __kind__ to route the message to the
      // right surface: #fieldError → field-level state keyed by the
      // offending field; #duplicatePhone / #duplicateNationalId /
      // #weakPassword → form-level banner with the inline English
      // string the spec requires.
      const err = e as unknown as RegistrationError;
      if (err && typeof err === "object" && "__kind__" in err) {
        switch (err.__kind__) {
          case "fieldError": {
            const field = err.fieldError.field as StaffFieldName;
            const message = err.fieldError.message;
            if (field) {
              setFieldErrors((prev) => ({ ...prev, [field]: message }));
            } else {
              setSubmitError(message);
            }
            return;
          }
          case "duplicatePhone":
          case "duplicateNationalId":
          case "weakPassword":
            setSubmitError(describeStaffRegistrationError(err));
            return;
          case "alreadyExists":
            setSubmitError(t("register.staff.error.alreadyExists"));
            return;
          case "unauthorized":
            setSubmitError(t("register.staff.error.unauthorized"));
            // Surface the sign-in entry point alongside the error so the
            // user has an actionable next step instead of just a message.
            // The banner below renders a sign-in button when not
            // authenticated; flipping showPendingNotice off ensures the
            // stale pending info box doesn't compete with this error.
            setShowPendingNotice(false);
            return;
          default:
            break;
        }
      }
      setSubmitError(
        e.message ||
          "Registration failed. Please check your details and try again.",
      );
    },
  });

  const onSubmit = (values: StaffFormValues) => {
    // Clear prior server-derived errors before a fresh submit so stale
    // messages don't linger after the user corrects the input.
    setFieldErrors({});
    setSubmitError(null);
    // Hide the pending-approval info box for this submit attempt so a
    // stale pending box never shows alongside a fresh red auth error.
    // It is re-shown only on a successful pending registration. This
    // runs UNCONDITIONALLY at the very top of onSubmit, before any
    // early return or guard, so a contradictory pending box can never
    // appear alongside a fresh auth error.
    setShowPendingNotice(false);
    // Authenticated-actor gate. The submit button is also disabled when
    // !actorReady, but handleSubmit can still invoke onSubmit from a
    // stale closure during the hydration window (the button's disabled
    // prop lags one render behind actorReady). Re-checking here and
    // returning early — WITHOUT firing the mutation — guarantees the
    // registerStaff call can NEVER capture a stale anonymous actor.
    // Surface the same actionable "must be signed in" error the
    // #unauthorized branch uses so the sign-in banner below renders
    // (it is gated on !actorReady && !isInitializing) and the user has
    // a clear next step instead of a silent no-op.
    if (!actorReady) {
      setSubmitError(t("register.staff.error.unauthorized"));
      return;
    }
    if (!selectedRole) {
      setFieldErrors((prev) => ({
        ...prev,
        staffRole: "Please select a staff role",
      }));
      return;
    }
    registerStaff.mutate({
      name: values.name,
      phone: values.phone,
      nationalId: values.nationalId.trim(),
      staffRole: selectedRole,
    });
  };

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
            <div className="bg-staff-soft text-staff border-staff flex size-12 items-center justify-center rounded-xl border">
              <ShieldCheck className="size-6" />
            </div>
            <CardTitle className="mt-3 text-2xl">
              {t("register.staff.formTitle")}
            </CardTitle>
            <CardDescription className="leading-relaxed">
              {t("register.staff.formDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Sign-in banner — shown when the authenticated actor is not
                ready. This covers two cases: (1) the user is genuinely not
                signed in (!isAuthenticated), and (2) II reports
                isAuthenticated=true but the identity object has not yet
                hydrated into the memoized actor (the timing gap that
                previously produced a stale anonymous actor and a
                #unauthorized rejection). In both cases the user needs the
                same actionable next step: sign in (or wait for the in-flight
                sign-in to finish). The banner is hidden while
                isInitializing so it doesn't flash before II has settled. */}
            {!actorReady && !isInitializing && (
              <output
                className="border-staff bg-staff-soft flex flex-col gap-3 rounded-lg border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                data-ocid="register.staff.signin_required.banner"
              >
                <div className="flex items-start gap-2.5">
                  <LogIn className="text-staff mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-foreground text-sm font-semibold leading-snug">
                      {t("register.staff.signInRequiredTitle")}
                    </p>
                    <p className="text-foreground/80 mt-0.5 text-xs leading-relaxed">
                      {t("register.staff.signInRequiredDesc")}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={login}
                  disabled={isLoggingIn}
                  className="shadow-crimson sm:shrink-0"
                  data-ocid="register.staff.signin_required.button"
                >
                  {isLoggingIn ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <LogIn className="size-4" />
                  )}
                  {t("register.staff.signInButton")}
                </Button>
              </output>
            )}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-5"
              noValidate
            >
              <div>
                <Label
                  htmlFor="staff-name"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("register.staff.name")}
                </Label>
                <Input
                  id="staff-name"
                  placeholder="Achieng Otieno"
                  aria-invalid={
                    errors.name || fieldErrors.name ? true : undefined
                  }
                  data-ocid="register.staff.name.input"
                  {...register("name", { required: "Name is required" })}
                />
                {errors.name?.message && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.name.field_error"
                    role="alert"
                  >
                    {errors.name.message}
                  </p>
                )}
                {fieldErrors.name && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.name.server_field_error"
                    role="alert"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <Label
                  htmlFor="staff-phone"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("register.staff.phone")}
                </Label>
                <Input
                  id="staff-phone"
                  type="tel"
                  placeholder="+254 712 345 678"
                  aria-invalid={
                    errors.phone || fieldErrors.phone ? true : undefined
                  }
                  data-ocid="register.staff.phone.input"
                  {...register("phone", { required: "Phone is required" })}
                />
                {errors.phone?.message && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.phone.field_error"
                    role="alert"
                  >
                    {errors.phone.message}
                  </p>
                )}
                {fieldErrors.phone && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.phone.server_field_error"
                    role="alert"
                  >
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              <div>
                <Label
                  htmlFor="staff-nationalid"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("register.staff.nationalid.label")}
                </Label>
                <div className="relative">
                  <IdCard className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="staff-nationalid"
                    placeholder={t("register.staff.nationalid.placeholder")}
                    autoComplete="off"
                    aria-invalid={
                      errors.nationalId || fieldErrors.nationalId
                        ? true
                        : undefined
                    }
                    className="pl-9"
                    data-ocid="register.staff.nationalid.input"
                    {...register("nationalId", {
                      required: "National ID is required",
                    })}
                  />
                </div>
                {errors.nationalId?.message && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.nationalid.field_error"
                    role="alert"
                  >
                    {errors.nationalId.message}
                  </p>
                )}
                {fieldErrors.nationalId && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.nationalid.server_field_error"
                    role="alert"
                  >
                    {fieldErrors.nationalId}
                  </p>
                )}
              </div>

              <div>
                <Label
                  htmlFor="staff-role"
                  className="mb-1.5 block text-sm font-medium"
                >
                  {t("register.staff.role")}
                </Label>
                <Select
                  value={selectedRole ?? undefined}
                  onValueChange={(v) => setSelectedRole(v as StaffRole)}
                >
                  <SelectTrigger
                    id="staff-role"
                    className="w-full"
                    data-ocid="register.staff.role.select"
                    aria-label={t("register.staff.role")}
                  >
                    <SelectValue placeholder={t("register.staff.role")} />
                  </SelectTrigger>
                  <SelectContent>
                    {staffRoleOptions.map((opt) => (
                      <SelectItem
                        key={opt.role}
                        value={opt.role}
                        data-ocid={opt.marker}
                      >
                        <Briefcase className="text-staff mr-2 inline size-4" />
                        {t(opt.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!selectedRole && !fieldErrors.staffRole && (
                  <p className="text-muted-foreground mt-1.5 text-xs">
                    Select a role to continue.
                  </p>
                )}
                {fieldErrors.staffRole && (
                  <p
                    className="text-destructive mt-1.5 text-xs"
                    data-ocid="register.staff.role.field_error"
                    role="alert"
                  >
                    {fieldErrors.staffRole}
                  </p>
                )}
              </div>

              {showPendingNotice && (
                <div className="bg-staff-soft border-staff flex items-start gap-2 rounded-lg border px-3 py-2.5">
                  <Clock className="text-staff mt-0.5 size-4 shrink-0" />
                  <p className="text-foreground/80 text-xs leading-relaxed">
                    {t("register.staff.pendingNotice")}
                  </p>
                </div>
              )}

              {submitError && (
                <div
                  className="border-destructive/40 bg-destructive/10 rounded-lg border px-4 py-3"
                  data-ocid="register.staff.submit.error_state"
                  role="alert"
                >
                  <p className="text-destructive text-sm leading-relaxed">
                    {submitError}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate({ to: "/register" })}
                  data-ocid="register.staff.back_button"
                >
                  <ArrowLeft className="size-4" />
                  {t("register.back")}
                </Button>
                <Button
                  type="submit"
                  disabled={registerStaff.isPending || !actorReady}
                  className="shadow-crimson"
                  data-ocid="register.staff.submit_button"
                >
                  {registerStaff.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  {t("register.staff.submit")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
