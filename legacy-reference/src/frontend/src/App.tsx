import { AppLayout } from "@/components/layout/AppLayout";
import { AccountantPage } from "@/pages/AccountantPage";
import { AdminBillingOverviewPage } from "@/pages/AdminBillingOverviewPage";
import { AdminDispatchOverviewPage } from "@/pages/AdminDispatchOverviewPage";
import { AdminPage } from "@/pages/AdminPage";
import { AmbulanceManagementPage } from "@/pages/AmbulanceManagementPage";
import { AmbulanceTrackingPage } from "@/pages/AmbulanceTrackingPage";
import { ApprovalAuditLogPage } from "@/pages/ApprovalAuditLogPage";
import { AuditTrailPage } from "@/pages/AuditTrailPage";
import { BillingHistoryPage } from "@/pages/BillingHistoryPage";
import { CEODashboardPage } from "@/pages/CEODashboardPage";
import { CaseHandlerDashboardPage } from "@/pages/CaseHandlerDashboardPage";
import { ChatDashboardPage } from "@/pages/ChatDashboardPage";
import { ClaimDetailPage } from "@/pages/ClaimDetailPage";
import { ClaimsListPage } from "@/pages/ClaimsListPage";
import { ComplianceDashboardPage } from "@/pages/ComplianceDashboardPage";
import { ConsentManagementPage } from "@/pages/ConsentManagementPage";
import { ConsentPage } from "@/pages/ConsentPage";
import { CreateClaimPage } from "@/pages/CreateClaimPage";
import { CrowdfundingPage } from "@/pages/CrowdfundingPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DispatchAlertQueuePage } from "@/pages/DispatchAlertQueuePage";
import { DispatchStatusPage } from "@/pages/DispatchStatusPage";
import { DoctorDirectoryPage } from "@/pages/DoctorDirectoryPage";
import { lazy } from "react";

const DependentsPage = lazy(() => import("@/pages/DependentsPage"));
const DhaConfigPage = lazy(() => import("@/pages/DhaConfigPage"));
const ShaConfigPage = lazy(() => import("@/pages/ShaConfigPage"));
const EmergencyScanPage = lazy(() => import("@/pages/EmergencyScanPage"));
const DeveloperSuitePage = lazy(() => import("@/pages/DeveloperSuitePage"));
const ImprovementHubPage = lazy(() => import("@/pages/ImprovementHubPage"));
const MarketingHubPage = lazy(() => import("@/pages/MarketingHubPage"));
const MyFeedbackPage = lazy(() => import("@/pages/MyFeedbackPage"));
const BiometricConfirmPage = lazy(() => import("@/pages/BiometricConfirmPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const DoctorProfilePage = lazy(() => import("@/pages/DoctorProfilePage"));
const SessionManagementPage = lazy(
  () => import("@/pages/SessionManagementPage"),
);
const SessionRecoveryPage = lazy(() => import("@/pages/SessionRecoveryPage"));
const BulkImportPage = lazy(() => import("@/pages/BulkImportPage"));
const BranchManagementPage = lazy(() => import("@/pages/BranchManagementPage"));
const SystemHealthPage = lazy(() => import("@/pages/SystemHealthPage"));
const WeeklyCalendarPage = lazy(() => import("@/pages/WeeklyCalendarPage"));
const BufferAnalyticsPage = lazy(() => import("@/pages/BufferAnalyticsPage"));
const TripReplayPage = lazy(() => import("@/pages/TripReplayPage"));
const RobotsTxt = lazy(() => import("@/pages/RobotsTxt"));
const SitemapXml = lazy(() => import("@/pages/SitemapXml"));
const DoctorWorkspacePage = lazy(() => import("@/pages/DoctorWorkspacePage"));
const DhiDashboardPage = lazy(() => import("@/pages/DhiDashboardPage"));
const RiderPortalPage = lazy(() => import("@/pages/RiderPortalPage"));
const PrescriptionWalletPage = lazy(
  () => import("@/pages/PrescriptionWalletPage"),
);
const ConsultationPage = lazy(() => import("@/pages/ConsultationPage"));
const AdherencePage = lazy(() => import("@/pages/AdherencePage"));
import { AiConfigPage } from "@/pages/AiConfigPage";
import { AiSettingsPage } from "@/pages/AiSettingsPage";
import { ArticlePage } from "@/pages/ArticlePage";
import { EvacuationBillViewPage } from "@/pages/EvacuationBillViewPage";
import { FacilitiesPage } from "@/pages/FacilitiesPage";
import { FacilityOnboardingDashboardPage } from "@/pages/FacilityOnboardingDashboardPage";
import { FacilityOnboardingDetailPage } from "@/pages/FacilityOnboardingDetailPage";
import { FacilityOnboardingWizardPage } from "@/pages/FacilityOnboardingWizardPage";
import { HRPage } from "@/pages/HRPage";
import { HieConfigPage } from "@/pages/HieConfigPage";
import { HospitalizationPage } from "@/pages/HospitalizationPage";
import { Icd11SearchPage } from "@/pages/Icd11SearchPage";
import { LandingPage } from "@/pages/LandingPage";
import { MarketingPage } from "@/pages/MarketingPage";
import { MemberHomePage } from "@/pages/MemberHomePage";
import { PatientRecordsPage } from "@/pages/PatientRecordsPage";
import { PharmacyBillingPage } from "@/pages/PharmacyBillingPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { ProviderAmbulancePage } from "@/pages/ProviderAmbulancePage";
import { ProviderDoctorPage } from "@/pages/ProviderDoctorPage";
import { ProviderHomePage } from "@/pages/ProviderHomePage";
import { ProviderHospitalPage } from "@/pages/ProviderHospitalPage";
import { ProviderPharmacyPage } from "@/pages/ProviderPharmacyPage";
import { ProviderTelemedicinePage } from "@/pages/ProviderTelemedicinePage";
import { RateCardEditorPage } from "@/pages/RateCardEditorPage";
import { RegionalAmbulanceDirectoryPage } from "@/pages/RegionalAmbulanceDirectoryPage";
import { RegionalHospitalDirectoryPage } from "@/pages/RegionalHospitalDirectoryPage";
import { RegisterGatewayPage } from "@/pages/RegisterGatewayPage";
import { RegisterMemberPage } from "@/pages/RegisterMemberPage";
import { RegisterProviderPage } from "@/pages/RegisterProviderPage";
import { RegisterStaffPage } from "@/pages/RegisterStaffPage";
import { ResourceCenterPage } from "@/pages/ResourceCenterPage";
import { SalesPage } from "@/pages/SalesPage";
import { SettlementDashboardPage } from "@/pages/SettlementDashboardPage";
import { SignInPage } from "@/pages/SignInPage";
import { StaffHomePage } from "@/pages/StaffHomePage";
import { StaffPendingPage } from "@/pages/StaffPendingPage";
import { SubscriptionPage } from "@/pages/SubscriptionPage";
import { TelemedicineDoctorListPage } from "@/pages/TelemedicineDoctorListPage";
import { TelemedicinePage } from "@/pages/TelemedicinePage";
import { TriagePage } from "@/pages/TriagePage";
import {
  type InterfaceType,
  type RegistrationRole,
  getRoleHomeRoute,
  interfaceFromRole,
  resolveInterfaceStrict,
  useAuthStore,
} from "@/stores/auth-store";
import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";

const rootRoute = createRootRoute({
  component: AppLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LandingPage,
});

/* ---------------- Registration routes (public to logged-out only) ---------------- */
const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: RegisterGatewayPage,
  beforeLoad: () => guardLoggedOut(),
});

const registerMemberRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register/member",
  component: RegisterMemberPage,
  beforeLoad: () => guardRegistrationRole("member"),
});

const registerProviderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register/provider",
  component: RegisterProviderPage,
  beforeLoad: () => guardRegistrationRole("serviceProvider"),
});

const registerStaffRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register/staff",
  component: RegisterStaffPage,
  beforeLoad: () => guardRegistrationRole("staff"),
});

/* ---------------- Sign-in route (public to logged-out only) ---------------- */
const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signin",
  component: SignInPage,
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  beforeLoad: () => guardLoggedOut(),
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
  component: ForgotPasswordPage,
  beforeLoad: () => guardLoggedOut(),
});

/* ---------------- Interface home routes (guarded) ---------------- */
const memberRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/member",
  component: MemberHomePage,
  beforeLoad: () => guardInterface("member"),
});

const providerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider",
  component: ProviderHomePage,
  beforeLoad: () => guardInterface("provider"),
});

const providerDoctorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/doctor",
  component: ProviderDoctorPage,
  beforeLoad: () => guardInterface("provider"),
});

const doctorWorkspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/workspace/doctor",
  component: DoctorWorkspacePage,
  beforeLoad: () => guardInterface("provider"),
});

const dhiDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/workspace/dhi",
  component: DhiDashboardPage,
  beforeLoad: () => guardInterface("provider"),
});

const riderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/rider",
  component: RiderPortalPage,
  beforeLoad: () => guardRider(),
});

const patientPrescriptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/member/prescriptions",
  component: PrescriptionWalletPage,
  beforeLoad: () => guardInterface("member"),
});

const patientConsultationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/member/consultation",
  component: ConsultationPage,
  beforeLoad: () => guardInterface("member"),
});

const patientAdherenceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/member/adherence",
  component: AdherencePage,
  beforeLoad: () => guardInterface("member"),
});

const providerPharmacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/pharmacy",
  component: ProviderPharmacyPage,
  beforeLoad: () => guardInterface("provider"),
});

const providerPharmacyBillingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/pharmacy/billing",
  component: PharmacyBillingPage,
  beforeLoad: () => guardInterface("provider"),
});

const providerHospitalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/hospital",
  component: ProviderHospitalPage,
  beforeLoad: () => guardInterface("provider"),
});

const providerAmbulanceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/ambulance",
  component: ProviderAmbulancePage,
  beforeLoad: () => guardInterface("provider"),
});

const emergencyScanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/emergency-scan",
  component: EmergencyScanPage,
  beforeLoad: () => guardInterface("provider"),
});

const biometricConfirmRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/biometric-confirm",
  component: BiometricConfirmPage,
  beforeLoad: () => guardInterface("provider"),
});

const staffRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/staff",
  component: StaffHomePage,
  beforeLoad: () => guardInterface("staff"),
});

const staffPendingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/staff/pending",
  component: StaffPendingPage,
  beforeLoad: () => guardStaffPending(),
});

const staffChatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/staff/chat",
  component: ChatDashboardPage,
  beforeLoad: () => guardInterface("staff"),
});

/* ---------------- Legacy / shared routes (guarded) ---------------- */
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: DashboardPage,
  beforeLoad: () => guardAuthenticated(),
});

const triageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/triage",
  component: TriagePage,
  beforeLoad: () => guardAuthenticated(),
});

const telemedicineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/telemedicine",
  component: TelemedicinePage,
  beforeLoad: () => guardAuthenticated(),
});

const telemedicineDoctorsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/telemedicine/doctors",
  component: TelemedicineDoctorListPage,
  beforeLoad: () => guardAuthenticated(),
});

const providerTelemedicineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/provider/telemedicine",
  component: ProviderTelemedicinePage,
  beforeLoad: () => guardInterface("provider"),
});

const patientsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/patients",
  component: PatientRecordsPage,
  beforeLoad: () => guardAuthenticated(),
});

const pharmacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pharmacy",
  component: FacilitiesPage,
  beforeLoad: () => guardAuthenticated(),
});

const hospitalizationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hospitalization",
  component: HospitalizationPage,
  beforeLoad: () => guardAuthenticated(),
});

const crowdfundingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/crowdfunding",
  component: CrowdfundingPage,
  beforeLoad: () => guardAuthenticated(),
});

const ambulanceTrackingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ambulance-tracking/$dispatchId",
  component: AmbulanceTrackingPage,
  beforeLoad: () => guardAuthenticated(),
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  component: ProfilePage,
  beforeLoad: () => guardAuthenticated(),
});

const dependentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/dependents",
  component: DependentsPage,
  beforeLoad: () => guardAuthenticated(),
});

const subscriptionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/subscription",
  component: SubscriptionPage,
  beforeLoad: () => guardAuthenticated(),
});

const casesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/cases",
  component: CaseHandlerDashboardPage,
  beforeLoad: () => guardAuthenticated(),
});

const ceoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ceo",
  component: CEODashboardPage,
  beforeLoad: () => guardInterface("staff"),
});

const hrRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hr",
  component: HRPage,
  beforeLoad: () => guardInterface("staff"),
});

const accountantRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/accountant",
  component: AccountantPage,
  beforeLoad: () => guardInterface("staff"),
});

const marketingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marketing",
  component: MarketingPage,
  beforeLoad: () => guardInterface("staff"),
});

const salesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sales",
  component: SalesPage,
  beforeLoad: () => guardInterface("staff"),
});

const doctorsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/doctors",
  component: DoctorDirectoryPage,
  beforeLoad: () => guardInterface("staff"),
});

const ambulancesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ambulances",
  component: AmbulanceManagementPage,
  beforeLoad: () => guardAuthenticated(),
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminPage,
  beforeLoad: () => guardInterface("staff"),
});

const approvalAuditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/approval-audit",
  component: ApprovalAuditLogPage,
  beforeLoad: () => guardInterface("staff"),
});

/* ---------------- Evacuation billing routes ---------------- */
const rateCardEditorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/billing/rate-card",
  component: RateCardEditorPage,
  beforeLoad: () => guardInterface("provider"),
});

const billingHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/billing/history",
  component: BillingHistoryPage,
  beforeLoad: () => guardInterface("provider"),
});

const adminBillingOverviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/billing",
  component: AdminBillingOverviewPage,
  beforeLoad: () => guardInterface("staff"),
});

const adminSettlementRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/settlement",
  component: SettlementDashboardPage,
  beforeLoad: () => guardInterface("staff"),
});

const evacuationBillViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/billing/bill/$evacuationCode",
  component: EvacuationBillViewPage,
  beforeLoad: () => guardAuthenticated(),
});

/* ---------------- Uber-style dispatch routes ---------------- */
const dispatchQueueRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dispatch/queue",
  component: DispatchAlertQueuePage,
  beforeLoad: () => guardInterface("provider"),
});

const dispatchStatusRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dispatch/status/$dispatchId",
  component: DispatchStatusPage,
  beforeLoad: () => guardAuthenticated(),
});

const adminDispatchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/dispatch",
  component: AdminDispatchOverviewPage,
  beforeLoad: () => guardInterface("staff"),
});

/* ---------------- SHA HIE compliance routes (guarded) ---------------- */
const complianceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance",
  component: ComplianceDashboardPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceAuditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/audit",
  component: AuditTrailPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceConsentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/consents",
  component: ConsentManagementPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceHieConfigRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/hie-config",
  component: HieConfigPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceDhaConfigRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/dha-config",
  component: DhaConfigPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceShaConfigRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/sha-config",
  component: ShaConfigPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceAiConfigRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/ai-config",
  component: AiConfigPage,
  beforeLoad: () => guardInterface("staff"),
});

const aiSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings/ai",
  component: AiSettingsPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceClaimsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/claims",
  component: ClaimsListPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceCreateClaimRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/claims/new",
  component: CreateClaimPage,
  beforeLoad: () => guardInterface("staff"),
});

const complianceClaimDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compliance/claims/$claimReference",
  component: ClaimDetailPage,
  beforeLoad: () => guardInterface("staff"),
});

/* ---------------- Member consent route (guarded) ---------------- */
const consentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/consent",
  component: ConsentPage,
  beforeLoad: () => guardInterface("member"),
});

/* ---------------- Provider ICD-11 route (guarded) ---------------- */
const icd11Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/icd11",
  component: Icd11SearchPage,
  beforeLoad: () => guardInterface("provider"),
});

/* ---------------- SHA workflow routes (provider-guarded) ---------------- */
const preauthRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/preauth",
  component: lazy(() => import("@/pages/PreAuthPortalPage")),
  beforeLoad: () => guardInterface("provider"),
});

const eclaimsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/eclaims",
  component: lazy(() => import("@/pages/EClaimsDashboardPage")),
  beforeLoad: () => guardInterface("provider"),
});

const checkinRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/checkin",
  component: lazy(() => import("@/pages/PatientCheckInPage")),
  beforeLoad: () => guardInterface("provider"),
});

/* ---------------- Facility onboarding routes (guarded) ---------------- */
const facilitiesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/facilities",
  component: FacilityOnboardingDashboardPage,
  beforeLoad: () => guardAuthenticated(),
});

const facilityOnboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/facilities/onboard",
  component: FacilityOnboardingWizardPage,
  beforeLoad: () => guardAuthenticated(),
});

const facilityDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/facilities/$id",
  component: FacilityOnboardingDetailPage,
  beforeLoad: () => guardAuthenticated(),
});

/* ------------------------------------------------------------------ */
/* Route guards                                                        */
/* ------------------------------------------------------------------ */

/**
 * Read the current auth state synchronously from the Zustand store.
 * beforeLoad runs outside React's render cycle, so the reactive useAuth()
 * hook cannot be used here — the store's getState() API is the correct
 * way to read persisted state at navigation time.
 */
function readAuth() {
  return useAuthStore.getState();
}

/**
 * Resolve the effective interface type for the current caller, treating a
 * missing registration role as UNAUTHENTICATED (returns null) rather than
 * silently defaulting to "member". This closes the hydration-window misroute
 * where pendingRegistrationRole's fallback to "member" could send a
 * not-yet-hydrated or genuinely unauthenticated caller into the member shell.
 *
 * The effective role is the user's persisted registrationRole (the source of
 * truth once hydrated); pendingRegistrationRole is only a pre-II hint and is
 * NOT trusted for interface routing.
 */
function effectiveInterface(): InterfaceType | null {
  const state = readAuth();
  const role = state.user?.registrationRole ?? null;
  return resolveInterfaceStrict(role);
}

/**
 * Preserve the route the user was trying to reach so sign-in can bounce them
 * back after a successful login. TanStack Router's `redirect` accepts a
 * `search` object that becomes the query string of the destination.
 */
function redirectToSignIn(returnTo?: string) {
  throw redirect({
    to: "/signin",
    search: returnTo && returnTo !== "/" ? { returnTo } : undefined,
  });
}

/**
 * guardLoggedOut — for /signin and /register/* routes. Authenticated users are
 * bounced to their role-appropriate home so they cannot re-enter the sign-in
 * or registration flows. Authenticated-but-unregistered users are sent to
 * /register (the gateway) instead of a dashboard they cannot access yet.
 *
 * /register's beforeLoad is also guardLoggedOut(), so without an early
 * return an authenticated-but-unregistered user would loop forever
 * (/register → guardLoggedOut → /register → …). When the current route is
 * already /register (or any /register/* sub-route), return early so the
 * gateway renders and the user can pick a flow.
 */
function guardLoggedOut() {
  // Early-return on /register (and sub-routes) to break the redirect loop.
  // window.location.pathname is the synchronous fallback; beforeLoad runs
  // outside React's render cycle so no router context hook is available.
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (path === "/register" || path.startsWith("/register/")) return;
  }
  const state = readAuth();
  if (!state.user) return; // logged-out → render the page
  const home = getRoleHomeRoute(state.user);
  if (home) throw redirect({ to: home });
  // Authenticated but not fully registered → role-selection gateway.
  throw redirect({ to: "/register" });
}

/**
 * guardRegistrationRole — for the three role-specific registration form routes.
 *   - Logged-out users may proceed (they're picking a flow before II login).
 *   - Authenticated users with a DIFFERENT registration role are bounced to
 *     their own role's home (members blocked from /register/provider, etc.).
 *   - Authenticated users with the SAME registration role but already fully
 *     registered are bounced to their home (no need to re-register).
 *   - Authenticated users with the SAME registration role but NOT yet fully
 *     registered may proceed (they're completing their flow).
 */
function guardRegistrationRole(expected: RegistrationRole) {
  const state = readAuth();
  if (!state.user) return; // logged-out → may pick any flow
  const currentRole = state.user.registrationRole ?? null;
  if (currentRole && currentRole !== expected) {
    // Cross-role registration attempt — bounce to their own home (or the
    // gateway if not fully registered).
    const home = getRoleHomeRoute(state.user);
    throw redirect({ to: home ?? "/register" });
  }
  // Same role: if already fully registered, no need to re-register.
  const home = getRoleHomeRoute(state.user);
  if (home) throw redirect({ to: home });
  // Same role, not fully registered → allow them to complete the form.
}

/**
 * guardAuthenticated — the baseline guard for shared routes that any
 * authenticated user may reach (/triage, /profile, /subscription, etc.).
 * Unauthenticated users are redirected to /signin with a return-to path.
 * Staff pending-approval users are confined to /staff/pending until approved.
 */
function guardAuthenticated() {
  const state = readAuth();
  if (!state.user) {
    redirectToSignIn();
    return;
  }
  // Staff pending approval are confined to the pending page. Any staff user
  // whose staffApprovalStatus is not explicitly 'approved' (including
  // undefined/null/falsy) is treated as pending — the previous
  // `staffApprovalStatus &&` short-circuit let undefined-status staff reach
  // shared routes before approval.
  if (
    state.user.registrationRole === "staff" &&
    state.user.staffApprovalStatus !== "approved"
  ) {
    throw redirect({ to: "/staff/pending" });
  }
}

/**
 * guardRider — the /rider routes are restricted to the master credential
 * currently viewing the 'driver' master role (user.isMaster &&
 * user.masterRole === 'driver'). Non-driver authenticated users are bounced
 * to their role-appropriate home; unauthenticated users are sent to /signin.
 * Mirrors the guardSuperAdmin() pattern.
 */
function guardRider() {
  const state = readAuth();
  if (!state.user) {
    redirectToSignIn();
    return;
  }
  if (!(state.user.isMaster && state.user.masterRole === "driver")) {
    const home = getRoleHomeRoute(state.user);
    throw redirect({ to: home ?? "/" });
  }
}

/**
 * guardInterface — the role-specific guard for interface-scoped routes
 * (/member, /provider/*, /staff/*, /admin/*, /compliance/*, etc.). The caller
 * must be authenticated AND have the matching interface role.
 *
 *   - Unauthenticated (no user, or unresolved interface) → /signin with
 *     return-to path. This closes the hydration-window misroute: a missing
 *     registration role is treated as unauthenticated rather than defaulting
 *     to the member interface.
 *   - Staff pending approval hitting any non-staff-pending route → /staff/pending.
 *   - Mismatched interface (e.g. member hitting /provider) → their own home.
 */
function guardInterface(expected: InterfaceType) {
  const state = readAuth();
  if (!state.user) {
    redirectToSignIn();
    return;
  }
  // Staff pending approval are confined to /staff/pending until approved,
  // regardless of which interface route they try to reach. Any staff user
  // whose staffApprovalStatus is not explicitly 'approved' (including
  // undefined/null/falsy) is treated as pending — the previous
  // `staffApprovalStatus &&` short-circuit let undefined-status staff reach
  // interface routes before approval.
  if (
    state.user.registrationRole === "staff" &&
    state.user.staffApprovalStatus !== "approved"
  ) {
    throw redirect({ to: "/staff/pending" });
  }
  const actual = effectiveInterface();
  if (actual === null) {
    // Authenticated but interface cannot be resolved (no registrationRole) —
    // treat as unauthenticated and send to sign-in rather than guessing.
    redirectToSignIn();
    return;
  }
  if (actual !== expected) {
    throw redirect({ to: `/${actual}` });
  }
}

/**
 * guardStaffPending — the /staff/pending route is reachable by:
 *   - Logged-out users (they may browse the pending notice before signing in)
 *   - Authenticated staff who are NOT yet approved
 * Fully-registered users of any role are bounced to their home so they cannot
 * loiter on the pending page.
 */
function guardStaffPending() {
  const state = readAuth();
  if (!state.user) return; // logged-out → may view the pending notice
  // Fully registered → go home.
  const home = getRoleHomeRoute(state.user);
  if (home) throw redirect({ to: home });
  // Authenticated but not fully registered → allow (staff pending, or
  // member/provider mid-registration who navigated here manually).
}

/**
 * guardSuperAdmin — the /developer and /developer/improvement-hub routes are
 * restricted to the master admin (user.isMaster). Non-master authenticated
 * users are bounced to their role-appropriate home; unauthenticated users are
 * sent to /signin. Mirrors the readAuth() + getRoleHomeRoute() pattern used by
 * the other guards so the redirect shape stays consistent.
 */
function guardSuperAdmin() {
  const state = readAuth();
  if (!state.user) {
    redirectToSignIn();
    return;
  }
  if (!state.user.isMaster) {
    const home = getRoleHomeRoute(state.user);
    throw redirect({ to: home ?? "/" });
  }
}

/* ---------------- Developer & feedback routes ---------------- */
const developerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/developer",
  component: DeveloperSuitePage,
  beforeLoad: () => guardSuperAdmin(),
});

const developerImprovementHubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/developer/improvement-hub",
  component: ImprovementHubPage,
  beforeLoad: () => guardSuperAdmin(),
});

const developerMpesaSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/developer/mpesa-settings",
  component: lazy(() => import("@/pages/MpesaSettingsPage")),
  beforeLoad: () => guardSuperAdmin(),
});

const marketingHubRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marketing-hub",
  component: MarketingHubPage,
  beforeLoad: () => guardSuperAdmin(),
});

const myFeedbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/my-feedback",
  component: MyFeedbackPage,
  beforeLoad: () => guardAuthenticated(),
});

/* ---------------- Public SEO content routes (no auth guard) ---------------- */
const resourceCenterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/resources",
  component: ResourceCenterPage,
});

const articleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/resources/$slug",
  component: ArticlePage,
});

const regionalHospitalDirectoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hospitals/$region",
  component: RegionalHospitalDirectoryPage,
});

const regionalAmbulanceDirectoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ambulance/$region",
  component: RegionalAmbulanceDirectoryPage,
});

/* ---------------- Doctor profile, sessions, recovery ---------------- */
const doctorProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/doctors/$id",
  component: DoctorProfilePage,
  beforeLoad: () => guardAuthenticated(),
});

const sessionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sessions",
  component: SessionManagementPage,
  beforeLoad: () => guardAuthenticated(),
});

const sessionRecoveryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sessions/recovery",
  component: SessionRecoveryPage,
  beforeLoad: () => guardAuthenticated(),
});

/* ---------------- Admin: facility import & branch management ---------------- */
const bulkImportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/facilities/import",
  component: BulkImportPage,
  beforeLoad: () => guardSuperAdmin(),
});

const branchManagementRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/branches",
  component: BranchManagementPage,
  beforeLoad: () => guardSuperAdmin(),
});

const systemHealthRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/system-health",
  component: SystemHealthPage,
  beforeLoad: () => guardSuperAdmin(),
});

/* ---------------- Marketing calendar & analytics ---------------- */
const marketingCalendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marketing/calendar",
  component: WeeklyCalendarPage,
  beforeLoad: () => guardSuperAdmin(),
});

const marketingAnalyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marketing/analytics",
  component: BufferAnalyticsPage,
  beforeLoad: () => guardSuperAdmin(),
});

/* ---------------- Ambulance trip replay ---------------- */
const tripReplayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ambulance/trip/$id/replay",
  component: TripReplayPage,
  beforeLoad: () => guardAuthenticated(),
});

/* ---------------- SEO technical files (no auth guard) ---------------- */
const robotsTxtRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/robots.txt",
  component: RobotsTxt,
});

const sitemapXmlRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sitemap.xml",
  component: SitemapXml,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  registerRoute,
  registerMemberRoute,
  registerProviderRoute,
  registerStaffRoute,
  signInRoute,
  forgotPasswordRoute,
  memberRoute,
  providerRoute,
  providerDoctorRoute,
  providerPharmacyRoute,
  providerPharmacyBillingRoute,
  providerHospitalRoute,
  providerAmbulanceRoute,
  emergencyScanRoute,
  biometricConfirmRoute,
  staffRoute,
  staffPendingRoute,
  staffChatRoute,
  dashboardRoute,
  triageRoute,
  telemedicineRoute,
  telemedicineDoctorsRoute,
  providerTelemedicineRoute,
  patientsRoute,
  pharmacyRoute,
  hospitalizationRoute,
  crowdfundingRoute,
  ambulanceTrackingRoute,
  profileRoute,
  dependentsRoute,
  subscriptionRoute,
  casesRoute,
  ceoRoute,
  hrRoute,
  accountantRoute,
  marketingRoute,
  salesRoute,
  doctorsRoute,
  ambulancesRoute,
  adminRoute,
  approvalAuditRoute,
  rateCardEditorRoute,
  billingHistoryRoute,
  adminBillingOverviewRoute,
  adminSettlementRoute,
  evacuationBillViewRoute,
  dispatchQueueRoute,
  dispatchStatusRoute,
  adminDispatchRoute,
  complianceRoute,
  complianceAuditRoute,
  complianceConsentsRoute,
  complianceHieConfigRoute,
  complianceDhaConfigRoute,
  complianceShaConfigRoute,
  complianceAiConfigRoute,
  aiSettingsRoute,
  complianceClaimsRoute,
  complianceCreateClaimRoute,
  complianceClaimDetailRoute,
  consentRoute,
  icd11Route,
  facilitiesRoute,
  facilityOnboardRoute,
  facilityDetailRoute,
  preauthRoute,
  eclaimsRoute,
  checkinRoute,
  developerRoute,
  developerImprovementHubRoute,
  developerMpesaSettingsRoute,
  marketingHubRoute,
  myFeedbackRoute,
  resourceCenterRoute,
  articleRoute,
  regionalHospitalDirectoryRoute,
  regionalAmbulanceDirectoryRoute,
  doctorProfileRoute,
  sessionsRoute,
  sessionRecoveryRoute,
  bulkImportRoute,
  branchManagementRoute,
  systemHealthRoute,
  marketingCalendarRoute,
  marketingAnalyticsRoute,
  tripReplayRoute,
  robotsTxtRoute,
  sitemapXmlRoute,
  doctorWorkspaceRoute,
  dhiDashboardRoute,
  riderRoute,
  patientPrescriptionsRoute,
  patientConsultationRoute,
  patientAdherenceRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

/**
 * RedirectAuthenticated now lives inside the router tree (rendered by
 * AppLayout alongside <Outlet/>) so the router hooks have a valid context.
 * See components/layout/AppLayout.tsx.
 */
export default function App() {
  return <RouterProvider router={router} />;
}
