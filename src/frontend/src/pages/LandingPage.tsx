import { MobileDownload } from "@/components/MobileDownload";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoMeta } from "@/components/seo/SeoMeta";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import {
  interfaceFromRole,
  isFullyRegistered,
  useAuth,
} from "@/stores/auth-store";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Ambulance as AmbulanceIcon,
  ArrowRight,
  HeartPulse,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { motion } from "motion/react";

interface Feature {
  icon: typeof Activity;
  titleKey:
    | "landing.feature.triage.title"
    | "landing.feature.telemedicine.title"
    | "landing.feature.facilities.title"
    | "landing.feature.subscription.title";
  descKey:
    | "landing.feature.triage.desc"
    | "landing.feature.telemedicine.desc"
    | "landing.feature.facilities.desc"
    | "landing.feature.subscription.desc";
  marker: string;
}

const features: Feature[] = [
  {
    icon: Activity,
    titleKey: "landing.feature.triage.title",
    descKey: "landing.feature.triage.desc",
    marker: "landing.feature.card.1",
  },
  {
    icon: Stethoscope,
    titleKey: "landing.feature.telemedicine.title",
    descKey: "landing.feature.telemedicine.desc",
    marker: "landing.feature.card.2",
  },
  {
    icon: AmbulanceIcon,
    titleKey: "landing.feature.facilities.title",
    descKey: "landing.feature.facilities.desc",
    marker: "landing.feature.card.3",
  },
  {
    icon: Pill,
    titleKey: "landing.feature.subscription.title",
    descKey: "landing.feature.subscription.desc",
    marker: "landing.feature.card.4",
  },
];

const stats = [
  { value: "182 KES", label: "per week" },
  { value: "24/7", label: "ambulance dispatch" },
  { value: "EN / SW", label: "triage languages" },
  { value: "HIPAA", label: "GDPR · DPA 2019" },
];

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const t = useT();

  // "Get Started" routes to the registration gateway so the visitor picks a
  // member / provider / staff flow before authenticating with Internet Identity.
  const goToRegister = () => navigate({ to: "/register" });

  // Authenticated users: if fully registered, go straight to their dashboard;
  // if authenticated but not yet registered, guide them to /register so they
  // can pick a flow and complete their profile (instead of bouncing through
  // a guarded dashboard route).
  const handlePrimaryCta = () => {
    if (isAuthenticated && user && isFullyRegistered(user)) {
      const target = interfaceFromRole(user.registrationRole);
      navigate({ to: `/${target}` });
      return;
    }
    goToRegister();
  };

  return (
    <div className="flex flex-col">
      <SeoMeta
        title="Phelp Health | Universal Health Access, Emergency Ambulance & SHA Integration Kenya"
        description="Access 24/7 telemedicine, fast ambulance dispatch, SHA medical coverage, and hospital bill gap-funding across Kenya. Connect with top hospitals and pharmacies instantly."
        canonicalUrl="/"
        ogImage="/assets/generated/hero-illustration.dim_1200x800.png"
        ogType="website"
        geoPlacename="Kenya"
        keywords="telemedicine Kenya, ambulance dispatch Nairobi, SHA medical coverage, hospital bill gap-funding, daktari mtandaoni, huduma ya afya Kenya, gari la dharura, bima ya afya SHA, Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru"
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "MedicalOrganization",
          name: "Phelp Health",
          url: "https://phelp.health/",
          description:
            "Access 24/7 telemedicine, fast ambulance dispatch, SHA medical coverage, and hospital bill gap-funding across Kenya. Connect with top hospitals and pharmacies instantly.",
          areaServed: {
            "@type": "Country",
            name: "Kenya",
          },
          availableService: [
            {
              "@type": "MedicalService",
              name: "24/7 Telemedicine Triage",
              description:
                "Bilingual EN/SW AI-assisted symptom triage connecting patients to clinicians.",
            },
            {
              "@type": "MedicalService",
              name: "Emergency Ambulance Dispatch",
              description:
                "Fast ambulance dispatch across Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru and the Coast Region.",
            },
            {
              "@type": "MedicalService",
              name: "SHA Medical Coverage Integration",
              description:
                "Social Health Authority (SHA) coverage integration for member healthcare financing.",
            },
            {
              "@type": "MedicalService",
              name: "Hospital Bill Gap-Funding",
              description:
                "Gap-funding support for hospital bills not covered by SHA insurance.",
            },
          ],
        }}
      />
      {/* Hero */}
      <section className="bg-gradient-subtle relative overflow-hidden">
        <div className="bg-primary/5 absolute -top-24 -right-24 size-96 rounded-full blur-3xl" />
        <div className="bg-primary/5 absolute -bottom-32 -left-24 size-96 rounded-full blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
            className="flex flex-col gap-6"
          >
            <span className="bg-primary/10 text-primary inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
              <HeartPulse className="size-3.5" />
              Built for Kenya
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {t("landing.heroTitle")}
            </h1>
            <p className="text-muted-foreground max-w-xl text-lg leading-relaxed">
              {t("landing.heroSubtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Button
                  size="lg"
                  onClick={handlePrimaryCta}
                  className="shadow-crimson"
                  data-ocid="landing.cta.primary_button"
                >
                  {t("nav.dashboard")}
                  <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={goToRegister}
                  className="shadow-crimson"
                  data-ocid="landing.cta.primary_button"
                >
                  {t("landing.cta")}
                  <ArrowRight className="size-4" />
                </Button>
              )}
              <Button
                asChild
                size="lg"
                variant="outline"
                data-ocid="landing.cta.secondary_button"
              >
                <Link to="/signin">{t("landing.ctaSecondary")}</Link>
              </Button>
              <MobileDownload
                marker="landing.mobile_download"
                className="size-lg"
              />
            </div>
            <div className="border-border mt-2 flex flex-wrap gap-6 border-t pt-6">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col">
                  <span className="text-primary font-display text-2xl font-bold">
                    {s.value}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.4, 0, 0.2, 1] }}
            className="relative"
          >
            <div className="bg-card border-border shadow-crimson-lg overflow-hidden rounded-2xl border">
              <img
                src="/assets/generated/hero-illustration.dim_1200x800.png"
                alt="phelp health vitals triage illustration"
                className="aspect-[3/2] w-full object-cover"
              />
            </div>
            <div className="bg-card border-border shadow-crimson absolute -bottom-5 -left-5 flex items-center gap-3 rounded-xl border p-3 pr-4">
              <div className="bg-success/10 flex size-10 items-center justify-center rounded-lg">
                <ShieldCheck className="text-success size-5" />
              </div>
              <div>
                <p className="text-foreground text-sm font-semibold">
                  HIPAA · GDPR · DPA 2019
                </p>
                <p className="text-muted-foreground text-xs">
                  Compliant by design
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-background mx-auto w-full max-w-6xl px-6 py-16">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground">
            {t("landing.section.careTitle")}
          </h2>
          <p className="text-muted-foreground mt-3">
            {t("landing.section.careDesc")}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => {
            const Icon = f.icon;
            const title = t(f.titleKey);
            return (
              <motion.div
                key={f.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
              >
                <Card
                  data-ocid={f.marker}
                  className="border-border/60 hover:border-primary/40 hover:shadow-crimson h-full transition-smooth"
                >
                  <CardHeader>
                    <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
                      <Icon className="size-6" />
                    </div>
                    <CardTitle className="mt-2 text-lg">{title}</CardTitle>
                    <CardDescription className="leading-relaxed">
                      {t(f.descKey)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Stats band */}
      <section className="bg-muted/40 border-border border-y">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-12 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-primary font-display text-3xl font-bold">
                {s.value}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-muted/40 border-border border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 py-14 text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground">
            {t("landing.section.subscribeTitle")}
          </h2>
          <p className="text-muted-foreground max-w-xl">
            {t("landing.section.subscribeDesc")}
          </p>
          <Button
            size="lg"
            onClick={goToRegister}
            className="shadow-crimson"
            data-ocid="landing.cta.subscribe_button"
          >
            {t("landing.cta")}
            <ArrowRight className="size-4" />
          </Button>
          <MobileDownload
            marker="landing.cta.mobile_download"
            className="size-lg"
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-border border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm sm:flex-row">
          <span>
            © {new Date().getFullYear()}. Health solution by Antony James
          </span>
          <span className="text-xs">
            phelp health — Healthcare, when it matters most
          </span>
        </div>
      </footer>
    </div>
  );
}
