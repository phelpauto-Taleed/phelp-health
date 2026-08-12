import { useAuthStore } from "@/stores/auth-store";
import type { MasterRole } from "@/types/new-features";
import { useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Headset,
  type LucideIcon,
  Shield,
  Siren,
  Stethoscope,
  UserCircle,
} from "lucide-react";
import { motion } from "motion/react";

/**
 * The six role views the master credential can switch between, in display
 * order. Each entry pairs the MasterRole value with its icon + human label.
 * The original four (member, driver, admin, customerService) are preserved;
 * facility (Facility Onboarding) and emergency (Hospital Emergency Room
 * View) are the two new portal views.
 */
const ROLE_OPTIONS: { role: MasterRole; label: string; icon: LucideIcon }[] = [
  { role: "member", label: "Member", icon: UserCircle },
  { role: "driver", label: "Driver", icon: Stethoscope },
  { role: "admin", label: "Admin", icon: Shield },
  { role: "customerService", label: "Customer Service", icon: Headset },
  { role: "facility", label: "Facility Onboarding", icon: Building2 },
  { role: "emergency", label: "Emergency Room", icon: Siren },
];

/**
 * The route each master role view lands on after switching. The master
 * credential uses these as the "home" of each role view.
 */
const ROLE_HOME: Record<MasterRole, string> = {
  member: "/member",
  driver: "/provider/ambulance",
  admin: "/admin",
  customerService: "/staff",
  facility: "/facilities",
  emergency: "/emergency-scan",
};

export interface RoleSwitcherProps {
  /** Compact mode renders a single-row segmented control without labels. */
  compact?: boolean;
  className?: string;
}

/**
 * RoleSwitcher — a segmented control letting the master credential switch
 * between the six role views (Member, Driver, Admin, Customer Service,
 * Facility Onboarding, Emergency Room) without re-authenticating. Uses
 * `bg-gradient-master` for the active segment and `text-gradient-master`
 * for the heading. Calls `setMasterRole` from the auth store and navigates
 * to the role's home route so the interface shell swaps immediately.
 * Renders nothing for non-master users (gated on `user?.isMaster`).
 */
export function RoleSwitcher({
  compact = false,
  className = "",
}: RoleSwitcherProps) {
  const user = useAuthStore((s) => s.user);
  const setMasterRole = useAuthStore((s) => s.setMasterRole);
  const navigate = useNavigate();

  const currentRole = user?.masterRole ?? "member";
  const availableRoles = user?.masterAvailableRoles ?? [];

  // Filter to the roles the master credential can actually switch to. When
  // the backend hasn't hydrated availableRoles yet, fall back to all four.
  const options =
    availableRoles.length > 0
      ? ROLE_OPTIONS.filter((o) => availableRoles.includes(o.role))
      : ROLE_OPTIONS;

  const handleSelect = (role: MasterRole) => {
    if (role === currentRole) return;
    setMasterRole(role);
    navigate({ to: ROLE_HOME[role] });
  };

  // Gate the entire component on the master credential — only Super Admins
  // (isMaster) see the role switcher. Non-master users render nothing.
  if (!user?.isMaster) return null;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {!compact && (
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Role view
          </span>
          <span className="text-gradient-master text-xs font-bold uppercase tracking-wider">
            Master
          </span>
        </div>
      )}
      <div
        role="radiogroup"
        aria-label="Switch master role view"
        className="bg-master-soft border-master inline-flex flex-wrap gap-1 rounded-xl border p-1"
        data-ocid="master.role_switcher"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = opt.role === currentRole;
          return (
            <label
              key={opt.role}
              className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-smooth focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1 ${
                active
                  ? "bg-gradient-master text-white shadow-master"
                  : "text-foreground hover:bg-card"
              }`}
              data-ocid={`master.role_switcher.${opt.role}.button`}
            >
              <input
                type="radio"
                name="master-role"
                value={opt.role}
                checked={active}
                onChange={() => handleSelect(opt.role)}
                className="sr-only"
                aria-label={opt.label}
              />
              <Icon className="size-3.5" aria-hidden="true" />
              {!compact && <span>{opt.label}</span>}
              {active && (
                <motion.span
                  layoutId="master-role-active"
                  className="pointer-events-none absolute inset-0 rounded-lg"
                  initial={false}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
