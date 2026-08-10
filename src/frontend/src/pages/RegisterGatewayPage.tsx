import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { type RegistrationRole, useAuthStore } from "@/stores/auth-store";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import { motion } from "motion/react";

interface RoleOption {
  role: RegistrationRole;
  icon: typeof HeartPulse;
  accent: string;
  titleKey:
    | "register.member.title"
    | "register.provider.title"
    | "register.staff.title";
  descKey:
    | "register.member.desc"
    | "register.provider.desc"
    | "register.staff.desc";
  marker: string;
  route: string;
}

const options: RoleOption[] = [
  {
    role: "member",
    icon: HeartPulse,
    accent: "member",
    titleKey: "register.member.title",
    descKey: "register.member.desc",
    marker: "register.role.card.1",
    route: "/register/member",
  },
  {
    role: "serviceProvider",
    icon: Stethoscope,
    accent: "provider",
    titleKey: "register.provider.title",
    descKey: "register.provider.desc",
    marker: "register.role.card.2",
    route: "/register/provider",
  },
  {
    role: "staff",
    icon: ShieldCheck,
    accent: "staff",
    titleKey: "register.staff.title",
    descKey: "register.staff.desc",
    marker: "register.role.card.3",
    route: "/register/staff",
  },
];

export function RegisterGatewayPage() {
  const t = useT();
  const navigate = useNavigate();
  const setPendingRegistrationRole = useAuthStore(
    (s) => s.setPendingRegistrationRole,
  );

  const handleSelect = (opt: RoleOption) => {
    setPendingRegistrationRole(opt.role);
    navigate({ to: opt.route });
  };

  return (
    <div className="bg-gradient-subtle relative min-h-svh overflow-hidden">
      <div className="bg-primary/5 absolute -top-24 -right-24 size-96 rounded-full blur-3xl" />
      <div className="bg-primary/5 absolute -bottom-32 -left-24 size-96 rounded-full blur-3xl" />
      <div className="relative mx-auto flex min-h-svh max-w-5xl flex-col items-center justify-center px-6 py-16">
        <div className="absolute top-6 left-6">
          <BackButton fallback="/" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <span className="bg-primary/10 text-primary mb-4 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
            <HeartPulse className="size-3.5" />
            phelp health
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("register.title")}
          </h1>
          <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-base">
            {t("register.subtitle")}
          </p>
        </motion.div>

        <div className="grid w-full gap-6 md:grid-cols-3">
          {options.map((opt, i) => {
            const Icon = opt.icon;
            const accentBg =
              opt.accent === "member"
                ? "bg-member-soft text-member border-member"
                : opt.accent === "provider"
                  ? "bg-provider-soft text-provider border-provider"
                  : "bg-staff-soft text-staff border-staff";
            return (
              <motion.div
                key={opt.role}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
              >
                <Card
                  data-ocid={opt.marker}
                  className="bg-gateway-card border-gateway shadow-gateway hover:shadow-crimson h-full cursor-pointer border transition-smooth hover:-translate-y-1"
                  onClick={() => handleSelect(opt)}
                >
                  <CardHeader>
                    <div
                      className={`flex size-14 items-center justify-center rounded-2xl border ${accentBg}`}
                    >
                      <Icon className="size-7" />
                    </div>
                    <CardTitle className="mt-3 text-xl">
                      {t(opt.titleKey)}
                    </CardTitle>
                    <CardDescription className="leading-relaxed">
                      {t(opt.descKey)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      variant="ghost"
                      className="text-primary group w-full justify-between"
                      data-ocid={`${opt.marker}.continue_button`}
                    >
                      {t("register.continue")}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navigate({ to: "/signin" })}
          className="text-primary hover:text-primary/80 mt-8 text-sm font-medium transition-colors"
          data-ocid="register.signin_instead.link"
        >
          {t("register.alreadyHaveAccount")}
        </button>
      </div>
    </div>
  );
}
