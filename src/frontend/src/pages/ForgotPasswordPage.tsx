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
import { requestPasswordReset, resetPassword } from "@/stores/auth-store";
import type { ResetError } from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  ClipboardCopy,
  KeyRound,
  Loader2,
  Lock,
  Phone,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * ForgotPasswordPage — two-step phone-verified password recovery.
 *
 * Step 1: the user enters their registered phone number and requests a
 * reset token. In this mock-mode app the token is returned directly and
 * displayed so the user can copy it (no SMS gateway). On
 * `#memberNotFound` we surface `forgot.error.memberNotFound` inline.
 *
 * Step 2: the user pastes the token and chooses a new password. On
 * success we show `forgot.success` and a link back to /signin so the
 * user can sign in with the new password. On `#tokenInvalid` /
 * `#tokenExpired` we surface the matching inline error.
 *
 * The page never surfaces an Internet Identity button, label, or
 * call-to-action — phone + password only. The red-and-white theme and
 * layout patterns mirror SignInPage / RegisterMemberPage
 * (`bg-gradient-subtle` shell, `bg-gateway-card` card, `shadow-crimson`
 * primary, `bg-member-soft` accent).
 */
export function ForgotPasswordPage() {
  const t = useT();
  const navigate = useNavigate();
  const { actor } = useBackend();

  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const [isRequesting, setIsRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  const mapResetError = (err: ResetError): string => {
    switch (err.__kind__) {
      case "memberNotFound":
        return t("forgotPassword.error.memberNotFound");
      case "tokenInvalid":
        return t("forgotPassword.error.tokenInvalid");
      case "tokenExpired":
        return t("forgotPassword.error.tokenExpired");
      default:
        return t("forgotPassword.error.generic");
    }
  };

  const handleRequestToken = async () => {
    setRequestError(null);
    if (!phone.trim()) {
      setRequestError(t("forgotPassword.error.memberNotFound"));
      return;
    }
    setIsRequesting(true);
    try {
      const result = await requestPasswordReset(phone.trim(), actor);
      if (result.error) {
        setRequestError(mapResetError(result.error));
        return;
      }
      if (result.token) {
        setIssuedToken(result.token.token);
        setToken(result.token.token);
        setStep(2);
      }
    } catch {
      setRequestError(t("forgotPassword.error.generic"));
    } finally {
      setIsRequesting(false);
    }
  };

  const handleResetPassword = async () => {
    setResetError(null);
    if (!token.trim() || !newPassword) {
      setResetError(t("forgotPassword.error.tokenInvalid"));
      return;
    }
    setIsResetting(true);
    try {
      const err = await resetPassword(token.trim(), newPassword, actor);
      if (err) {
        setResetError(mapResetError(err));
        return;
      }
      setIsComplete(true);
      toast.success(t("forgotPassword.success"));
    } catch {
      setResetError(t("forgotPassword.error.generic"));
    } finally {
      setIsResetting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!issuedToken) return;
    try {
      await navigator.clipboard.writeText(issuedToken);
      toast.success(t("forgotPassword.tokenLabel"));
    } catch {
      // Clipboard may be unavailable (permissions, insecure context);
      // the token is already pre-filled in the step-2 input, so a
      // silent no-op is fine.
    }
  };

  const accentSoft = "bg-member-soft text-member border-member";

  return (
    <div className="bg-gradient-subtle relative min-h-svh overflow-hidden">
      <div className="bg-primary/5 absolute -top-24 -right-24 size-96 rounded-full blur-3xl" />
      <div className="bg-primary/5 absolute -bottom-32 -left-24 size-96 rounded-full blur-3xl" />
      <div className="relative mx-auto flex min-h-svh max-w-md flex-col items-center justify-center px-6 py-16">
        <div className="absolute top-6 left-6">
          <BackButton
            fallback="/signin"
            label={t("register.back")}
            marker="forgot_password.back_button"
          />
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
                <KeyRound className="size-7" />
              </div>
              <CardTitle className="mt-4 text-2xl">
                {t("forgotPassword.title")}
              </CardTitle>
              <CardDescription className="leading-relaxed">
                {t("forgotPassword.desc")}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-5">
              {isComplete ? (
                <div
                  className="flex flex-col gap-4"
                  data-ocid="forgot_password.success_state"
                >
                  <output className="border-primary/30 bg-primary/5 flex items-start gap-3 rounded-xl border px-4 py-3">
                    <CheckCircle2 className="text-primary mt-0.5 size-5 shrink-0" />
                    <p className="text-foreground text-sm leading-relaxed">
                      {t("forgotPassword.success")}
                    </p>
                  </output>
                  <Button
                    onClick={() => navigate({ to: "/signin" })}
                    className="shadow-crimson w-full"
                    data-ocid="forgot_password.back_to_signin.button"
                  >
                    {t("forgotPassword.backToSignIn")}
                  </Button>
                </div>
              ) : step === 1 ? (
                <div
                  className="flex flex-col gap-5"
                  data-ocid="forgot_password.step1.section"
                >
                  <div>
                    <Label
                      htmlFor="forgot-phone"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      {t("forgotPassword.phone")}
                    </Label>
                    <div className="relative">
                      <Phone className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <Input
                        id="forgot-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t("forgotPassword.phonePlaceholder")}
                        className="pl-9"
                        data-ocid="forgot_password.phone.input"
                      />
                    </div>
                  </div>

                  {requestError && (
                    <p
                      className="text-destructive text-sm leading-relaxed"
                      role="alert"
                      data-ocid="forgot_password.request.error_state"
                    >
                      {requestError}
                    </p>
                  )}

                  <Button
                    onClick={handleRequestToken}
                    disabled={isRequesting}
                    className="shadow-crimson w-full"
                    data-ocid="forgot_password.request_token.primary_button"
                  >
                    {isRequesting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        {t("forgotPassword.requesting")}
                      </>
                    ) : (
                      <>
                        <KeyRound className="size-4" />
                        {t("forgotPassword.requestToken")}
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div
                  className="flex flex-col gap-5"
                  data-ocid="forgot_password.step2.section"
                >
                  {issuedToken && (
                    <div
                      className="border-primary/30 bg-primary/5 flex flex-col gap-2 rounded-xl border px-4 py-3"
                      data-ocid="forgot_password.token.panel"
                    >
                      <span className="text-foreground text-xs font-semibold uppercase tracking-wide">
                        {t("forgotPassword.tokenLabel")}
                      </span>
                      <div className="flex items-center gap-2">
                        <code className="text-foreground bg-muted/60 flex-1 truncate rounded-md px-2 py-1.5 font-mono text-sm">
                          {issuedToken}
                        </code>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleCopyToken}
                          aria-label={t("forgotPassword.tokenLabel")}
                          data-ocid="forgot_password.copy_token.button"
                        >
                          <ClipboardCopy className="size-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  <div>
                    <Label
                      htmlFor="forgot-token"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      {t("forgotPassword.tokenLabel")}
                    </Label>
                    <Input
                      id="forgot-token"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder={t("forgotPassword.tokenPlaceholder")}
                      data-ocid="forgot_password.token.input"
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="forgot-new-password"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      {t("forgotPassword.newPassword")}
                    </Label>
                    <div className="relative">
                      <Lock className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <Input
                        id="forgot-new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t("forgotPassword.newPasswordPlaceholder")}
                        className="pl-9"
                        data-ocid="forgot_password.new_password.input"
                      />
                    </div>
                  </div>

                  {resetError && (
                    <p
                      className="text-destructive text-sm leading-relaxed"
                      role="alert"
                      data-ocid="forgot_password.reset.error_state"
                    >
                      {resetError}
                    </p>
                  )}

                  <div className="flex flex-col gap-3">
                    <Button
                      onClick={handleResetPassword}
                      disabled={isResetting}
                      className="shadow-crimson w-full"
                      data-ocid="forgot_password.submit.primary_button"
                    >
                      {isResetting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          {t("forgotPassword.submitting")}
                        </>
                      ) : (
                        <>
                          <Lock className="size-4" />
                          {t("forgotPassword.submit")}
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setStep(1);
                        setToken("");
                        setNewPassword("");
                        setResetError(null);
                      }}
                      className="border-primary/40 text-primary hover:bg-primary/5 w-full"
                      data-ocid="forgot_password.back_to_step1.secondary_button"
                    >
                      {t("register.back")}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
