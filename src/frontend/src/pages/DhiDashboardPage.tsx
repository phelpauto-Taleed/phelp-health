import { DhiRole } from "@/backend";
import { DhiClaimsPanel } from "@/components/dhi/DhiClaimsPanel";
import { DhiDoctorPanel } from "@/components/dhi/DhiDoctorPanel";
import { DhiPharmacyPanel } from "@/components/dhi/DhiPharmacyPanel";
import { DhiRoleTabs, useInitialDhiRole } from "@/components/dhi/DhiRoleTabs";
import { DhiSystemStateHeader } from "@/components/dhi/DhiSystemStateHeader";
import {
  useDhiDemoSeedStatus,
  useSeedDhiDemoData,
} from "@/hooks/use-dhi-dashboard";
import { useT } from "@/hooks/use-t";
import { useEffect } from "react";

/**
 * DhiDashboardPage — the SHA & Pharmacy DHI Dashboard.
 *
 * Module-scoped slate-grey clinical theme (--dhi-* tokens, NOT the global
 * Clinical Crimson). Layout mirrors DoctorWorkspacePage's canonical 3-panel
 * grid: grid grid-cols-1 gap-6 lg:grid-cols-12.
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ DhiSystemStateHeader (full-width top bar)     │
 *   ├──────────────────────────────────────────────┤
 *   │ DhiRoleTabs (role switcher)                   │
 *   ├──────────────────────────────────────────────┤
 *   │ Active role panel content area (placeholder)  │
 *   └──────────────────────────────────────────────┘
 *
 * On mount, seeds demo data if not already seeded so first-load shows
 * realistic demo claims (never overwriting real claims).
 */
export default function DhiDashboardPage() {
  const t = useT();
  const [role, setRole] = useInitialDhiRole();
  const seedStatus = useDhiDemoSeedStatus();
  const seedDemo = useSeedDhiDemoData();

  // Seed demo data on first load if not already seeded. The backend is
  // idempotent — seedDhiDemoData only inserts demo claims when seeded === false.
  useEffect(() => {
    if (seedStatus.data && !seedStatus.data.seeded && !seedDemo.isPending) {
      seedDemo.mutate(undefined);
    }
  }, [seedStatus.data, seedDemo]);

  return (
    <div
      data-ocid="dhi.page"
      className="min-h-screen bg-dhi-card"
      style={{ background: "oklch(var(--dhi-background))" }}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
        {/* Page title */}
        <div className="flex flex-col gap-1">
          <h1
            data-ocid="dhi.page.title"
            className="text-dhi-primary text-2xl font-bold tracking-tight"
            style={{ fontFamily: "var(--dhi-font-display)" }}
          >
            {t("dhi.dashboard.title")}
          </h1>
          <p className="text-dhi-secondary text-sm">
            {t("dhi.dashboard.subtitle")}
          </p>
        </div>

        {/* System State Header — patient context, fund coverage, connectivity */}
        <DhiSystemStateHeader role={role} />

        {/* Role tabs — Doctor / Pharmacist / Billing Manager */}
        <div>
          <DhiRoleTabs selected={role} onSelect={setRole} />
        </div>

        {/* Active role panel content area — pharmacist panel is live; Doctor
            and Billing Manager panels remain placeholders for the next wave. */}
        <RolePanel role={role} />
      </div>
    </div>
  );
}

/**
 * RolePanel — renders the live panel for the active role. The Pharmacist role
 * mounts DhiPharmacyPanel; Doctor and Billing Manager keep their foundation
 * placeholder until their dedicated panels ship.
 */
function RolePanel({ role }: { role: DhiRole }) {
  if (role === DhiRole.pharmacist) {
    return <DhiPharmacyPanel />;
  }
  if (role === DhiRole.doctor) {
    return <DhiDoctorPanel />;
  }
  if (role === DhiRole.billingManager) {
    return <DhiClaimsPanel />;
  }
  return <RolePanelPlaceholder role={role} />;
}

/**
 * RolePanelPlaceholder — foundation placeholder for the Doctor and Billing
 * Manager roles. The Pharmacist panel is now live (DhiPharmacyPanel); this
 * keeps the page shell complete and the layout stable for the remaining roles.
 */
function RolePanelPlaceholder({ role }: { role: DhiRole }) {
  const labels: Record<DhiRole, string> = {
    [DhiRole.doctor]: "Doctor",
    [DhiRole.pharmacist]: "Pharmacist",
    [DhiRole.billingManager]: "Billing Manager",
    [DhiRole.admin]: "Admin",
  };
  return (
    <section
      data-ocid={`dhi.panel.${role}`}
      className="bg-dhi-card border-dhi shadow-dhi grid min-h-[320px] grid-cols-1 gap-6 rounded-2xl border p-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-12">
        <h2
          data-ocid={`dhi.panel.${role}.title`}
          className="text-dhi-primary text-lg font-semibold"
        >
          {labels[role]} Panel
        </h2>
        <p className="text-dhi-secondary mt-2 text-sm">
          Role-specific tools for {labels[role].toLowerCase()} workflow will
          render here.
        </p>
      </div>
    </section>
  );
}
