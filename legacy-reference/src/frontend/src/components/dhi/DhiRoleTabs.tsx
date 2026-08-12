import { DhiRole, ProviderType, UserRole } from "@/backend";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth-store";
import { useEffect, useState } from "react";

const STORAGE_KEY = "dhi-selected-role";

type RoleTab = {
  role: DhiRole;
  labelKey:
    | "dhi.role.doctor"
    | "dhi.role.pharmacist"
    | "dhi.role.billingManager";
  marker: string;
};

const ALL_TABS: RoleTab[] = [
  {
    role: DhiRole.doctor,
    labelKey: "dhi.role.doctor",
    marker: "dhi.role.tab.doctor",
  },
  {
    role: DhiRole.pharmacist,
    labelKey: "dhi.role.pharmacist",
    marker: "dhi.role.tab.pharmacist",
  },
  {
    role: DhiRole.billingManager,
    labelKey: "dhi.role.billingManager",
    marker: "dhi.role.tab.billingManager",
  },
];

/**
 * Resolve the default role for the signed-in user.
 *
 * - Admin / super-admin (isMaster or UserRole.admin) sees all three tabs and
 *   defaults to the last-selected role (or doctor on first load).
 * - Doctors default to the doctor tab; pharmacists to the pharmacist tab;
 *   everyone else to billingManager.
 *
 * The selected role is persisted to localStorage so it survives refresh.
 */
function resolveDefaultRole(user: {
  isMaster?: boolean;
  role?: string;
  providerType?: ProviderType;
}): DhiRole {
  const stored =
    typeof window !== "undefined"
      ? (window.localStorage.getItem(STORAGE_KEY) as DhiRole | null)
      : null;
  if (stored && ALL_TABS.some((t) => t.role === stored)) return stored;

  const isAdmin = user.isMaster === true || user.role === UserRole.admin;
  if (isAdmin) return DhiRole.doctor;
  if (user.providerType === ProviderType.pharmacy) return DhiRole.pharmacist;
  if (user.providerType === ProviderType.doctor) return DhiRole.doctor;
  return DhiRole.billingManager;
}

/** Whether the signed-in user may switch between all three role tabs. */
function canSwitchAll(user: {
  isMaster?: boolean;
  role?: string;
}): boolean {
  return user.isMaster === true || user.role === UserRole.admin;
}

/**
 * DhiRoleTabs — Doctor / Pharmacist / Billing Manager tab switcher.
 *
 * Non-admin users see only their role-appropriate tab (single-tab display is
 * hidden — the panel still renders for their role). Admin / super-admin sees
 * all three and can switch freely. Selection persists across refresh via
 * localStorage. Touch targets are at least 44px tall for WCAG 2.1 AA.
 */
export function DhiRoleTabs({
  selected,
  onSelect,
}: {
  selected: DhiRole;
  onSelect: (role: DhiRole) => void;
}) {
  const t = useT();
  const { user } = useAuth();
  const isAdmin = canSwitchAll(user ?? {});
  const visibleTabs = isAdmin
    ? ALL_TABS
    : ALL_TABS.filter((tab) => tab.role === selected);

  // Persist selection whenever it changes.
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, selected);
    }
  }, [selected]);

  if (visibleTabs.length <= 1) return null;

  return (
    <div
      data-ocid="dhi.role.tabs"
      role="tablist"
      aria-label="DHI dashboard role"
      className="bg-dhi-card border-dhi shadow-dhi inline-flex gap-1 rounded-xl border p-1"
    >
      {visibleTabs.map((tab) => {
        const active = tab.role === selected;
        return (
          <button
            key={tab.role}
            type="button"
            role="tab"
            aria-selected={active}
            data-ocid={tab.marker}
            onClick={() => onSelect(tab.role)}
            className={cn(
              "min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-smooth",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(var(--nav-dhi))] focus-visible:ring-offset-2",
              active
                ? "bg-dhi-surface text-dhi-primary shadow-dhi"
                : "text-dhi-secondary hover:bg-dhi-surface hover:text-dhi-primary",
            )}
          >
            {t(tab.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

/** Hook helper: resolve + persist the initial selected role for the page. */
export function useInitialDhiRole(): [DhiRole, (r: DhiRole) => void] {
  const { user } = useAuth();
  const [role, setRole] = useState<DhiRole>(() =>
    resolveDefaultRole(user ?? {}),
  );
  return [role, setRole];
}
