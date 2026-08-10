import FeedbackTriggerButton from "@/components/FeedbackTriggerButton";
import { InstallPrompt } from "@/components/InstallPrompt";
import { SidebarContent } from "@/components/layout/Sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import type { InterfaceType } from "@/stores/auth-store";
import { useAuth } from "@/stores/auth-store";
import { useI18nStore } from "@/stores/i18n-store";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Menu, User } from "lucide-react";

/**
 * BrandBadge — the brand mark shown in the header. Renders the uploaded
 * PhelpHealth logo image inside the same rounded-square size-9 container so
 * it drops cleanly into the existing header layout. The logo is the same
 * regardless of interface type; the `interfaceType` prop is accepted to
 * preserve the call-site contract but no longer changes the mark.
 */
function BrandBadge({ interfaceType }: { interfaceType: InterfaceType }) {
  // interfaceType is intentionally unused now — the user-provided logo is the
  // single brand mark across all interfaces. Prop kept for API compatibility.
  void interfaceType;
  return (
    <span className="bg-gradient-primary shadow-crimson flex size-9 items-center justify-center overflow-hidden rounded-xl">
      <img
        src="/assets/phelphealth-logo.png"
        alt="PhelpHealth logo"
        className="size-full object-cover"
        width={36}
        height={36}
        decoding="async"
      />
    </span>
  );
}

/**
 * BrandWord — the wordmark. The accent half of the wordmark shifts to match
 * the interface accent so each shell reads as its own brand while sharing the
 * "PhelpHealth" name.
 */
function BrandWord({ interfaceType }: { interfaceType: InterfaceType }) {
  const accentClass =
    interfaceType === "provider"
      ? "text-provider"
      : interfaceType === "staff"
        ? "text-staff"
        : "text-primary";
  return (
    <span className="font-display text-lg font-bold tracking-tight text-foreground">
      Phelp<span className={accentClass}>Health</span>
    </span>
  );
}

export function TopNav({
  interfaceType = "member",
}: {
  interfaceType?: InterfaceType;
}) {
  const { user, isAuthenticated, isPhoneAuthenticated, signOut } = useAuth();
  const { locale, toggle } = useI18nStore();
  const t = useT();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate({ to: "/" });
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : null;

  return (
    <header
      data-ocid="topnav"
      className="bg-card border-border sticky top-0 z-40 w-full border-b shadow-subtle"
    >
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5"
          data-ocid="topnav.logo.link"
        >
          <BrandBadge interfaceType={interfaceType} />
          <BrandWord interfaceType={interfaceType} />
        </Link>

        {/* Right cluster */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated && user && interfaceType !== "member" && (
            <FeedbackTriggerButton />
          )}
          {/* Language toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggle}
            data-ocid="topnav.language.toggle"
            className="text-muted-foreground hover:text-foreground"
            aria-label={t("nav.language")}
          >
            <span
              className={cn(
                "font-medium",
                locale === "english" && "text-primary",
              )}
            >
              EN
            </span>
            <span className="text-muted-foreground/50">/</span>
            <span
              className={cn(
                "font-medium",
                locale === "swahili" && "text-primary",
              )}
            >
              SW
            </span>
          </Button>

          {/* Install app — compact button, always visible without scrolling */}
          <InstallPrompt />

          {/* Resource Center — public, visible to all users */}
          <Button
            asChild
            variant="ghost"
            size="sm"
            data-ocid="topnav.resources.link"
            className="text-muted-foreground hover:text-foreground"
          >
            <Link to="/resources">{t("nav.resources")}</Link>
          </Button>

          {/* Auth */}
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-ocid="topnav.user.menu"
                  className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-ring focus-visible:ring-2"
                >
                  <Avatar className="border-border size-9 border">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {initials ?? <User className="h-4 w-4" />}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-medium">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-foreground">
                      {(isAuthenticated || isPhoneAuthenticated) && user?.name
                        ? user.name
                        : t("nav.account")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {user.principal.slice(0, 8)}...
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" data-ocid="topnav.profile.link">
                    <User className="size-4" />
                    {t("nav.profile")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  data-ocid="topnav.signout.button"
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  {t("nav.signout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              asChild
              size="sm"
              data-ocid="topnav.signin.button"
              className="shadow-crimson"
            >
              <Link to="/signin">{t("nav.signin")}</Link>
            </Button>
          )}

          {/* Mobile sidebar trigger */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation"
                data-ocid="topnav.menu.button"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SidebarContent interfaceType={interfaceType} />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
