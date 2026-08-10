import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import {
  type NavModule,
  type NavSection,
  getNavForInterface,
  getProviderModules,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { InterfaceType } from "@/stores/auth-store";
import { useAuth } from "@/stores/auth-store";
import type { MasterRole } from "@/types/new-features";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bike, ChevronDown, LogOut, Megaphone, Package } from "lucide-react";
import { useState } from "react";

/**
 * Resolve the brand mark — used in the mobile-sheet header. Renders the
 * uploaded PhelpHealth logo image inside the same rounded-square size-9
 * container so the sidebar mark matches the header mark. The logo is the
 * same regardless of interface type; the `interfaceType` prop is accepted
 * to preserve the call-site contract but no longer changes the mark.
 */
function BrandMark({ interfaceType }: { interfaceType: InterfaceType }) {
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
 * Resolve a localized role label for the authenticated user.
 *
 * Precedence:
 *   1. Master credential's currently-selected role view (masterRole) —
 *      rendered as a plain capitalized label since no i18n keys exist for
 *      the master role views.
 *   2. registrationRole — member / serviceProvider / staff, mapped to the
 *      existing `interface.*` translation keys.
 *   3. The backend UserRole / HealthcareRole enum value as a fallback
 *      plain string.
 *
 * Returns `null` when no role can be derived (the caller renders nothing
 * for the role line in that case — never a mock/default label).
 */
function resolveRoleLabel(
  user: {
    isMaster?: boolean;
    masterRole?: MasterRole;
    registrationRole?: "member" | "serviceProvider" | "staff";
    role?: string;
  },
  t: (key: never) => string,
): string | null {
  if (user.isMaster && user.masterRole) {
    const masterLabels: Record<MasterRole, string> = {
      member: "Member",
      driver: "Driver",
      admin: "Admin",
      customerService: "Customer Service",
      facility: "Facility",
      emergency: "Emergency",
    };
    return masterLabels[user.masterRole] ?? "Admin";
  }
  switch (user.registrationRole) {
    case "member":
      return t("interface.member" as never);
    case "serviceProvider":
      return t("interface.provider" as never);
    case "staff":
      return t("interface.staff" as never);
    default:
      return user.role ?? null;
  }
}

/**
 * Resolve a localized facility badge label for the authenticated user.
 *
 * - Service providers: their providerType (doctor / pharmacy / hospital /
 *   ambulance) via the existing `register.provider.type.*` keys.
 * - Staff: their approval status (approved / pending / rejected) as a
 *   plain badge label so admins can see pending staff at a glance.
 * - Everyone else: `null` (no badge rendered).
 *
 * Returns `null` when no facility/provider context exists — the caller
 * renders nothing for the badge rather than a mock value.
 */
function resolveFacilityBadge(
  user: {
    registrationRole?: "member" | "serviceProvider" | "staff";
    providerType?: "doctor" | "pharmacy" | "hospital" | "ambulance";
    staffApprovalStatus?: "pending" | "approved" | "rejected";
  },
  t: (key: never) => string,
): string | null {
  if (user.registrationRole === "serviceProvider" && user.providerType) {
    const key = `register.provider.type.${user.providerType}` as never;
    return t(key);
  }
  if (user.registrationRole === "staff" && user.staffApprovalStatus) {
    const statusLabels: Record<string, string> = {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
    };
    return statusLabels[user.staffApprovalStatus] ?? null;
  }
  return null;
}

/**
 * ProfileBlock — displays the authenticated user's name, role label, and
 * facility badge from session state. Renders NOTHING when there is no
 * authenticated user or when the user has no name (no mock or default
 * values are substituted, per the build spec).
 *
 * Styled to match the existing brand block: a rounded card with the
 * Clinical Crimson theme (bg-sidebar-accent surface, primary-tinted role
 * line, muted facility badge).
 */
function ProfileBlock({
  user,
  t,
}: {
  user: {
    name?: string;
    isMaster?: boolean;
    masterRole?: MasterRole;
    registrationRole?: "member" | "serviceProvider" | "staff";
    role?: string;
    providerType?: "doctor" | "pharmacy" | "hospital" | "ambulance";
    staffApprovalStatus?: "pending" | "approved" | "rejected";
  } | null;
  t: (key: never) => string;
}) {
  if (!user || !user.name) return null;
  const roleLabel = resolveRoleLabel(user, t);
  const facilityBadge = resolveFacilityBadge(user, t);
  return (
    <div
      data-ocid="sidebar.profile.card"
      className="bg-sidebar-accent/60 border-sidebar-border flex flex-col gap-1 rounded-xl border px-3 py-2.5"
    >
      <span
        data-ocid="sidebar.profile.name"
        className="truncate text-sm font-semibold text-sidebar-foreground"
        title={user.name}
      >
        {user.name}
      </span>
      {roleLabel ? (
        <span
          data-ocid="sidebar.profile.role"
          className="text-primary text-xs font-medium"
        >
          {roleLabel}
        </span>
      ) : null}
      {facilityBadge ? (
        <span
          data-ocid="sidebar.profile.facility_badge"
          className="bg-primary/10 text-primary inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11px] font-medium"
        >
          {facilityBadge}
        </span>
      ) : null}
    </div>
  );
}

/**
 * CollapsibleNavModule — renders a single 5-module navigation group with a
 * collapsible header. The header carries the module's accent token
 * (bg-nav-exec, bg-nav-clinical, bg-nav-emergency, bg-nav-insurance,
 * bg-nav-facility) as a left accent bar so each module is visually distinct.
 * Active modules default to expanded; inactive modules default to collapsed.
 */
function CollapsibleNavModule({
  module,
  active,
  pathname,
  t,
}: {
  module: NavModule;
  active: boolean;
  pathname: string;
  t: (key: TranslationKey) => string;
}) {
  const [open, setOpen] = useState(active);
  const accentBar = {
    "nav-exec": "bg-nav-exec",
    "nav-clinical": "bg-nav-clinical",
    "nav-emergency": "bg-nav-emergency",
    "nav-insurance": "bg-nav-insurance",
    "nav-facility": "bg-nav-facility",
    "nav-dhi": "bg-nav-dhi",
  }[module.accentToken];

  return (
    <div
      data-ocid={`sidebar.module.${module.id}`}
      className="flex flex-col gap-1"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        data-ocid={`sidebar.module.${module.id}.toggle`}
        className={cn(
          "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-smooth",
          active
            ? "bg-primary/10 text-primary"
            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        )}
      >
        <span
          aria-hidden="true"
          className={cn("h-4 w-1 rounded-full", accentBar)}
        />
        <span className="truncate">{t(module.labelKey)}</span>
        <ChevronDown
          className={cn(
            "ml-auto size-4 shrink-0 transition-transform",
            open ? "rotate-180" : "rotate-0",
          )}
        />
      </button>
      {open &&
        module.sections.map((section) => (
          <div key={section.heading} className="flex flex-col gap-0.5 pl-3">
            <p className="text-muted-foreground px-3 pb-1 pt-1 text-[11px] font-semibold tracking-wider uppercase">
              {section.heading}
            </p>
            {section.items.map((item) => {
              const isActive =
                pathname === item.to || pathname.startsWith(`${item.to}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  data-ocid={item.marker}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-smooth",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-crimson"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
    </div>
  );
}

/**
 * SidebarContent — renders the navigation sections for the user's interface.
 * The interface type + provider/staff role are resolved from the auth store so
 * the correct nav set is shown for each shell variant.
 */
export function SidebarContent({
  interfaceType,
}: {
  interfaceType?: InterfaceType;
}) {
  const { user, isAuthenticated, isPhoneAuthenticated, signOut } = useAuth();
  const t = useT();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate({ to: "/" });
  };
  const resolvedInterface =
    interfaceType ??
    (user?.registrationRole === "serviceProvider"
      ? "provider"
      : user?.registrationRole === "staff"
        ? "staff"
        : "member");
  const sections = getNavForInterface(
    resolvedInterface,
    user?.providerType,
    user?.role,
  );
  const modules =
    resolvedInterface === "provider"
      ? getProviderModules(user?.providerType)
      : [];
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isModuleActive = (module: NavModule) =>
    module.sections.some((section) =>
      section.items.some(
        (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
      ),
    );

  return (
    <nav
      data-ocid="sidebar"
      className="bg-sidebar text-sidebar-foreground flex h-full flex-col gap-6 p-4"
    >
      {/* Brand (visible on mobile sheet) */}
      <div className="flex items-center gap-2.5 px-2 md:hidden">
        <BrandMark interfaceType={resolvedInterface} />
        <span className="font-display text-lg font-bold tracking-tight">
          Phelp<span className="text-primary">Health</span>
        </span>
      </div>

      {/* Authenticated user profile — name, role label, facility badge.
          Renders nothing when no user is signed in (no mock defaults). */}
      <ProfileBlock user={user} t={t} />

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto">
        {modules.length > 0
          ? modules.map((module) => {
              const active = isModuleActive(module);
              return (
                <CollapsibleNavModule
                  key={module.id}
                  module={module}
                  active={active}
                  pathname={pathname}
                  t={t}
                />
              );
            })
          : sections.map((section: NavSection) => (
              <div key={section.heading} className="flex flex-col gap-1">
                <p className="text-muted-foreground px-3 pb-1 text-xs font-semibold tracking-wider uppercase">
                  {section.heading}
                </p>
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.to || pathname.startsWith(`${item.to}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      data-ocid={item.marker}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-smooth",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-crimson"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
        {user?.isMaster && (
          <div className="px-3 py-2">
            <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Super Admin
            </p>
            <Link
              to="/marketing-hub"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/marketing-hub")
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Megaphone className="h-4 w-4" />
              {t("marketing.hub.title")}
            </Link>
          </div>
        )}
        {user?.isMaster && user.masterRole === "driver" && (
          <div className="px-3 py-2">
            <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              {t("rider.portal.title" as never)}
            </p>
            <Link
              to="/rider"
              data-ocid="sidebar.rider.portal.link"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === "/rider" || pathname.startsWith("/rider/")
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Bike className="h-4 w-4" />
              <span className="truncate">
                {t("rider.portal.title" as never)}
              </span>
            </Link>
            <Link
              to="/rider"
              data-ocid="sidebar.rider.queue.link"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/rider/queue")
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Package className="h-4 w-4" />
              <span className="truncate">
                {t("rider.queue.title" as never)}
              </span>
            </Link>
          </div>
        )}
      </div>

      {isAuthenticated || isPhoneAuthenticated ? (
        <div className="border-sidebar-border mt-2 border-t pt-2">
          <button
            type="button"
            onClick={handleSignOut}
            data-ocid="sidebar.signout.button"
            aria-label={t("nav.signout")}
            className={cn(
              "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
              "flex w-full items-center gap-3 rounded-lg px-3 py-2",
              "text-sm font-medium transition-smooth",
            )}
          >
            <LogOut className="size-4 shrink-0" />
            <span className="truncate">{t("nav.signout")}</span>
          </button>
        </div>
      ) : null}
    </nav>
  );
}

/**
 * Sidebar — desktop navigation rail. Hidden on mobile (the TopNav Sheet trigger
 * surfaces SidebarContent in a slide-over on small screens).
 */
export function Sidebar({
  interfaceType,
}: {
  interfaceType?: InterfaceType;
}) {
  return (
    <aside className="bg-sidebar border-sidebar-border hidden md:flex md:w-64 md:shrink-0 md:border-r">
      <SidebarContent interfaceType={interfaceType} />
    </aside>
  );
}
