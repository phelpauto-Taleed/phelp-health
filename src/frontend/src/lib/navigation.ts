import { HealthcareRole, ProviderType, UserRole } from "@/backend";
import type { TranslationKey } from "@/lib/i18n";
import type {
  AppRole,
  InterfaceType,
  RegistrationRole,
} from "@/stores/auth-store";
import { interfaceFromRole } from "@/stores/auth-store";
import {
  Activity,
  Ambulance as AmbulanceIcon,
  BarChart3,
  BedDouble,
  BellRing,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  Code2,
  FileCheck,
  FileSearch,
  FileText,
  Headset,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  Lock,
  type LucideIcon,
  MapPin,
  MessageSquare,
  Monitor,
  Pill,
  Receipt,
  ScanFace,
  Settings,
  ShieldCheck,
  Siren,
  Stethoscope,
  Upload,
  UserCheck,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  marker: string;
}

export interface NavSection {
  heading: string;
  items: NavItem[];
}

export interface NavModule {
  id: string;
  labelKey: TranslationKey;
  accentToken: string;
  sections: NavSection[];
}

/* ------------------------------------------------------------------ */
/* Member interface — patients                                        */
/* ------------------------------------------------------------------ */
const memberNav: NavSection[] = [
  {
    heading: "Care",
    items: [
      {
        label: "Dashboard",
        to: "/member",
        icon: LayoutDashboard,
        marker: "nav.member.dashboard.link",
      },
      {
        label: "AI Triage",
        to: "/triage",
        icon: Activity,
        marker: "nav.member.triage.link",
      },
      {
        label: "Telemedicine",
        to: "/telemedicine",
        icon: Stethoscope,
        marker: "nav.member.telemedicine.link",
      },
      {
        label: "Browse Doctors",
        to: "/telemedicine/doctors",
        icon: Users,
        marker: "nav.member.telemedicine_doctors.link",
      },
      {
        label: "Facilities",
        to: "/pharmacy",
        icon: Building2,
        marker: "nav.member.facilities.link",
      },
      {
        label: "Hospitalization",
        to: "/hospitalization",
        icon: HeartPulse,
        marker: "nav.member.hospitalization.link",
      },
      {
        label: "Crowdfunding",
        to: "/crowdfunding",
        icon: HeartHandshake,
        marker: "nav.member.crowdfunding.link",
      },
      {
        label: "nav.doctors",
        to: "/doctors",
        icon: Stethoscope,
        marker: "nav.member.doctors",
      },
      {
        label: "nav.sessions",
        to: "/sessions",
        icon: Monitor,
        marker: "nav.member.sessions",
      },
    ],
  },
  {
    heading: "Account",
    items: [
      {
        label: "Profile",
        to: "/profile",
        icon: UserCircle,
        marker: "nav.member.profile.link",
      },
      {
        label: "Dependents",
        to: "/profile/dependents",
        icon: Users,
        marker: "nav.member.dependents.link",
      },
      {
        label: "My Consent",
        to: "/consent",
        icon: Lock,
        marker: "nav.member.consent.link",
      },
      {
        label: "Subscription",
        to: "/subscription",
        icon: Wallet,
        marker: "nav.member.subscription.link",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Service Provider interface — type-specific routes                 */
/* ------------------------------------------------------------------ */
const providerDoctorNav: NavSection[] = [
  {
    heading: "Clinical",
    items: [
      {
        label: "Dashboard",
        to: "/provider/doctor",
        icon: LayoutDashboard,
        marker: "nav.provider.dashboard.link",
      },
      {
        label: "Doctor Workspace",
        to: "/workspace/doctor",
        icon: Stethoscope,
        marker: "nav.provider.doctor_workspace.link",
      },
      {
        label: "Telemedicine",
        to: "/telemedicine",
        icon: Stethoscope,
        marker: "nav.provider.telemedicine.link",
      },
      {
        label: "Triage Review",
        to: "/cases",
        icon: ClipboardList,
        marker: "nav.provider.triage_review.link",
      },
    ],
  },
  {
    heading: "SHA HIE",
    items: [
      {
        label: "ICD-11 Search",
        to: "/icd11",
        icon: FileSearch,
        marker: "nav.provider.icd11.link",
      },
      {
        label: "SHA Claims",
        to: "/compliance/claims",
        icon: FileText,
        marker: "nav.provider.sha_claims.link",
      },
      {
        label: "Facilities",
        to: "/facilities",
        icon: Building2,
        marker: "nav.provider.facilities.link",
      },
    ],
  },
];

/* 5-module restructure for the doctor interface. Each module carries an
   accent token that maps to a --nav-* OKLCH token in index.css. */
const providerDoctorModules: NavModule[] = [
  {
    id: "executive-dashboard",
    labelKey: "navigation.module.executiveDashboard",
    accentToken: "nav-exec",
    sections: [
      {
        heading: "Executive Dashboard",
        items: [
          {
            label: "Dashboard",
            to: "/provider/doctor",
            icon: LayoutDashboard,
            marker: "nav.provider.dashboard.link",
          },
        ],
      },
    ],
  },
  {
    id: "clinical-auxiliary",
    labelKey: "navigation.module.clinicalAuxiliarySuite",
    accentToken: "nav-clinical",
    sections: [
      {
        heading: "Clinical & Auxiliary Suite",
        items: [
          {
            label: "Doctor Workspace",
            to: "/workspace/doctor",
            icon: Stethoscope,
            marker: "nav.provider.doctor_workspace.link",
          },
          {
            label: "SOAP Notes",
            to: "/workspace/doctor",
            icon: ClipboardList,
            marker: "nav.provider.soap_notes.link",
          },
          {
            label: "E-Prescription",
            to: "/workspace/doctor",
            icon: FileText,
            marker: "nav.provider.eprescription.link",
          },
          {
            label: "Pharmacy",
            to: "/pharmacy",
            icon: Pill,
            marker: "nav.provider.pharmacy.link",
          },
          {
            label: "Lab / Imaging",
            to: "/hospitalization",
            icon: Activity,
            marker: "nav.provider.lab_imaging.link",
          },
          {
            label: "Inpatient Management",
            to: "/hospitalization",
            icon: BedDouble,
            marker: "nav.provider.inpatient.link",
          },
        ],
      },
    ],
  },
  {
    id: "emergency-telemedicine",
    labelKey: "navigation.module.emergencyTelemedicineSync",
    accentToken: "nav-emergency",
    sections: [
      {
        heading: "Emergency & Telemedicine Sync",
        items: [
          {
            label: "Telemedicine",
            to: "/telemedicine",
            icon: Stethoscope,
            marker: "nav.provider.telemedicine.link",
          },
          {
            label: "Triage Review",
            to: "/cases",
            icon: ClipboardList,
            marker: "nav.provider.triage_review.link",
          },
          {
            label: "Emergency Scan",
            to: "/emergency-scan",
            icon: Siren,
            marker: "nav.provider.emergency_scan.link",
          },
        ],
      },
    ],
  },
  {
    id: "insurance-claims-mou",
    labelKey: "navigation.module.insuranceClaimsMouFinancialCenter",
    accentToken: "nav-insurance",
    sections: [
      {
        heading: "Insurance / Claims / MOU",
        items: [
          {
            label: "ICD-11 Search",
            to: "/icd11",
            icon: FileSearch,
            marker: "nav.provider.icd11.link",
          },
          {
            label: "SHA Claims",
            to: "/compliance/claims",
            icon: FileText,
            marker: "nav.provider.sha_claims.link",
          },
          {
            label: "Pre-Authorization",
            to: "/preauth",
            icon: Receipt,
            marker: "nav.provider.preauth.link",
          },
        ],
      },
    ],
  },
  {
    id: "facility-billing",
    labelKey: "navigation.module.facilityBillingSettings",
    accentToken: "nav-facility",
    sections: [
      {
        heading: "Facility & Billing Settings",
        items: [
          {
            label: "Facilities",
            to: "/facilities",
            icon: Building2,
            marker: "nav.provider.facilities.link",
          },
        ],
      },
    ],
  },
  {
    id: "dhi-integration",
    labelKey: "navigation.module.dhiIntegration",
    accentToken: "nav-dhi",
    sections: [
      {
        heading: "SHA & Pharmacy DHI Dashboard",
        items: [
          {
            label: "DHI Dashboard",
            to: "/workspace/dhi",
            icon: ShieldCheck,
            marker: "nav.provider.dhi_dashboard.link",
          },
        ],
      },
    ],
  },
];

const providerPharmacyNav: NavSection[] = [
  {
    heading: "Pharmacy",
    items: [
      {
        label: "Dashboard",
        to: "/provider/pharmacy",
        icon: LayoutDashboard,
        marker: "nav.provider.dashboard.link",
      },
      {
        label: "Allocations",
        to: "/pharmacy",
        icon: Pill,
        marker: "nav.provider.allocations.link",
      },
      {
        label: "Fulfillment",
        to: "/pharmacy",
        icon: ClipboardList,
        marker: "nav.provider.fulfillment.link",
      },
      {
        label: "Facilities",
        to: "/facilities",
        icon: Building2,
        marker: "nav.provider.facilities.link",
      },
    ],
  },
];

const providerHospitalNav: NavSection[] = [
  {
    heading: "Hospital",
    items: [
      {
        label: "Dashboard",
        to: "/provider/hospital",
        icon: LayoutDashboard,
        marker: "nav.provider.dashboard.link",
      },
      {
        label: "Admissions",
        to: "/hospitalization",
        icon: BedDouble,
        marker: "nav.provider.admissions.link",
      },
      {
        label: "Bed Availability",
        to: "/provider/hospital",
        icon: Building2,
        marker: "nav.provider.beds.link",
      },
      {
        label: "Doctor Activity",
        to: "/provider/hospital",
        icon: Activity,
        marker: "nav.provider.doctor_activity.link",
      },
      {
        label: "SHA Billing",
        to: "/provider/hospital",
        icon: Receipt,
        marker: "nav.provider.sha_billing.link",
      },
      {
        label: "Emergency Scan",
        to: "/emergency-scan",
        icon: Siren,
        marker: "nav.provider.emergency_scan.link",
      },
      {
        label: "Biometric Confirm",
        to: "/biometric-confirm",
        icon: ScanFace,
        marker: "nav.provider.biometric_confirm.link",
      },
      {
        label: "Facilities",
        to: "/facilities",
        icon: Building2,
        marker: "nav.provider.facilities.link",
      },
    ],
  },
];

/* 5-module restructure for the hospital interface. Mirrors the doctor
   module layout so the sidebar shell renders a consistent 5-module grid
   across provider roles. */
const providerHospitalModules: NavModule[] = [
  {
    id: "executive-dashboard",
    labelKey: "navigation.module.executiveDashboard",
    accentToken: "nav-exec",
    sections: [
      {
        heading: "Executive Dashboard",
        items: [
          {
            label: "Dashboard",
            to: "/provider/hospital",
            icon: LayoutDashboard,
            marker: "nav.provider.dashboard.link",
          },
          {
            label: "Doctor Activity",
            to: "/provider/hospital",
            icon: Activity,
            marker: "nav.provider.doctor_activity.link",
          },
        ],
      },
    ],
  },
  {
    id: "clinical-auxiliary",
    labelKey: "navigation.module.clinicalAuxiliarySuite",
    accentToken: "nav-clinical",
    sections: [
      {
        heading: "Clinical & Auxiliary Suite",
        items: [
          {
            label: "Admissions",
            to: "/hospitalization",
            icon: BedDouble,
            marker: "nav.provider.admissions.link",
          },
          {
            label: "Bed Availability",
            to: "/provider/hospital",
            icon: Building2,
            marker: "nav.provider.beds.link",
          },
          {
            label: "Biometric Confirm",
            to: "/biometric-confirm",
            icon: ScanFace,
            marker: "nav.provider.biometric_confirm.link",
          },
        ],
      },
    ],
  },
  {
    id: "emergency-telemedicine",
    labelKey: "navigation.module.emergencyTelemedicineSync",
    accentToken: "nav-emergency",
    sections: [
      {
        heading: "Emergency & Telemedicine Sync",
        items: [
          {
            label: "Emergency Scan",
            to: "/emergency-scan",
            icon: Siren,
            marker: "nav.provider.emergency_scan.link",
          },
        ],
      },
    ],
  },
  {
    id: "insurance-claims-mou",
    labelKey: "navigation.module.insuranceClaimsMouFinancialCenter",
    accentToken: "nav-insurance",
    sections: [
      {
        heading: "Insurance / Claims / MOU",
        items: [
          {
            label: "SHA Billing",
            to: "/provider/hospital",
            icon: Receipt,
            marker: "nav.provider.sha_billing.link",
          },
        ],
      },
    ],
  },
  {
    id: "facility-billing",
    labelKey: "navigation.module.facilityBillingSettings",
    accentToken: "nav-facility",
    sections: [
      {
        heading: "Facility & Billing Settings",
        items: [
          {
            label: "Facilities",
            to: "/facilities",
            icon: Building2,
            marker: "nav.provider.facilities.link",
          },
        ],
      },
    ],
  },
  {
    id: "dhi-integration",
    labelKey: "navigation.module.dhiIntegration",
    accentToken: "nav-dhi",
    sections: [
      {
        heading: "SHA & Pharmacy DHI Dashboard",
        items: [
          {
            label: "DHI Dashboard",
            to: "/workspace/dhi",
            icon: ShieldCheck,
            marker: "nav.provider.dhi_dashboard.link",
          },
        ],
      },
    ],
  },
];

const providerAmbulanceNav: NavSection[] = [
  {
    heading: "Ambulance",
    items: [
      {
        label: "Dashboard",
        to: "/provider/ambulance",
        icon: LayoutDashboard,
        marker: "nav.provider.dashboard.link",
      },
      {
        label: "Dispatches",
        to: "/ambulances",
        icon: AmbulanceIcon,
        marker: "nav.provider.dispatches.link",
      },
      {
        label: "Location",
        to: "/ambulances",
        icon: MapPin,
        marker: "nav.provider.location.link",
      },
      {
        label: "Facilities",
        to: "/facilities",
        icon: Building2,
        marker: "nav.provider.facilities.link",
      },
    ],
  },
  {
    heading: "Dispatch Alerts",
    items: [
      {
        label: "Alert Queue",
        to: "/dispatch/queue",
        icon: BellRing,
        marker: "nav.provider.dispatch_alert_queue.link",
      },
    ],
  },
  {
    heading: "Billing",
    items: [
      {
        label: "Rate Card",
        to: "/billing/rate-card",
        icon: Receipt,
        marker: "nav.provider.billing.rate_card.link",
      },
      {
        label: "Billing History",
        to: "/billing/history",
        icon: Wallet,
        marker: "nav.provider.billing.history.link",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Staff interface — role-specific                                     */
/* ------------------------------------------------------------------ */
const staffCaseHandlerNav: NavSection[] = [
  {
    heading: "Operations",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Cases",
        to: "/cases",
        icon: Briefcase,
        marker: "nav.staff.cases.link",
      },
      {
        label: "Triage Review",
        to: "/cases",
        icon: ClipboardList,
        marker: "nav.staff.triage_review.link",
      },
      {
        label: "Ambulances",
        to: "/ambulances",
        icon: AmbulanceIcon,
        marker: "nav.staff.ambulances.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffCeoNav: NavSection[] = [
  {
    heading: "Executive",
    items: [
      {
        label: "ERP Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "CEO",
        to: "/ceo",
        icon: BarChart3,
        marker: "nav.staff.ceo.link",
      },
      {
        label: "HR",
        to: "/hr",
        icon: Users,
        marker: "nav.staff.hr.link",
      },
      {
        label: "Finance",
        to: "/accountant",
        icon: Wallet,
        marker: "nav.staff.finance.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffHrNav: NavSection[] = [
  {
    heading: "People",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Employees",
        to: "/hr",
        icon: Users,
        marker: "nav.staff.employees.link",
      },
      {
        label: "Payroll",
        to: "/accountant",
        icon: Wallet,
        marker: "nav.staff.payroll.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffAccountantNav: NavSection[] = [
  {
    heading: "Finance",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Ledger",
        to: "/accountant",
        icon: Wallet,
        marker: "nav.staff.ledger.link",
      },
      {
        label: "Payroll",
        to: "/accountant",
        icon: Users,
        marker: "nav.staff.payroll.link",
      },
      {
        label: "Budgets",
        to: "/accountant",
        icon: Building2,
        marker: "nav.staff.budgets.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffMarketingNav: NavSection[] = [
  {
    heading: "Growth",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Campaigns",
        to: "/marketing",
        icon: BarChart3,
        marker: "nav.staff.campaigns.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffSalesNav: NavSection[] = [
  {
    heading: "Sales",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Clients",
        to: "/sales",
        icon: Users,
        marker: "nav.staff.clients.link",
      },
      {
        label: "Targets",
        to: "/sales",
        icon: BarChart3,
        marker: "nav.staff.targets.link",
      },
      {
        label: "Helpdesk",
        to: "/staff/chat",
        icon: MessageSquare,
        marker: "nav.staff.chat.link",
      },
    ],
  },
];

const staffAdminNav: NavSection[] = [
  {
    heading: "Administration",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        icon: LayoutDashboard,
        marker: "nav.staff.dashboard.link",
      },
      {
        label: "Approvals",
        to: "/admin",
        icon: ShieldCheck,
        marker: "nav.staff.approvals.link",
      },
      {
        label: "User Management",
        to: "/admin",
        icon: Users,
        marker: "nav.staff.users.link",
      },
      {
        label: "Doctor Panel",
        to: "/doctors",
        icon: Stethoscope,
        marker: "nav.staff.doctor_panel.link",
      },
      {
        label: "Employees",
        to: "/hr",
        icon: Users,
        marker: "nav.staff.employees.link",
      },
      {
        label: "Approval Audit Log",
        to: "/admin/approval-audit",
        icon: FileSearch,
        marker: "nav.staff.admin.approval_audit.link",
      },
      {
        label: "developer.suite.title",
        to: "/developer",
        icon: Code2,
        marker: "nav.staff.admin.developer.link",
      },
      {
        label: "nav.facilityImport",
        to: "/admin/facilities/import",
        icon: Upload,
        marker: "nav.admin.facilityImport",
      },
      {
        label: "nav.branchManagement",
        to: "/admin/branches",
        icon: Building2,
        marker: "nav.admin.branchManagement",
      },
      {
        label: "nav.marketingCalendar",
        to: "/marketing/calendar",
        icon: Calendar,
        marker: "nav.admin.marketingCalendar",
      },
      {
        label: "nav.analytics",
        to: "/marketing/analytics",
        icon: BarChart3,
        marker: "nav.admin.analytics",
      },
      {
        label: "System Health",
        to: "/admin/system-health",
        icon: Activity,
        marker: "nav.admin.systemHealth",
      },
    ],
  },
  {
    heading: "Dispatch Oversight",
    items: [
      {
        label: "Dispatch Overview",
        to: "/admin/dispatch",
        icon: AmbulanceIcon,
        marker: "nav.staff.admin.dispatch_overview.link",
      },
    ],
  },
  {
    heading: "Billing Oversight",
    items: [
      {
        label: "Billing Overview",
        to: "/admin/billing",
        icon: Receipt,
        marker: "nav.staff.admin.billing_overview.link",
      },
      {
        label: "Settlement Dashboard",
        to: "/admin/settlement",
        icon: Wallet,
        marker: "nav.staff.admin.settlement_dashboard.link",
      },
    ],
  },
  {
    heading: "Compliance",
    items: [
      {
        label: "Compliance Dashboard",
        to: "/compliance",
        icon: ShieldCheck,
        marker: "nav.staff.compliance.dashboard.link",
      },
      {
        label: "Audit Trail",
        to: "/compliance/audit",
        icon: FileSearch,
        marker: "nav.staff.compliance.audit.link",
      },
      {
        label: "Consent Management",
        to: "/compliance/consents",
        icon: Lock,
        marker: "nav.staff.compliance.consents.link",
      },
      {
        label: "HIE Configuration",
        to: "/compliance/hie-config",
        icon: Settings,
        marker: "nav.staff.compliance.hie_config.link",
      },
      {
        label: "SHA Configuration",
        to: "/compliance/sha-config",
        icon: Settings,
        marker: "nav.staff.compliance.sha_config.link",
      },
      {
        label: "DHA/AfyaLink Config",
        to: "/compliance/dha-config",
        icon: ShieldCheck,
        marker: "nav.staff.compliance.dha_config.link",
      },
      {
        label: "SHA Claims",
        to: "/compliance/claims",
        icon: FileText,
        marker: "nav.staff.compliance.claims.link",
      },
      {
        label: "Pre-Authorization Portal",
        to: "/preauth",
        icon: FileCheck,
        marker: "nav.staff.compliance.preauth.link",
      },
      {
        label: "E-Claims Dashboard",
        to: "/eclaims",
        icon: ShieldCheck,
        marker: "nav.staff.compliance.eclaims.link",
      },
      {
        label: "Patient Check-in",
        to: "/checkin",
        icon: UserCheck,
        marker: "nav.staff.compliance.checkin.link",
      },
      {
        label: "AI Settings",
        to: "/settings/ai",
        icon: Settings,
        marker: "nav.staff.compliance.ai_settings.link",
      },
    ],
  },
];

const guestNav: NavSection[] = [
  {
    heading: "Browse",
    items: [
      {
        label: "Home",
        to: "/",
        icon: LayoutDashboard,
        marker: "nav.home.link",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */
export function isMemberRole(role: AppRole | null): boolean {
  return (
    role === HealthcareRole.patient ||
    role === UserRole.user ||
    role === UserRole.guest ||
    role === null
  );
}

export function isProviderRole(role: AppRole | null): boolean {
  return role === HealthcareRole.doctor;
}

export function isStaffRole(role: AppRole | null): boolean {
  return (
    role === HealthcareRole.case_handler ||
    role === HealthcareRole.ceo ||
    role === HealthcareRole.hr ||
    role === HealthcareRole.accountant ||
    role === HealthcareRole.marketing ||
    role === HealthcareRole.sales ||
    role === UserRole.admin
  );
}

/** Resolve the interface shell variant from the auth user's registration role. */
export function getInterfaceType(
  registrationRole: RegistrationRole | undefined,
): InterfaceType {
  return interfaceFromRole(registrationRole);
}

/**
 * Get the navigation sections for the user's interface type. For providers,
 * the providerType selects the type-specific nav. For staff, the HealthcareRole
 * selects the role-specific nav.
 */
export function getNavForInterface(
  interfaceType: InterfaceType,
  providerType?: ProviderType,
  staffRole?: AppRole,
): NavSection[] {
  switch (interfaceType) {
    case "member":
      return memberNav;
    case "provider":
      return getProviderNav(providerType);
    case "staff":
      return getStaffNav(staffRole);
    case "rider":
      // Rider nav is rendered directly in Sidebar.tsx; return an empty array
      // so the generic nav renderer does not duplicate it.
      return [];
  }
}

function getProviderNav(providerType?: ProviderType): NavSection[] {
  switch (providerType) {
    case ProviderType.doctor:
      return providerDoctorNav;
    case ProviderType.pharmacy:
      return providerPharmacyNav;
    case ProviderType.hospital:
      return providerHospitalNav;
    case ProviderType.ambulance:
      return providerAmbulanceNav;
    default:
      // Incomplete registration — return an empty nav instead of silently
      // defaulting to providerDoctorNav. The provider shell renders an
      // "incomplete registration" state and the route guard bounces the user
      // back to /register/provider, so an empty nav is the correct signal.
      return [];
  }
}

export function getProviderModules(providerType?: ProviderType): NavModule[] {
  switch (providerType) {
    case ProviderType.doctor:
      return providerDoctorModules;
    case ProviderType.hospital:
      return providerHospitalModules;
    default:
      // Pharmacy and ambulance keep the flat NavSection[] rendering path;
      // they return an empty module list so the sidebar falls back to the
      // section-based renderer via getProviderNav.
      return [];
  }
}

function getStaffNav(staffRole?: AppRole): NavSection[] {
  switch (staffRole) {
    case HealthcareRole.case_handler:
      return staffCaseHandlerNav;
    case HealthcareRole.ceo:
      return staffCeoNav;
    case HealthcareRole.hr:
      return staffHrNav;
    case HealthcareRole.accountant:
      return staffAccountantNav;
    case HealthcareRole.marketing:
      return staffMarketingNav;
    case HealthcareRole.sales:
      return staffSalesNav;
    case UserRole.admin:
      return staffAdminNav;
    default:
      return staffCaseHandlerNav;
  }
}

/**
 * Legacy helper — kept for backward compatibility with components that still
 * resolve nav by AppRole. Maps role → interface → nav.
 */
export function getNavForRole(role: AppRole | null): NavSection[] {
  if (!role) return guestNav;
  if (isStaffRole(role)) {
    return getStaffNav(role as HealthcareRole);
  }
  if (isProviderRole(role)) {
    return getProviderNav(ProviderType.doctor);
  }
  return memberNav;
}

/** Back-compat helper used by AppLayout for the emergency widget. */
export function isPatientRole(role: AppRole | null): boolean {
  return isMemberRole(role);
}
