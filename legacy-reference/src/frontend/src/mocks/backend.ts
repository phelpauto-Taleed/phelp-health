/* eslint-disable */
// @ts-nocheck
//
// Mock backend for frontend-only iteration (VITE_USE_MOCK=true).
// Implements the full backendInterface with realistic sample data so the
// triage chat, telemedicine vitals, and landing/dashboard surfaces render
// without a live canister. Kept after QA for developer convenience.
//
// To activate, wire this into use-backend.ts (or createActor) when
// import.meta.env.VITE_USE_MOCK === "true".

import type { backendInterface, HieEnvironment } from "../backend";
import { normalizePhone } from "../lib/phone";

const NOW = BigInt(Date.now());
const PATIENT_ID = BigInt(1);
const SESSION_ID = BigInt(1);
const CALL_ID = BigInt(1);

/**
 * In-memory store for the Uber-style broadcast dispatch domain. Seeded with
 * realistic active + historical dispatches so the admin dispatch overview
 * renders content on first load. broadcastDispatch / acceptDispatch mutate
 * this array so the polling hooks reflect state changes within one cycle.
 */
const mockBroadcastDispatches: Array<{
  dispatchId: bigint;
  patientId: bigint;
  patientName: string;
  pickupLocation: { latE7: bigint; lngE7: bigint };
  destinationHospitalName?: string;
  severity: "critical" | "urgent" | "stable";
  status:
    | "broadcasting"
    | "accepted"
    | "enRoute"
    | "onScene"
    | "transporting"
    | "arrived"
    | "completed"
    | "expired";
  ambulanceId?: bigint;
  unitId?: string;
  driverName?: string;
  broadcastAt: bigint;
  acceptedAt?: bigint;
  completedAt?: bigint;
}> = [
  {
    dispatchId: BigInt(9901),
    patientId: BigInt(7),
    patientName: "Wanjiku Kamau",
    pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
    destinationHospitalName: "Kenyatta National Hospital",
    severity: "critical",
    status: "enRoute",
    ambulanceId: BigInt(1),
    unitId: "AMB-001",
    driverName: "Joseph Mwangi",
    broadcastAt: BigInt(Date.now() - 6 * 60 * 1000),
    acceptedAt: BigInt(Date.now() - 5 * 60 * 1000),
  },
  {
    dispatchId: BigInt(9902),
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    pickupLocation: { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
    destinationHospitalName: "Aga Khan University Hospital",
    severity: "urgent",
    status: "transporting",
    ambulanceId: BigInt(3),
    unitId: "AMB-003",
    driverName: "Peter Kimani",
    broadcastAt: BigInt(Date.now() - 14 * 60 * 1000),
    acceptedAt: BigInt(Date.now() - 13 * 60 * 1000),
  },
  {
    dispatchId: BigInt(9903),
    patientId: BigInt(19),
    patientName: "Fatuma Hassan",
    pickupLocation: { latE7: BigInt(-2864000), lngE7: BigInt(36082000) },
    destinationHospitalName: "Mombasa County Hospital",
    severity: "stable",
    status: "broadcasting",
    broadcastAt: BigInt(Date.now() - 41 * 1000),
  },
  {
    dispatchId: BigInt(9904),
    patientId: BigInt(23),
    patientName: "Grace Mwende",
    pickupLocation: { latE7: BigInt(-40350000), lngE7: BigInt(39660000) },
    destinationHospitalName: "Coast General Hospital",
    severity: "urgent",
    status: "completed",
    ambulanceId: BigInt(2),
    unitId: "AMB-002",
    driverName: "Samuel Njoroge",
    broadcastAt: BigInt(Date.now() - 52 * 60 * 1000),
    acceptedAt: BigInt(Date.now() - 51 * 60 * 1000),
    completedAt: BigInt(Date.now() - 30 * 60 * 1000),
  },
  {
    dispatchId: BigInt(9905),
    patientId: BigInt(31),
    patientName: "Dennis Kiprotich",
    pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
    destinationHospitalName: "Kenyatta National Hospital",
    severity: "critical",
    status: "expired",
    broadcastAt: BigInt(Date.now() - 70 * 60 * 1000),
  },
];

const samplePatient = {
  id: PATIENT_ID,
  principal: { toText: () => "mock-principal" } as any,
  onboardingPhase: "complete" as any,
  name: "Amani Otieno",
  phone: "+254712345678",
  nationalId: "12345678",
  passportNumber: undefined,
  sha: {
    coverLimitKES: BigInt(500000),
    verified: true,
    memberNumber: "SHA-2025-009911",
  },
  dependents: [
    {
      id: BigInt(1),
      name: "Binti Otieno",
      relationship: "daughter",
      birthDate: BigInt(Date.now() - 6 * 365 * 24 * 3600 * 1000),
      gender: "female",
      phone: "+254700000000",
    },
  ],
  createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
  updatedAt: NOW,
};

/**
 * In-memory member credential store for the phone + password sign-in
 * domain. Seeded from the sample patient — phone = sample patient phone,
 * password = sample patient nationalId by default (per the product spec:
 * "National ID is the default password; user may set a custom password
 * instead"). registerMember adds a new row when called with an optional
 * password; resetPassword mutates the matching row's passwordHash.
 *
 * The mock stores the password in plaintext for simplicity — the real
 * backend stores only the passwordHash (see MemberCredential.passwordHash).
 * The credential lookup + sign-in logic compares against this field.
 */
const mockMemberCredentials: Array<{
  phone: string;
  password: string;
  nationalId: string;
  patientId: bigint;
  /**
   * The registered display name for this credential. Seeded from the
   * sample patient for the member credential, from the staff registration
   * for staff credentials, and from the provider/doctor name for provider
   * credentials. registerMember / registerStaff / registerProvider push
   * the name supplied at registration so signInWithPassword can return the
   * signed-in user's OWN name in the MemberSession instead of a shared
   * placeholder. This is the single source of truth for the name field on
   * the phone-auth path — never source a signed-in user's name from
   * samplePatient.
   */
  name: string;
  /**
   * Credential kind tag mirroring the backend's MemberCredential.credentialKind.
   * signInWithPassword dispatches validation by this tag: #member credentials
   * validate phone + password, #provider credentials validate phone + password,
   * and #staff credentials validate phone + national ID + password. The
   * returned MemberSession carries the matched role so the frontend can route
   * without inferring from profile lookups.
   */
  credentialKind: "member" | "provider" | "staff";
}> = [
  {
    phone: samplePatient.phone,
    password: samplePatient.nationalId,
    nationalId: samplePatient.nationalId,
    patientId: samplePatient.id,
    name: samplePatient.name,
    credentialKind: "member",
  },
  // Antony James — canonical master credential. Seeded as a staff
  // credential (phone +254713053152, password = national ID 22932481) so
  // signInWithPassword matches on the staff sign-in path. The bootstrap
  // (bootstrapMasterAdmin) grants #admin on first sign-in; until then the
  // caller is a regular staff user. patientId is 0n (no patient profile —
  // the master signs in as staff, not as a member). The name is sourced
  // from the seeded staff registration (mockStaffRegistrations) so the
  // MemberSession carries "Antony James", not a shared placeholder.
  {
    phone: "+254713053152",
    password: "22932481",
    nationalId: "22932481",
    patientId: BigInt(0),
    name: "Antony James",
    credentialKind: "staff",
  },
  // Sample provider credential — a doctor seeded so the provider sign-in
  // path (credentialKind "provider") resolves in mock mode. patientId is 0n
  // (providers have no patient profile); the role tag drives routing to
  // /provider instead of /member. The name mirrors the seeded doctor record
  // so the MemberSession carries the provider's own name.
  {
    phone: "+254700999888",
    password: "30001111",
    nationalId: "30001111",
    patientId: BigInt(0),
    name: "Dr. Otieno Ochieng",
    credentialKind: "provider",
  },
];

/**
 * In-memory patient profile store keyed by patientId. Seeded with the
 * sample patient so the seeded member credential (phone +254712345678)
 * resolves to its own profile. registerMember pushes a new profile here
 * so each subsequently registered member has a distinct patient record
 * that getMyPatientProfile can return for the signed-in caller.
 *
 * getMyPatientProfile resolves the caller via currentCallerPhone() →
 * mockMemberCredentials → patientId → this store, so the II-path name
 * hydration (auth-store.ts line 579: `name: masterData?.name ??
 * patientQuery.data?.name`) resolves to the signed-in user's own profile
 * rather than the shared samplePatient. When no phone session is active
 * (pure II path with no prior phone sign-in in this mock session), it
 * falls back to samplePatient — the only profile a fresh II caller could
 * own in this single-session dev fixture.
 *
 * NOTE: identity fields (name, phone, nationalId) for a signed-in user
 * are NEVER sourced from samplePatient for a credential that does not own
 * it. The fallback only applies when there is no phone session at all.
 */
const mockPatientProfiles: Map<bigint, typeof samplePatient> = new Map([
  [samplePatient.id, samplePatient],
]);

/**
 * Resolve the patient profile for the currently signed-in caller. Used by
 * getMyPatientProfile and any other identity-sensitive lookup. Returns null
 * when no phone session is active or no profile matches the caller's
 * credential. Callers that need a non-null fallback (e.g. listPatients)
 * should fall back to samplePatient explicitly — identity-sensitive paths
 * must NOT fall back to samplePatient for a credential that does not own it.
 */
function resolveCallerPatientProfile(): typeof samplePatient | null {
  const phone = currentCallerPhone();
  if (!phone) return null;
  const cred = mockMemberCredentials.find((c) => c.phone === phone);
  if (!cred || cred.patientId === 0n) return null;
  return mockPatientProfiles.get(cred.patientId) ?? null;
}

/**
 * In-memory staff registration store. registerStaff pushes a pending
 * record here; approveStaffRegistration / rejectStaffRegistration mutate
 * the status. getMyStaffRegistration looks up by phone so phone-authenticated
 * staff (different caller principal than the II principal stored at
 * registration) are recognized.
 */
const mockStaffRegistrations: Array<{
  id: bigint;
  status: string;
  staffRole: string;
  name: string;
  nationalId: string;
  phone: string;
  submittedAt: bigint;
  reviewedAt: bigint | null;
  reviewedBy: string | null;
  principal: string | null;
}> = [
  // Antony James — seeded as an APPROVED staff registration (staffRole
  // admin) so getMyStaffRegistration recognizes him on the staff sign-in
  // path and isFullyRegistered() admits him to the staff dashboard. The
  // admin role itself is granted lazily by bootstrapMasterAdmin on first
  // sign-in; this seed only marks the staff registration as approved so
  // the staff interface shell renders.
  {
    id: BigInt(1),
    status: "approved",
    staffRole: "admin",
    name: "Antony James",
    nationalId: "22932481",
    phone: "+254713053152",
    submittedAt: NOW,
    reviewedAt: NOW,
    reviewedBy: "bootstrap",
    principal: null,
  },
  // Second approved admin so the super-admin revoke section in
  // StaffHomePage AdminPanel has a revocable admin to display during visual
  // QA (Antony James cannot revoke himself).
  {
    id: BigInt(2),
    status: "approved",
    staffRole: "admin",
    name: "Grace Wanjiru",
    nationalId: "30001234",
    phone: "+254722334455",
    submittedAt: NOW,
    reviewedAt: NOW,
    reviewedBy: "+254713053152",
    principal: null,
  },
];

/**
 * In-memory staff approval audit log. Seeded empty. Each approve / reject /
 * revoke action appends a StaffApprovalAuditEntry. listStaffApprovalAuditLog
 * returns this sorted by id descending (newest first). The mock runs in JS so
 * id and timestamp are plain numbers (not bigint) — the consuming UI casts as
 * needed. The shape mirrors the backend StaffApprovalAuditEntry type:
 * { id, approverPrincipal, approverName, targetPrincipal, targetName,
 *   targetPhone, staffRole, action, timestamp }.
 */
let mockStaffApprovalAuditLog: Array<{
  id: number;
  approverPrincipal: string;
  approverName: string;
  targetPrincipal: string;
  targetName: string;
  targetPhone: string;
  staffRole: string;
  action: string;
  timestamp: number;
}> = [
  // Seeded sample entries so the audit log table renders with rows and
  // color-coded action badges (approve=green, reject=red, revoke=orange)
  // during visual QA. Newest first by id.
  {
    id: 3,
    approverPrincipal: "master",
    approverName: "Antony James",
    targetPrincipal: "mock-principal-admin2",
    targetName: "Grace Wanjiru",
    targetPhone: "+254722334455",
    staffRole: "admin",
    action: "revoke",
    timestamp: Date.now() - 2 * 3600 * 1000,
  },
  {
    id: 2,
    approverPrincipal: "+254713053152",
    approverName: "Antony James",
    targetPrincipal: "mock-principal-casehandler1",
    targetName: "Brian Otieno",
    targetPhone: "+254700112233",
    staffRole: "caseHandler",
    action: "reject",
    timestamp: Date.now() - 26 * 3600 * 1000,
  },
  {
    id: 1,
    approverPrincipal: "+254713053152",
    approverName: "Antony James",
    targetPrincipal: "mock-principal-hr1",
    targetName: "Faith Njeri",
    targetPhone: "+254733445566",
    staffRole: "hr",
    action: "approve",
    timestamp: Date.now() - 50 * 3600 * 1000,
  },
];

/**
 * In-memory set of admin principals/phones. Seeded empty — Antony James's
 * admin authority is granted lazily by bootstrapMasterAdmin on his first
 * sign-in (closing the fresh-canister gap where no one could approve the
 * first admin). After the bootstrap, his phone is added here so
 * getCallerUserRole returns #admin and approveStaffRegistration /
 * rejectStaffRegistration admit him as an admin reviewer. Approved admins
 * (subsequently approved by Antony James) are also added here so they
 * inherit approval authority per the product spec.
 *
 * Keyed by phone (not principal) because the mock's phone-auth path
 * synthesizes a deterministic principal per phone but the staff approval
 * flow keys off the phone in mockStaffRegistrations. This keeps the admin
 * check consistent across both the II and phone sign-in paths.
 */
const mockAdminPhones: Set<string> = new Set();

/**
 * In-memory password reset token store. requestPasswordReset pushes a
 * token here; resetPassword consumes it (single-use) and removes it.
 * Tokens expire 30 minutes after issue.
 */
const mockResetTokens: Array<{ token: string; expiresAt: number }> = [];

/**
 * In-memory server-issued session store, mirroring the backend's sessions
 * stable table. signInWithPassword issues a mock session token and stores a
 * mock session record here keyed by token (with the phone also recorded so
 * signOut(phone) can revoke by phone). validateSession looks up by token,
 * checks expiresAt, and refreshes the rolling 90-day expiry on activity.
 * signOut(phone) deletes the matching record (idempotent).
 *
 * The mock NEVER persists this map to localStorage — it is purely in-memory
 * for the current tab/session, mirroring the backend's stable storage
 * (which lives in the canister, not the browser). A page reload drops the
 * map, so the session cookie alone cannot re-hydrate in mock mode after a
 * full reload — the validateSession call returns #sessionNotFound and the
 * auth store falls back to the unauthenticated landing flow. This matches
 * the real backend's behavior only in shape; the real backend's stable
 * table survives across canister upgrades.
 *
 * Session lifetime: 90 days rolling, refreshed on every validateSession
 * call (mirroring the backend's "refreshed on activity" spec).
 */
interface MockSessionRecord {
  /** The opaque session token (also the map key). */
  token: string;
  /** The phone the session was issued for (used by signOut(phone)). */
  phone: string;
  /** Epoch ms when the session expires; refreshed on validateSession. */
  expiresAt: number;
  /** The MemberSession payload returned by validateSession on success. */
  session: {
    principal: any;
    patientId: bigint;
    name: string;
    phone: string;
    nationalId: string;
    role: "member" | "provider" | "staff";
  };
}
const mockSessions: Map<string, MockSessionRecord> = new Map();

/** Session lifetime in ms — 90 days, matching the backend's rolling expiry. */
const MOCK_SESSION_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

/**
 * In-memory store for the facility-onboarding domain. Seeded empty so the
 * onboarding wizard starts clean; createFacilityOnboarding / updateFacilityEndpoints /
 * testConnection mutate this array so the wizard and detail pages reflect
 * state changes within one React Query invalidation cycle.
 */
const mockFacilityOnboardings: any[] = [];

/**
 * Synthesize a stable mock principal for a phone-based session. The mock
 * has no II delegation, so each phone maps to a deterministic principal
 * string so the auth store can hydrate the user with a stable identity
 * across reloads of the same session.
 */
function mockPrincipalForPhone(phone: string) {
  const hash = Array.from(phone).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0,
    0,
  );
  const hex = hash.toString(16).padStart(8, "0");
  return {
    toText: () => `mock-principal-${hex}-${phone.replace(/[^0-9]/g, "")}`,
  } as any;
}

/**
 * Module-level slot holding the phone of the currently signed-in caller
 * (set by signInWithPassword on the phone-auth path). The mock has no II
 * delegation and no per-call caller principal, so getCallerUserRole /
 * isCallerAdmin / approveStaffRegistration / rejectStaffRegistration read
 * this slot to determine who the "caller" is. Cleared on sign-out (the
 * auth store's signOut does not call into the mock, so the slot simply
 * stays set until the next sign-in overwrites it — which is fine because
 * the mock is a single-session dev fixture).
 */
let currentCallerPhoneSlot: string | null = null;
function currentCallerPhone(): string | null {
  return currentCallerPhoneSlot;
}

const sampleVitals = {
  temperatureC: 37.2,
  heartRateBpm: BigInt(78),
  systolicMmHg: 118,
  diastolicMmHg: 76,
  heightCm: 170,
  weightKg: 68,
};

const sampleCall = {
  id: CALL_ID,
  doctorId: BigInt(1),
  patientId: PATIENT_ID,
  startedAt: NOW,
  modality: "video" as any,
  notes: "Patient reports mild headache. Vitals within normal range.",
  vitals: sampleVitals,
};

const sampleDoctors = [
  {
    id: BigInt(1),
    name: "Dr. Wanjiru Kamau",
    specialization: "General Practice",
    region: "Nairobi",
    hospitalId: BigInt(1),
    hospitalIds: [BigInt(1)],
    branchName: "Main Campus",
    registrationNumber: "KMP-001",
    verificationStatus: "verified" as any,
    availability: {
      doctorId: BigInt(1),
      isOnline: true,
      currentCallCount: BigInt(0),
    },
    createdAt: NOW,
  },
  {
    id: BigInt(2),
    name: "Dr. Otieno Ochieng",
    specialization: "Cardiology",
    region: "Mombasa",
    hospitalId: BigInt(2),
    hospitalIds: [BigInt(2), BigInt(1)],
    branchName: undefined,
    registrationNumber: "KMP-002",
    verificationStatus: "verified" as any,
    availability: {
      doctorId: BigInt(2),
      isOnline: true,
      currentCallCount: BigInt(1),
    },
    createdAt: NOW,
  },
  {
    id: BigInt(3),
    name: "Dr. Aisha Mohamed",
    specialization: "Internal Medicine",
    region: "Nairobi",
    hospitalId: BigInt(1),
    hospitalIds: [BigInt(1)],
    branchName: "Westlands Clinic",
    registrationNumber: "KMP-003",
    verificationStatus: "verified" as any,
    availability: {
      doctorId: BigInt(3),
      isOnline: true,
      currentCallCount: BigInt(0),
    },
    createdAt: NOW,
  },
  {
    id: BigInt(4),
    name: "Dr. Faith Njoroge",
    specialization: "Pediatrics",
    region: "Nakuru",
    hospitalId: BigInt(3),
    hospitalIds: [BigInt(3)],
    branchName: undefined,
    registrationNumber: "KMP-004",
    verificationStatus: "pending" as any,
    availability: {
      doctorId: BigInt(4),
      isOnline: false,
      currentCallCount: BigInt(0),
    },
    createdAt: NOW,
  },
];

const sampleHospitals = [
  {
    id: BigInt(1),
    name: "Kenyatta National Hospital",
    region: "Nairobi",
    registrationNumber: "HOSP-001",
    gps: { latE7: BigInt(-12500000), lngE7: BigInt(36800000) },
    branches: [
      { name: "Main Campus", id: BigInt(1) },
      { name: "Westlands Clinic", id: BigInt(2) },
    ],
    verificationStatus: "verified" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(2),
    name: "Coast General Hospital",
    region: "Mombasa",
    registrationNumber: "HOSP-002",
    gps: { latE7: BigInt(-4000000), lngE7: BigInt(39600000) },
    branches: [],
    verificationStatus: "verified" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(3),
    name: "Nakuru Level 5 Hospital",
    region: "Nakuru",
    registrationNumber: "HOSP-003",
    gps: { latE7: BigInt(-7180000), lngE7: BigInt(36100000) },
    branches: [],
    verificationStatus: "verified" as any,
    createdAt: NOW,
  },
];

const samplePharmacies = [
  {
    id: BigInt(1),
    name: "Goodlife Pharmacy — Westlands",
    region: "Nairobi",
    registrationNumber: "PHARM-001",
    gps: { latE7: BigInt(-12650000), lngE7: BigInt(36820000) },
    phone: "+254709111222",
    open24Hours: true,
    lateNight: false,
    verificationStatus: "verified" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(2),
    name: "Late Night Chemist — Mombasa Rd",
    region: "Mombasa",
    registrationNumber: "PHARM-002",
    gps: { latE7: BigInt(-4000000), lngE7: BigInt(39620000) },
    phone: "+254722333444",
    open24Hours: false,
    lateNight: true,
    verificationStatus: "verified" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(3),
    name: "Nakuru Central Pharmacy",
    region: "Nakuru",
    registrationNumber: "PHARM-003",
    gps: { latE7: BigInt(-7180000), lngE7: BigInt(36100000) },
    phone: "+254733444555",
    open24Hours: false,
    lateNight: false,
    verificationStatus: "pending" as any,
    createdAt: NOW,
  },
];

/**
 * Shared-inbox helpdesk sample data. The chat mock methods below mutate these
 * arrays so the staff dashboard + customer widget reflect new messages within
 * one polling cycle. Seeded with realistic conversations across the four
 * helpdesk categories (registration, billing, dispatch, general) so the inbox
 * renders content on first load.
 */
const sampleMessages: Array<{
  id: bigint;
  conversationId: bigint;
  author: "customer" | "agent" | "system";
  authorName: string;
  body: string;
  category: "general" | "billing" | "dispatch" | "clinical" | "technical" | "emergency";
  sentAt: bigint;
  readByStaff: boolean;
}> = [
  {
    id: BigInt(1001),
    conversationId: BigInt(8801),
    author: "customer",
    authorName: "Wanjiku Kamau",
    body: "Hello, I registered yesterday but my member number has not come through. Could you check?",
    category: "general",
    sentAt: BigInt(Date.now() - 42 * 60 * 1000),
    readByStaff: true,
  },
  {
    id: BigInt(1002),
    conversationId: BigInt(8801),
    author: "agent",
    authorName: "Case Handler",
    body: "Hi Wanjiku — let me look that up. Can you share the phone number you registered with?",
    category: "general",
    sentAt: BigInt(Date.now() - 38 * 60 * 1000),
    readByStaff: true,
  },
  {
    id: BigInt(1003),
    conversationId: BigInt(8801),
    author: "customer",
    authorName: "Wanjiku Kamau",
    body: "It is +254712345678. I picked the member flow.",
    category: "general",
    sentAt: BigInt(Date.now() - 12 * 60 * 1000),
    readByStaff: false,
  },
  {
    id: BigInt(1004),
    conversationId: BigInt(8802),
    author: "customer",
    authorName: "Brian Otieno",
    body: "I was billed twice for the same ambulance evacuation on the 3rd. Code EVAC-2026-0042.",
    category: "billing",
    sentAt: BigInt(Date.now() - 26 * 60 * 1000),
    readByStaff: false,
  },
  {
    id: BigInt(1005),
    conversationId: BigInt(8803),
    author: "customer",
    authorName: "Fatuma Hassan",
    body: "The ambulance arrived but the driver said the destination hospital was changed. Is that normal?",
    category: "dispatch",
    sentAt: BigInt(Date.now() - 8 * 60 * 1000),
    readByStaff: false,
  },
  {
    id: BigInt(1006),
    conversationId: BigInt(8804),
    author: "customer",
    authorName: "Grace Mwende",
    body: "Thank you for the quick dispatch last week. The crew was excellent.",
    category: "general",
    sentAt: BigInt(Date.now() - 95 * 60 * 1000),
    readByStaff: true,
  },
  {
    id: BigInt(1007),
    conversationId: BigInt(8804),
    author: "agent",
    authorName: "Case Handler",
    body: "Thank you, Grace — we will pass that on to the crew. Anything else we can help with?",
    category: "general",
    sentAt: BigInt(Date.now() - 90 * 60 * 1000),
    readByStaff: true,
  },
];

const sampleInbox: Array<{
  id: bigint;
  customerName: string;
  customerPhone: string;
  category: "general" | "billing" | "dispatch" | "clinical" | "technical" | "emergency";
  subject: string;
  lastMessagePreview: string;
  lastMessageAt: bigint;
  unreadCount: bigint;
  assignedAgentName?: string;
}> = [
  {
    id: BigInt(8803),
    customerName: "Fatuma Hassan",
    customerPhone: "+254722333444",
    category: "dispatch",
    subject: "Destination hospital changed mid-trip",
    lastMessagePreview: "The ambulance arrived but the driver said the destination hospital was changed...",
    lastMessageAt: BigInt(Date.now() - 8 * 60 * 1000),
    unreadCount: BigInt(1),
  },
  {
    id: BigInt(8802),
    customerName: "Brian Otieno",
    customerPhone: "+254733222111",
    category: "billing",
    subject: "Double charge on evacuation EVAC-2026-0042",
    lastMessagePreview: "I was billed twice for the same ambulance evacuation on the 3rd...",
    lastMessageAt: BigInt(Date.now() - 26 * 60 * 1000),
    unreadCount: BigInt(1),
  },
  {
    id: BigInt(8801),
    customerName: "Wanjiku Kamau",
    customerPhone: "+254712345678",
    category: "general",
    subject: "Member number not received after registration",
    lastMessagePreview: "It is +254712345678. I picked the member flow.",
    lastMessageAt: BigInt(Date.now() - 12 * 60 * 1000),
    unreadCount: BigInt(1),
    assignedAgentName: "Case Handler",
  },
  {
    id: BigInt(8804),
    customerName: "Grace Mwende",
    customerPhone: "+254744555666",
    category: "general",
    subject: "Compliment for the dispatch crew",
    lastMessagePreview: "Thank you for the quick dispatch last week. The crew was excellent.",
    lastMessageAt: BigInt(Date.now() - 95 * 60 * 1000),
    unreadCount: BigInt(0),
    assignedAgentName: "Case Handler",
  },
];

const sampleConversationViews: Array<{
  conversation: {
    id: bigint;
    customerName: string;
    customerPhone: string;
    customerPrincipal?: unknown;
    category: "general" | "billing" | "dispatch" | "clinical" | "technical" | "emergency";
    subject: string;
    lastMessagePreview: string;
    lastMessageAt: bigint;
    unreadCount: bigint;
    assignedAgentName?: string;
    createdAt: bigint;
    messages: unknown[];
  };
  messages: typeof sampleMessages;
}> = sampleInbox.map((row) => ({
  conversation: {
    ...row,
    customerPrincipal: undefined,
    createdAt: BigInt(Date.now() - 120 * 60 * 1000),
    messages: [],
  },
  messages: sampleMessages.filter((m) => m.conversationId === row.id),
}));

const ok = <T>(value: T) => ({ __kind__: "ok" as const, ok: value });
const err = (e: string) => ({ __kind__: "err" as const, err: e as any });

/* ================================================================ */
/* SHA HIE compliance domain — module-scope sample data              */
/* (moved out of the mockBackend object literal: object literals    */
/* cannot contain const declarations)                               */
/* ================================================================ */
//
// In-memory sample data for the consent registry, audit log, DSARs,
// DHA readiness checklist, HIE credentials, registry lookups, ICD-11 +
// intervention catalogs, HIE health status, eligibility, and the SHA
// claim lifecycle. The mock methods below mutate these arrays so the
// compliance dashboard, audit trail, consent management, HIE config,
// claims list, and claim detail pages render realistic content on
// first load and reflect mutations within one polling cycle.

const MOCK_PRINCIPAL = {
  toText: () => "2c3a2c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f",
} as any;

const shaConsents: Array<{
  id: bigint;
  patientId: bigint;
  patientName: string;
  purpose: "claimsSubmission" | "sharedHealthRecord" | "research" | "careCoordination";
  status: "active" | "revoked" | "expired";
  grantedAt: bigint;
  grantedBy: any;
  revokedAt?: bigint;
  expiresAt?: bigint;
  note?: string;
}> = [
  {
    id: BigInt(5001),
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    purpose: "claimsSubmission",
    status: "active",
    grantedAt: BigInt(Date.now() - 12 * 24 * 3600 * 1000),
    grantedBy: MOCK_PRINCIPAL,
    expiresAt: BigInt(Date.now() + 353 * 24 * 3600 * 1000),
    note: "Granted at registration for SHA claims processing.",
  },
  {
    id: BigInt(5002),
    patientId: BigInt(7),
    patientName: "Wanjiku Kamau",
    purpose: "sharedHealthRecord",
    status: "active",
    grantedAt: BigInt(Date.now() - 5 * 24 * 3600 * 1000),
    grantedBy: MOCK_PRINCIPAL,
    note: "Consented to share records with treating facility.",
  },
  {
    id: BigInt(5003),
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    purpose: "careCoordination",
    status: "revoked",
    grantedAt: BigInt(Date.now() - 40 * 24 * 3600 * 1000),
    grantedBy: MOCK_PRINCIPAL,
    revokedAt: BigInt(Date.now() - 3 * 24 * 3600 * 1000),
    note: "Revoked by patient — switched providers.",
  },
  {
    id: BigInt(5004),
    patientId: BigInt(19),
    patientName: "Fatuma Hassan",
    purpose: "research",
    status: "expired",
    grantedAt: BigInt(Date.now() - 200 * 24 * 3600 * 1000),
    grantedBy: MOCK_PRINCIPAL,
    expiresAt: BigInt(Date.now() - 10 * 24 * 3600 * 1000),
    note: "12-month research consent window elapsed.",
  },
];

const shaAuditEntries: Array<{
  id: bigint;
  actor: any;
  actorLabel: string;
  action:
    | "consentGrant"
    | "consentRevoke"
    | "registryLookup"
    | "claimCreate"
    | "claimSubmit"
    | "claimPreauth"
    | "claimStatusPoll"
    | "eligibilityCheck"
    | "credentialSet"
    | "credentialRefresh"
    | "credentialAccess"
    | "dsarCreate"
    | "dsarFulfill";
  purpose?: "claimsSubmission" | "sharedHealthRecord" | "research" | "careCoordination";
  patientId?: bigint;
  patientName?: string;
  claimReference?: string;
  outcome: "success" | "failure" | "denied";
  detail: string;
  timestamp: bigint;
}> = [
  {
    id: BigInt(7001),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Case Handler",
    action: "consentGrant",
    purpose: "claimsSubmission",
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    outcome: "success",
    detail: "Granted consent for SHA claims submission at registration.",
    timestamp: BigInt(Date.now() - 12 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(7002),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Case Handler",
    action: "eligibilityCheck",
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    outcome: "success",
    detail: "Eligibility verified against SHA scheme — cover limit KES 500,000.",
    timestamp: BigInt(Date.now() - 11 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(7003),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Dr. Wanjiru Kamau",
    action: "claimCreate",
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    claimReference: "SHA-CLAIM-000001",
    outcome: "success",
    detail: "Created preauth claim for cardiac evaluation.",
    timestamp: BigInt(Date.now() - 4 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(7004),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Case Handler",
    action: "claimSubmit",
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    claimReference: "SHA-CLAIM-000001",
    outcome: "success",
    detail: "Submitted preauth to SHA HIE sandbox endpoint.",
    timestamp: BigInt(Date.now() - 4 * 24 * 3600 * 1000 + 5 * 60 * 1000),
  },
  {
    id: BigInt(7005),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Case Handler",
    action: "consentRevoke",
    purpose: "careCoordination",
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    outcome: "success",
    detail: "Patient revoked care-coordination consent after switching providers.",
    timestamp: BigInt(Date.now() - 3 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(7006),
    actor: MOCK_PRINCIPAL,
    actorLabel: "System",
    action: "claimStatusPoll",
    patientId: BigInt(7),
    patientName: "Wanjiku Kamau",
    claimReference: "SHA-CLAIM-000003",
    outcome: "failure",
    detail: "HIE returned 503 — claim status poll will retry on next cycle.",
    timestamp: BigInt(Date.now() - 6 * 60 * 60 * 1000),
  },
  {
    id: BigInt(7007),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Compliance Admin",
    action: "credentialSet",
    outcome: "success",
    detail: "Updated HIE sandbox OAuth2 client credentials.",
    timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(7008),
    actor: MOCK_PRINCIPAL,
    actorLabel: "System",
    action: "credentialRefresh",
    outcome: "success",
    detail: "Refreshed HIE sandbox access token — expires in 3600s.",
    timestamp: BigInt(Date.now() - 25 * 60 * 1000),
  },
  {
    id: BigInt(7009),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Data Vault Service",
    action: "credentialAccess",
    outcome: "success",
    detail:
      "data-vault:health-check:Vault reachable — latency 142ms, encryption AES-256, region eu-west-1.",
    timestamp: BigInt(Date.now() - 18 * 60 * 1000),
  },
  {
    id: BigInt(7010),
    actor: MOCK_PRINCIPAL,
    actorLabel: "Data Vault Service",
    action: "credentialAccess",
    outcome: "success",
    detail:
      "data-vault:tokenize-route:Tokenized NHIF member number 1002456789 → vault token tok_8f3a91c2.",
    timestamp: BigInt(Date.now() - 9 * 60 * 1000),
  },
];

const shaDsars: Array<{
  id: bigint;
  patientId: bigint;
  patientName: string;
  requestType: "consentHistory" | "auditTrail" | "fullRecord";
  status: "open" | "fulfilled" | "rejected";
  requestedAt: bigint;
  fulfilledAt?: bigint;
  detail: string;
}> = [
  {
    id: BigInt(6001),
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    requestType: "fullRecord",
    status: "fulfilled",
    requestedAt: BigInt(Date.now() - 20 * 24 * 3600 * 1000),
    fulfilledAt: BigInt(Date.now() - 18 * 24 * 3600 * 1000),
    detail: "Requested full export of consent + audit history for personal records.",
  },
  {
    id: BigInt(6002),
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    requestType: "consentHistory",
    status: "open",
    requestedAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    detail: "Requesting consent grant/revoke history after provider switch.",
  },
];

const shaHieCredentials: Record<
  "sandbox" | "uat" | "production",
  {
    environment: "sandbox" | "uat" | "production";
    clientId: string;
    tokenUrl: string;
    apiBaseUrl: string;
    hasToken: boolean;
    lastRefreshAt?: bigint;
    tokenExpiresAt?: bigint;
  }
> = {
  sandbox: {
    environment: "sandbox",
    clientId: "phelp-sandbox-client",
    tokenUrl: "https://sandbox-auth.sha.go.ke/oauth2/token",
    apiBaseUrl: "https://sandbox-api.sha.go.ke",
    hasToken: true,
    lastRefreshAt: BigInt(Date.now() - 25 * 60 * 1000),
    tokenExpiresAt: BigInt((Date.now() + 3575 * 1000) * 1_000_000),
  },
  uat: {
    environment: "uat",
    clientId: "phelp-uat-client",
    tokenUrl: "https://uat-auth.sha.go.ke/oauth2/token",
    apiBaseUrl: "https://uat-api.sha.go.ke",
    hasToken: false,
  },
  production: {
    environment: "production",
    clientId: "",
    tokenUrl: "https://auth.sha.go.ke/oauth2/token",
    apiBaseUrl: "https://api.sha.go.ke",
    hasToken: false,
  },
};

const shaInterventionCodes: Array<{
  id: bigint;
  code: string;
  description: string;
  tariffKES: bigint;
  category: string;
  active: boolean;
  createdAt: bigint;
}> = [
  {
    id: BigInt(8001),
    code: "INT-OPD-001",
    description: "General outpatient consultation",
    tariffKES: BigInt(1500),
    category: "Outpatient",
    active: true,
    createdAt: BigInt(Date.now() - 60 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(8002),
    code: "INT-IPD-014",
    description: "Inpatient admission — general ward per day",
    tariffKES: BigInt(4000),
    category: "Inpatient",
    active: true,
    createdAt: BigInt(Date.now() - 60 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(8003),
    code: "INT-AMB-002",
    description: "Road ambulance evacuation — base rate",
    tariffKES: BigInt(3500),
    category: "Emergency",
    active: true,
    createdAt: BigInt(Date.now() - 45 * 24 * 3600 * 1000),
  },
];

const shaClaims: Array<{
  claimReference: string;
  patientId: bigint;
  patientName: string;
  memberNumber: string;
  facilityCode: string;
  facilityName: string;
  type: "preauth" | "claim";
  status:
    | "draft"
    | "active"
    | "submitted"
    | "accepted"
    | "rejected"
    | "paid"
    | "partial"
    | "entered-in-error";
  diagnosisCodes: string[];
  interventionCodes: string[];
  totalClaimedKES: bigint;
  approvedKES?: bigint;
  patientOwesKES?: bigint;
  hospitalizationId?: bigint;
  caseId?: bigint;
  fhirBundle: string;
  submissionResponse?: string;
  createdAt: bigint;
  submittedAt?: bigint;
  adjudicatedAt?: bigint;
  statusHistory: Array<{
    status:
      | "draft"
      | "active"
      | "submitted"
      | "accepted"
      | "rejected"
      | "paid"
      | "partial"
      | "entered-in-error";
    timestamp: bigint;
    detail?: string;
  }>;
}> = [
  {
    claimReference: "SHA-CLAIM-000001",
    patientId: BigInt(1),
    patientName: "Amani Otieno",
    memberNumber: "SHA-2025-009911",
    facilityCode: "KNH-001",
    facilityName: "Kenyatta National Hospital",
    type: "preauth",
    status: "accepted",
    diagnosisCodes: ["BA00", "XH0FJ0"],
    interventionCodes: ["INT-OPD-001", "INT-IPD-014"],
    totalClaimedKES: BigInt(45000),
    approvedKES: BigInt(42000),
    patientOwesKES: BigInt(3000),
    hospitalizationId: BigInt(1),
    fhirBundle:
      '{"resourceType":"Claim","id":"SHA-CLAIM-000001","status":"active","type":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/claim-type","code":"preauth"}]},"patient":{"reference":"Patient/1"},"created":"2026-07-12","diagnosis":[{"sequence":1,"diagnosisCodeableConcept":{"coding":[{"system":"http://id.who.int/icd11","code":"BA00"}]}}],"total":{"value":45000,"currency":"KES"}}',
    submissionResponse:
      '{"claimReference":"SHA-CLAIM-000001","status":"accepted","approvedAmount":42000,"patientOwes":3000}',
    createdAt: BigInt(Date.now() - 4 * 24 * 3600 * 1000),
    submittedAt: BigInt(Date.now() - 4 * 24 * 3600 * 1000 + 5 * 60 * 1000),
    adjudicatedAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    statusHistory: [
      { status: "draft", timestamp: BigInt(Date.now() - 4 * 24 * 3600 * 1000) },
      {
        status: "submitted",
        timestamp: BigInt(Date.now() - 4 * 24 * 3600 * 1000 + 5 * 60 * 1000),
        detail: "Submitted to SHA HIE sandbox.",
      },
      {
        status: "accepted",
        timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
        detail: "Preauth approved for KES 42,000.",
      },
    ],
  },
  {
    claimReference: "SHA-CLAIM-000002",
    patientId: BigInt(7),
    patientName: "Wanjiku Kamau",
    memberNumber: "SHA-2025-009922",
    facilityCode: "KNH-001",
    facilityName: "Kenyatta National Hospital",
    type: "claim",
    status: "submitted",
    diagnosisCodes: ["CA40"],
    interventionCodes: ["INT-IPD-014", "INT-AMB-002"],
    totalClaimedKES: BigInt(87500),
    fhirBundle:
      '{"resourceType":"Claim","id":"SHA-CLAIM-000002","status":"active","type":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/claim-type","code":"claim"}]},"patient":{"reference":"Patient/7"},"created":"2026-07-14","total":{"value":87500,"currency":"KES"}}',
    createdAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    submittedAt: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
    statusHistory: [
      { status: "draft", timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000) },
      {
        status: "submitted",
        timestamp: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
        detail: "Awaiting adjudication.",
      },
    ],
  },
  {
    claimReference: "SHA-CLAIM-000003",
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    memberNumber: "SHA-2025-009933",
    facilityCode: "AGAK-002",
    facilityName: "Aga Khan University Hospital",
    type: "claim",
    status: "rejected",
    diagnosisCodes: ["NA01"],
    interventionCodes: ["INT-OPD-001"],
    totalClaimedKES: BigInt(12000),
    fhirBundle:
      '{"resourceType":"Claim","id":"SHA-CLAIM-000003","status":"active","patient":{"reference":"Patient/12"},"total":{"value":12000,"currency":"KES"}}',
    submissionResponse:
      '{"claimReference":"SHA-CLAIM-000003","status":"rejected","reason":"Member inactive — scheme suspended."}',
    createdAt: BigInt(Date.now() - 9 * 24 * 3600 * 1000),
    submittedAt: BigInt(Date.now() - 8 * 24 * 3600 * 1000),
    adjudicatedAt: BigInt(Date.now() - 7 * 24 * 3600 * 1000),
    statusHistory: [
      { status: "draft", timestamp: BigInt(Date.now() - 9 * 24 * 3600 * 1000) },
      { status: "submitted", timestamp: BigInt(Date.now() - 8 * 24 * 3600 * 1000) },
      {
        status: "rejected",
        timestamp: BigInt(Date.now() - 7 * 24 * 3600 * 1000),
        detail: "Member scheme suspended at time of service.",
      },
    ],
  },
  {
    claimReference: "SHA-CLAIM-000004",
    patientId: BigInt(19),
    patientName: "Fatuma Hassan",
    memberNumber: "SHA-2025-009944",
    facilityCode: "CGH-003",
    facilityName: "Coast General Hospital",
    type: "preauth",
    status: "draft",
    diagnosisCodes: ["MD90"],
    interventionCodes: ["INT-IPD-014"],
    totalClaimedKES: BigInt(28000),
    fhirBundle:
      '{"resourceType":"Claim","id":"SHA-CLAIM-000004","status":"draft","patient":{"reference":"Patient/19"},"total":{"value":28000,"currency":"KES"}}',
    createdAt: BigInt(Date.now() - 6 * 60 * 60 * 1000),
    statusHistory: [
      { status: "draft", timestamp: BigInt(Date.now() - 6 * 60 * 60 * 1000) },
    ],
  },
  {
    claimReference: "SHA-CLAIM-000005",
    patientId: BigInt(23),
    patientName: "Grace Mwende",
    memberNumber: "SHA-2025-009955",
    facilityCode: "CGH-003",
    facilityName: "Coast General Hospital",
    type: "claim",
    status: "paid",
    diagnosisCodes: ["CA40", "XH0FJ0"],
    interventionCodes: ["INT-AMB-002", "INT-IPD-014"],
    totalClaimedKES: BigInt(62000),
    approvedKES: BigInt(62000),
    patientOwesKES: BigInt(0),
    fhirBundle:
      '{"resourceType":"Claim","id":"SHA-CLAIM-000005","status":"active","patient":{"reference":"Patient/23"},"total":{"value":62000,"currency":"KES"}}',
    submissionResponse:
      '{"claimReference":"SHA-CLAIM-000005","status":"paid","approvedAmount":62000}',
    createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
    submittedAt: BigInt(Date.now() - 29 * 24 * 3600 * 1000),
    adjudicatedAt: BigInt(Date.now() - 25 * 24 * 3600 * 1000),
    statusHistory: [
      { status: "draft", timestamp: BigInt(Date.now() - 30 * 24 * 3600 * 1000) },
      { status: "submitted", timestamp: BigInt(Date.now() - 29 * 24 * 3600 * 1000) },
      { status: "accepted", timestamp: BigInt(Date.now() - 25 * 24 * 3600 * 1000) },
      {
        status: "paid",
        timestamp: BigInt(Date.now() - 20 * 24 * 3600 * 1000),
        detail: "Settled in full — KES 62,000 disbursed.",
      },
    ],
  },
];

/* ================================================================ */
/* Settlement domain — module-scope sample data                       */
/* (mirrors the NewFeaturesActor settlement methods in               */
/* types/new-features.ts; object literals cannot contain const       */
/* declarations, so seed data lives here at module scope)           */
/* ================================================================ */
//
// In-memory sample data for the single settlement interface: pool
// reserve summary, settlement transactions, ICRC-2 allowances, asset
// status, and the ICRC-2 readiness checklist. The mock methods below
// read these so the Settlement Dashboard renders realistic content on
// first load. Read-only by design — no mutation methods are mirrored
// (settlements are triggered by auditable domain events on the backend,
// not by frontend admin buttons).

const settlementPoolReserve = {
  totalContributedKES: BigInt(1_250_000),
  totalPaidOutKES: BigInt(487_500),
  totalToppedUpKES: BigInt(150_000),
  currentBalanceKES: BigInt(912_500),
  lastUpdated: BigInt(Date.now() - 12 * 60 * 1000),
};

const settlementTransactions: Array<{
  id: bigint;
  reference: string;
  operationType:
    | "deposit"
    | "pull"
    | "payOut"
    | "topUp"
    | "allowanceGrant"
    | "allowanceRevoke";
  fromAccount: { owner: any; subaccount?: Uint8Array };
  toAccount: { owner: any; subaccount?: Uint8Array };
  amountKES: bigint;
  careEventRef?: string;
  domainRef?: string;
  actorPrincipal: any;
  timestamp: bigint;
  outcome: "success" | "failed" | "pending";
}> = [
  {
    id: BigInt(1),
    reference: "STX-000001",
    operationType: "deposit",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(25_000),
    careEventRef: "EVAC-2026-0042",
    domainRef: "AUDIT-7003",
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 3 * 24 * 3600 * 1000),
    outcome: "success",
  },
  {
    id: BigInt(2),
    reference: "STX-000002",
    operationType: "payOut",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(42_000),
    careEventRef: "SHA-CLAIM-000001",
    domainRef: "AUDIT-7004",
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    outcome: "success",
  },
  {
    id: BigInt(3),
    reference: "STX-000003",
    operationType: "topUp",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(150_000),
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
    outcome: "success",
  },
  {
    id: BigInt(4),
    reference: "STX-000004",
    operationType: "pull",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(5_000),
    careEventRef: "EVAC-2026-0044",
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 6 * 60 * 60 * 1000),
    outcome: "pending",
  },
  {
    id: BigInt(5),
    reference: "STX-000005",
    operationType: "payOut",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(62_000),
    careEventRef: "SHA-CLAIM-000005",
    domainRef: "AUDIT-7006",
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 20 * 24 * 3600 * 1000),
    outcome: "success",
  },
  {
    id: BigInt(6),
    reference: "STX-000006",
    operationType: "allowanceRevoke",
    fromAccount: { owner: MOCK_PRINCIPAL },
    toAccount: { owner: MOCK_PRINCIPAL },
    amountKES: BigInt(12_000),
    careEventRef: "SHA-CLAIM-000003",
    actorPrincipal: MOCK_PRINCIPAL,
    timestamp: BigInt(Date.now() - 7 * 24 * 3600 * 1000),
    outcome: "failed",
  },
];

const settlementAllowances: Array<{
  id: bigint;
  owner: any;
  spender: any;
  amountKES: bigint;
  schedule: "weekly" | "monthly" | "oneTime";
  nextPullAt?: bigint;
  status: "active" | "revoked" | "lapsed";
  createdAt: bigint;
  revokedAt?: bigint;
}> = [
  {
    id: BigInt(1),
    owner: MOCK_PRINCIPAL,
    spender: MOCK_PRINCIPAL,
    amountKES: BigInt(10_000),
    schedule: "monthly",
    nextPullAt: BigInt(Date.now() + 18 * 24 * 3600 * 1000),
    status: "active",
    createdAt: BigInt(Date.now() - 12 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(2),
    owner: MOCK_PRINCIPAL,
    spender: MOCK_PRINCIPAL,
    amountKES: BigInt(2_500),
    schedule: "weekly",
    nextPullAt: BigInt(Date.now() + 3 * 24 * 3600 * 1000),
    status: "active",
    createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(3),
    owner: MOCK_PRINCIPAL,
    spender: MOCK_PRINCIPAL,
    amountKES: BigInt(50_000),
    schedule: "oneTime",
    status: "revoked",
    createdAt: BigInt(Date.now() - 45 * 24 * 3600 * 1000),
    revokedAt: BigInt(Date.now() - 10 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(4),
    owner: MOCK_PRINCIPAL,
    spender: MOCK_PRINCIPAL,
    amountKES: BigInt(8_000),
    schedule: "monthly",
    nextPullAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    status: "lapsed",
    createdAt: BigInt(Date.now() - 95 * 24 * 3600 * 1000),
  },
];

const settlementAssetStatus = {
  assetType: "placeholder" as const,
  ledgerCanisterId: undefined,
  icrc2Enabled: false,
  ready: false,
};

const settlementReadinessChecklist = {
  singleInterface: true,
  icrc2Flows: true,
  icrc2Accounts: true,
  identityOnChain: true,
  poolAuditable: true,
  noWeb2KeyBroker: true,
};

/**
 * SEO content mocks for the Resource Center, Article, and regional directory
 * pages. Bilingual EN/SW content seeded to match the design preview (Kwale
 * hospital directory + Coast ambulance dispatch). Region slugs align with the
 * target regions: Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, and
 * the Coast Region aggregate.
 */
const seoArticles = [
  {
    id: BigInt(1),
    slug: "how-to-use-sha-level-4-5-hospitals-kenya",
    title: {
      en: "How to Use SHA Level 4 & 5 Hospitals in Kenya",
      sw: "Jinsi ya Kutumia Hospitali za SHA Ngazi ya 4 na 5 nchini Kenya",
    },
    summary: {
      en: "A step-by-step guide to accessing Level 4 and Level 5 hospitals under the Social Health Authority (SHA) cover, including referral rules and what to do when a facility is out of network.",
      sw: "Mwongozo hatua kwa hatua wa kufikia hospitali za Ngazi ya 4 na 5 chini ya bima ya SHA, pamoja na sheria za rufaa na cha kufanya kituo kinapotokuwa kwenye mtandao.",
    },
    body: {
      en: "The Social Health Authority (SHA) replaced the NHIF in 2024 and now covers a tiered network of Level 4 (county) and Level 5 (regional referral) hospitals across Kenya. To use your SHA cover, first confirm your membership is active on the SHA portal or via USSD *147#. At the facility, present your SHA card or national ID at the registration desk; the clerk will verify your eligibility against the SHA registry.\n\nLevel 4 hospitals handle most maternity, minor surgery, and chronic disease management. Level 5 hospitals add specialist clinics, intensive care, and advanced diagnostics. Referrals from Level 4 to Level 5 must be issued by the attending clinician and recorded in the SHA system before you travel — walk-in specialist visits at Level 5 without a referral are typically out-of-pocket.\n\nIf a hospital is out of the SHA network, you may still be covered under emergency provisions, but you must notify SHA within 48 hours. Phelp Health can help you verify network status, request gap-funding for unpaid bills, and dispatch an ambulance to the nearest in-network facility.",
      sw: "Mamlaka ya Afya ya Jamii (SHA) ilichukua nafasi ya NHIF mwaka 2024 na sasa inashughulikia mtandao wa hospitali za Ngazi ya 4 (kaunti) na Ngazi ya 5 (rufaa za mkoa) nchini Kenya. Ili kutumia bima yako ya SHA, kwanza thibitisha kuwa uanachama wako ni hai kupitia lango la SHA au USSD *147#. Kituoni, wasilisha kadi ya SHA au kitambulisho cha taifa kwenye dawati la usajili; karani atathibitisha ustahili wako kwenye rejista ya SHA.\n\nHospitali za Ngazi ya 4 zinashughulikia uzazi, upasuaji mdogo, na udhibiti wa magonjwa sugu. Hospitali za Ngazi ya 5 zina kliniki za wataalamu, huduma ya mahututi, na vipimo vya hali ya juu. Rufaa kutoka Ngazi ya 4 hadi 5 lazima zitolewe na daktari na zisajiliwa kwenye mfumo wa SHA kabla ya kusafiri.\n\nIkiwa hospitali iko nje ya mtandao wa SHA, bado unaweza kushughulikiwa chini ya hali ya dharura, lakini lazima umjulishe SHA ndani ya saa 48. Phelp Health inaweza kukusaidia kuthibitisha hali ya mtandao, kuomba ufadhili wa pengo kwa bili zisizolipwa, na kutuma ambulance kwenda kituo karibu chenye mtandao.",
    },
    category: "shaFunding",
    faqItems: [
      {
        question: {
          en: "Do I need a referral to visit a Level 5 hospital under SHA?",
          sw: "Je, nahitaji rufaa kutembelea hospitali ya Ngazi ya 5 chini ya SHA?",
        },
        answer: {
          en: "Yes. Specialist visits at Level 5 hospitals require a referral from a Level 4 clinician, recorded in the SHA system before you travel.",
          sw: "Ndio. Matembezi ya wataalamu katika hospitali za Ngazi ya 5 yanahitaji rufaa kutoka kwa daktari wa Ngazi ya 4, iliyoandikwa kwenye mfumo wa SHA kabla ya kusafiri.",
        },
      },
    ],
    relatedSlugs: [
      "medical-emergency-ambulance-dispatch-kwale-coast",
      "phelp-shield-crowdfunding-unpaid-hospital-bills",
    ],
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: BigInt(2),
    slug: "medical-emergency-ambulance-dispatch-kwale-coast",
    title: {
      en: "Medical Emergency Ambulance Dispatch in Kwale and the Coast Region",
      sw: "Tuma Ambulance ya Dharura ya Matibabu Kwale na Mkoa wa Pwani",
    },
    summary: {
      en: "How to request an ambulance in Kwale, Diani, and across the Coast Region, with average dispatch times and what information the operator needs from you.",
      sw: "Jinsi ya kuomba ambulance Kwale, Diani, na mkoa wa Pwani nzima, pamoja na muda wa kawaida wa kutuma na maelezo ambayo muendeshaji anahitaji kwako.",
    },
    body: {
      en: "In a medical emergency on the Coast — whether in Kwale town, Diani Beach, or the rural interior — every minute matters. Phelp Health operates a broadcast dispatch model that pings all available ambulances within a configurable radius of your location and assigns the closest verified unit.\n\nTo request an ambulance, open the Phelp Health app and tap the red SOS button, or call the dispatch line. The operator will ask for your exact location (a pin drop or landmark), the patient's condition, and a contact number. Average dispatch acknowledgement in the Coast Region is under 90 seconds during the day and under 3 minutes at night.\n\nOnce a unit accepts, you will see the driver's name, attendant's name, registration plate, and live location on the map. The ambulance is routed to the nearest Level 4 or Level 5 hospital, or to a facility of your choice if it is SHA-accredited. Always keep the patient's SHA card or ID ready for the receiving facility.",
      sw: "Katika dharura ya matibabu Pwani — iwe mji wa Kwale, Diani Beach, au sehemu za vijijini — kila dakika ni muhimu. Phelp Health inaendeshwa kwa mfumo wa kutuma ambao huwashukia ambulance zote zinazopatikana ndani ya eneo lililowekwa na kukabidhi kituo kilicho karibu kilichothibitishwa.\n\nIli kuomba ambulance, fungua programu ya Phelp Health na uguse kitufe chekundu cha SOS, au upige simu ya kutuma. Muendeshaji atauliza eneo lako halisi (alama au jina la eneo), hali ya mgonjwa, na nambari ya kuwasiliana. Wastani wa kukubali kutuma Mkoa wa Pwani ni chini ya sekunde 90 mchana na chini ya dakika 3 usiku.\n\nMara kituo kinapokubali, utaona jina la dereva, jina la mhudumu, nambari ya usajili, na eneo la moja kwa moja kwenye ramani. Ambulance inaelekezwa kwenye hospitali ya karibu ya Ngazi ya 4 au 5, au kituo cha chaguo lako kama kimeidhinishwa na SHA.",
    },
    category: "hospitalEmergency",
    faqItems: [
      {
        question: {
          en: "How long does ambulance dispatch take in Kwale?",
          sw: "Ambulance huchukua muda gani kutumwa Kwale?",
        },
        answer: {
          en: "Average dispatch acknowledgement in the Coast Region is under 90 seconds during the day and under 3 minutes at night, with the closest verified unit assigned.",
          sw: "Wastani wa kukubali kutuma Mkoa wa Pwani ni chini ya sekunde 90 mchana na chini ya dakika 3 usiku, na kituo kilicho karibu kilichothibitishwa kinakabidhiwa.",
        },
      },
    ],
    relatedSlugs: [
      "how-to-use-sha-level-4-5-hospitals-kenya",
      "phelp-shield-crowdfunding-unpaid-hospital-bills",
    ],
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: BigInt(3),
    slug: "phelp-shield-crowdfunding-unpaid-hospital-bills",
    title: {
      en: "Phelp Shield: Crowdfunding Unpaid Hospital Bills in Kenya",
      sw: "Phelp Shield: Ufadhili wa Pamoja wa Bili za Hospitali Zisizolipwa Kenya",
    },
    summary: {
      en: "When SHA cover falls short, Phelp Shield lets families crowdfund the gap-funding needed to settle unpaid hospital bills and discharge patients faster.",
      sw: "Wakati bima ya SHA inashindwa, Phelp Shield inawawezesha familia kuchangisha pengo la kufadhili bili za hospitali zisizolipwa na kuwachagua wagonjwa haraka.",
    },
    body: {
      en: "Even with SHA cover, many Kenyan families face a gap between what the insurer pays and what the hospital demands before discharge. This gap — for co-pays, non-formulary drugs, ICU top-ups, and out-of-network emergencies — can keep a recovering patient in a ward for weeks. Phelp Shield turns that gap into a transparent, shareable crowdfunding campaign.\n\nTo start a campaign, a family member submits the unpaid bill (with the hospital's itemised statement) and a short story. Phelp Health verifies the bill with the facility, publishes the campaign, and provides a shareable link for WhatsApp, X, and email. Donations are settled directly against the hospital account, not to the family, which keeps the funds auditable.\n\nCampaigns are most successful when they include a clear target amount, the patient's first name, the facility name, and a recent photo. Phelp Shield campaigns have helped families in Nairobi, Mombasa, and Kwale close gaps ranging from KES 8,000 to over KES 600,000.",
      sw: "Hata na bima ya SHA, familia nyingi za Kenya zinakabiliwa na pengo kati ya kilicholipwa na mtoa bima na kilichohitajika na hospitali kabla ya kuwachagua. Pengo hili — kwa malipo ya pamoja, dawa zisizo kwenye orodha, ziada za ICU, na dharura nje ya mtandao — linaweza kumweka mgonjwa anayepata katika wodi kwa wiki. Phelp Shield inabadilisha pengo hili kuwa kampeni ya wazi ya ufadhili wa pamoja.\n\nIli kuanza kampeni, mwanafamilia anawasilisha bili isiyolipwa (pamoja na taarifa iliyogawanywa ya hospitali) na hadithi fupi. Phelp Health inathibitisha bili na kituo, inachapisha kampeni, na inatoa kiungo cha kushiriki kwa WhatsApp, X, na barua pepe. Michango inalipwa moja kwa moja kwenye akaunti ya hospitali, sio kwa familia, jambo linalofanya fedha kuwa za kuhesabika.\n\nKampeni zinafanikiwa zaidi zinapojumuisha kiasi cha wazi cha lengo, jina la kwanza la mgonjwa, jina la kituo, na picha ya hivi karibuni. Kampeni za Phelp Shield zimesaidia familia Nairobi, Mombasa, na Kwale kufunga pengo kati ya KES 8,000 na zaidi ya KES 600,000.",
    },
    category: "shaFunding",
    faqItems: [
      {
        question: {
          en: "Where do Phelp Shield donations go — to the family or the hospital?",
          sw: "Michango ya Phelp Shield inaenda wapi — kwa familia au hospitali?",
        },
        answer: {
          en: "Donations are settled directly against the hospital account, not to the family, which keeps the funds auditable and reduces misuse risk.",
          sw: "Michango inalipwa moja kwa moja kwenye akaunti ya hospitali, sio kwa familia, jambo linalofanya fedha kuwa za kuhesabika na kupunguza hatari ya matumizi mabaya.",
        },
      },
    ],
    relatedSlugs: [
      "how-to-use-sha-level-4-5-hospitals-kenya",
      "medical-emergency-ambulance-dispatch-kwale-coast",
    ],
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const seoFaqs = [
  {
    question: {
      en: "How do I activate my SHA membership before visiting a hospital?",
      sw: "Je, niwashaje hai uanachama wangu wa SHA kabla ya kutembelea hospitali?",
    },
    answer: {
      en: "Dial USSD *147# or check the SHA portal. Active membership is verified at the facility's registration desk using your SHA card or national ID.",
      sw: "Piga USSD *147# au angalia lango la SHA. Uanachama hai huthibitishwa kwenye dawati la usajili la kituo kwa kutumia kadi yako ya SHA au kitambulisho cha taifa.",
    },
    category: "shaFunding",
  },
  {
    question: {
      en: "What information does the ambulance operator need from me?",
      sw: "Muendeshaji wa ambulance anahitaji maelezo gani kutoka kwangu?",
    },
    answer: {
      en: "Your exact location (pin drop or landmark), the patient's condition, and a contact number. The closest verified unit is then assigned and shown on the map.",
      sw: "Eneo lako halisi (alama au jina la eneo), hali ya mgonjwa, na nambari ya kuwasiliana. Kisha kituo kilicho karibu kilichothibitishwa kinakabidhiwa na kuonyeshwa kwenye ramani.",
    },
    category: "hospitalEmergency",
  },
  {
    question: {
      en: "Can I get a telemedicine consultation before deciding to visit a hospital?",
      sw: "Je, ninaweza kupata ushauri wa telemedisini kabla ya kuamua kutembelea hospitali?",
    },
    answer: {
      en: "Yes. Phelp Health's triage chat connects you to a preliminary AI assessment, after which a clinician can recommend home care, a pharmacy visit, or a hospital referral.",
      sw: "Ndio. Mazungumzo ya triage ya Phelp Health yanakuunganisha na tathmini ya awali ya AI, baada ya hapo daktari anaweza kupendekeza huduma za nyumbani, kutembelea duka la dawa, au rufaa ya hospitali.",
    },
    category: "telemedicineTriage",
  },
  {
    question: {
      en: "Which pharmacies can I find through Phelp Health?",
      sw: "Ni maduka gani ya dawa ninayoweza kupata kupitia Phelp Health?",
    },
    answer: {
      en: "Phelp Health lists verified pharmacies across Nairobi, Mombasa, Kwale, and the Coast Region, with locations and opening hours so you can find the nearest open outlet.",
      sw: "Phelp Health inaorodhesha maduka ya dawa yaliyothibitishwa Nairobi, Mombasa, Kwale, na Mkoa wa Pwani, pamoja na maeneo na masaa ya kufungua ili upate duka karibu lililofunguliwa.",
    },
    category: "pharmacyDiagnostics",
  },
  {
    question: {
      en: "What happens if my hospital is out of the SHA network?",
      sw: "Nini kitatokea ikiwa hospitali yako iko nje ya mtandao wa SHA?",
    },
    answer: {
      en: "You may still be covered under emergency provisions, but you must notify SHA within 48 hours. Phelp Shield can also crowdfund any resulting gap on the bill.",
      sw: "Bado unaweza kushughulikiwa chini ya hali ya dharura, lakini lazima umjulishe SHA ndani ya saa 48. Phelp Shield pia inaweza kuchangisha pengo lolote linalotokea kwenye bili.",
    },
    category: "shaFunding",
  },
  {
    question: {
      en: "How fast can an ambulance reach Diani Beach?",
      sw: "Ambulance inaweza kufika Diani Beach kwa kasi gani?",
    },
    answer: {
      en: "Dispatch acknowledgement in the Coast Region averages under 90 seconds by day. Travel time to Diani depends on traffic, but the closest available unit is always assigned.",
      sw: "Kukubali kutuma Mkoa wa Pwani ni chini ya sekunde 90 mchana. Muda wa kusafiri hadi Diani unategemea trafiki, lakini kituo kilichopo karibu kila wakati kinakabidhiwa.",
    },
    category: "hospitalEmergency",
  },
];

const seoRegions = [
  {
    slug: "nairobi",
    displayName: { en: "Nairobi", sw: "Nairobi" },
    description: {
      en: "Health services, hospitals, pharmacies, and ambulance dispatch across Nairobi County and the greater metropolitan area.",
      sw: "Huduma za afya, hospitali, maduka ya dawa, na kutuma ambulance katika Kaunti ya Nairobi na eneo kubwa la mji.",
    },
    geoPoint: { latE7: -12864000, lngE7: 368172000 },
  },
  {
    slug: "mombasa",
    displayName: { en: "Mombasa", sw: "Mombasa" },
    description: {
      en: "Coastal health access in Mombasa County, including Coast General Hospital and the surrounding ambulance network.",
      sw: "Ufikiaji wa afya Pwani katika Kaunti ya Mombasa, pamoja na Coast General Hospital na mtandao wa ambulance wa jirani.",
    },
    geoPoint: { latE7: -40435000, lngE7: 396682000 },
  },
  {
    slug: "kwale",
    displayName: { en: "Kwale", sw: "Kwale" },
    description: {
      en: "Hospitals, pharmacies, and emergency ambulance dispatch across Kwale County, from Kwale town to the inland interior.",
      sw: "Hospitali, maduka ya dawa, na kutuma ambulance ya dharura katika Kaunti ya Kwale, kutoka mji wa Kwale hadi sehemu za ndani.",
    },
    geoPoint: { latE7: -41755000, lngE7: 394539000 },
  },
  {
    slug: "diani",
    displayName: { en: "Diani", sw: "Diani" },
    description: {
      en: "Beach-side health access in Diani, with nearby hospitals and rapid ambulance dispatch along the South Coast.",
      sw: "Ufikiaji wa afya pwani Diani, pamoja na hospitali za karibu na kutuma ambulance haraka Pwani ya Kusini.",
    },
    geoPoint: { latE7: -42767000, lngE7: 395767000 },
  },
  {
    slug: "kilifi",
    displayName: { en: "Kilifi", sw: "Kilifi" },
    description: {
      en: "Health facilities and ambulance coverage across Kilifi County, serving the northern Coast corridor.",
      sw: "Vituo vya afya na huduma ya ambulance katika Kaunti ya Kilifi, ikihudumia njia ya kaskazini ya Pwani.",
    },
    geoPoint: { latE7: -36333000, lngE7: 398500000 },
  },
  {
    slug: "kisumu",
    displayName: { en: "Kisumu", sw: "Kisumu" },
    description: {
      en: "Lake-region health access in Kisumu County, including hospitals, pharmacies, and ambulance dispatch.",
      sw: "Ufikiaji wa afya wa mkoa wa ziwa katika Kaunti ya Kisumu, pamoja na hospitali, maduka ya dawa, na kutuma ambulance.",
    },
    geoPoint: { latE7: -917000, lngE7: 347683000 },
  },
  {
    slug: "nakuru",
    displayName: { en: "Nakuru", sw: "Nakuru" },
    description: {
      en: "Rift Valley health services in Nakuru County, anchored by Nakuru Level 5 Hospital and the surrounding network.",
      sw: "Huduma za afya za Bonde la Ufa katika Kaunti ya Nakuru, zikiegemea Nakuru Level 5 Hospital na mtandao wa jirani.",
    },
    geoPoint: { latE7: -3031000, lngE7: 360800000 },
  },
  {
    slug: "coast-region",
    displayName: { en: "Coast Region", sw: "Mkoa wa Pwani" },
    description: {
      en: "Aggregated health access across the Coast Region — Mombasa, Kwale, Diani, Kilifi — with shared ambulance dispatch and hospital directories.",
      sw: "Ufikiaji wa pamoja wa afya katika Mkoa wa Pwani — Mombasa, Kwale, Diani, Kilifi — pamoja na kutuma ambulance na orodha za hospitali zinazoshirikiwa.",
    },
    geoPoint: { latE7: -35000000, lngE7: 395000000 },
  },
];

const seoHospitalsByRegion: Record<string, any[]> = {
  kwale: [
    {
      id: BigInt(101),
      name: "Kwale County Hospital",
      region: "Kwale",
      registrationNumber: "HOSP-101",
      gps: { latE7: BigInt(-41755000), lngE7: BigInt(394539000) },
      branches: [{ id: BigInt(1011), name: "Main Campus" }],
      verificationStatus: "verified" as any,
      createdAt: NOW,
    },
    {
      id: BigInt(102),
      name: "Diani Beach Hospital",
      region: "Kwale",
      registrationNumber: "HOSP-102",
      gps: { latE7: BigInt(-42767000), lngE7: BigInt(395767000) },
      branches: [{ id: BigInt(1021), name: "Galu Beach Branch" }],
      verificationStatus: "verified" as any,
      createdAt: NOW,
    },
  ],
  nairobi: [
    {
      id: BigInt(103),
      name: "Nairobi Hospital",
      region: "Nairobi",
      registrationNumber: "HOSP-103",
      gps: { latE7: BigInt(-12864000), lngE7: BigInt(368172000) },
      branches: [{ id: BigInt(1031), name: "Main Campus" }],
      verificationStatus: "verified" as any,
      createdAt: NOW,
    },
    {
      id: BigInt(104),
      name: "Kenyatta National Hospital",
      region: "Nairobi",
      registrationNumber: "HOSP-104",
      gps: { latE7: BigInt(-12500000), lngE7: BigInt(36800000) },
      branches: [
        { id: BigInt(1041), name: "Main Campus" },
        { id: BigInt(1042), name: "Westlands Clinic" },
      ],
      verificationStatus: "verified" as any,
      createdAt: NOW,
    },
  ],
};

const sampleAmbulances = [
  {
    id: BigInt(201),
    unitId: "AMB-CST-001",
    driverName: "Hassan Said",
    attendantName: "Amina Mwakio",
    registrationPlate: "KDA 901C",
    homeRegion: "Coast Region",
    homeLocation: { latE7: BigInt(-40435000), lngE7: BigInt(396682000) },
    currentLocation: { latE7: BigInt(-40435000), lngE7: BigInt(396682000) },
    status: "available" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(202),
    unitId: "AMB-CST-002",
    driverName: "Juma Mgogo",
    attendantName: "Fatuma Chengo",
    registrationPlate: "KDB 902D",
    homeRegion: "Coast Region",
    homeLocation: { latE7: BigInt(-41755000), lngE7: BigInt(394539000) },
    currentLocation: { latE7: BigInt(-41755000), lngE7: BigInt(394539000) },
    status: "available" as any,
    createdAt: NOW,
  },
  {
    id: BigInt(203),
    unitId: "AMB-CST-003",
    driverName: "Baraka Hamisi",
    attendantName: "Zawadi Baya",
    registrationPlate: "KDC 903E",
    homeRegion: "Coast Region",
    homeLocation: { latE7: BigInt(-42767000), lngE7: BigInt(395767000) },
    currentLocation: { latE7: BigInt(-42767000), lngE7: BigInt(395767000) },
    status: "available" as any,
    createdAt: NOW,
  },
];

// ---- Marketing Hub in-memory stores (mock) ----
let mockMarketingPosts: any[] = [];
let mockCalendarEntries: any[] = [];
let mockArticles: any[] = [];
let mockDarajaTransactions: any[] = [];
let mockDarajaCreds: any = null;
let mockBufferCreds: any = null;

// ---- M-Pesa Daraja 2.0 in-memory stores (mock) ----
// Seeded with realistic content so the admin config page, member
// subscription page, and profile receipts/timeline render with active
// state during visual QA. The hooks in use-mpesa-daraja.ts degrade
// gracefully (return null/[]) when these methods are absent, but seeding
// them lets the acceptance criteria (active Ratiba card, PAID stamps,
// crimson timeline nodes) be visually verified.
const MOCK_PRINCIPAL_DARAJA = {
  toText: () => "mock-principal-daraja-member",
} as any;

let mockStandingOrders: Array<{
  id: bigint;
  owner: any;
  phone: string;
  amountKES: number;
  planName: string;
  status: "active" | "paused" | "cancelled" | "expired" | "failed";
  createdAt: bigint;
  nextChargeAt?: bigint;
  pausedAt?: bigint;
  cancelledAt?: bigint;
}> = [
  // The signed-in sample member (Amani Otieno, +254712345678) has an ACTIVE
  // weekly Ratiba subscription so the member subscription card and profile
  // badge render the "active" state, not "Coming Soon".
  {
    id: BigInt(4001),
    owner: MOCK_PRINCIPAL_DARAJA,
    phone: "+254712345678",
    amountKES: 182,
    planName: "Phelp Health Weekly",
    status: "active",
    createdAt: BigInt(Date.now() - 14 * 24 * 3600 * 1000),
    nextChargeAt: BigInt(Date.now() + 3 * 24 * 3600 * 1000),
  },
  // A second member's paused order so the admin standing-orders table
  // renders multiple rows with distinct status badges.
  {
    id: BigInt(4002),
    owner: { toText: () => "mock-principal-member-2" } as any,
    phone: "+254722111222",
    amountKES: 182,
    planName: "Phelp Health Weekly",
    status: "paused",
    createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
    pausedAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
  },
  // A cancelled order so the admin table shows the cancelled status pill.
  {
    id: BigInt(4003),
    owner: { toText: () => "mock-principal-member-3" } as any,
    phone: "+254733444555",
    amountKES: 182,
    planName: "Phelp Health Weekly",
    status: "cancelled",
    createdAt: BigInt(Date.now() - 45 * 24 * 3600 * 1000),
    cancelledAt: BigInt(Date.now() - 10 * 24 * 3600 * 1000),
  },
];

let mockReceipts: Array<{
  id: bigint;
  owner: any;
  source: "stkPush" | "ratiba" | "evacuation" | "pharmacy" | "subscription";
  title: string;
  body: string;
  amountKES: number;
  reference: string;
  read: boolean;
  createdAt: bigint;
}> = [
  // Newest first. The first receipt is unread so the unread badge + bell
  // indicator render on the profile receipts card.
  {
    id: BigInt(5101),
    owner: MOCK_PRINCIPAL_DARAJA,
    source: "ratiba",
    title: "Weekly Ratiba — KES 182",
    body: "Your weekly Phelp Health subscription was renewed via M-Pesa Ratiba.",
    amountKES: 182,
    reference: "RAT2026-005101",
    read: false,
    createdAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(5100),
    owner: MOCK_PRINCIPAL_DARAJA,
    source: "ratiba",
    title: "Weekly Ratiba — KES 182",
    body: "Your weekly Phelp Health subscription was renewed via M-Pesa Ratiba.",
    amountKES: 182,
    reference: "RAT2026-005100",
    read: true,
    createdAt: BigInt(Date.now() - 9 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(5099),
    owner: MOCK_PRINCIPAL_DARAJA,
    source: "stkPush",
    title: "STK Push — KES 182",
    body: "One-time M-Pesa STK Push payment for weekly access (Ratiba fallback).",
    amountKES: 182,
    reference: "STK2026-005099",
    read: true,
    createdAt: BigInt(Date.now() - 16 * 24 * 3600 * 1000),
  },
];

let mockPaymentHistory: Array<{
  id: bigint;
  phone: string;
  amountKES: number;
  checkoutRequestId: string;
  resultCode: string;
  resultDesc: string;
  timestamp: bigint;
}> = [
  // Newest first. Mix of success (resultCode "0") and one failed entry so
  // the timeline renders both crimson success nodes and a muted failed node.
  {
    id: BigInt(6101),
    phone: "+254712345678",
    amountKES: 182,
    checkoutRequestId: "ws_CO_02082026123456789",
    resultCode: "0",
    resultDesc: "The service request is processed successfully.",
    timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(6100),
    phone: "+254712345678",
    amountKES: 182,
    checkoutRequestId: "ws_CO_26072026123456123",
    resultCode: "0",
    resultDesc: "The service request is processed successfully.",
    timestamp: BigInt(Date.now() - 9 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(6099),
    phone: "+254712345678",
    amountKES: 182,
    checkoutRequestId: "ws_CO_19072026123455987",
    resultCode: "1032",
    resultDesc: "Request cancelled by user.",
    timestamp: BigInt(Date.now() - 16 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(6098),
    phone: "+254712345678",
    amountKES: 182,
    checkoutRequestId: "ws_CO_12072026123455456",
    resultCode: "0",
    resultDesc: "The service request is processed successfully.",
    timestamp: BigInt(Date.now() - 23 * 24 * 3600 * 1000),
  },
];

export const mockBackend: backendInterface = {
  // ---- Triage ----
  // Single-turn flow: the patient submits one symptom description and the AI
  // produces a preliminary diagnosis directly. No follow-up questions are
  // asked. submitTriageStep records the patient's description as the single
  // TriageStep { stepId, answer }; generateDiagnosis returns the diagnosis
  // from that one description.
  startTriageSession: async () =>
    ok({
      id: SESSION_ID,
      patientId: PATIENT_ID,
      language: "english" as any,
      startedAt: NOW,
      escalated: false,
      steps: [],
      disclaimerAcknowledged: false,
    }),
  submitTriageStep: async (input: any) => {
    // Record the patient's single symptom description as the only triage
    // step. The backend TriageStep shape is { stepId, answer } (no question
    // field) — the patient's free-text description is the answer.
    const answer: string =
      typeof input?.answer === "string" ? input.answer : "";
    return ok({
      id: SESSION_ID,
      patientId: PATIENT_ID,
      language: "english" as any,
      startedAt: NOW,
      escalated: false,
      steps: [{ stepId: BigInt(1), answer }],
      disclaimerAcknowledged: true,
    });
  },
  acknowledgeTriageDisclaimer: async () =>
    ok({
      id: SESSION_ID,
      patientId: PATIENT_ID,
      language: "english" as any,
      startedAt: NOW,
      escalated: false,
      steps: [],
      disclaimerAcknowledged: true,
    }),
  completeTriageSession: async () =>
    ok({
      id: SESSION_ID,
      patientId: PATIENT_ID,
      language: "english" as any,
      startedAt: NOW,
      completedAt: NOW,
      escalated: false,
      steps: [],
      disclaimerAcknowledged: true,
      severity: "moderate" as any,
    }),
  getTriageDisclaimer: async () => ({
    text:
      "This AI triage assistant provides preliminary guidance only and is not a substitute for professional medical advice. In an emergency, call 999 or dispatch an ambulance immediately.",
    language: "english" as any,
  }),
  // Single-turn flow: the patient's one submitted description is the only
  // triage step. The mock mirrors the real backend's persisted conversation
  // so the doctor/case-handler review pages (TelemedicinePage,
  // ProviderTelemedicinePage, CaseHandlerDashboardPage) render the patient's
  // description from getTriageConversation rather than an empty transcript.
  getTriageConversation: async () =>
    ok({
      sessionId: SESSION_ID,
      patientId: PATIENT_ID,
      language: "english" as any,
      startedAt: NOW,
      steps: [
        {
          stepId: BigInt(1),
          answer:
            "I have had a fever, sore throat, and body aches for the past two days. It started suddenly and I feel very tired.",
        },
      ],
    }),
  getTriageSession: async () => null,
  listTriageSessionsForPatient: async () => [],
  escalateToDoctor: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      triageSessionId: SESSION_ID,
      timestamp: NOW,
      reason: "Severe symptoms reported",
      resolved: false,
    }),

  // ---- Diagnosis ----
  // Single-turn flow: the diagnosis conversation carries the patient's one
  // submitted description as the only triage step (mirroring the real
  // backend's persisted conversation). The AI diagnosis itself is returned
  // in the `diagnosis` field below, NOT synthesized from steps.
  generateDiagnosis: async (input?: {
    sessionId?: string;
    language?: string;
    steps?: Array<{ stepId?: bigint; answer?: string }>;
    phonePrefix?: string;
  }) => {
    // ---- Shared conversation + diagnosis field shape (preserved) ----
    // The conversation builder mirrors the real backend's persisted
    // conversation: it carries the patient's submitted triage steps. The
    // diagnosis fields (severity, conditions, redFlags, disclaimer) are
    // preserved verbatim — only recommendation + aiError are swapped based
    // on the real OpenAI call outcome.
    const buildConversation = () => ({
      sessionId: SESSION_ID,
      patientId: PATIENT_ID,
      language: (input?.language ?? "english") as any,
      startedAt: NOW,
      steps:
        (input?.steps ?? []).map((s, i) => ({
          stepId: s.stepId ?? BigInt(i + 1),
          answer: s.answer ?? "",
        })),
    });

    const baseDiagnosis = {
      patientId: PATIENT_ID,
      sessionId: SESSION_ID,
      generatedAt: NOW,
      severity: "moderate" as any,
      conditions: [
        {
          conditionLabel: "Viral upper respiratory infection",
          rationale:
            "Symptoms of fever, sore throat, and fatigue align with a self-limiting viral illness.",
          confidenceRank: BigInt(1),
        },
        {
          conditionLabel: "Acute sinusitis",
          rationale:
            "Facial pressure and nasal congestion suggest inflammation of the paranasal sinuses.",
          confidenceRank: BigInt(2),
        },
        {
          conditionLabel: "Streptococcal pharyngitis",
          rationale:
            "Severe sore throat with fever may indicate a bacterial throat infection requiring a swab.",
          confidenceRank: BigInt(3),
        },
      ],
      redFlags: [
        {
          symptom: "Difficulty breathing",
          matchedKeywords: ["breath", "wheeze"],
          standard: "WHO emergency triage — respiratory distress",
        },
        {
          symptom: "Chest pain",
          matchedKeywords: ["chest", "pain"],
          standard: "WHO emergency triage — cardiac red flag",
        },
      ],
      disclaimer:
        "This is a preliminary AI-generated assessment for informational purposes only and is not a medical diagnosis. Always consult a qualified healthcare provider.",
    };

    // ---- Mirror the real backend's generateDiagnosis behavior ----
    // The real backend (lib/triage.mo) reads the admin key from canister
    // stable storage and runs triage SERVER-SIDE via OutCall.httpPostRequest.
    // It NEVER calls api.openai.com from the browser and NEVER prompts
    // non-admin users for a client-side key. This mock mirrors that contract:
    //   - If no key is configured in the in-memory store, surface the same
    //     #aiConfigError the real backend returns when apiKey is empty.
    //   - If a key IS configured in the in-memory store, return a clearly
    //     labeled MOCK diagnosis placeholder (NOT a real OpenAI call) so the
    //     admin can verify the triage flow works end-to-end. The placeholder
    //     preserves the four clinical guardrails: Dr. Love name, Kenya/SHA/
    //     NHIF/WHO context, empathetic Markdown tone, red-flag escalation to
    //     Level 4/5 hospitals, and ICD-11 mapping.
    // Non-admin users (members, guests) calling this through the mock never
    // see a key prompt — the mock reads only from the in-memory aiConfig
    // store, exactly as the real backend reads from stable storage.
    const apiKey = mockAiConfigStore.apiKey ?? "";

    // (c) No key configured: return the diagnosis with an EMPTY aiError.
    // The frontend TriagePage already gates on isAiConfigured and renders
    // the correct role-discriminated maintenance notice (non-admin) /
    // configure-key prompt (admin/staff) via its own role check. Injecting a
    // mock-specific aiError here could leak past that gate, so the mock stays
    // silent and lets the frontend's role-based gate (TriagePage.tsx lines
    // 838-851 and 1348-1383) control what the user sees.
    if (!apiKey || !mockAiConfigStore.status.isSet) {
      return ok({
        conversation: buildConversation(),
        diagnosis: {
          ...baseDiagnosis,
          recommendation: "",
          aiError: "",
        },
      });
    }

    // (d) Key IS configured in the in-memory store: return a clearly-labeled
    // MOCK diagnosis placeholder. This is NOT a real OpenAI call — the mock
    // never contacts api.openai.com from the browser. The placeholder lets
    // the admin verify the full triage flow (conversation → diagnosis →
    // recommendation rendering) works end-to-end without a live canister.
    // The content preserves the four clinical guardrails the real backend's
    // system prompt enforces: Dr. Love name, Kenya/SHA/NHIF/WHO context,
    // empathetic Markdown tone, red-flag escalation to Level 4/5 hospitals,
    // and ICD-11 mapping for each suspected condition.
    const mockRecommendation = [
      "I hear you, and I'm glad you reached out — let's work through what you're experiencing together.",
      "",
      "## Assessment",
      "Based on the symptoms you've described, this appears to be a **moderate-acuity** presentation that warrants prompt but non-emergency evaluation. **Dr. Love** has reviewed your triage answers and prepared a preliminary assessment below.",
      "",
      "## Likely causes",
      "- **Viral upper respiratory infection** (ICD-11 CA08) — fever, sore throat, and fatigue align with a self-limiting viral illness.",
      "- **Acute sinusitis** (ICD-11 CA01.1) — facial pressure and nasal congestion suggest inflammation of the paranasal sinuses.",
      "- **Streptococcal pharyngitis** (ICD-11 1A00) — severe sore throat with fever may indicate a bacterial throat infection requiring a swab.",
      "",
      "## What to do now",
      "- Rest and stay hydrated; most viral respiratory illnesses resolve within 7–10 days.",
      "- Use paracetamol for fever and discomfort, following the recommended dosage.",
      "- **Visit a SHA/NHIF-accredited clinic** if symptoms worsen or do not improve after 3 days — SHA (Social Health Authority) covers outpatient review at accredited facilities, with legacy NHIF still relevant for some members.",
      "- Request a throat swab if your sore throat is severe or accompanied by white patches.",
      "",
      "## Red flags",
      "- **Difficulty breathing** or wheezing — WHO emergency triage: respiratory distress.",
      "- **Chest pain** or palpitations — WHO emergency triage: cardiac red flag.",
      "- If any of these apply, go IMMEDIATELY to a **Level 4 or Level 5 hospital** (e.g. Kenyatta National Hospital, Moi Teaching & Referral, or your nearest county referral hospital) or call the local emergency number / 999.",
      "",
      "---",
      "_This is a **mock** Dr. Love assessment generated by the frontend mock backend for flow verification only. It is NOT a real AI triage result and is NOT a medical diagnosis. To enable real server-side Dr. Love triage, link the backend canister ID — the admin's OpenAI key is then stored exclusively in canister stable storage and triage runs server-side, with no browser-side OpenAI call and no key prompt for non-admin users._",
    ].join("\n");

    return ok({
      conversation: buildConversation(),
      diagnosis: {
        ...baseDiagnosis,
        recommendation: mockRecommendation,
        aiError: undefined,
      },
    });
  },
  getDiagnosis: async () => null,
  // Ranked doctor allocation. Mirrors the new backend endpoint shape:
  // allocateDoctor(input) -> Array<RankedCandidate>. Ranking considers
  // specialization match against the triage conditions, online availability,
  // and current call load — never revenue. Returns 2-3 candidates so the
  // patient can confirm a choice before a telemedicine call is started.
  allocateDoctor: async (input: any) => {
    const conditions: string[] = (input?.triageConditions ?? []).map((c: any) =>
      String(c).toLowerCase(),
    );
    const preferred = (input?.preferredSpecialization ?? "").toLowerCase();

    // Map common triage condition keywords to specializations. This is a
    // pure ranking heuristic — it never gates access and never considers
    // doctor revenue or hospital payments.
    const conditionToSpecialization: Array<[string[], string]> = [
      [["chest", "heart", "cardiac", "palpitation"], "cardiology"],
      [["child", "infant", "baby", "pediatric"], "pediatrics"],
      [["fever", "cough", "flu", "throat", "respiratory", "infection"], "general practice"],
      [["abdominal", "stomach", "digestive", "ulcer"], "internal medicine"],
      [["diabetes", "hypertension", "chronic"], "internal medicine"],
    ];
    const wantedSpecializations = new Set<string>();
    if (preferred) wantedSpecializations.add(preferred);
    for (const condition of conditions) {
      for (const [keywords, spec] of conditionToSpecialization) {
        if (keywords.some((k) => condition.includes(k))) {
          wantedSpecializations.add(spec);
        }
      }
    }

    const scoreDoctor = (doctor: (typeof sampleDoctors)[number]) => {
      const spec = doctor.specialization.toLowerCase();
      const specializationMatch = wantedSpecializations.has(spec);
      const availability = doctor.availability;
      const isOnline = availability?.isOnline ?? false;
      const callCount = Number(availability?.currentCallCount ?? BigInt(0));
      // Specialization match is the dominant signal. Among matches, prefer
      // online doctors with fewer active calls. Offline doctors are kept
      // but ranked last so the list still demonstrates ranking variety.
      let score = 0;
      if (specializationMatch) score += 1000;
      if (isOnline) score += 100;
      score -= callCount * 10;
      return { score, specializationMatch, isOnline, callCount };
    };

    const ranked = sampleDoctors
      .map((doctor) => {
        const { score, specializationMatch, isOnline, callCount } =
          scoreDoctor(doctor);
        const hospital = sampleHospitals.find(
          (h) => h.id === doctor.hospitalId,
        );
        const rationaleParts: string[] = [];
        if (specializationMatch) {
          rationaleParts.push(
            `Specialization (${doctor.specialization}) matches your reported symptoms.`,
          );
        } else {
          rationaleParts.push(
            `General availability — no exact specialization match, but ${doctor.specialization} can assess your case.`,
          );
        }
        if (isOnline) {
          rationaleParts.push(
            callCount > 0
              ? `Online, currently on ${callCount} other call${callCount > 1 ? "s" : ""}.`
              : "Online and accepting new calls now.",
          );
        } else {
          rationaleParts.push("Currently offline.");
        }
        if (hospital) {
          rationaleParts.push(
            doctor.branchName
              ? `Based at ${hospital.name}, ${doctor.branchName} branch.`
              : `Based at ${hospital.name}.`,
          );
        }
        return {
          doctor,
          score,
          matchRationale: rationaleParts.join(" "),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((entry, index) => ({
        doctor: entry.doctor,
        rank: BigInt(index + 1),
        matchRationale: entry.matchRationale,
      }));

    return ranked;
  },
  getDoctorPanel: async () =>
    sampleDoctors.map((d, i) => ({
      doctor: d,
      casesHandled: BigInt([12, 47, 8, 3][i] ?? 5),
    })),
  setDoctorAvailability: async (_id: any, isOnline: any, currentCallCount: any) =>
    ok({ ...sampleDoctors[0], availability: { doctorId: BigInt(1), isOnline, currentCallCount } }),
  getDoctorAvailability: async () => ({
    doctorId: BigInt(1),
    isOnline: true,
    currentCallCount: BigInt(0),
  }),

  // ---- Telemedicine ----
  startTelemedicineCall: async () => ok(sampleCall),
  endTelemedicineCall: async () => ok({ ...sampleCall, endedAt: NOW }),
  updateCallVitals: async () => ok({ ...sampleCall, vitals: sampleVitals }),
  getCall: async () => sampleCall,

  // ---- Patient / profile ----
  // Resolve the signed-in caller's own patient profile via
  // resolveCallerPatientProfile() (currentCallerPhone() → credential →
  // patientId → mockPatientProfiles). Falls back to samplePatient ONLY when
  // no phone session is active (pure II path with no prior phone sign-in in
  // this mock session) — the only profile a fresh II caller could own in
  // this single-session dev fixture. Identity-sensitive paths must NOT fall
  // back to samplePatient for a credential that does not own it.
  getMyPatientProfile: async () =>
    resolveCallerPatientProfile() ?? samplePatient,
  getPatient: async () => samplePatient,
  listPatients: async () => [samplePatient],
  patientSignup: async () => ok(samplePatient),
  registerMember: async (input: any) => {
    // Accept the optional password from the new MemberRegistrationInput
    // shape { name, phone, nationalId, password: ?Text }. When a password
    // is supplied, store a credential row; when omitted, default the
    // password to the national ID (per the product spec). The credential
    // is keyed by phone so signInWithPassword can match it on subsequent
    // sign-ins.
    //
    // Returns a RegistrationResult variant — #ok with the new patient id on
    // success, or #err with a RegistrationError variant on failure:
    //   #fieldError          — a required field is missing/invalid
    //   #duplicatePhone       — the phone is already registered
    //   #duplicateNationalId — the national ID is already registered
    //   #weakPassword        — the password is empty or too weak
    // The frontend maps each variant to an inline English string per the
    // product spec.
    const phone = normalizePhone(input?.phone ?? "");
    const nationalId = String(input?.nationalId ?? "").trim();
    const name = String(input?.name ?? "").trim();
    const suppliedPassword =
      input?.password !== undefined && input?.password !== null
        ? String(input.password)
        : "";
    // Field-level validation — surface which field is invalid so the
    // frontend can render the message next to the offending input.
    if (!name) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: { field: "name", message: "Please enter your full name" },
        },
      };
    }
    if (!phone) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: {
            field: "phone",
            message: "Please enter your phone number",
          },
        },
      };
    }
    if (!nationalId) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: {
            field: "nationalId",
            message: "Please enter your national ID",
          },
        },
      };
    }
    // Duplicate checks against the in-memory credential store.
    if (mockMemberCredentials.some((c) => c.phone === phone)) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "duplicatePhone" as const, message: "phone already registered" },
      };
    }
    if (mockMemberCredentials.some((c) => c.nationalId === nationalId)) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "duplicateNationalId" as const,
          message: "national ID already registered",
        },
      };
    }
    // Effective password — mirror the real backend's
    // AuthCredentialsLib.effectivePassword(input): when a custom password is
    // supplied use it, otherwise fall back to the national ID. Then validate
    // the effective password with the same rules as the real backend's
    // validatePassword (non-empty and at least MIN_PASSWORD_LENGTH=6 chars).
    // An 8-digit national ID therefore passes; an explicitly empty password
    // paired with an empty national ID is rejected as weak. The duplicate
    // nationalId guard above already ensures the fallback nationalId is
    // non-empty here, so the empty-effective-password branch only fires when
    // both suppliedPassword and nationalId are empty — which the nationalId
    // fieldError guard above already blocks. Kept for parity with the real
    // backend's defensive ordering.
    const effectivePassword =
      suppliedPassword !== "" ? suppliedPassword : nationalId;
    const MIN_PASSWORD_LENGTH = 6;
    if (effectivePassword === "") {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "weakPassword" as const,
          message: "password too weak: password is required",
        },
      };
    }
    if (effectivePassword.length < MIN_PASSWORD_LENGTH) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "weakPassword" as const,
          message: "password too weak: must be at least 6 characters",
        },
      };
    }
    const password = effectivePassword;
    // Allocate a NEW per-registration patientId so each registered member
    // gets a distinct profile in mockPatientProfiles. Do NOT reuse the
    // shared PATIENT_ID constant — that would collide with the seeded
    // sample patient and cause every subsequently registered member to
    // share one profile. The id is derived from the current store size so
    // it monotonically increases across registrations in this session.
    const newPatientId = BigInt(mockPatientProfiles.size + 1);
    mockMemberCredentials.push({
      phone,
      password,
      nationalId,
      patientId: newPatientId,
      // Carry the registered display name so signInWithPassword returns the
      // signed-in user's OWN name in the MemberSession, not a shared
      // placeholder.
      name,
      credentialKind: "member",
    });
    // Push a distinct patient profile keyed by the new patientId so
    // getMyPatientProfile (via resolveCallerPatientProfile) resolves to the
    // signed-in user's own record. The profile mirrors the registration
    // input; onboardingPhase is "complete" so the dashboard renders
    // without re-prompting for missing fields.
    mockPatientProfiles.set(newPatientId, {
      ...samplePatient,
      id: newPatientId,
      name,
      phone,
      nationalId,
      principal: { toText: () => `mock-principal-${newPatientId}` } as any,
      dependents: [],
      createdAt: BigInt(Date.now()),
      updatedAt: BigInt(Date.now()),
    });
    return ok(newPatientId);
  },

  // ---- Member credentials — phone + password sign-in ----
  // Mirrors NewFeaturesActor in types/new-features.ts. The mock stores
  // passwords in plaintext (see mockMemberCredentials above) for simplicity;
  // the real backend stores only the passwordHash. signInWithPassword
  // matches against the in-memory store seeded from the sample patient
  // (phone +254712345678, password = national ID 12345678 by default).
  // Returns a SignInResultVariant — #ok with a SignInResult
  // ({ session: MemberSession, sessionToken: Text }) on match, #err with
  // #invalidCredentials (wrong password OR wrong national ID — the product
  // spec reuses the generic error for both, no field-specific message) or
  // #memberNotFound (no credential row for that phone).
  // The `nationalId` argument is validated against the stored credential;
  // an empty string skips the check so patient/member sign-in (which
  // passes "" from the phone+password-only form) still succeeds.
  // On success, issues a mock session token and stores a MockSessionRecord
  // in mockSessions (keyed by token) so validateSession / signOut mirror
  // the backend's session contract.
  signInWithPassword: async (
    phone: string,
    password: string,
    nationalId: string,
  ) => {
    const normalized = normalizePhone(String(phone ?? ""));
    // Record the caller's phone so subsequent getCallerUserRole /
    // isCallerAdmin / approveStaffRegistration / rejectStaffRegistration
    // calls in this session resolve against the right caller. The mock has
    // no per-call caller principal, so this slot is the single source of
    // truth for "who is the caller" on the phone-auth path.
    currentCallerPhoneSlot = normalized;
    const cred = mockMemberCredentials.find((c) => c.phone === normalized);
    if (!cred) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "memberNotFound" as const },
      };
    }
    // Dispatch validation by credentialKind, mirroring the backend:
    //   #member   — phone + password (national ID check skipped)
    //   #provider — phone + password (national ID check skipped)
    //   #staff    — phone + national ID + password (all three validated)
    // A wrong national ID on the staff path reuses the generic
    // invalidCredentials error — no field-specific message, per the spec.
    const kind = cred.credentialKind ?? "member";
    if (kind === "staff") {
      const suppliedId = String(nationalId ?? "").trim();
      if (suppliedId === "" || cred.nationalId !== suppliedId) {
        return {
          __kind__: "err" as const,
          err: { __kind__: "invalidCredentials" as const },
        };
      }
    }
    if (cred.password !== String(password ?? "")) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "invalidCredentials" as const },
      };
    }
    // Non-staff credentials skip the national ID check entirely (patients
    // pass "" from the phone+password-only form). The staff branch above
    // already validated the ID, so this guard only runs for member/provider.
    if (kind !== "staff") {
      const suppliedId = String(nationalId ?? "").trim();
      if (suppliedId !== "" && cred.nationalId !== suppliedId) {
        return {
          __kind__: "err" as const,
          err: { __kind__: "invalidCredentials" as const },
        };
      }
    }
    // Build the MemberSession payload. Source the signed-in user's name
    // from the matched credential row, not the shared samplePatient. Staff
    // credentials carry the operator name (e.g. "Antony James"); provider
    // credentials carry the doctor/pharmacy name. This is the single source
    // of truth for the MemberSession.name on the phone-auth path.
    const sessionPayload = {
      principal: mockPrincipalForPhone(normalized),
      patientId: cred.patientId,
      name: cred.name,
      phone: cred.phone,
      nationalId: cred.nationalId,
      role: kind,
    };
    // Issue a mock session token and store the session record. The token
    // is opaque (mirrors the backend's server-issued token); the frontend
    // stores it in the session cookie and presents it to validateSession on
    // app boot. The mock map is keyed by token; signOut(phone) walks the
    // map to find the matching record by phone.
    const sessionToken = `mock-session-${normalized.replace(/[^0-9]/g, "")}-${Date.now().toString(36)}`;
    mockSessions.set(sessionToken, {
      token: sessionToken,
      phone: normalized,
      expiresAt: Date.now() + MOCK_SESSION_MAX_AGE_MS,
      session: sessionPayload,
    });
    return {
      __kind__: "ok" as const,
      ok: {
        session: sessionPayload,
        sessionToken,
      },
    };
  },

  // Validate a server-issued session token. Mirrors the backend's
  // validateSession(sessionToken) query. Looks up the session by token in
  // mockSessions, checks expiresAt > now, refreshes the rolling 90-day
  // expiry on activity, and returns the MemberSession on success. Returns
  // #sessionExpired when the token exists but expired, #sessionNotFound
  // when no record matches the token (or the mock map was dropped by a
  // page reload), and #invalidCredentials as a generic fallback. The mock
  // map is in-memory only — a full page reload drops it, so the session
  // cookie alone cannot re-hydrate in mock mode after a reload; the auth
  // store falls back to the unauthenticated landing flow.
  validateSession: async (sessionToken: string) => {
    const token = String(sessionToken ?? "");
    const record = mockSessions.get(token);
    if (!record) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "memberNotFound" as const },
      };
    }
    if (Date.now() > record.expiresAt) {
      mockSessions.delete(token);
      return {
        __kind__: "err" as const,
        err: { __kind__: "invalidCredentials" as const },
      };
    }
    // Rolling expiry: refresh on activity so an active session stays alive
    // for 90 days from the last validateSession call.
    record.expiresAt = Date.now() + MOCK_SESSION_MAX_AGE_MS;
    // Re-establish the caller slot so subsequent getCallerUserRole /
    // isCallerAdmin / approveStaffRegistration calls in this re-hydrated
    // session resolve against the right caller (the mock has no per-call
    // caller principal).
    currentCallerPhoneSlot = record.phone;
    return { __kind__: "ok" as const, ok: record.session };
  },

  // Revoke the session record for the given phone. Idempotent — revoking
  // an already-revoked or absent session is a no-op. Mirrors the backend's
  // signOut(phone) query. Walks mockSessions to find the record(s)
  // matching the phone and deletes them. Returns #ok with null on success.
  signOut: async (phone: string) => {
    const normalized = normalizePhone(String(phone ?? ""));
    for (const [token, record] of mockSessions.entries()) {
      if (record.phone === normalized) {
        mockSessions.delete(token);
      }
    }
    return { __kind__: "ok" as const, ok: null };
  },

  // Issue a single-use password reset token. The token is a deterministic
  // string derived from the phone + a timestamp so the ForgotPasswordPage
  // can echo it back during visual QA. Tokens expire 30 minutes after
  // issue. Returns a ResetTokenResult variant — #ok with the token, or
  // #err with #memberNotFound when no credential exists for that phone.
  requestPasswordReset: async (phone: string) => {
    const normalized = normalizePhone(String(phone ?? ""));
    const cred = mockMemberCredentials.find((c) => c.phone === normalized);
    if (!cred) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "memberNotFound" as const },
      };
    }
    const token = `rst-${normalized.replace(/[^0-9]/g, "")}-${Date.now().toString(36)}`;
    const expiresAt = Date.now() + 30 * 60 * 1000;
    mockResetTokens.push({ token, expiresAt });
    return {
      __kind__: "ok" as const,
      ok: { token, expiresAt: BigInt(expiresAt) },
    };
  },

  // Consume a single-use reset token and set the new password. The token
  // is removed from the store on use (single-use). Returns a
  // ResetPasswordResult variant — #ok with null on success, or #err with
  // #tokenInvalid (no matching token), #tokenExpired (past expiry), or
  // #memberNotFound (credential row vanished between issue and reset).
  resetPassword: async (resetToken: string, newPassword: string) => {
    const token = String(resetToken ?? "");
    const idx = mockResetTokens.findIndex((t) => t.token === token);
    if (idx < 0) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "tokenInvalid" as const },
      };
    }
    const record = mockResetTokens[idx];
    // Single-use: remove before any other check so a second attempt with
    // the same token always fails as #tokenInvalid.
    mockResetTokens.splice(idx, 1);
    if (Date.now() > record.expiresAt) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "tokenExpired" as const },
      };
    }
    // Recover the phone from the token prefix so we can update the
    // matching credential. Tokens are shaped `rst-<digits>-<ts>` where
    // <digits> is the phone with non-numerics stripped.
    const digits = token.split("-")[1] ?? "";
    const cred = mockMemberCredentials.find((c) =>
      c.phone.replace(/[^0-9]/g, "") === digits,
    );
    if (!cred) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "memberNotFound" as const },
      };
    }
    cred.password = String(newPassword ?? "");
    return { __kind__: "ok" as const, ok: null };
  },

  // Look up a member credential by phone. Returns null when no credential
  // exists for that phone. Used by the auth store to hydrate the user
  // from a stored credential without re-prompting for the password.
  getMemberCredentialByPhone: async (phone: string) => {
    const normalized = normalizePhone(phone);
    const cred = mockMemberCredentials.find((c) => c.phone === normalized);
    if (!cred) return null;
    return {
      phone: cred.phone,
      // The mock stores plaintext; surface it as the passwordHash field
      // so the typed MemberCredential shape is satisfied. The real
      // backend stores an opaque hash — never the plaintext.
      passwordHash: cred.password,
      nationalId: cred.nationalId,
      patientId: cred.patientId,
      // Surface the credential kind so callers can dispatch by role
      // (member / provider / staff) without a separate lookup.
      credentialKind: cred.credentialKind ?? "member",
    };
  },

  completePatientProfile: async () => ok(samplePatient),
  updatePatientProfile: async () => ok(samplePatient),

  // ---- Dependents ----
  // Mirror the real backend.d.ts signatures:
  //   addDependent(patientId, input)    -> Result<{ ok: Patient; err: Error }>
  //   updateDependent(patientId, dependentId, input) -> Result<{ ok: Patient; err: Error }>
  //   removeDependent(patientId, dependentId) -> Result<{ ok: Patient; err: Error }>
  //   listDependents(patientId)        -> Result<{ ok: Array<Dependent>; err: Error }>
  // The mock mutates samplePatient.dependents in place and returns the full
  // Patient (so res.ok is the updated Patient with the new dependents array),
  // matching the contract the frontend hooks already consume. Dependent.id is
  // bigint in backend.d.ts, so the auto-incremented id is generated with
  // BigInt to keep the shape consistent.
  addDependent: async (_patientId: any, input: any) => {
    const nextId =
      samplePatient.dependents.reduce(
        (max, d) => (d.id > max ? d.id : max),
        BigInt(0),
      ) + BigInt(1);
    const dependent = {
      id: nextId,
      relationship: String(input?.relationship ?? ""),
      birthDate:
        input?.birthDate !== undefined && input?.birthDate !== null
          ? BigInt(input.birthDate)
          : undefined,
      name: String(input?.name ?? ""),
      nationalId:
        input?.nationalId !== undefined && input?.nationalId !== null
          ? String(input.nationalId)
          : undefined,
      gender: String(input?.gender ?? ""),
      phone:
        input?.phone !== undefined && input?.phone !== null
          ? String(input.phone)
          : undefined,
    };
    samplePatient.dependents.push(dependent);
    samplePatient.updatedAt = BigInt(Date.now());
    return ok(samplePatient);
  },
  updateDependent: async (_patientId: any, dependentId: any, input: any) => {
    const id = BigInt(dependentId);
    const dependent = samplePatient.dependents.find((d) => d.id === id);
    if (!dependent) {
      return err("dependentNotFound");
    }
    if (input?.relationship !== undefined)
      dependent.relationship = String(input.relationship);
    if (input?.birthDate !== undefined)
      dependent.birthDate =
        input.birthDate === null ? undefined : BigInt(input.birthDate);
    if (input?.name !== undefined) dependent.name = String(input.name);
    if (input?.nationalId !== undefined)
      dependent.nationalId =
        input.nationalId === null ? undefined : String(input.nationalId);
    if (input?.gender !== undefined) dependent.gender = String(input.gender);
    if (input?.phone !== undefined)
      dependent.phone = input.phone === null ? undefined : String(input.phone);
    samplePatient.updatedAt = BigInt(Date.now());
    return ok(samplePatient);
  },
  removeDependent: async (_patientId: any, dependentId: any) => {
    const id = BigInt(dependentId);
    samplePatient.dependents = samplePatient.dependents.filter(
      (d) => d.id !== id,
    );
    samplePatient.updatedAt = BigInt(Date.now());
    return ok(samplePatient);
  },
  listDependents: async (_patientId: any) =>
    ok(samplePatient.dependents),

  checkSubscriptionAccess: async () => ({
    hasActiveSubscription: true,
    patientId: PATIENT_ID,
    expiresAt: NOW + BigInt(7 * 24 * 3600 * 1000),
  }),

  // ---- Doctors / hospitals / pharmacies ----
  listDoctors: async () => sampleDoctors,
  getDoctor: async () => sampleDoctors[0],
  registerDoctor: async () => ok(sampleDoctors[0]),
  verifyDoctor: async () => ok(sampleDoctors[0]),
  listDoctorsForHospital: async (_hospitalId: any) =>
    sampleDoctors.map((d) => ({
      doctor: d,
      isOnline: d.availability?.isOnline ?? false,
      casesHandled: BigInt(0),
      currentCallCount: d.availability?.currentCallCount ?? BigInt(0),
    })),
  listDoctorsForHospitalExtended: async (hospitalId: any) =>
    sampleDoctors.filter(
      (d) =>
        d.hospitalId === hospitalId ||
        (d.hospitalIds && d.hospitalIds.includes(hospitalId)),
    ),
  attachDoctorToHospital: async (_doctorId: any, _input: any) =>
    ok({ __kind__: "ok" as const }),
  verifyDoctorAttachment: async (_doctorId: any, _hospitalId: any) =>
    ok({
      status: "verified" as any,
      doctorId: _doctorId,
      hospitalId: _hospitalId,
      attachedAt: NOW,
    }),
  detachDoctorFromHospital: async (_doctorId: any, _hospitalId: any) =>
    ok({ __kind__: "ok" as const }),
  listHospitals: async () => sampleHospitals,
  getHospital: async () => sampleHospitals[0],
  registerHospital: async () => ok(sampleHospitals[0]),
  getFacilityCounts: async () => ({
    hospitals: BigInt(sampleHospitals.length),
    pharmacies: BigInt(samplePharmacies.length),
  }),

  // ---- SEO content mixin (visual QA) ----
  // The generated Backend interface does not yet expose these methods; the
  // hooks in use-seo-content.ts cast the actor and guard for method existence.
  // These mocks return realistic bilingual EN/SW content so the Resource
  // Center, Article, and regional directory pages render with content during
  // visual QA (VITE_USE_MOCK=true). Regions/hospitals/ambulances are seeded
  // to match the design preview (Kwale hospital directory + Coast ambulance).
  listArticles: async () => seoArticles,
  getArticleBySlug: async (slug: string) =>
    seoArticles.find((a) => a.slug === slug) ?? null,
  listFaqs: async () => seoFaqs,
  listFaqsByCategory: async (category: any) =>
    seoFaqs.filter((f) => f.category === category),
  listRegions: async () => seoRegions,
  listHospitalsByRegion: async (regionSlug: string) => {
    const region = seoRegions.find((r) => r.slug === regionSlug);
    if (!region) return [];
    // Match by region display name against sampleHospitals.region, plus
    // Kwale-specific seeded hospitals so the design preview renders.
    const regionName = region.displayName.en;
    const seeded = seoHospitalsByRegion[regionSlug] ?? [];
    const fromSample = sampleHospitals.filter((h) => h.region === regionName);
    return [...seeded, ...fromSample];
  },
  listAmbulancesByRegion: async (regionSlug: string) => {
    const region = seoRegions.find((r) => r.slug === regionSlug);
    if (!region) return [];
    const regionName = region.displayName.en;
    return sampleAmbulances.filter((a) => a.homeRegion === regionName);
  },

  findNearbyHospitals: async (_location: any, _maxResults: any) =>
    sampleHospitals.map((h, i) => ({
      hospitalId: h.id,
      name: h.name,
      region: h.region,
      distanceMeters: BigInt([1200, 3400, 8700][i] ?? 5000),
    })),
  listPharmacies: async () => samplePharmacies,
  getPharmacy: async () => samplePharmacies[0] ?? null,
  registerPharmacy: async () =>
    ok({
      id: BigInt(1),
      name: "Sample Pharmacy",
      region: "Nairobi",
      gps: { latE7: BigInt(0), lngE7: BigInt(0) },
      registrationNumber: "PHARM-001",
      phone: "+254700000000",
      verificationStatus: "pending" as any,
      createdAt: NOW,
    }),
  verifyPharmacy: async () =>
    ok({
      id: BigInt(1),
      name: "Sample Pharmacy",
      region: "Nairobi",
      gps: { latE7: BigInt(0), lngE7: BigInt(0) },
      registrationNumber: "PHARM-001",
      phone: "+254700000000",
      verificationStatus: "verified" as any,
      createdAt: NOW,
    }),
  registerProvider: async (input: any) => {
    // Mirror the real backend's RegistrationLib.registerProvider
    // (src/backend/lib/registration.mo lines 173-340). The real
    // ProviderRegistrationInput (types/registration.mo lines 51-73) has NO
    // nationalId field — providers never collect one — so this mock must
    // not require or reject on nationalId. Required fields are name,
    // regNumber, and region. Only the pharmacy branch collects a phone and
    // creates a #provider credential (password = regNumber, nationalId = "",
    // patientId = 0); doctors/hospitals/ambulances have no phone and no
    // credential is created. The mock returns ok(BigInt(1)) for the
    // non-pharmacy paths to match the real backend's #ok(<id>) shape.
    const providerType = String(input?.providerType ?? "");
    const name = String(input?.name ?? "").trim();
    const regNumber = String(input?.regNumber ?? "").trim();
    const region = String(input?.region ?? "").trim();
    const phone = normalizePhone(input?.phone ?? "");
    if (!name) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: { field: "name", message: "name is required" },
        },
      };
    }
    if (!regNumber) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: {
            field: "regNumber",
            message: "registration number is required",
          },
        },
      };
    }
    if (!region) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: { field: "region", message: "region is required" },
        },
      };
    }
    // Duplicate phone check — only the pharmacy path carries a phone. The
    // real backend only runs this guard for #pharmacy; mirror that so a
    // missing phone on doctor/hospital/ambulance is not rejected here.
    if (providerType === "pharmacy" || providerType === "#pharmacy") {
      if (!phone) {
        return {
          __kind__: "err" as const,
          err: {
            __kind__: "fieldError" as const,
            fieldError: { field: "phone", message: "phone is required" },
          },
        };
      }
      if (mockMemberCredentials.some((c) => c.phone === phone)) {
        return {
          __kind__: "err" as const,
          err: {
            __kind__: "duplicatePhone" as const,
            message: "phone already registered",
          },
        };
      }
      // Store a #provider credential keyed by phone with password = regNumber
      // (the only secret-like field collected at provider-registration time),
      // nationalId = "" (providers never collect one), patientId = 0 marks a
      // non-member credential so signInProvider skips the patient lookup.
      mockMemberCredentials.push({
        name,
        phone,
        password: regNumber,
        nationalId: "",
        patientId: BigInt(0),
        credentialKind: "provider",
      });
      return ok(BigInt(1));
    }
    // doctor / hospital / ambulance — no phone, no credential created.
    return ok(BigInt(1));
  },

  // ---- Master credential recognition ----
  // Mirrors NewFeaturesActor.recognizeMaster(phone) in types/new-features.ts.
  // Returns #master with role metadata for the canonical master phone
  // (Antony James · +254713053152) and #regular for every other caller, so
  // the role-switcher hydrates in mock mode without a live canister. The
  // return shape matches the MasterRecognition variant in types/new-features.ts
  // (name / phone / currentRole / availableRoles), which is what auth-store.ts
  // reads at runtime via asNewFeatures(actor).recognizeMaster(probePhone).
  recognizeMaster: async (phone: string) => {
    if (normalizePhone(phone) === "+254713053152") {
      return {
        __kind__: "master" as const,
        master: {
          name: "Antony James",
          phone: "+254713053152",
          currentRole: "member" as const,
          availableRoles: [
            "member",
            "driver",
            "admin",
            "customerService",
          ] as const,
        },
      };
    }
    return { __kind__: "regular" as const };
  },

  // ---- Master-admin bootstrap ----
  // Mirrors NewFeaturesActor.bootstrapMasterAdmin(nationalId, masterPhone)
  // in types/new-features.ts. Closes the fresh-canister gap where no one
  // could approve the first admin: AccessControl has no bootstrap admin, so
  // on the master's first sign-in the backend writes #admin directly to
  // accessControlState.userRoles (bypassing the assignRole admin guard).
  //
  // The mock mirrors this: when called with nationalId 22932481 AND
  // masterPhone +254713053152, it adds the master's phone to mockAdminPhones
  // (so getCallerUserRole returns #admin on subsequent calls) and returns
  // #granted. If the phone is already in mockAdminPhones it returns
  // #alreadyAdmin (idempotent). A non-master phone returns #notMaster; a
  // master phone with the wrong national ID returns #nationalIdMismatch.
  bootstrapMasterAdmin: async (nationalId: string, masterPhone: string) => {
    if (normalizePhone(masterPhone) !== "+254713053152") {
      return { __kind__: "notMaster" as const };
    }
    const suppliedId = String(nationalId ?? "").trim();
    if (suppliedId !== "22932481") {
      return { __kind__: "nationalIdMismatch" as const };
    }
    if (mockAdminPhones.has(masterPhone)) {
      return { __kind__: "alreadyAdmin" as const };
    }
    mockAdminPhones.add(masterPhone);
    return { __kind__: "granted" as const };
  },

  // ---- Ambulance ----
  listAmbulances: async () => [
    {
      id: BigInt(1),
      unitId: "AMB-001",
      driverName: "Joseph Mwangi",
      attendantName: "Grace Wanjiru",
      registrationPlate: "KDA 281J",
      homeRegion: "Nairobi",
      homeLocation: undefined,
      currentLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      status: "dispatched" as any,
      createdAt: BigInt(Date.now() - 14 * 24 * 3600 * 1000),
    },
    {
      id: BigInt(2),
      unitId: "AMB-002",
      driverName: "Peter Kamau",
      attendantName: "Faith Achieng",
      registrationPlate: "KDB 472M",
      homeRegion: "Mombasa",
      homeLocation: undefined,
      currentLocation: { latE7: BigInt(-40350000), lngE7: BigInt(39660000) },
      status: "available" as any,
      createdAt: BigInt(Date.now() - 9 * 24 * 3600 * 1000),
    },
    {
      id: BigInt(3),
      unitId: "AMB-003",
      driverName: "Samuel Kiptoo",
      attendantName: "Mercy Njeri",
      registrationPlate: "KDC 593P",
      homeRegion: "Nakuru",
      homeLocation: undefined,
      // Newly registered unit — no live location reported yet.
      currentLocation: undefined,
      status: "available" as any,
      createdAt: BigInt(Date.now() - 5 * 24 * 3600 * 1000),
    },
  ],
  getAmbulance: async () => null,
  registerAmbulance: async (input: any) =>
    ok({
      id: BigInt(Date.now()),
      unitId: input?.unitId ?? "AMB-NEW",
      driverName: input?.driverName ?? "Driver",
      attendantName: input?.attendantName ?? "Attendant",
      registrationPlate: input?.registrationPlate ?? "KDA 000X",
      homeRegion: input?.homeRegion ?? "Nairobi",
      // Ambulances no longer take a static home pin — live position is
      // reported from the device once the unit is on the road.
      homeLocation: undefined,
      currentLocation: undefined,
      status: "available" as any,
      createdAt: NOW,
    }),
  updateAmbulanceLocation: async () =>
    ok({
      id: BigInt(1),
      unitId: "AMB-001",
      driverName: "Joseph Mwangi",
      homeRegion: "Nairobi",
      homeLocation: undefined,
      currentLocation: { latE7: BigInt(0), lngE7: BigInt(0) },
      status: "available" as any,
      createdAt: NOW,
    }),
  findNearbyAmbulances: async () => [],
  dispatchAmbulance: async () =>
    ok({
      id: BigInt(1),
      ambulanceId: BigInt(1),
      patientId: PATIENT_ID,
      trigger: "patient" as any,
      specializedCare: "general",
      treatmentNeeds: "monitoring",
      pickupLocation: { latE7: BigInt(0), lngE7: BigInt(0) },
      vitals: sampleVitals,
      status: "dispatched" as any,
      dispatchedAt: NOW,
    }),
  // Live dispatch list — mirrors the new listAmbulanceDispatches() endpoint.
  // Returns 4 sample dispatches with varied statuses (dispatched, enRoute,
  // transporting, onScene) so the Ambulance Management Dispatches tab renders
  // real content and the Track buttons navigate to the tracking page.
  listAmbulanceDispatches: async () => [
    {
      id: BigInt(1),
      ambulanceId: BigInt(1),
      patientId: PATIENT_ID,
      pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      destinationHospitalId: BigInt(1),
      trigger: "patient" as any,
      vitals: sampleVitals,
      treatmentNeeds: "Stabilization and IV fluids",
      specializedCare: "General",
      etaMinutes: BigInt(8),
      status: "dispatched" as any,
      dispatchedAt: BigInt(Date.now() - 4 * 60 * 1000),
      completedAt: undefined,
      routePoints: [
        { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        { latE7: BigInt(-12800000), lngE7: BigInt(36850000) },
        { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
      ],
      currentRouteIndex: BigInt(0),
      lastUpdatedAt: BigInt(Date.now() - 60 * 1000),
    },
    {
      id: BigInt(2),
      ambulanceId: BigInt(3),
      patientId: BigInt(2),
      pickupLocation: { latE7: BigInt(-2864000), lngE7: BigInt(36082000) },
      destinationHospitalId: BigInt(3),
      trigger: "caseHandler" as any,
      vitals: {
        temperatureC: 39.1,
        heartRateBpm: BigInt(112),
        heightCm: 165,
        weightKg: 58,
      },
      treatmentNeeds: "Cardiac monitoring",
      specializedCare: "Cardiology",
      etaMinutes: BigInt(14),
      status: "enRoute" as any,
      dispatchedAt: BigInt(Date.now() - 11 * 60 * 1000),
      completedAt: undefined,
      routePoints: [
        { latE7: BigInt(-2864000), lngE7: BigInt(36082000) },
        { latE7: BigInt(-2900000), lngE7: BigInt(36100000) },
        { latE7: BigInt(-3000000), lngE7: BigInt(36120000) },
      ],
      currentRouteIndex: BigInt(1),
      lastUpdatedAt: BigInt(Date.now() - 30 * 1000),
    },
    {
      id: BigInt(3),
      ambulanceId: BigInt(1),
      patientId: BigInt(3),
      pickupLocation: { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
      destinationHospitalId: BigInt(1),
      trigger: "patient" as any,
      vitals: {
        temperatureC: 38.4,
        heartRateBpm: BigInt(88),
        heightCm: 172,
        weightKg: 75,
      },
      treatmentNeeds: "Fracture immobilization",
      specializedCare: "Trauma",
      etaMinutes: BigInt(6),
      status: "transporting" as any,
      dispatchedAt: BigInt(Date.now() - 18 * 60 * 1000),
      completedAt: undefined,
      routePoints: [
        { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
        { latE7: BigInt(-12650000), lngE7: BigInt(36860000) },
        { latE7: BigInt(-12800000), lngE7: BigInt(36830000) },
      ],
      currentRouteIndex: BigInt(2),
      lastUpdatedAt: BigInt(Date.now() - 15 * 1000),
    },
    {
      id: BigInt(4),
      ambulanceId: BigInt(2),
      patientId: BigInt(4),
      pickupLocation: { latE7: BigInt(-40350000), lngE7: BigInt(39660000) },
      destinationHospitalId: BigInt(2),
      trigger: "patient" as any,
      vitals: {
        temperatureC: 37.8,
        heartRateBpm: BigInt(102),
        heightCm: 160,
        weightKg: 62,
      },
      treatmentNeeds: "Neonatal transport incubator",
      specializedCare: "Pediatrics",
      etaMinutes: BigInt(3),
      status: "onScene" as any,
      dispatchedAt: BigInt(Date.now() - 22 * 60 * 1000),
      completedAt: undefined,
      routePoints: [
        { latE7: BigInt(-40350000), lngE7: BigInt(39660000) },
        { latE7: BigInt(-40400000), lngE7: BigInt(39670000) },
      ],
      currentRouteIndex: BigInt(0),
      lastUpdatedAt: BigInt(Date.now() - 10 * 1000),
    },
  ],
  getAmbulanceDispatch: async () => null,
  // Live dispatch snapshot for the AmbulanceTrackingPage. Returns a sample
  // AmbulanceDispatchLive so the tracking page renders the map, route, ETA,
  // and crew details. currentLocation is intentionally omitted so the
  // LiveLocationCard renders its "waiting for location" state — the device
  // GPS watch (useAmbulanceTracking) supplies the live coordinate.
  getAmbulanceDispatchLive: async (dispatchId: any) => {
    const id = BigInt(dispatchId ?? 1);
    return {
      dispatchId: id,
      ambulanceId: BigInt(1),
      patientId: PATIENT_ID,
      unitId: "AMB-001",
      driverName: "Joseph Mwangi",
      attendantName: "Grace Wanjiru",
      registrationPlate: "KDA 281J",
      status: "enRoute" as any,
      pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      destinationHospitalId: BigInt(1),
      routePoints: [
        { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        { latE7: BigInt(-12800000), lngE7: BigInt(36850000) },
        { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
      ],
      currentRouteIndex: BigInt(1),
      currentLocation: undefined,
      etaMinutes: BigInt(8),
      lastUpdatedAt: BigInt(Date.now() - 30 * 1000),
    };
  },
  updateAmbulanceDispatchLocation: async (_dispatchId: any, newLocation: any) =>
    ok({
      id: BigInt(1),
      ambulanceId: BigInt(1),
      patientId: PATIENT_ID,
      pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      destinationHospitalId: BigInt(1),
      trigger: "patient" as any,
      vitals: sampleVitals,
      treatmentNeeds: "Stabilization and IV fluids",
      specializedCare: "General",
      etaMinutes: BigInt(7),
      status: "enRoute" as any,
      dispatchedAt: BigInt(Date.now() - 4 * 60 * 1000),
      routePoints: [
        { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        { latE7: BigInt(-12800000), lngE7: BigInt(36850000) },
      ],
      currentRouteIndex: BigInt(1),
      lastUpdatedAt: NOW,
    }),

  // ---- Uber-style broadcast dispatch (new-features domain) ----
  // These mirror the NewFeaturesActor interface in types/new-features.ts.
  // Sample data is shaped so the driver alert queue, patient status page,
  // and admin dispatch overview render realistic content on first load.
  broadcastDispatch: async (input: any) => {
    const id = BigInt(Date.now());
    const now = BigInt(Date.now());
    // Mirror the real backend (lib/ambulance.mo:192-228) and the typed
    // contract (backend.d.ts AmbulanceDispatch) so consumers reading
    // res.ok.id / res.ok.trackingCode work in mock mode. trackingCode is
    // EVAC-XXXXXX (6-digit zero-padded), matching backend lib/ambulance.mo:64.
    const suffix = Number(id % BigInt(1_000_000));
    const trackingCode = `EVAC-${suffix.toString().padStart(6, "0")}`;
    const pickupLocation =
      input?.pickupLocation ?? { latE7: BigInt(-12864000), lngE7: BigInt(36817200) };
    const dispatch = {
      id,
      trackingCode,
      patientId: input?.patientId ?? PATIENT_ID,
      pickupLocation,
      destinationHospitalId: undefined,
      trigger: input?.trigger ?? "patient",
      vitals: input?.vitals ?? sampleVitals,
      treatmentNeeds: input?.treatmentNeeds ?? "",
      specializedCare: input?.specializedCare ?? "",
      caseSeverity: input?.caseSeverity ?? input?.severity ?? "urgent",
      nearbyRadiusMeters: BigInt(5000),
      assignedAmbulanceId: undefined,
      autoAssigned: false,
      status: "broadcasting" as any,
      etaMinutes: undefined,
      broadcastedAt: now,
      acceptDeadline: now + BigInt(60) * BigInt(1_000_000_000),
      acceptedAt: undefined,
      completedAt: undefined,
      routePoints: [pickupLocation],
      currentRouteIndex: BigInt(0),
      lastUpdatedAt: undefined,
    };
    mockBroadcastDispatches.push({
      dispatchId: id,
      patientId: dispatch.patientId,
      patientName: "Amani Otieno",
      pickupLocation,
      destinationHospitalName: "Kenyatta National Hospital",
      severity: dispatch.caseSeverity,
      status: "broadcasting",
      broadcastAt: now,
    });
    return { __kind__: "ok", ok: dispatch };
  },
  getIncomingAlerts: async (ambulanceId: any) => {
    void ambulanceId;
    const now = Date.now();
    return [
      {
        dispatchId: BigInt(9901),
        patientId: BigInt(7),
        patientName: "Wanjiku Kamau",
        pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        destinationHospitalId: BigInt(1),
        destinationHospitalName: "Kenyatta National Hospital",
        severity: "critical",
        vitals: {
          temperatureC: 39.4,
          heartRateBpm: BigInt(128),
          heightCm: 168,
          weightKg: 62,
        },
        treatmentNeeds: "Cardiac stabilization, IV access",
        specializedCare: "Cardiology",
        trigger: "patient",
        broadcastAt: BigInt(now - 8 * 1000),
        expiresInSeconds: 52,
      },
      {
        dispatchId: BigInt(9902),
        patientId: BigInt(12),
        patientName: "Brian Otieno",
        pickupLocation: { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
        destinationHospitalId: BigInt(3),
        destinationHospitalName: "Aga Khan University Hospital",
        severity: "urgent",
        vitals: {
          temperatureC: 38.1,
          heartRateBpm: BigInt(96),
          heightCm: 175,
          weightKg: 78,
        },
        treatmentNeeds: "Fracture immobilization, pain relief",
        specializedCare: "Trauma",
        trigger: "caseHandler",
        broadcastAt: BigInt(now - 22 * 1000),
        expiresInSeconds: 38,
      },
      {
        dispatchId: BigInt(9903),
        patientId: BigInt(19),
        patientName: "Fatuma Hassan",
        pickupLocation: { latE7: BigInt(-2864000), lngE7: BigInt(36082000) },
        destinationHospitalName: "Mombasa County Hospital",
        severity: "stable",
        vitals: {
          temperatureC: 37.2,
          heartRateBpm: BigInt(74),
          heightCm: 160,
          weightKg: 55,
        },
        treatmentNeeds: "Routine transfer, monitoring",
        specializedCare: "General",
        trigger: "doctor",
        broadcastAt: BigInt(now - 41 * 1000),
        expiresInSeconds: 19,
      },
    ];
  },
  // Contract: types/new-features.ts:533-536 — acceptDispatch(dispatchId,
  // ambulanceId) => Promise<AcceptResult>. use-dispatch-alerts.ts:72 calls
  // both args. AcceptResult is a variant; we return {__kind__:'assigned',
  // assigned: AmbulanceDispatch} on success.
  acceptDispatch: async (dispatchId: any, ambulanceId: any) => {
    const id = BigInt(dispatchId);
    const ambId = BigInt(ambulanceId ?? 1);
    const row = mockBroadcastDispatches.find(
      (d) => d.dispatchId === id,
    );
    if (row) {
      row.status = "accepted";
      row.acceptedAt = BigInt(Date.now());
      row.ambulanceId = ambId;
      row.unitId = `AMB-${String(ambId).padStart(3, "0")}`;
      row.driverName = "Joseph Mwangi";
    }
    return {
      __kind__: "assigned" as const,
      assigned: {
        id,
        ambulanceId: ambId,
        patientId: BigInt(7),
        pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        destinationHospitalId: BigInt(1),
        status: "accepted" as any,
        trigger: "patient" as any,
        vitals: {
          temperatureC: 39.4,
          heartRateBpm: BigInt(128),
          heightCm: 168,
          weightKg: 62,
        },
        treatmentNeeds: "Cardiac stabilization",
        specializedCare: "Cardiology",
        etaMinutes: BigInt(9),
        routePoints: [
          { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
          { latE7: BigInt(-12800000), lngE7: BigInt(36850000) },
        ],
        currentRouteIndex: BigInt(0),
        dispatchedAt: BigInt(Date.now()),
      },
    };
  },
  // Contract: types/new-features.ts:537-540 — declineDispatch(dispatchId,
  // ambulanceId) => Promise<void>. Remove the matching alert from the mock
  // dispatch store so React Query invalidation reflects reality.
  declineDispatch: async (dispatchId: any, _ambulanceId: any) => {
    const id = BigInt(dispatchId);
    const idx = mockBroadcastDispatches.findIndex(
      (d) => d.dispatchId === id,
    );
    if (idx >= 0) mockBroadcastDispatches.splice(idx, 1);
    return undefined;
  },
  getDispatchLive: async (dispatchId: any) => {
    const id = BigInt(dispatchId ?? 1);
    return {
      dispatchId: id,
      ambulanceId: BigInt(1),
      unitId: "AMB-001",
      driverName: "Joseph Mwangi",
      attendantName: "Grace Wanjiru",
      registrationPlate: "KDA 281J",
      patientId: BigInt(7),
      pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      currentLocation: { latE7: BigInt(-12820000), lngE7: BigInt(36840000) },
      destinationHospitalId: BigInt(1),
      status: "enRoute" as any,
      etaMinutes: BigInt(7),
      routePoints: [
        { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
        { latE7: BigInt(-12800000), lngE7: BigInt(36850000) },
        { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
      ],
      currentRouteIndex: BigInt(1),
      lastUpdatedAt: BigInt(Date.now() - 20 * 1000),
    };
  },
  listDispatchesAdmin: async () => mockBroadcastDispatches,
  updateDispatchLocation: async () => undefined,

  // ---- Beds ----
  listBedAvailability: async () => [
    {
      hospitalId: BigInt(1),
      totalBeds: BigInt(200),
      availableBeds: BigInt(45),
      icuAvailable: BigInt(8),
      lastUpdated: NOW,
    },
  ],
  getBedAvailability: async () => ({
    hospitalId: BigInt(1),
    totalBeds: BigInt(200),
    availableBeds: BigInt(45),
    icuAvailable: BigInt(8),
    lastUpdated: NOW,
  }),
  updateBedAvailability: async () =>
    ok({
      hospitalId: BigInt(1),
      totalBeds: BigInt(200),
      availableBeds: BigInt(45),
      icuAvailable: BigInt(8),
      lastUpdated: NOW,
    }),

  // ---- Cases ----
  listCases: async () => [],
  listCasesForPatient: async () => [],
  listCasesForHandler: async () => [],
  getCase: async () => null,
  createCase: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      summary: "Triage escalation",
      status: "open" as any,
      createdAt: NOW,
      updatedAt: NOW,
    }),
  updateCaseStatus: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      summary: "Triage escalation",
      status: "inProgress" as any,
      createdAt: NOW,
      updatedAt: NOW,
    }),
  assignCaseHandler: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      summary: "Triage escalation",
      status: "open" as any,
      createdAt: NOW,
      updatedAt: NOW,
    }),
  addCaseEvent: async () =>
    ok({
      id: BigInt(1),
      caseId: BigInt(1),
      description: "Case opened",
      eventType: "created",
      timestamp: NOW,
    }),
  listCaseEvents: async () => [],

  // ---- Hospitalization ----
  listHospitalizationsForPatient: async () => [],
  listHospitalizationsForHospital: async (_hospitalId: any) => [
    {
      id: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      status: "admitted" as any,
      admittedAt: NOW - BigInt(3600 * 1000),
      dischargedAt: undefined,
      totalBilledKES: BigInt(45000),
      shaCoveredKES: BigInt(30000),
      patientOwesKES: BigInt(15000),
      lineItems: [],
      procedures: [
        { id: BigInt(1), description: "Initial assessment", costKES: BigInt(5000) },
      ],
      caseId: undefined,
    },
  ],
  getHospitalization: async () => null,
  admitPatient: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      status: "admitted" as any,
      admittedAt: NOW,
      lineItems: [],
      procedures: [],
      totalBilledKES: BigInt(0),
      shaCoveredKES: BigInt(0),
      patientOwesKES: BigInt(0),
    }),
  dischargePatient: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      status: "discharged" as any,
      admittedAt: NOW,
      dischargedAt: NOW,
      lineItems: [],
      procedures: [],
      totalBilledKES: BigInt(0),
      shaCoveredKES: BigInt(0),
      patientOwesKES: BigInt(0),
    }),
  addBillingLineItem: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      status: "admitted" as any,
      admittedAt: NOW,
      lineItems: [],
      procedures: [],
      totalBilledKES: BigInt(0),
      shaCoveredKES: BigInt(0),
      patientOwesKES: BigInt(0),
    }),
  addProcedure: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      status: "admitted" as any,
      admittedAt: NOW,
      lineItems: [],
      procedures: [],
      totalBilledKES: BigInt(0),
      shaCoveredKES: BigInt(0),
      patientOwesKES: BigInt(0),
    }),

  // ---- Prescriptions / pharmacy allocation ----
  listPrescriptionsForPatient: async () => [],
  addPrescription: async () =>
    ok({
      id: BigInt(1),
      doctorId: BigInt(1),
      patientId: PATIENT_ID,
      medication: "Paracetamol",
      dosage: "500mg",
      instructions: "Take 1 tablet every 8 hours",
      callId: CALL_ID,
      createdAt: NOW,
    }),
  allocatePrescription: async () =>
    ok({
      id: BigInt(1),
      prescriptionId: BigInt(1),
      patientId: PATIENT_ID,
      pharmacyId: BigInt(1),
      fulfilled: false,
      allocatedAt: NOW,
      distanceMeters: BigInt(1200),
    }),
  fulfillPharmacyAllocation: async () =>
    ok({
      id: BigInt(1),
      prescriptionId: BigInt(1),
      patientId: PATIENT_ID,
      pharmacyId: BigInt(1),
      fulfilled: true,
      allocatedAt: NOW,
      distanceMeters: BigInt(1200),
    }),
  findNearbyPharmacies: async (_location: any, _maxResults: any, open24Hours: any, lateNight: any) => {
    let list = samplePharmacies;
    if (open24Hours === true) list = list.filter((p) => p.open24Hours);
    if (lateNight === true) list = list.filter((p) => p.lateNight);
    return list.map((p, i) => ({
      pharmacyId: p.id,
      name: p.name,
      region: p.region,
      distanceMeters: BigInt([800, 2100, 5400][i] ?? 4000),
    }));
  },
  getPharmacyAllocation: async () => null,

  // ---- Pre-admission ----
  sendPreAdmissionNotification: async () =>
    ok({
      id: BigInt(1),
      ambulanceId: BigInt(1),
      patientId: PATIENT_ID,
      hospitalId: BigInt(1),
      specializedCare: "general",
      treatmentNeeds: "monitoring",
      vitals: sampleVitals,
      etaMinutes: BigInt(12),
      timestamp: NOW,
    }),

  // ---- Subscription ----
  // Seeded subscription uses channel "mpesaRatiba". The backend
  // PaymentChannel enum now also includes #airtelMoney and #tkash
  // (placeholder channels, available:false in the UI). They are not
  // seeded here as active subscriptions — they mirror the UI's
  // "coming soon" status. createSubscription below returns the same
  // mpesaRatiba seed shape for visual QA of the active subscription card.
  getActivePlan: async () => ({
    interval: "weekly" as any,
    priceKES: BigInt(182),
  }),
  createSubscription: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      principal: { toText: () => "mock-principal" } as any,
      status: "active" as any,
      channel: "mpesaRatiba" as any,
      createdAt: NOW,
      currentPeriodStart: NOW,
      currentPeriodEnd: NOW + BigInt(7 * 24 * 3600 * 1000),
    }),
  getSubscription: async () => null,
  getSubscriptionForPatient: async () => null,
  getSubscriptionStatusForPatient: async () => ({
    subscription: {
      id: BigInt(1),
      patientId: PATIENT_ID,
      principal: { toText: () => "mock-principal" } as any,
      status: "active" as any,
      channel: "mpesaRatiba" as any,
      createdAt: NOW,
      currentPeriodStart: NOW,
      currentPeriodEnd: NOW + BigInt(7 * 24 * 3600 * 1000),
      daysPastDue: BigInt(0),
    },
    displayStatus: "active" as any,
    daysPastDue: BigInt(0),
  }),
  cancelSubscription: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      principal: { toText: () => "mock-principal" } as any,
      status: "canceled" as any,
      channel: "mpesaRatiba" as any,
      createdAt: NOW,
      currentPeriodStart: NOW,
      currentPeriodEnd: NOW,
      canceledAt: NOW,
    }),
  updateSubscriptionStatus: async () =>
    ok({
      id: BigInt(1),
      patientId: PATIENT_ID,
      principal: { toText: () => "mock-principal" } as any,
      status: "active" as any,
      channel: "mpesaRatiba" as any,
      createdAt: NOW,
      currentPeriodStart: NOW,
      currentPeriodEnd: NOW + BigInt(7 * 24 * 3600 * 1000),
    }),

  // ---- Crowdfunding ----
  listPublicCampaigns: async () => [],
  getCrowdfundingCampaign: async () => null,
  createCrowdfundingCampaign: async () =>
    ok({
      id: BigInt(1),
      title: "Help Amani recover",
      description: "Medical fundraiser",
      patientId: PATIENT_ID,
      hospitalizationId: BigInt(1),
      goalKES: BigInt(100000),
      raisedKES: BigInt(0),
      status: "open" as any,
      isPublic: true,
      createdAt: NOW,
    }),
  closeCrowdfundingCampaign: async () =>
    ok({
      id: BigInt(1),
      title: "Help Amani recover",
      description: "Medical fundraiser",
      patientId: PATIENT_ID,
      hospitalizationId: BigInt(1),
      goalKES: BigInt(100000),
      raisedKES: BigInt(0),
      status: "closed" as any,
      isPublic: true,
      createdAt: NOW,
      closedAt: NOW,
    }),
  contributeToCampaign: async () =>
    ok({
      id: BigInt(1),
      campaignId: BigInt(1),
      amountKES: BigInt(500),
      timestamp: NOW,
    }),
  listContributionsForCampaign: async () => [],

  // ---- Staff registration ----
  // Returns a RegistrationResult variant — #ok with the new staff request id
  // on success, or #err with a RegistrationError variant on failure
  // (#fieldError for missing/invalid fields, #duplicatePhone,
  // #duplicateNationalId, #weakPassword). The pushed credential is tagged
  // credentialKind "staff" so signInWithPassword routes the caller to the
  // staff interface. The frontend maps each variant to an inline English
  // string per the product spec.
  registerStaff: async (input: {
    staffRole: string;
    name: string;
    nationalId: string;
    phone: string;
  }) => {
    const phone = normalizePhone(input.phone);
    const nationalId = String(input.nationalId ?? "").trim();
    const name = String(input.name ?? "").trim();
    const staffRole = String(input.staffRole ?? "").trim();
    // Field-level validation — surface which field is invalid so the
    // frontend can render the message next to the offending input.
    if (!name) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: { field: "name", message: "Please enter your full name" },
        },
      };
    }
    if (!phone) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: {
            field: "phone",
            message: "Please enter your phone number",
          },
        },
      };
    }
    if (!nationalId) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: {
            field: "nationalId",
            message: "Please enter your national ID",
          },
        },
      };
    }
    if (!staffRole) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "fieldError" as const,
          fieldError: { field: "staffRole", message: "Please select a staff role" },
        },
      };
    }
    // Duplicate checks against the in-memory credential store.
    if (mockMemberCredentials.some((c) => c.phone === phone)) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "duplicatePhone" as const, message: "phone already registered" },
      };
    }
    if (mockMemberCredentials.some((c) => c.nationalId === nationalId)) {
      return {
        __kind__: "err" as const,
        err: {
          __kind__: "duplicateNationalId" as const,
          message: "national ID already registered",
        },
      };
    }
    const newId = BigInt(mockStaffRegistrations.length + 1);
    mockStaffRegistrations.push({
      id: newId,
      status: "pending",
      staffRole: input.staffRole,
      name: input.name,
      nationalId: input.nationalId,
      phone,
      submittedAt: NOW,
      reviewedAt: null,
      reviewedBy: null,
      principal: null,
    });
    // Master-admin bypass: when the canonical master credential
    // (Antony James · +254713053152, nationalId 22932481) registers as
    // staff, the backend auto-grants #admin at registration time and
    // returns the #masterAdminGranted variant instead of #ok. The
    // frontend branches on this to route the master straight to /admin
    // with the "Super-admin access granted" toast instead of
    // /staff/pending. Mirror that here so the bypass flow is
    // verifiable in mock mode.
    const isMasterBypass =
      phone === "+254713053152" && nationalId === "22932481";
    const resultVariant = isMasterBypass
      ? { __kind__: "masterAdminGranted" as const, masterAdminGranted: newId }
      : ok(newId);
    // Staff credentials default the password to the national ID (per the
    // product spec) and are tagged credentialKind "staff" so
    // signInWithPassword dispatches to the staff validator (phone +
    // national ID + password).
    mockMemberCredentials.push({
      phone,
      password: nationalId,
      nationalId,
      patientId: BigInt(0),
      // Carry the registered staff name so signInWithPassword returns the
      // operator's own name (e.g. "Antony James") in the MemberSession
      // instead of an empty string.
      name,
      credentialKind: "staff",
    });
    return resultVariant;
  },
  getMyStaffRegistration: async (phone: string | null) => {
    if (!phone) return err("notFound");
    const normalized = normalizePhone(phone);
    const record = mockStaffRegistrations.find((r) => r.phone === normalized);
    if (!record) return err("notFound");
    return ok({
      id: record.id,
      status: record.status as any,
      staffRole: record.staffRole as any,
      name: record.name,
      nationalId: record.nationalId,
      phone: record.phone,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      principal: record.principal,
    });
  },
  getStaffRegistrationStatus: async () =>
    ok({
      id: BigInt(1),
      name: "Staff User",
      phone: "+254700000000",
      staffRole: "admin" as any,
      status: "approved" as any,
      submittedAt: NOW,
    }),
  // Returns the actual pending records from mockStaffRegistrations so the
  // staff approval queue renders real content. Antony James is seeded as
  // approved (not pending), so he does not appear here; newly registered
  // staff (via registerStaff) start as pending and show up immediately.
  listPendingStaffRegistrations: async () =>
    mockStaffRegistrations
      .filter((r) => r.status === "pending")
      .map((r) => ({
        id: r.id,
        status: r.status as any,
        staffRole: r.staffRole as any,
        name: r.name,
        nationalId: r.nationalId,
        phone: r.phone,
        submittedAt: r.submittedAt,
        reviewedAt: r.reviewedAt,
        reviewedBy: r.reviewedBy,
        principal: r.principal,
      })),
  // Approve a pending staff registration. Mirrors the backend's admin
  // guard: only callers whose phone is in mockAdminPhones (Antony James
  // after bootstrap, plus any admin he subsequently approves) may approve.
  // On success, mutates the matching mockStaffRegistrations row to
  // "approved", records the reviewer, and adds the approved staff's phone
  // to mockAdminPhones so they inherit approval authority (per the product
  // spec: "Approved admins inherit approval authority"). Returns the
  // updated registration. A non-admin caller gets an #err variant.
  approveStaffRegistration: async (registrationId: any) => {
    const callerPhone = currentCallerPhone();
    if (!callerPhone || !mockAdminPhones.has(callerPhone)) {
      return err("notAuthorized");
    }
    const id = BigInt(registrationId);
    const record = mockStaffRegistrations.find((r) => r.id === id);
    if (!record) return err("notFound");
    record.status = "approved";
    record.reviewedAt = BigInt(Date.now());
    record.reviewedBy = callerPhone;
    // Approved admins inherit approval authority — add their phone so they
    // can approve subsequent registrations (normal admin chain).
    mockAdminPhones.add(record.phone);
    // Append an audit entry for the approve action. The approver name is
    // resolved from the caller's staff registration (falling back to the
    // phone) so the audit log shows a human-readable reviewer.
    const approveApproverName =
      mockStaffRegistrations.find((r) => r.phone === callerPhone)?.name ??
      callerPhone;
    mockStaffApprovalAuditLog.push({
      id: mockStaffApprovalAuditLog.length + 1,
      approverPrincipal: callerPhone,
      approverName: approveApproverName,
      targetPrincipal: record.principal ?? record.phone,
      targetName: record.name,
      targetPhone: record.phone,
      staffRole: record.staffRole,
      action: "approve",
      timestamp: Date.now(),
    });
    return ok({
      id: record.id,
      name: record.name,
      phone: record.phone,
      staffRole: record.staffRole as any,
      status: record.status as any,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      nationalId: record.nationalId,
      principal: record.principal,
    });
  },
  // Reject a pending staff registration. Same admin guard as approve. On
  // success, mutates the matching row to "rejected" and records the
  // reviewer. Rejected staff do NOT inherit approval authority (their
  // phone is not added to mockAdminPhones). Returns the updated
  // registration. A non-admin caller gets an #err variant.
  rejectStaffRegistration: async (registrationId: any) => {
    const callerPhone = currentCallerPhone();
    if (!callerPhone || !mockAdminPhones.has(callerPhone)) {
      return err("notAuthorized");
    }
    const id = BigInt(registrationId);
    const record = mockStaffRegistrations.find((r) => r.id === id);
    if (!record) return err("notFound");
    record.status = "rejected";
    record.reviewedAt = BigInt(Date.now());
    record.reviewedBy = callerPhone;
    // Append an audit entry for the reject action.
    const rejectApproverName =
      mockStaffRegistrations.find((r) => r.phone === callerPhone)?.name ??
      callerPhone;
    mockStaffApprovalAuditLog.push({
      id: mockStaffApprovalAuditLog.length + 1,
      approverPrincipal: callerPhone,
      approverName: rejectApproverName,
      targetPrincipal: record.principal ?? record.phone,
      targetName: record.name,
      targetPhone: record.phone,
      staffRole: record.staffRole,
      action: "reject",
      timestamp: Date.now(),
    });
    return ok({
      id: record.id,
      name: record.name,
      phone: record.phone,
      staffRole: record.staffRole as any,
      status: record.status as any,
      submittedAt: record.submittedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      nationalId: record.nationalId,
      principal: record.principal,
    });
  },
  // List the staff approval audit log, newest first (sorted by id descending).
  // Returns the in-memory mockStaffApprovalAuditLog array as-is (the mock
  // runs in JS so id/timestamp are plain numbers; the consuming UI casts to
  // bigint if needed for display parity with the backend type).
  listStaffApprovalAuditLog: async () =>
    [...mockStaffApprovalAuditLog].sort((a, b) => b.id - a.id),
  // Revoke admin authority. Super-admin-only: only Antony James (phone
  // +254713053152, national ID 22932481) may revoke. Demotes the target admin
  // back to pending (per the product spec: "Revoked admins are demoted back
  // to pending, not fully removed, so they can be re-approved later") and
  // removes them from mockAdminPhones so they lose approval authority.
  // Appends a StaffApprovalAuditEntry with action='revoke'. Returns a string
  // status: 'notSuperAdmin' | 'cannotRevokeSelf' | 'notFound' | 'notAnAdmin'
  // | 'success'.
  revokeAdminAuthority: async (nationalId: string, targetPhone: string) => {
    const callerPhone = currentCallerPhone();
    // (a) Super-admin guard: only Antony James may revoke.
    if (normalizePhone(callerPhone) !== "+254713053152" || nationalId !== "22932481") {
      return "notSuperAdmin";
    }
    // (b) Prevent self-revoke.
    if (targetPhone === callerPhone) {
      return "cannotRevokeSelf";
    }
    // (c) Find the target staff registration by phone.
    const target = mockStaffRegistrations.find((r) => r.phone === targetPhone);
    if (!target) {
      return "notFound";
    }
    // (d) Only admins can be revoked.
    if (target.staffRole !== "admin") {
      return "notAnAdmin";
    }
    // (e) Remove from the admin phones set — they lose approval authority.
    mockAdminPhones.delete(targetPhone);
    // (f) Demote back to pending so they can be re-approved later. Clear the
    // review metadata so the registration looks un-reviewed.
    target.status = "pending";
    target.reviewedAt = null;
    target.reviewedBy = null;
    // (g) Append the audit entry.
    mockStaffApprovalAuditLog.push({
      id: mockStaffApprovalAuditLog.length + 1,
      approverPrincipal: "master",
      approverName: "Antony James",
      targetPrincipal: target.principal ?? target.phone,
      targetName: target.name,
      targetPhone: target.phone,
      staffRole: target.staffRole,
      action: "revoke",
      timestamp: Date.now(),
    });
    // (h) Success.
    return "success";
  },
  // List approved staff registrations that are admins — used by the
  // super-admin revoke UI to enumerate which admins can be revoked. Filters
  // mockStaffRegistrations to status === 'approved' AND staffRole === 'admin'.
  listApprovedStaffRegistrations: async () =>
    mockStaffRegistrations
      .filter((r) => r.status === "approved" && r.staffRole === "admin")
      .map((r) => ({
        id: r.id,
        status: r.status as any,
        staffRole: r.staffRole as any,
        name: r.name,
        nationalId: r.nationalId,
        phone: r.phone,
        submittedAt: r.submittedAt,
        reviewedAt: r.reviewedAt,
        reviewedBy: r.reviewedBy,
        principal: r.principal,
      })),

  // ---- ERP ----
  listEmployees: async () => [],
  getEmployee: async () => null,
  onboardEmployee: async () =>
    ok({
      id: BigInt(1),
      name: "Employee One",
      role: "doctor" as any,
      email: "emp@phelp.health",
      salaryKES: BigInt(120000),
      department: "Clinical",
      active: true,
      hiredAt: NOW,
    }),
  assignEmployeeRole: async () =>
    ok({
      id: BigInt(1),
      name: "Employee One",
      role: "doctor" as any,
      email: "emp@phelp.health",
      salaryKES: BigInt(120000),
      department: "Clinical",
      active: true,
      hiredAt: NOW,
    }),
  addBenefit: async () =>
    ok({
      id: BigInt(1),
      employeeId: BigInt(1),
      benefitType: "health",
      description: "Health insurance",
      valueKES: BigInt(50000),
    }),
  createPayroll: async () =>
    ok({
      id: BigInt(1),
      employeeId: BigInt(1),
      period: "2026-07",
      grossKES: BigInt(120000),
      deductionsKES: BigInt(20000),
      netKES: BigInt(100000),
      paidAt: NOW,
    }),
  createPerformanceReview: async () =>
    ok({
      id: BigInt(1),
      employeeId: BigInt(1),
      period: "2026-Q2",
      rating: BigInt(4),
      comments: "Strong performance",
      reviewedAt: NOW,
    }),
  setBudget: async () =>
    ok({
      id: BigInt(1),
      department: "Clinical",
      period: "2026-07",
      allocatedKES: BigInt(1000000),
      spentKES: BigInt(0),
    }),
  setSalesTarget: async () =>
    ok({
      id: BigInt(1),
      employeeId: BigInt(1),
      period: "2026-Q3",
      quotaKES: BigInt(500000),
      realizedKES: BigInt(0),
    }),
  onboardSalesClient: async () =>
    ok({
      id: BigInt(1),
      name: "Acme Corp",
      contact: "info@acme.co.ke",
      region: "Nairobi",
      status: "prospective" as any,
      onboardedBy: BigInt(1),
      createdAt: NOW,
    }),
  createKRATaxFiling: async () =>
    ok({
      id: BigInt(1),
      period: "2026-06",
      filingType: "VAT",
      amountKES: BigInt(150000),
      status: "filed" as any,
      filedAt: NOW,
    }),
  createMarketingCampaign: async () =>
    ok({
      id: BigInt(1),
      name: "Summer Wellness",
      channel: "social",
      budgetKES: BigInt(200000),
      targetKES: BigInt(1000000),
      realizedKES: BigInt(0),
      startDate: NOW,
    }),
  addLedgerEntry: async () =>
    ok({
      id: BigInt(1),
      account: "Operations",
      description: "Sample ledger entry",
      debitKES: BigInt(0),
      creditKES: BigInt(1000),
      timestamp: NOW,
    }),

  // ---- Chat helpdesk (shared inbox) ----
  listInbox: async () => sampleInbox,
  getConversation: async (conversationId: any) =>
    sampleConversationViews.find(
      (v) => v.conversation.id.toString() === conversationId.toString(),
    ) ?? null,
  sendCustomerMessage: async (conversationId: any, body: string) => {
    const msg = {
      id: BigInt(Date.now()),
      conversationId,
      author: "customer" as any,
      authorName: "Amani Otieno",
      body,
      category: "general" as any,
      sentAt: BigInt(Date.now()),
      readByStaff: false,
    };
    sampleMessages.push(msg);
    return msg;
  },
  sendStaffMessage: async (conversationId: any, body: string, category: any) => {
    const msg = {
      id: BigInt(Date.now()),
      conversationId,
      author: "agent" as any,
      authorName: "Case Handler",
      body,
      category,
      sentAt: BigInt(Date.now()),
      readByStaff: true,
    };
    sampleMessages.push(msg);
    return msg;
  },
  startConversation: async (input: any) => {
    const id = BigInt(Date.now());
    const conv = {
      id,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      category: input.category,
      subject: input.subject,
      lastMessagePreview: input.body,
      lastMessageAt: BigInt(Date.now()),
      unreadCount: BigInt(0),
      createdAt: BigInt(Date.now()),
      messages: [],
    };
    sampleInbox.unshift({
      id,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      category: input.category,
      subject: input.subject,
      lastMessagePreview: input.body,
      lastMessageAt: BigInt(Date.now()),
      unreadCount: BigInt(0),
    });
    return conv;
  },
  assignConversation: async (conversationId: any) => {
    const conv = sampleConversationViews.find(
      (v) => v.conversation.id.toString() === conversationId.toString(),
    );
    return conv?.conversation ?? sampleConversationViews[0].conversation;
  },

  // ---- AI help assistant ----
  // Mirrors NewFeaturesActor.askHelpAssistant(message) in types/new-features.ts.
  // Returns a Candid Result variant ({__kind__:'ok', ok: string} | {__kind__:'err',
  // err: string}) — NOT a plain string, to match the typed contract. The mock
  // returns a canned helpful response about Phelp Health app features so the
  // chat widget's AI assistant renders a realistic reply in dev/visual mode.
  // Callable by any caller including anonymous.
  askHelpAssistant: async (_message: string) =>
    ok(
      "I am the Phelp Health help assistant. I can help you with registration, booking a service, using the triage feature, understanding your bills, and finding features in the app. What would you like to know?",
    ),

  // ---- Access control / roles ----
  // Returns the caller's UserRole. The mock tracks admin state per-phone in
  // mockAdminPhones (seeded empty; Antony James's phone is added by
  // bootstrapMasterAdmin on his first sign-in). A caller whose phone is in
  // mockAdminPhones gets #admin; otherwise #user. The "current caller" is
  // resolved via currentCallerPhone() — a module-level mutable slot set by
  // signInWithPassword (the phone-auth path) so subsequent role queries in
  // the same session reflect the right caller. When no phone session is
  // active (II path or pre-sign-in), falls back to #user.
  getCallerUserRole: async () => {
    const phone = currentCallerPhone();
    if (phone && mockAdminPhones.has(phone)) {
      return "admin" as any;
    }
    return "user" as any;
  },
  isCallerAdmin: async () => {
    const phone = currentCallerPhone();
    return !!(phone && mockAdminPhones.has(phone));
  },
  assignCallerUserRole: async () => undefined,

  // ---- OQL ----
  schema: async () => JSON.stringify({ tables: [] }),
  execute: async () => ({ hasMore: false, rows: [] }),

  // ---- HTTP transform (triage) ----
  triageHttpTransform: async () => ({
    status: BigInt(200),
    body: new Uint8Array(),
    headers: [],
  }),

  // ---- II sign-in stubs ----
  _internet_identity_sign_in_start: async () => new Uint8Array(),
  _internet_identity_sign_in_finish: async () => ({ __kind__: "ok", ok: null }),
  _initialize_access_control: async () => undefined,

  // ---- Internal state accessors (return empty) ----
  __accessControlState: async () => ({}),
  __ambulances: async () => [],
  __bedBoard: async () => [],
  __benefits: async () => [],
  __budgets: async () => [],
  __calls: async () => [],
  __campaigns: async () => [],
  __caseEvents: async () => [],
  __cases: async () => [],
  __contributions: async () => [],
  __dispatches: async () => [],
  __doctors: async () => [],
  __employees: async () => [],
  __escalations: async () => [],
  __hospitalizations: async () => [],
  __hospitals: async () => [],
  __kraFilings: async () => [],
  __ledger: async () => [],
  __marketingCampaigns: async () => [],
  __nextAllocationId: async () => BigInt(1),
  __nextAmbulanceId: async () => BigInt(1),
  __nextBenefitId: async () => BigInt(1),
  __nextBudgetId: async () => BigInt(1),
  __nextCallId: async () => BigInt(1),
  __nextCampaignId: async () => BigInt(1),
  __nextCaseEventId: async () => BigInt(1),
  __nextCaseId: async () => BigInt(1),
  __nextContributionId: async () => BigInt(1),
  __nextDispatchId: async () => BigInt(1),
  __nextDoctorId: async () => BigInt(1),
  __nextEmployeeId: async () => BigInt(1),
  __nextEscalationId: async () => BigInt(1),
  __nextHospitalId: async () => BigInt(1),
  __nextHospitalizationId: async () => BigInt(1),
  __nextKraFilingId: async () => BigInt(1),
  __nextLedgerId: async () => BigInt(1),
  __nextMarketingCampaignId: async () => BigInt(1),
  __nextPatientId: async () => BigInt(1),
  __nextPayrollId: async () => BigInt(1),
  __nextPharmacyId: async () => BigInt(1),
  __nextPreAdmissionId: async () => BigInt(1),
  __nextPrescriptionId: async () => BigInt(1),
  __nextReviewId: async () => BigInt(1),
  __nextSalesClientId: async () => BigInt(1),
  __nextSalesTargetId: async () => BigInt(1),
  __nextStaffRequestId: async () => BigInt(1),
  __nextSubscriptionId: async () => BigInt(1),
  __nextTriageSessionId: async () => BigInt(1),
  __patients: async () => [],
  __patientsByPrincipal: async () => [],
  __payroll: async () => [],
  __performanceReviews: async () => [],
  __pharmacies: async () => [],
  __pharmacyAllocations: async () => [],
  __preAdmissions: async () => [],
  __prescriptions: async () => [],
  __salesClients: async () => [],
  __salesTargets: async () => [],
  __staffRegistrationRequests: async () => [],
  __subscriptions: async () => [],
  __subscriptionsByPatient: async () => [],
  __triageSessions: async () => [],

  /* ================================================================ */
  /* SHA HIE compliance domain (ShaHieActor in types/new-features.ts)  */
  /* ================================================================ */
  // Sample data (MOCK_PRINCIPAL, shaConsents, shaAuditEntries, shaDsars,
  // shaHieCredentials, shaInterventionCodes, shaClaims) is declared at
  // module scope above — object literals cannot contain const declarations.

  // ---- Consent registry ----
  grantConsent: async (input: any) => {
    const record = {
      id: BigInt(Date.now()),
      patientId: input?.patientId ?? BigInt(1),
      patientName: "Amani Otieno",
      purpose: input?.purpose ?? "claimsSubmission",
      status: "active" as const,
      grantedAt: BigInt(Date.now()),
      grantedBy: MOCK_PRINCIPAL,
      expiresAt: input?.expiresAt,
      note: input?.note,
    };
    shaConsents.push(record);
    return record;
  },
  revokeConsent: async (consentId: any, note?: string) => {
    const id = BigInt(consentId);
    const record = shaConsents.find((c) => c.id === id);
    if (record) {
      record.status = "revoked";
      record.revokedAt = BigInt(Date.now());
      if (note) record.note = note;
    }
    return record ?? shaConsents[0];
  },
  listConsents: async (filter?: any) => {
    let rows = shaConsents;
    if (filter?.patientId) {
      rows = rows.filter((c) => c.patientId === BigInt(filter.patientId));
    }
    if (filter?.purpose) {
      rows = rows.filter((c) => c.purpose === filter.purpose);
    }
    if (filter?.status) {
      rows = rows.filter((c) => c.status === filter.status);
    }
    return rows;
  },
  getMyConsentHistory: async () =>
    shaConsents
      .filter((c) => c.patientId === BigInt(1))
      .map((consent) => ({
        consent,
        auditEvents: shaAuditEntries.filter(
          (a) =>
            a.patientId === consent.patientId &&
            (a.action === "consentGrant" || a.action === "consentRevoke") &&
            a.purpose === consent.purpose,
        ),
      })),

  // ---- Audit log ----
  listAuditEntries: async (filter?: any) => {
    let rows = shaAuditEntries;
    if (filter?.action) {
      rows = rows.filter((a) => a.action === filter.action);
    }
    if (filter?.patientId) {
      rows = rows.filter((a) => a.patientId === BigInt(filter.patientId));
    }
    if (filter?.actor) {
      rows = rows.filter((a) =>
        a.actorLabel.toLowerCase().includes(String(filter.actor).toLowerCase()),
      );
    }
    return rows;
  },

  // ---- Data-subject access requests ----
  createDsar: async (input: any) => {
    const record = {
      id: BigInt(Date.now()),
      patientId: BigInt(1),
      patientName: "Amani Otieno",
      requestType: input?.requestType ?? "consentHistory",
      status: "open" as const,
      requestedAt: BigInt(Date.now()),
      detail: input?.detail ?? "",
    };
    shaDsars.push(record);
    return record;
  },
  fulfillDsar: async (dsarId: any) => {
    const id = BigInt(dsarId);
    const record = shaDsars.find((d) => d.id === id);
    if (record) {
      record.status = "fulfilled";
      record.fulfilledAt = BigInt(Date.now());
    }
    return record ?? shaDsars[0];
  },
  listMyDsars: async () =>
    shaDsars.filter((d) => d.patientId === BigInt(1)),

  // ---- Compliance dashboard ----
  getComplianceSummary: async () => ({
    totalPatients: BigInt(48),
    patientsWithActiveConsent: BigInt(41),
    consentCoveragePercent: 85.4,
    auditEntryCount: BigInt(shaAuditEntries.length),
    pendingClaims: BigInt(
      shaClaims.filter((c) =>
        ["draft", "active", "submitted", "accepted"].includes(c.status),
      ).length,
    ),
    rejectedClaims: BigInt(
      shaClaims.filter((c) => c.status === "rejected").length,
    ),
    paidClaims: BigInt(shaClaims.filter((c) => c.status === "paid").length),
    hieHealth: "operational" as const,
    // DHA production-readiness checklist is inlined here — there is no
    // separate getDhaReadiness endpoint on ShaHieActor.
    dhaReadiness: [
      {
        key: "clientRegistry",
        label: "Client Registry (CR)",
        description: "SHA member lookup by member number / national ID.",
        completionPercent: 92,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        key: "facilityRegistry",
        label: "Facility Registry (FR)",
        description: "KMHFL facility code + verification lookup.",
        completionPercent: 88,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 5 * 60 * 60 * 1000),
      },
      {
        key: "healthWorkerRegistry",
        label: "Health Worker Registry (HWR)",
        description: "Practitioner licence + cadre verification.",
        completionPercent: 80,
        level: "degraded" as const,
        lastVerifiedAt: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
      },
      {
        key: "eligibility",
        label: "Eligibility Check",
        description: "Real-time SHA scheme eligibility + cover balance.",
        completionPercent: 95,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 30 * 60 * 1000),
      },
      {
        key: "claims",
        label: "Claims Lifecycle (FHIR R4)",
        description: "Preauth + claim submission, polling, adjudication.",
        completionPercent: 78,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 3 * 60 * 60 * 1000),
      },
      {
        key: "consentRegistry",
        label: "Consent Registry (DHA §24)",
        description: "Per-purpose consent grant / revoke with audit trail.",
        completionPercent: 100,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 1 * 60 * 60 * 1000),
      },
      {
        key: "auditLog",
        label: "Audit Log (DHA §28)",
        description: "Immutable HIE action audit trail with 7-year retention.",
        completionPercent: 100,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 10 * 60 * 1000),
      },
      {
        key: "dsar",
        label: "DSAR Workflow (DHA §30)",
        description: "Data-subject access request intake + fulfillment.",
        completionPercent: 90,
        level: "operational" as const,
        lastVerifiedAt: BigInt(Date.now() - 4 * 60 * 60 * 1000),
      },
    ],
    windowStart: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
    generatedAt: BigInt(Date.now()),
  }),

  // ---- HIE credentials ----
  // getHieCredentialsMasked returns the HieCredentials shape (no
  // clientSecret / accessToken). setHieCredentials persists the raw secret
  // server-side and returns the same masked shape on success.
  getHieCredentialsMasked: async (environment: any) =>
    shaHieCredentials[environment as "sandbox" | "uat" | "production"] ?? null,
  setHieCredentials: async (input: any) => {
    const env = input.environment as "sandbox" | "uat" | "production";
    const updated = {
      environment: env,
      clientId: input.clientId ?? "",
      tokenUrl: input.tokenUrl ?? "",
      apiBaseUrl: input.apiBaseUrl ?? "",
      hasToken: false,
      lastRefreshAt: undefined,
      tokenExpiresAt: undefined,
    };
    shaHieCredentials[env] = updated;
    return updated;
  },
  refreshToken: async (environment: any) => {
    const env = (environment ?? "sandbox") as
      | "sandbox"
      | "uat"
      | "production";
    const creds = shaHieCredentials[env];
    const now = BigInt(Date.now());
    const expiresAt = BigInt((Date.now() + 3600 * 1000) * 1_000_000);
    if (creds) {
      creds.hasToken = true;
      creds.lastRefreshAt = now;
      creds.tokenExpiresAt = expiresAt;
    }
    return {
      __kind__: "ok" as const,
      ok: {
        environment: env,
        clientId: creds?.clientId ?? "phelp-sandbox-client",
        tokenUrl:
          creds?.tokenUrl ?? "https://sandbox-auth.sha.go.ke/oauth2/token",
        apiBaseUrl:
          creds?.apiBaseUrl ?? "https://sandbox-api.sha.go.ke",
        hasToken: true,
        tokenExpiresAt: expiresAt,
        lastRefreshAt: now,
      },
    };
  },
  getHieHealthStatus: async () => ({
    environment: "sandbox" as const,
    lastTokenRefresh: BigInt(Date.now() - 25 * 60 * 1000) * 1_000_000n,
    lastSuccessfulRegistryCall: BigInt(Date.now() - 12 * 60 * 1000) * 1_000_000n,
    lastClaimSubmissionOutcome: "accepted",
    lastClaimSubmissionAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000) * 1_000_000n,
    isReachable: true,
  }),

  // ---- DHA / AfyaLink credentials ----
  // In-memory sample DHA settings. Secrets are masked unless the
  // corresponding reveal flag is true on the read call (mirrors the
  // backend reveal-on-demand contract). setDhaSettings replaces the
  // record and returns the masked view.
  dhaSettingsStore: {
    clientId: "afyalink-client-prod-7f3a",
    clientSecret: "super-secret-client-secret-value",
    basicAuthAgent: "AfyaLink",
    basicAuthUsername: "phelp-integrator",
    basicAuthPassword: "basic-auth-pw-9c2e",
    rsaPublicKey:
      "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu1SU...\n-----END PUBLIC KEY-----",
    rsaPrivateKey:
      "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ...\n-----END PRIVATE KEY-----",
  } as any,
  getDhaSettings: async (
    revealClientSecret: boolean,
    revealBasicAuthPassword: boolean,
    revealRsaPrivateKey: boolean,
  ) => {
    const s = (mockBackend as any).dhaSettingsStore;
    const mask = (v: string) => "••••••••";
    return {
      clientId: s.clientId,
      clientSecret: revealClientSecret ? s.clientSecret : mask(s.clientSecret),
      basicAuthAgent: s.basicAuthAgent,
      basicAuthUsername: s.basicAuthUsername,
      basicAuthPassword: revealBasicAuthPassword
        ? s.basicAuthPassword
        : mask(s.basicAuthPassword),
      rsaPublicKey: s.rsaPublicKey,
      rsaPrivateKey: revealRsaPrivateKey ? s.rsaPrivateKey : mask(s.rsaPrivateKey),
      revealClientSecret,
      revealBasicAuthPassword,
      revealRsaPrivateKey,
    };
  },
  setDhaSettings: async (input: any) => {
    (mockBackend as any).dhaSettingsStore = { ...input };
    // Contract: use-dha-afyalink.ts:82-86 expects a Result variant
    // {__kind__:'ok', ok:DhaSettingsView} | {__kind__:'err', err:string}.
    // The masked view mirrors getDhaSettings' masking behavior.
    return {
      __kind__: "ok" as const,
      ok: {
        clientId: input.clientId,
        clientSecret: "••••••••",
        basicAuthAgent: input.basicAuthAgent,
        basicAuthUsername: input.basicAuthUsername,
        basicAuthPassword: "••••••••",
        rsaPublicKey: input.rsaPublicKey,
        rsaPrivateKey: "••••••••",
        revealClientSecret: false,
        revealBasicAuthPassword: false,
        revealRsaPrivateKey: false,
      },
    };
  },
  testDhaConnection: async () => ({
    success: true,
    method: "tokenAuth" as const,
    message: "Token Auth handshake succeeded — 200 OK from /oauth2/token.",
  }),
  dhaCallback: async (payload: any) => ({
    accepted: true,
    detail: `Callback accepted (signature ${
      payload?.signature ? "verified" : "absent — accepted without signature"
    }).`,
  }),
  listDhaNotifications: async () => [
    {
      id: BigInt(3001),
      payload:
        '{"event":"claim.status","claimReference":"SHA-CLAIM-000001","status":"accepted","approvedAmount":42000}',
      verified: true,
      receivedAt: BigInt(Date.now() - 18 * 60 * 1000),
    },
    {
      id: BigInt(3002),
      payload:
        '{"event":"eligibility.check","memberNumber":"SHA-2025-009911","eligible":true}',
      verified: true,
      receivedAt: BigInt(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: BigInt(3003),
      payload:
        '{"event":"claim.status","claimReference":"SHA-CLAIM-000003","status":"rejected"}',
      verified: false,
      receivedAt: BigInt(Date.now() - 6 * 60 * 60 * 1000),
    },
  ],

  // ---- Registry lookups ----
  // Client-registry lookup. Mirrors the real backend.d.ts binding: takes
  // (environment, identifier) and returns a Result variant. The mock
  // returns a verified member for the known identifier "SHA-2025-009911"
  // and a notFound error variant for anything else, so the lookup UI can
  // exercise the found / not-found states during visual QA.
  lookupClientRegistry: async (
    _environment: "sandbox" | "uat" | "production",
    identifier: string,
  ) => {
    const id = String(identifier ?? "").trim();
    if (id === "SHA-2025-009911") {
      return {
        __kind__: "ok" as const,
        ok: {
          found: true,
          memberNumber: id,
          fullName: "Amani Otieno",
          dateOfBirth: "1992-04-18",
          gender: "male" as const,
          scheme: "sha" as const,
          status: "active" as const,
        },
      };
    }
    return {
      __kind__: "err" as const,
      err: {
        __kind__: "notFound",
        httpStatus: 404,
        reason: "Not found",
      } as any,
    };
  },
  // Facility-registry lookup. Mirrors the real backend.d.ts binding: takes
  // (environment, fid) and returns a Result variant. The mock returns a
  // verified facility for KNH-001, an unverified one for AGAK-002, and an
  // empty (not-found) result for any other code so the HospitalizationPage
  // lookup section can exercise the verified / unverified / not-found
  // states during visual QA.
  lookupFacilityRegistry: async (
    _environment: "sandbox" | "uat" | "production",
    fid: string,
  ) => {
    const code = String(fid ?? "").trim();
    if (code === "KNH-001") {
      return {
        __kind__: "ok" as const,
        ok: {
          fid: code,
          facilityName: "Kenyatta National Hospital",
          region: "Nairobi",
          facilityLevel: "National Referral",
          kephLevel: "Level 6",
          verifiedAt: BigInt(Date.now() - 12 * 24 * 3600 * 1000) * 1_000_000n,
        },
      };
    }
    if (code === "AGAK-002") {
      return {
        __kind__: "ok" as const,
        ok: {
          fid: code,
          facilityName: "Aga Khan University Hospital",
          region: "Nairobi",
          facilityLevel: "Tertiary",
          kephLevel: "Level 5",
          verifiedAt: 0n,
        },
      };
    }
    // Unknown code — return an empty ok so the page treats it as not-found
    // (no facilityName and no region), matching the page's heuristic.
    return {
      __kind__: "ok" as const,
      ok: {
        fid: code,
        facilityName: "",
        region: "",
        facilityLevel: "",
        kephLevel: "",
        verifiedAt: 0n,
      },
    };
  },
  lookupHealthWorkerRegistry: async (
    _environment: HieEnvironment,
    puid: string,
  ) => {
    if (puid === "KMP-001") {
      return {
        __kind__: "ok" as const,
        ok: {
          found: true,
          licenceNumber: puid,
          workerName: "Dr. Wanjiru Kamau",
          cadre: "Medical Officer",
          specialty: "General Practice",
          facilityCode: "KNH-001",
          registrationStatus: "active" as const,
        },
      };
    }
    return { __kind__: "ok" as const, ok: { found: false } };
  },

  // ---- ICD-11 + intervention codes ----
  searchIcd11: async (query: string) => {
    const q = String(query ?? "").toLowerCase();
    const catalog: Array<{
      code: string;
      parentId?: string;
      title: string;
      description?: string;
      isLeaf: boolean;
    }> = [
      {
        code: "CA40",
        parentId: "CA00",
        title: "Hypertensive disorders",
        description: "Disorders characterised by elevated blood pressure.",
        isLeaf: false,
      },
      {
        code: "BA00",
        parentId: "BA00",
        title: "Cholera",
        description: "Acute diarrhoeal disease caused by Vibrio cholerae.",
        isLeaf: true,
      },
      {
        code: "XH0FJ0",
        parentId: "CA40",
        title: "Hypertensive heart disease",
        description: "Heart disease secondary to hypertension.",
        isLeaf: true,
      },
      {
        code: "MD90",
        parentId: "MD00",
        title: "Type 2 diabetes mellitus",
        description: "Non-insulin-dependent diabetes mellitus.",
        isLeaf: true,
      },
      {
        code: "NA01",
        parentId: "NA00",
        title: "Migraine",
        description: "Recurrent moderate-to-severe headache disorder.",
        isLeaf: true,
      },
    ];
    const matches = q
      ? catalog.filter(
          (c) =>
            c.code.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            (c.description ?? "").toLowerCase().includes(q),
        )
      : catalog;
    return {
      query: String(query ?? ""),
      total: matches.length,
      codes: matches,
    };
  },
  validateIcd11Code: async (code: string) => {
    const result = await (mockBackend as any).searchIcd11(code);
    return result.codes.find(
      (c: any) => c.code.toLowerCase() === String(code).toLowerCase(),
    ) ?? null;
  },
  listInterventionCodes: async () => shaInterventionCodes,
  addInterventionCode: async (input: any) => {
    const record = {
      id: BigInt(Date.now()),
      code: input?.code ?? "INT-NEW",
      description: input?.description ?? "",
      tariffKES: BigInt(input?.tariffKES ?? 0),
      category: input?.category ?? "General",
      active: input?.active ?? true,
      createdAt: BigInt(Date.now()),
    };
    shaInterventionCodes.push(record);
    return record;
  },

  // ---- Eligibility ----
  checkEligibility: async (input: any) => ({
    patientId: BigInt(input?.patientId ?? 1),
    patientName: "Amani Otieno",
    memberNumber: input?.memberNumber ?? "SHA-2025-009911",
    scheme: "sha" as const,
    eligible: true,
    coverLimitKES: BigInt(500000),
    coverRemainingKES: BigInt(455000),
    benefitPeriodEnd: "2027-06-30",
    checkedAt: BigInt(Date.now()),
  }),

  // ---- Claims lifecycle ----
  createShaClaim: async (input: any) => {
    const ref = `SHA-CLAIM-${String(shaClaims.length + 1).padStart(6, "0")}`;
    const record = {
      claimReference: ref,
      patientId: BigInt(input?.patientId ?? 1),
      patientName: "Amani Otieno",
      memberNumber: "SHA-2025-009911",
      facilityCode: input?.facilityCode ?? "KNH-001",
      facilityName: "Kenyatta National Hospital",
      type: input?.type ?? "preauth",
      status: "draft" as const,
      diagnosisCodes: input?.diagnosisCodes ?? [],
      interventionCodes: input?.interventionCodes ?? [],
      totalClaimedKES: BigInt(input?.totalClaimedKES ?? 0),
      hospitalizationId: input?.hospitalizationId,
      caseId: input?.caseId,
      fhirBundle: JSON.stringify({
        resourceType: "Claim",
        id: ref,
        status: "draft",
        patient: { reference: `Patient/${input?.patientId ?? 1}` },
        total: { value: Number(input?.totalClaimedKES ?? 0), currency: "KES" },
      }),
      createdAt: BigInt(Date.now()),
      statusHistory: [
        { status: "draft" as const, timestamp: BigInt(Date.now()) },
      ],
    };
    shaClaims.push(record as any);
    return record;
  },
  submitShaClaim: async (claimReference: string) => {
    const record = shaClaims.find((c) => c.claimReference === claimReference);
    if (record) {
      record.status = "submitted";
      record.submittedAt = BigInt(Date.now());
      record.submissionResponse = JSON.stringify({
        claimReference,
        status: "submitted",
        message: "Claim accepted by HIE for adjudication.",
      });
      record.statusHistory.push({
        status: "submitted",
        timestamp: BigInt(Date.now()),
        detail: "Submitted to SHA HIE.",
      });
    }
    return record ?? shaClaims[0];
  },
  submitPreauth: async (input: any) => {
    const record = shaClaims.find(
      (c) => c.claimReference === input?.claimReference,
    );
    if (record) {
      record.status = "submitted";
      record.submittedAt = BigInt(Date.now());
      record.submissionResponse = JSON.stringify({
        claimReference: input.claimReference,
        status: "submitted",
        message: "Preauth submitted for adjudication.",
      });
      record.statusHistory.push({
        status: "submitted",
        timestamp: BigInt(Date.now()),
        detail: "Preauth submitted to SHA HIE.",
      });
    }
    return record ?? shaClaims[0];
  },
  pollShaClaimStatus: async (claimReference: string) => {
    const record = shaClaims.find((c) => c.claimReference === claimReference);
    if (record && record.status === "submitted") {
      record.status = "accepted";
      record.adjudicatedAt = BigInt(Date.now());
      record.approvedKES = record.totalClaimedKES;
      record.patientOwesKES = BigInt(0);
      record.statusHistory.push({
        status: "accepted",
        timestamp: BigInt(Date.now()),
        detail: "Adjudication complete — approved in full.",
      });
    }
    return record ?? shaClaims[0];
  },
  getShaClaim: async (claimReference: string) =>
    shaClaims.find((c) => c.claimReference === claimReference) ?? null,
  listShaClaims: async (filter?: any) => {
    let rows = shaClaims;
    if (filter?.status) {
      rows = rows.filter((c) => c.status === filter.status);
    }
    if (filter?.facilityCode) {
      rows = rows.filter((c) => c.facilityCode === filter.facilityCode);
    }
    if (filter?.patientId) {
      rows = rows.filter((c) => c.patientId === BigInt(filter.patientId));
    }
    return rows.map((c) => ({
      claimReference: c.claimReference,
      patientId: c.patientId,
      patientName: c.patientName,
      facilityName: c.facilityName,
      type: c.type,
      status: c.status,
      totalClaimedKES: c.totalClaimedKES,
      approvedKES: c.approvedKES,
      createdAt: c.createdAt,
      submittedAt: c.submittedAt,
    }));
  },
  /* ================================================================ */
  /* Settlement domain (NewFeaturesActor in types/new-features.ts)     */
  /* ================================================================ */
  // Sample data (settlementPoolReserve, settlementTransactions,
  // settlementAllowances, settlementAssetStatus,
  // settlementReadinessChecklist) is declared at module scope above —
  // object literals cannot contain const declarations.
  //
  // Read-only by design — no mutation methods are mirrored. Settlements
  // are triggered by auditable domain events on the backend, not by
  // frontend admin buttons.

  // ---- Pool + per-account balance ----
  settlementBalance: async (_account: any) =>
    settlementPoolReserve.currentBalanceKES,
  poolBalance: async () => settlementPoolReserve,

  // ---- Transactions ----
  settlementTransactionHistory: async (account: any) => {
    const owner = account?.owner;
    if (!owner) return [];
    return settlementTransactions.filter(
      (t) =>
        t.fromAccount.owner === owner || t.toAccount.owner === owner,
    );
  },
  listAllSettlementTransactions: async (limit: any) =>
    settlementTransactions.slice(
      0,
      Number(BigInt(limit ?? settlementTransactions.length)),
    ),

  // ---- Allowances ----
  getAllowanceStatus: async (owner: any) =>
    settlementAllowances.filter((a) => a.owner === owner),

  // ---- Asset status ----
  getSettlementAssetStatus: async () => settlementAssetStatus,

  // ---- Readiness checklist ----
  getSettlementReadinessChecklist: async () => settlementReadinessChecklist,

  /* ================================================================ */
  /* AI provider configuration (AiConfigStatus)                        */
  /* ================================================================ */
  // In-memory store for the AI provider key. Seeded unset so the status
  // card renders the "key not set" empty state on first load.
  getAiConfigStatus: async () => mockAiConfigStore.status,
  setAiConfig: async (request: any) => {
    const rawKey = String(request?.apiKey ?? "");
    const masked =
      rawKey.length > 4 ? `••••${rawKey.slice(-4)}` : "••••";
    mockAiConfigStore.status = {
      isSet: true,
      maskedKey: masked,
      // AiProvider is a string enum (caffeine = "caffeine"); the backend is
      // Caffeine-AI-only, so the mock always reports caffeine as active.
      provider: "caffeine" as any,
      model: request?.model ?? "caffeine-built-in",
    };
    // Persist the RAW key so generateDiagnosis can build the OpenAI
    // Authorization Bearer header. The masked key is for display only.
    mockAiConfigStore.apiKey = rawKey;
    // The in-memory store mirrors the real backend's stable storage within
    // this mock session. No localStorage persistence — the key is never
    // written to the browser.
    return { __kind__: "ok", ok: mockAiConfigStore.status };
  },
  clearAiConfig: async () => {
    mockAiConfigStore.status = {
    isSet: false,
      maskedKey: "",
      provider: "caffeine" as any,
      model: "caffeine-built-in",
    };
    mockAiConfigStore.apiKey = "";
    // The in-memory store mirrors the real backend's stable storage within
    // this mock session. No localStorage removal — nothing was ever written
    // to the browser.
    return { __kind__: "ok", ok: null };
  },
  isAiConfigured: async () => {
    // Real backend returns a bare boolean — the mock must match to keep
    // live mode type-compatible (returning {__kind__:'ok', ok:bool} is a
    // type mismatch that breaks live mode).
    return mockAiConfigStore.status.isSet;
  },
  setAiApiKey: async (key: string) => {
    // Mirror the real backend's setAiApiKey: persist the key by marking
    // the config as set and updating maskedKey to show the last 4 chars.
    const keyStr = String(key ?? "");
    const masked = keyStr.length >= 4 ? `••••${keyStr.slice(-4)}` : keyStr;
    mockAiConfigStore.status = {
      isSet: true,
      maskedKey: masked,
      // AiProvider is a string enum (caffeine = "caffeine"); the backend is
      // Caffeine-AI-only, so the mock always reports caffeine as active.
      provider: "caffeine" as any,
      model: mockAiConfigStore.status.model ?? "caffeine-built-in",
    };
    // Persist the RAW key so generateDiagnosis can build the OpenAI
    // Authorization Bearer header. The masked key is for display only.
    mockAiConfigStore.apiKey = keyStr;
    // The in-memory store mirrors the real backend's stable storage within
    // this mock session. No localStorage persistence — the key is never
    // written to the browser.
    return { __kind__: "ok", ok: null };
  },

  // ---- Billing (new-features domain) ----
  // These mirror the BillingActor subset of NewFeaturesActor in
  // types/new-features.ts:550-559. Hooks in use-billing.ts call all 7 via
  // asNewFeatures(actor).<method>(). Return shapes follow the typed
  // interface (plain RateCard / EvacuationBill, not Result variants) — the
  // hooks destructure the plain object directly. Sample data mirrors the
  // shaClaims pattern: a module-level store seeded with realistic rows so
  // BillingHistoryPage, AdminBillingOverviewPage, RateCardEditorPage, and
  // EvacuationBillViewPage render content on first load.

  getRateCards: async () => mockRateCards,
  upsertRateCard: async (input: any) => {
    const existing = mockRateCards.find((r) => r.code === input?.code);
    const now = BigInt(Date.now());
    if (existing) {
      existing.description = input.description;
      existing.baseRateKES = BigInt(input.baseRateKES);
      existing.perKmRateKES = BigInt(input.perKmRateKES);
      existing.active = input.active;
      return existing;
    }
    const card = {
      id: BigInt(Date.now()),
      code: input.code,
      description: input.description,
      baseRateKES: BigInt(input.baseRateKES),
      perKmRateKES: BigInt(input.perKmRateKES),
      active: input.active,
      createdAt: now,
    };
    mockRateCards.push(card);
    return card;
  },
  listEvacuationBills: async (filter: any) => {
    let rows = mockEvacuationBills;
    if (filter?.status) rows = rows.filter((b) => b.paymentStatus === filter.status);
    if (filter?.fromTimestamp)
      rows = rows.filter((b) => b.createdAt >= BigInt(filter.fromTimestamp));
    if (filter?.toTimestamp)
      rows = rows.filter((b) => b.createdAt <= BigInt(filter.toTimestamp));
    return rows;
  },
  getEvacuationBill: async (evacuationCode: any) =>
    mockEvacuationBills.find((b) => b.evacuationCode === evacuationCode) ??
    null,
  generateBill: async (dispatchId: any) => {
    const id = BigInt(dispatchId ?? 9901);
    const now = BigInt(Date.now());
    const baseRate = BigInt(2500);
    const perKm = BigInt(120);
    const distanceKm = 18;
    const totalKES = baseRate + perKm * BigInt(distanceKm);
    const bill = {
      id: BigInt(Date.now()),
      evacuationCode: `EVAC-${String(mockEvacuationBills.length + 1).padStart(6, "0")}`,
      dispatchId: id,
      patientId: BigInt(7),
      patientName: "Wanjiku Kamau",
      ambulanceId: BigInt(1),
      unitId: "AMB-001",
      driverName: "Joseph Mwangi",
      pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
      destinationHospitalName: "Kenyatta National Hospital",
      distanceKm,
      lineItems: [
        {
          id: BigInt(1),
          description: "Base evacuation rate",
          amountKES: baseRate,
          timestamp: now,
        },
        {
          id: BigInt(2),
          description: `Distance (${distanceKm} km × KES 120)`,
          amountKES: perKm * BigInt(distanceKm),
          timestamp: now,
        },
      ],
      baseRateKES: baseRate,
      perKmRateKES: perKm,
      totalKES,
      paymentStatus: "unbilled" as const,
      createdAt: now,
    };
    mockEvacuationBills.push(bill);
    return bill;
  },
  markBillBilled: async (evacuationCode: any) => {
    const bill = mockEvacuationBills.find(
      (b) => b.evacuationCode === evacuationCode,
    );
    if (!bill) throw new Error("Bill not found");
    bill.paymentStatus = "billed";
    bill.billedAt = BigInt(Date.now());
    return bill;
  },
  markBillPaid: async (evacuationCode: any) => {
    const bill = mockEvacuationBills.find(
      (b) => b.evacuationCode === evacuationCode,
    );
    if (!bill) throw new Error("Bill not found");
    bill.paymentStatus = "paid";
    bill.paidAt = BigInt(Date.now());
    return bill;
  },

  // ---- Registration duplicate checks (new-features domain) ----
  // Contract: types/new-features.ts DuplicateCheckResult. RegisterMemberPage
  // and RegisterProviderPage call these inside try/catch that swallows
  // errors; returning {__kind__:'ok'} lets the duplicate-prevention guard
  // run in mock mode instead of silently failing. The check inspects the
  // in-memory credential store so duplicates are actually detected (the
  // prior implementation always returned #ok, masking real duplicates).
  checkMemberRegistrationDuplicates: async (phone: any, nationalId: any) => {
    const normalized = normalizePhone(String(phone ?? ""));
    const id = String(nationalId ?? "").trim();
    if (mockMemberCredentials.some((c) => c.phone === normalized)) {
      return {
        __kind__: "duplicate" as const,
        duplicate: {
          field: "phone" as const,
          message: "phone already registered",
        },
      };
    }
    if (mockMemberCredentials.some((c) => c.nationalId === id)) {
      return {
        __kind__: "duplicate" as const,
        duplicate: {
          field: "nationalId" as const,
          message: "national ID already registered",
        },
      };
    }
    return { __kind__: "ok" as const };
  },
  checkProviderRegistrationDuplicates: async (phone: any, nationalId: any) => {
    const normalized = normalizePhone(String(phone ?? ""));
    const id = String(nationalId ?? "").trim();
    if (mockMemberCredentials.some((c) => c.phone === normalized)) {
      return {
        __kind__: "duplicate" as const,
        duplicate: {
          field: "phone" as const,
          message: "phone already registered",
        },
      };
    }
    if (mockMemberCredentials.some((c) => c.nationalId === id)) {
      return {
        __kind__: "duplicate" as const,
        duplicate: {
          field: "nationalId" as const,
          message: "national ID already registered",
        },
      };
    }
    return { __kind__: "ok" as const };
  },

  // ---- Facility onboarding (new-features domain) ----
  // Mirrors backend.d.ts facility-onboarding actor methods so the wizard,
  // list, and detail pages render in mock mode. The mock store
  // (mockFacilityOnboardings) is declared near the top of this file.
  lookupFacilityByMfl: async (
    _environment: "sandbox" | "uat" | "production",
    mflCode: string,
  ) => {
    const code = String(mflCode ?? "").trim();
    if (code === "KNH-001") {
      return {
        __kind__: "ok" as const,
        ok: {
          fid: "KNH-001",
          facilityName: "Kenyatta National Hospital",
          facilityLevel: "Level 6",
          region: "Nairobi",
          kephLevel: "Level 6",
          verifiedAt: BigInt(Date.now()),
        },
      };
    }
    if (code === "AGAK-002") {
      return {
        __kind__: "ok" as const,
        ok: {
          fid: "AGAK-002",
          facilityName: "Aga Khan Hospital",
          facilityLevel: "Level 5",
          region: "Nairobi",
          kephLevel: "Level 5",
          verifiedAt: BigInt(Date.now()),
        },
      };
    }
    return {
      __kind__: "err" as const,
      err: { __kind__: "notFound" as const },
    };
  },
  previewHandshake: async (endpoints: any) => {
    const url = endpoints.hmisApiBaseUrl || endpoints.webhookUrl;
    if (endpoints.adapterMode === "portalMode") {
      return {
        success: true,
        httpsValid: true,
        sslValidated: true,
        httpStatus: 200n,
        responseTimeMs: 0n,
        reason: "Portal mode - no endpoint required",
        checkedAt: BigInt(Date.now()),
      };
    }
    if (!url || !String(url).startsWith("https://")) {
      return {
        success: false,
        httpsValid: false,
        sslValidated: false,
        httpStatus: 0n,
        responseTimeMs: 0n,
        reason: "Endpoint must use HTTPS",
        checkedAt: BigInt(Date.now()),
      };
    }
    return {
      success: true,
      httpsValid: true,
      sslValidated: true,
      httpStatus: 200n,
      responseTimeMs: 150n,
      reason: "FHIR CapabilityStatement OK",
      checkedAt: BigInt(Date.now()),
    };
  },
  createFacilityOnboarding: async (input: any) => {
    const id = BigInt(mockFacilityOnboardings.length + 1);
    const record = {
      id,
      mflCode: input.mflCode,
      registryLookup: input.registryLookup,
      endpoints: input.endpoints,
      status: "connected" as const,
      lastHandshake: null,
      onboardedBy: MOCK_PRINCIPAL,
      createdAt: BigInt(Date.now()),
      updatedAt: BigInt(Date.now()),
    };
    mockFacilityOnboardings.push(record);
    return { __kind__: "ok" as const, ok: record };
  },
  listMyFacilities: async () =>
    mockFacilityOnboardings.map((f) => ({
      id: f.id,
      mflCode: f.mflCode,
      facilityName: f.registryLookup?.facilityName ?? f.mflCode,
      facilityLevel: f.registryLookup?.facilityLevel ?? "Unknown",
      adapterMode: f.endpoints.adapterMode,
      status: f.status,
      lastHandshakeAt: f.lastHandshake ? f.lastHandshake.checkedAt : null,
    })),
  getFacilityOnboarding: async (id: bigint) =>
    mockFacilityOnboardings.find((f) => f.id === id) ?? null,
  updateFacilityEndpoints: async (id: bigint, input: any) => {
    const f = mockFacilityOnboardings.find((rec) => rec.id === id);
    if (!f) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    }
    f.endpoints = input.endpoints;
    f.updatedAt = BigInt(Date.now());
    return { __kind__: "ok" as const, ok: f };
  },
  testConnection: async (id: bigint) => {
    const f = mockFacilityOnboardings.find((rec) => rec.id === id);
    if (!f) {
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    }
    const result = {
      success: true,
      httpsValid: true,
      sslValidated: true,
      httpStatus: 200n,
      responseTimeMs: 120n,
      reason: "Connection OK",
      checkedAt: BigInt(Date.now()),
    };
    f.lastHandshake = result;
    f.status = "connected" as const;
    return { __kind__: "ok" as const, ok: result };
  },
  maskEndpoints: (endpoints: any) => ({
    webhookUrl: endpoints.webhookUrl,
    hmisApiBaseUrl: endpoints.hmisApiBaseUrl,
    hmisApiKeyPresent: !!endpoints.hmisApiKey,
    hmisApiKeyMasked: endpoints.hmisApiKey
      ? "••••" + String(endpoints.hmisApiKey).slice(-4)
      : "—",
    adapterMode: endpoints.adapterMode,
    connectorPreset: endpoints.connectorPreset ?? null,
  }),
  submitFeedback: async (
    _submitterPhone: string,
    _submitterRole: string,
    category: string,
    description: string,
    impactedWorkflow: string,
    pageUrl: string,
    screenshotId: string | null,
  ) => {
    const sub = {
      id: "fb-" + (mockFeedbackSubmissions.length + 1),
      submitterPrincipal: { toText: () => "mock-principal" } as any,
      submitterPhone: _submitterPhone || "+254700000000",
      submitterRole: _submitterRole || "staff",
      category: category as any,
      description,
      impactedWorkflow,
      pageUrl,
      screenshotId: screenshotId || null,
      status: "pending" as any,
      adminNotes: null,
      dismissReason: null,
      createdAt: BigInt(Date.now()),
      updatedAt: BigInt(Date.now()),
    };
    mockFeedbackSubmissions.push(sub);
    return ok(sub);
  },
  listFeedback: async () => ok(mockFeedbackSubmissions),
  listMyFeedback: async () =>
    mockFeedbackSubmissions.filter(
      (s) => s.submitterPrincipal?.toText?.() === "mock-principal",
    ),
  updateFeedbackStatus: async (
    _nationalId: string,
    submissionId: string,
    newStatus: string,
    adminNotes: string | null,
    dismissReason: string | null,
  ) => {
    const s = mockFeedbackSubmissions.find((x) => x.id === submissionId);
    if (!s)
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    s.status = newStatus as any;
    if (adminNotes !== null && adminNotes !== undefined)
      s.adminNotes = adminNotes;
    if (dismissReason !== null && dismissReason !== undefined)
      s.dismissReason = dismissReason;
    s.updatedAt = BigInt(Date.now());
    return ok(s);
  },
  editFeedbackSpec: async (
    _nationalId: string,
    submissionId: string,
    description: string,
    adminNotes: string | null,
  ) => {
    const s = mockFeedbackSubmissions.find((x) => x.id === submissionId);
    if (!s)
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    s.description = description;
    if (adminNotes !== null && adminNotes !== undefined)
      s.adminNotes = adminNotes;
    s.updatedAt = BigInt(Date.now());
    return ok(s);
  },
  createFeatureDraft: async (title: string, compiledPrompt: string) => {
    const d = {
      id: "fd-" + (mockFeatureDrafts.length + 1),
      ownerPrincipal: { toText: () => "mock-principal" } as any,
      title,
      compiledPrompt,
      createdAt: BigInt(Date.now()),
    };
    mockFeatureDrafts.push(d);
    return ok(d);
  },
  listFeatureDrafts: async () => mockFeatureDrafts,
  deleteFeatureDraft: async (draftId: string) => {
    const i = mockFeatureDrafts.findIndex((x) => x.id === draftId);
    if (i === -1)
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    mockFeatureDrafts.splice(i, 1);
    return ok(null);
  },
  createDeveloperNote: async (
    title: string,
    category: string,
    affectedView: string,
    description: string,
    compiledPrompt: string,
  ) => {
    const n = {
      id: "dn-" + (mockDeveloperNotes.length + 1),
      ownerPrincipal: { toText: () => "mock-principal" } as any,
      title,
      category: category as any,
      affectedView,
      description,
      compiledPrompt,
      createdAt: BigInt(Date.now()),
    };
    mockDeveloperNotes.push(n);
    return ok(n);
  },
  listDeveloperNotes: async () => mockDeveloperNotes,
  deleteDeveloperNote: async (noteId: string) => {
    const i = mockDeveloperNotes.findIndex((x) => x.id === noteId);
    if (i === -1)
      return {
        __kind__: "err" as const,
        err: { __kind__: "notFound" as const },
      };
    mockDeveloperNotes.splice(i, 1);
    return ok(null);
  },
  // ---- Marketing Hub ----
  generateSocialPost: async (topic: string, platforms: string[]) => ({
    id: Date.now(),
    topic,
    platform: platforms[0] || "twitter",
    content: "Sample post about " + topic + " #SHA #PhelpHealth #AfyaYangu",
    hashtags: ["#SHA", "#PhelpHealth", "#AfyaYangu"],
    status: "draft",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    bufferResult: undefined,
  }),
  savePost: async (post: any) => {
    mockMarketingPosts.push(post);
    return post;
  },
  listPosts: async () => mockMarketingPosts,
  getPost: async (id: number) =>
    mockMarketingPosts.find((p) => p.id === id) || null,
  updatePost: async (post: any) => {
    const i = mockMarketingPosts.findIndex((p) => p.id === post.id);
    if (i >= 0) mockMarketingPosts[i] = post;
    return post;
  },
  deletePost: async (id: number) => {
    mockMarketingPosts = mockMarketingPosts.filter((p) => p.id !== id);
    return true;
  },
  listCalendarEntries: async () => mockCalendarEntries,
  saveCalendarEntry: async (entry: any) => {
    mockCalendarEntries.push(entry);
    return entry;
  },
  updateCalendarEntry: async (entry: any) => {
    const i = mockCalendarEntries.findIndex((e) => e.id === entry.id);
    if (i >= 0) mockCalendarEntries[i] = entry;
    return entry;
  },
  deleteCalendarEntry: async (id: number) => {
    mockCalendarEntries = mockCalendarEntries.filter((e) => e.id !== id);
    return true;
  },
  pushToBuffer: async (postId: number) => ({
    id: Date.now(),
    postId,
    success: true,
    timestamp: Date.now(),
  }),
  createArticle: async (article: any) => {
    mockArticles.push(article);
    return article;
  },
  updateArticle: async (article: any) => {
    const i = mockArticles.findIndex((a) => a.id === article.id);
    if (i >= 0) mockArticles[i] = article;
    return article;
  },
  deleteArticle: async (id: number) => {
    mockArticles = mockArticles.filter((a) => a.id !== id);
    return true;
  },
  publishArticle: async (id: number) => {
    const a = mockArticles.find((a) => a.id === id);
    if (a) a.isPublished = true;
    return a;
  },
  unpublishArticle: async (id: number) => {
    const a = mockArticles.find((a) => a.id === id);
    if (a) a.isPublished = false;
    return a;
  },
  listAdminArticles: async () => mockArticles,
  getAdminArticle: async (id: number) =>
    mockArticles.find((a) => a.id === id) || null,
  listPublishedArticles: async () =>
    mockArticles.filter((a) => a.isPublished),
  getPublishedArticleBySlug: async (slug: string) =>
    mockArticles.find((a) => a.slug === slug && a.isPublished) || null,
  getDarajaCredentialsView: async () => ({
    consumerKeyMasked: "••••",
    consumerSecretMasked: "••••",
    shortcode: "",
    passkeyMasked: "••••",
    environment: "sandbox",
    isConfigured: false,
  }),
  setDarajaCredentials: async (creds: any) => {
    mockDarajaCreds = creds;
    return {
      consumerKeyMasked: "••••",
      consumerSecretMasked: "••••",
      shortcode: creds.shortcode,
      passkeyMasked: "••••",
      environment: creds.environment,
      isConfigured: true,
    };
  },
  clearDarajaCredentials: async () => {
    mockDarajaCreds = null;
    return true;
  },
  initiateStkPush: async (phone: string, amount: number) => ({
    id: "mock-" + Date.now(),
    phone,
    amount,
    checkoutRequestId: "mock-" + Date.now(),
    resultCode: "0",
    resultDesc: "Success (mock)",
    timestamp: Date.now(),
  }),
  listDarajaTransactions: async () => mockDarajaTransactions,
  // ---- M-Pesa Daraja 2.0 — connection test, standing orders, receipts ----
  // These methods let the admin config page, member subscription page, and
  // profile receipts/timeline render with realistic content during visual
  // QA. The hooks degrade gracefully when absent, but seeding active state
  // lets the acceptance criteria be visually verified.
  testDarajaConnection: async () => ({
    __kind__: "ok" as const,
    ok: {
      accessToken: "mock-daraja-bearer-token",
      expiresAt: BigInt(Date.now() + 50 * 60 * 1000),
    },
  }),
  createStandingOrder: async (input: any) => {
    const order = {
      id: BigInt(Date.now()),
      owner: MOCK_PRINCIPAL_DARAJA,
      phone: input.phone,
      amountKES: input.amountKES,
      planName: input.planName,
      status: "active" as const,
      createdAt: BigInt(Date.now()),
      nextChargeAt: BigInt(Date.now() + 7 * 24 * 3600 * 1000),
    };
    mockStandingOrders = [order, ...mockStandingOrders];
    return { __kind__: "ok" as const, ok: order };
  },
  cancelStandingOrder: async (orderId: bigint) => {
    const order = mockStandingOrders.find((o) => o.id === orderId);
    if (!order) return { __kind__: "err" as const, err: "Order not found" };
    order.status = "cancelled";
    order.cancelledAt = BigInt(Date.now());
    return { __kind__: "ok" as const, ok: order };
  },
  pauseStandingOrder: async (orderId: bigint) => {
    const order = mockStandingOrders.find((o) => o.id === orderId);
    if (!order) return { __kind__: "err" as const, err: "Order not found" };
    order.status = "paused";
    order.pausedAt = BigInt(Date.now());
    return { __kind__: "ok" as const, ok: order };
  },
  queryStandingOrderStatus: async () => {
    // Resolve the caller's active standing order by phone so the member
    // subscription card and profile badge reflect real state.
    const phone = currentCallerPhone();
    return (
      mockStandingOrders.find(
        (o) => o.phone === phone && o.status === "active",
      ) ?? null
    );
  },
  listStandingOrders: async () => mockStandingOrders,
  darajaValidationWebhook: async () => ({
    ResultCode: 0,
    ResultDesc: "Accepted",
  }),
  darajaConfirmationWebhook: async () => ({
    ResultCode: 0,
    ResultDesc: "Confirmation received",
  }),
  darajaRatibaCallback: async () => ({
    ResultCode: 0,
    ResultDesc: "Ratiba callback received",
  }),
  listMyReceipts: async () => mockReceipts,
  listMyPaymentHistory: async () => mockPaymentHistory,
  markMyReceiptRead: async (receiptId: bigint) => {
    const receipt = mockReceipts.find((r) => r.id === receiptId);
    if (!receipt) throw new Error("Receipt not found");
    receipt.read = true;
    return receipt;
  },
  getBufferCredentialsView: async () => ({
    accessTokenMasked: "••••",
    isConfigured: false,
  }),
  setBufferCredentials: async (creds: any) => {
    mockBufferCreds = creds;
    return { accessTokenMasked: "••••", isConfigured: true };
  },
  clearBufferCredentials: async () => {
    mockBufferCreds = null;
    return true;
  },
  pushPostToBuffer: async (postId: number, scheduledAt?: number) => ({
    id: Date.now(),
    postId,
    success: true,
    scheduledAt,
    timestamp: Date.now(),
  }),
  getAiProviderStatus: async () => ({
    isMock: true,
    isAiConfigured: mockAiConfigStore.status.isSet,
    maskedKey: mockAiConfigStore.status.maskedKey,
    provider: "caffeine",
    model: mockAiConfigStore.status.model,
  }),
  createSoapNote: async (input) => ({
    ok: true,
    value: {
      id: 1,
      callId: input.callId,
      hospitalizationId: input.hospitalizationId,
      caseId: input.caseId,
      doctorId: "doctor-001",
      patientId: input.patientId,
      hospitalId: input.hospitalId,
      sections: input.sections,
      status: "draft",
      signatures: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      claimSubmissionId: null,
    },
  }),
  updateSoapNote: async (soapNoteId, input) => ({
    ok: true,
    value: {
      id: soapNoteId,
      callId: null,
      hospitalizationId: null,
      caseId: null,
      doctorId: "doctor-001",
      patientId: "patient-001",
      hospitalId: "facility-001",
      sections: input.sections,
      status: "draft",
      signatures: [],
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now(),
      claimSubmissionId: null,
    },
  }),
  getSoapNote: async (soapNoteId) => ({
    id: soapNoteId,
    callId: null,
    hospitalizationId: null,
    caseId: null,
    doctorId: "doctor-001",
    patientId: "patient-001",
    hospitalId: "facility-001",
    sections: {
      subjective: "Patient reports chest tightness for 3 days.",
      objective: "BP 140/90, HR 88, afebrile, no edema.",
      assessment: [
        { code: "BA00", display: "Essential hypertension" },
      ],
      plan: {
        interventionCodes: [
          { code: "SHA-INT-001", display: "Outpatient consultation" },
        ],
        ePrescriptions: [
          {
            drug: "Amlodipine 5mg",
            dose: "1 tablet",
            route: "oral",
            frequency: "Once daily",
            duration: "30 days",
            shaInterventionCode: "SHA-INT-001",
          },
        ],
      },
    },
    status: "draft",
    signatures: [],
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now(),
    claimSubmissionId: null,
  }),
  signSoapNote: async (soapNoteId, signerName, signerRole) => ({
    ok: true,
    value: {
      id: soapNoteId,
      callId: null,
      hospitalizationId: null,
      caseId: null,
      doctorId: "doctor-001",
      patientId: "patient-001",
      hospitalId: "facility-001",
      sections: {
        subjective: "Patient reports chest tightness for 3 days.",
        objective: "BP 140/90, HR 88, afebrile.",
        assessment: [
          { code: "BA00", display: "Essential hypertension" },
        ],
        plan: {
          interventionCodes: [
            { code: "SHA-INT-001", display: "Outpatient consultation" },
          ],
          ePrescriptions: [
            {
              drug: "Amlodipine 5mg",
              dose: "1 tablet",
              route: "oral",
              frequency: "Once daily",
              duration: "30 days",
              shaInterventionCode: "SHA-INT-001",
            },
          ],
        },
      },
      status: "signed",
      signatures: [
        {
          signerPrincipal: "mock-principal-doctor-001",
          signerName,
          signerRole,
          signedPayloadHash: "sha256-mock-hash",
          signedAt: Date.now(),
        },
      ],
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now(),
      claimSubmissionId: null,
    },
  }),
  listDoctorWorkspaceQueue: async (doctorId) => ({
    inpatients: [
      {
        kind: "inpatient",
        status: "active",
        referenceId: 1,
        patientId: "patient-001",
        patientName: "Amani Otieno",
        hospitalId: "facility-001",
        hospitalName: "Nairobi West Hospital",
        priority: 2,
        summary: "Chest tightness, BP 140/90 — hypertension review",
        timestamp: Date.now() - 3600000,
      },
      {
        kind: "inpatient",
        status: "review",
        referenceId: 2,
        patientId: "patient-002",
        patientName: "Zawadi Mwangi",
        hospitalId: "facility-001",
        hospitalName: "Nairobi West Hospital",
        priority: 3,
        summary: "Post-op day 2 — wound check pending",
        timestamp: Date.now() - 7200000,
      },
      {
        kind: "inpatient",
        status: "pending",
        referenceId: 3,
        patientId: "patient-003",
        patientName: "Brian Otieno",
        hospitalId: "facility-002",
        hospitalName: "Kenyatta National Hospital",
        priority: 1,
        summary: "Admission orders pending — diabetic ketoacidosis",
        timestamp: Date.now() - 1800000,
      },
      {
        kind: "inpatient",
        status: "escalated",
        referenceId: 4,
        patientId: "patient-004",
        patientName: "Fatuma Hassan",
        hospitalId: "facility-002",
        hospitalName: "Kenyatta National Hospital",
        priority: 4,
        summary: "Escalated to ICU — severe pneumonia",
        timestamp: Date.now() - 900000,
      },
    ],
    telemedicine: [
      {
        kind: "telemedicine",
        status: "active",
        referenceId: 5,
        patientId: "patient-005",
        patientName: "John Kamau",
        hospitalId: null,
        hospitalName: null,
        priority: 2,
        summary: "Telemedicine consult — hypertension follow-up",
        timestamp: Date.now() - 5400000,
      },
      {
        kind: "telemedicine",
        status: "pending",
        referenceId: 6,
        patientId: "patient-006",
        patientName: "Mary Wanjiku",
        hospitalId: null,
        hospitalName: null,
        priority: 1,
        summary: "Telemedicine consult — dermatology query",
        timestamp: Date.now() - 2700000,
      },
      {
        kind: "telemedicine",
        status: "completed",
        referenceId: 7,
        patientId: "patient-007",
        patientName: "Peter Mwangi",
        hospitalId: null,
        hospitalName: null,
        priority: 1,
        summary: "Telemedicine consult — completed, awaiting SOAP sign-off",
        timestamp: Date.now() - 10800000,
      },
    ],
    emergency: [
      {
        kind: "emergency",
        status: "active",
        referenceId: 8,
        patientId: "patient-008",
        patientName: "Grace Achieng",
        hospitalId: "facility-003",
        hospitalName: "Mama Lucy Hospital",
        priority: 5,
        summary: "ER — road traffic accident, stabilizing",
        timestamp: Date.now() - 600000,
      },
      {
        kind: "emergency",
        status: "review",
        referenceId: 9,
        patientId: "patient-009",
        patientName: "Samuel Kiprop",
        hospitalId: "facility-003",
        hospitalName: "Mama Lucy Hospital",
        priority: 4,
        summary: "ER — acute asthma, nebulization complete, review for discharge",
        timestamp: Date.now() - 1500000,
      },
    ],
    labRadiologyReview: [
      {
        kind: "labRadiologyReview",
        status: "pending",
        referenceId: 10,
        patientId: "patient-010",
        patientName: "Alice Njeri",
        hospitalId: "facility-001",
        hospitalName: "Nairobi West Hospital",
        priority: 2,
        summary: "CBC + CMP results pending review",
        timestamp: Date.now() - 3600000,
      },
      {
        kind: "labRadiologyReview",
        status: "review",
        referenceId: 11,
        patientId: "patient-011",
        patientName: "David Mutua",
        hospitalId: "facility-001",
        hospitalName: "Nairobi West Hospital",
        priority: 3,
        summary: "Chest X-Ray ready — suspected TB",
        timestamp: Date.now() - 7200000,
      },
    ],
  }),
  previewClaimBundle: async (soapNoteId) => ({
    ok: true,
    value: {
      submissionId: 1,
      fhirBundleJson: JSON.stringify(
        {
          resourceType: "Bundle",
          type: "document",
          entry: [
            {
              resource: {
                resourceType: "Composition",
                id: "soap-" + soapNoteId,
                status: "final",
                type: { coding: [{ system: "http://loinc.org", code: "11506-3", display: "Progress note" }] },
                subject: { reference: "Patient/patient-001", display: "Amani Otieno" },
                author: { reference: "Practitioner/doctor-001", display: "Dr. Wanjiru Kamau" },
                section: [
                  { title: "Subjective", text: { status: "generated", div: "Patient reports chest tightness." } },
                  { title: "Objective", text: { status: "generated", div: "BP 140/90, HR 88." } },
                  { title: "Assessment", text: { status: "generated", div: "Essential hypertension." } },
                  { title: "Plan", text: { status: "generated", div: "Initiate antihypertensive therapy." } },
                ],
              },
            },
            {
              resource: {
                resourceType: "Patient",
                id: "patient-001",
                name: [{ family: "Otieno", given: ["Amani"] }],
              },
            },
            {
              resource: {
                resourceType: "Condition",
                id: "cond-1",
                code: { coding: [{ system: "http://id.who.int/icd11/mms", code: "BA00", display: "Essential hypertension" }] },
                subject: { reference: "Patient/patient-001" },
              },
            },
          ],
        },
        null,
        2,
      ),
    },
  }),
  submitClaimBundle: async (submissionId) => ({
    ok: true,
    value: {
      submission: {
        id: submissionId,
        soapNoteId: 1,
        claimReference: "SHA-2026-0001",
        status: "accepted",
        fhirBundleJson: "{}",
        submittedAt: Date.now(),
        hieResponse: "Claim accepted by SHA HIE; tracking id SHA-2026-0001",
        createdAt: Date.now() - 3600000,
        updatedAt: Date.now(),
      },
    },
  }),
  getClaimSubmissionStatus: async (submissionId) => ({
    id: submissionId,
    soapNoteId: 1,
    claimReference: "SHA-2026-0001",
    status: "accepted",
    fhirBundleJson: "{}",
    submittedAt: Date.now() - 3600000,
    hieResponse: "Claim accepted by SHA HIE; tracking id SHA-2026-0001",
    createdAt: Date.now() - 7200000,
    updatedAt: Date.now() - 3600000,
  }),

  /* ================================================================ */
  /* Data Vault & API Hosting Settings + Compliance docs               */
  /* (mocks for the 5th Developer Suite tab and the Resource Center    */
  /* Compliance & Regulation section; seeded so both surfaces render  */
  /* realistic content during visual QA with VITE_USE_MOCK=true)       */
  /* ================================================================ */
  getDataVaultConfig: async () => ({
    environment: "awsCapeTown" as any,
    apiEndpointUrl: "https://api.phelp-health.com",
    awsRegion: "af-south-1",
    encryptionStandard: "AES-256-GCM",
    hasClientApiKey: true,
    clientApiKeyMasked: "sk_live_••••••••••••42a1",
    databaseHost:
      "database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com",
    engine: "postgresql" as any,
    engineVersion: "17.x",
    dbName: "phelp_health_prod",
    sessionTokenExpiry: "eightHours" as any,
    dataResidency: "popia" as any,
    backupRegion: "euWest1" as any,
    updatedAt: BigInt(Date.now() - 2 * 3600 * 1000),
  }),
  setDataVaultConfig: async (request: any) => ({
    __kind__: "ok" as const,
    ok: {
      environment: request.environment,
      apiEndpointUrl: request.apiEndpointUrl,
      awsRegion: request.awsRegion,
      encryptionStandard: "AES-256-GCM",
      hasClientApiKey: Boolean(request.clientApiKey),
      clientApiKeyMasked: "sk_live_••••••••••••42a1",
      // Echo back the request values for the fields the request carries.
      databaseHost: request.databaseHost,
      engine: request.engine,
      engineVersion: request.engineVersion,
      dbName: request.dbName,
      sessionTokenExpiry: request.sessionTokenExpiry,
      // Sensible defaults for fields the request does not carry (the
      // backend coerces null/undefined to its default regime/region).
      dataResidency:
        request.dataResidency ?? ("popia" as any),
      backupRegion: request.backupRegion ?? ("euWest1" as any),
      updatedAt: BigInt(Date.now()),
    },
  }),
  generateClientApiKey: async () => ({
    __kind__: "ok" as const,
    ok: {
      view: {
        environment: "localKenya" as any,
        apiEndpointUrl: "http://localhost:8000/api/v1",
        awsRegion: "af-south-1",
        encryptionStandard: "AES-256-GCM",
        hasClientApiKey: true,
        clientApiKeyMasked: "sk_live_••••••••••••42a1",
        databaseHost:
          "database-1.cluster-cbeqqyqwogb1.af-south-1.rds.amazonaws.com",
        engine: "postgresql" as any,
        engineVersion: "17.x",
        dbName: "phelp_health_prod",
        sessionTokenExpiry: "eightHours" as any,
        dataResidency: "popia" as any,
        backupRegion: "euWest1" as any,
        updatedAt: BigInt(Date.now()),
      },
      plaintextKey: "sk_live_8f3c2a1b9e7d4c6a_" + Math.random().toString(36).slice(2, 10),
    },
  }),
  testApiGatewayConnection: async () => ({
    success: true,
    statusCode: BigInt(200),
    message: "API gateway reachable — 200 OK from https://api.phelp-health.com/v1/health",
  }),
  validateQuerySslMode: async (connectionString: string) => {
    // Mirror the backend: inspect the connection string for an sslmode
    // query parameter and silently upgrade missing or weak modes
    // (prefer/allow/disable) to require. Strong modes pass through
    // unchanged. Returns the SslValidationResult shape the frontend
    // hook expects (see types/data-vault.ts).
    const lower = String(connectionString ?? "").toLowerCase();
    const sslMatch = lower.match(/[?&]sslmode=([^&]+)/);
    const mode = sslMatch ? decodeURIComponent(sslMatch[1]) : "";
    const weakModes = new Set(["", "prefer", "allow", "disable"]);
    if (weakModes.has(mode)) {
      return {
        upgraded: true,
        effectiveSslMode: "require",
        warning:
          "sslmode was missing or weak — upgraded to 'require' before routing.",
      };
    }
    return { upgraded: false, effectiveSslMode: mode, warning: "" };
  },
  routeTokenizedPayload: async (_payload: unknown) => ({
    success: true,
    statusCode: BigInt(202),
    message:
      "Tokenized payload accepted by AWS endpoint (202 Accepted). X-App-Client-Key header attached.",
  }),
  listComplianceDocs: async () => mockComplianceDocs,
  getComplianceDocBySlug: async (slug: string) =>
    mockComplianceDocs.find((d) => d.slug === slug) ?? null,
} as unknown as backendInterface;

/**
 * In-memory compliance document store for the Resource Center Compliance &
 * Regulation section. Seeded with all four categories (DPA 2019, Digital
 * Health Act 2023, SHA Privacy, AI Triage Governance) so the cards render
 * with titles + summaries and the detail overlay renders the full body +
 * FAQ. Bilingual EN/SW to match the design preview.
 */
const mockComplianceDocs: Array<{
  id: bigint;
  slug: string;
  category: "dpa2019" | "digitalHealthAct2023" | "shaPrivacy" | "aiTriageGovernance";
  title: { en: string; sw: string };
  summary: { en: string; sw: string };
  body: { en: string; sw: string };
  faqItems: Array<{ question: { en: string; sw: string }; answer: { en: string; sw: string } }>;
  createdAt: bigint;
  updatedAt: bigint;
}> = [
  {
    id: BigInt(9001),
    slug: "dpa-2019",
    category: "dpa2019",
    title: {
      en: "Compliance with Kenya Data Protection Act, 2019",
      sw: "Uzingatishaji wa Sheria ya Ulinzi wa Data ya Kenya, 2019",
    },
    summary: {
      en: "Phelp Health is registered as a Data Controller & Processor with the Office of the Data Protection Commissioner (ODPC). Patient records are decoupled using UUID tokens to guarantee privacy.",
      sw: "Phelp Health imeandikishwa kama Kidhibiti na Mchakataji wa Data na Ofisi ya Mlinzi wa Data (ODPC). Rekodi za wagonjwa zinatengwa kwa kutumia alama za UUID ili kuhakikisha faragha.",
    },
    body: {
      en: "Phelp Health is registered as a Data Controller & Processor with the Office of the Data Protection Commissioner (ODPC) under the Kenya Data Protection Act, 2019.\n\nTokenization Protocol: All patient records are decoupled from direct identifiers using anonymous UUID tokens (usr_xxxxxxxx). Names, national IDs, and phone numbers are never sent to external AI models or third-party API endpoints. Only tokenized payload parameters (Age, Gender, Symptoms, Vital Signs) leave the secure vault.\n\nUser Rights under DPA Section 26:\n- Right to access your personal data held by Phelp Health.\n- Right to request deletion of your personal data.\n- Right to object to automated processing, including AI triage profiling.\n\nTo exercise any of these rights, contact the Data Protection Officer at dpo@phelp-health.com.",
      sw: "Phelp Health imeandikishwa kama Kidhibiti na Mchakataji wa Data na Ofisi ya Mlinzi wa Data (ODPC) chini ya Sheria ya Ulinzi wa Data ya Kenya, 2019.\n\nItifaki ya Utengenezaji wa Tokeni: Rekodi zote za wagonjwa zinatengwa kutoka kwa vitambulishi vya moja kwa moja kwa kutumia alama za UUID zisizo na jina (usr_xxxxxxxx). Majina, kitambulisho cha kitaifa, na nambari za simu hazitumwi kamwe kwa mifano ya AI ya nje au vituo vya API vya wahusika wengine. Ni vigezo tu vya mzigo wenye tokeni (Umri, Jinsia, Dalili, Ishara za Muhimu) vinavyoondoka kwenye hifadhi salama.\n\nHaki za Mtumiaji chini ya Kifungu cha 26 cha DPA:\n- Haki ya kufikia data yako binafsi inayoshikiliwa na Phelp Health.\n- Haki ya kuomba kufutwa kwa data yako binafsi.\n- Haki ya kupinga usindikaji wa otomatiki, ikiwa ni pamoja na uainishaji wa triage ya AI.\n\nIli kutumia haki yoyote kati ya hizi, wasiliana na Afisa wa Ulinzi wa Data kwa dpo@phelp-health.com.",
    },
    faqItems: [
      {
        question: { en: "How is my data protected?", sw: "Data yangu inalindwaje?" },
        answer: {
          en: "Your data is encrypted at rest with AES-256 and in transit with TLS 1.3. Direct identifiers are replaced with UUID tokens before any external processing.",
          sw: "Data yako inasimbwa kwa njia fiche wakati imewekwa na AES-256 na wakati wa usafirishaji na TLS 1.3. Vitambulishi vya moja kwa moja vinabadilishwa na alama za UUID kabla ya usindikaji wowote wa nje.",
        },
      },
      {
        question: { en: "Can I delete my data?", sw: "Naweza kufuta data yangu?" },
        answer: {
          en: "Yes. Under DPA Section 26 you have the right to request deletion. Contact our DPO to initiate the process.",
          sw: "Ndiyo. Chini ya Kifungu cha 26 cha DPA una haki ya kuomba kufutwa. Wasiliana na DPO wetu kuanzisha mchakato.",
        },
      },
    ],
    createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
    updatedAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(9002),
    slug: "digital-health-act-2023",
    category: "digitalHealthAct2023",
    title: {
      en: "Digital Health Act (2023) & Clinical Record Retention",
      sw: "Sheria ya Afya ya Kidijitali (2023) na Uhifadhi wa Rekodi za Kliniki",
    },
    summary: {
      en: "Compliance with Digital Health Agency (DHA) standards, including our 20-Year Electronic Health Record (EHR) retention policy and 48-hour breach notification framework.",
      sw: "Uzingatishaji wa viwango vya Mamlaka ya Afya ya Kidijitali (DHA), ikiwa ni pamoja na sera yetu ya uhifadhi wa Rekodi za Afya za Kielektroniki (EHR) kwa miaka 20 na mfumo wa arifa ya uvunjaji wa usalama ndani ya saa 48.",
    },
    body: {
      en: "Phelp Health complies with the Digital Health Act (2023) and the Digital Health Agency (DHA) health information management standards.\n\n20-Year Electronic Health Record (EHR) Retention Policy: All clinical consultation notes, triage results, and diagnostic records are retained for a minimum of 20 years as required under Kenya health governance laws. Records are stored in an encrypted, audit-logged vault with redundant backups.\n\n48-Hour Security Breach Notification Framework: In the event of a confirmed data breach, Phelp Health will notify the ODPC and affected patients within 48 hours of detection. Audit logging protocols capture every access, modification, and export of patient records with actor identity, timestamp, and purpose.\n\nAudit Logging: All access to clinical records is logged immutably. Logs are retained for the same 20-year period as the records themselves and are available for regulatory inspection on request.",
      sw: "Phelp Health inazingatia Sheria ya Afya ya Kidijitali (2023) na viwango vya usimamizi wa taarifa za afya vya Mamlaka ya Afya ya Kidijitali (DHA).\n\nSera ya Uhifadhi wa Rekodi za Afya za Kielektroniki (EHR) kwa Miaka 20: Rekodi zote za mashauri ya kliniki, matokeo ya triage, na rekodi za uchunguzi zinahifadhiwa kwa angalau miaka 20 kama inavyohitajika chini ya sheria za utawala wa afya za Kenya. Rekodi zinahifadhiwa katika hifadhi iliyosimbwa kwa njia fiche, iliyo na kumbukumbu za ukaguzi, na nakala za ziada.\n\nMfumo wa Arifa ya Uvunjaji wa Usalama ndani ya Saa 48: Ktukia uvunjaji wa data uliothibitishwa, Phelp Health itaarifu ODPC na wagonjwa walioathiriwa ndani ya saa 48 tangu kugunduliwa. Itifaki za kumbukumbu za ukaguzi zinarekodi kila ufikiaji, marekebisho, na uhamishaji wa rekodi za wagonjwa pamoja na utambulisho wa mhusika, muda, na kusudi.\n\nKumbukumbu za Ukaguzi: Kila ufikiaji wa rekodi za kliniki unarekodiwa kwa njia isiyobadilika. Kumbukumbu zinahifadhiwa kwa kipindi cha miaka 20 kama rekodi zenyewe na zinapatikana kwa ukaguzi wa kisheria inapoombwa.",
    },
    faqItems: [
      {
        question: { en: "How long are my records kept?", sw: "Rekodi zangu zinahifadhiwa kwa muda gani?" },
        answer: {
          en: "Clinical records are retained for 20 years as required by Kenyan health governance law.",
          sw: "Rekodi za kliniki zinahifadhiwa kwa miaka 20 kama inavyohitajika na sheria za utawala wa afya za Kenya.",
        },
      },
    ],
    createdAt: BigInt(Date.now() - 28 * 24 * 3600 * 1000),
    updatedAt: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(9003),
    slug: "sha-privacy",
    category: "shaPrivacy",
    title: {
      en: "Social Health Authority (SHA) Privacy & Interoperability",
      sw: "Faragha na Uwezeshaji wa Mamlaka ya Afya ya Jamii (SHA)",
    },
    summary: {
      en: "How Phelp Health integrates securely with SHA / Taifa Care standards for emergency care, hospitalization billing, and outpatient primary care, with explicit patient consent.",
      sw: "Jinsi Phelp Health inavyoingizwa kwa usalama na viwango vya SHA / Taifa Care kwa huduma ya dharura, bili ya kulipwa hospitalini, na huduma ya msingi ya nje, kwa ridhaa ya wazi ya mgonjwa.",
    },
    body: {
      en: "Phelp Health integrates securely with the Social Health Authority (SHA) / Taifa Care standards for emergency care, hospitalization billing, and outpatient primary care.\n\nExplicit Consent: Patient consent is explicitly requested before exchanging benefit status or claim verifications with SHA systems. No SHA data is shared without a recorded, time-stamped consent grant that the patient can revoke at any time.\n\nEnd-to-End Encryption: All SHA-related claim transmissions use TLS 1.3 in transit and AES-256 at rest. Claim bundles are signed and audit-logged so every submission is traceable to the consenting patient and the submitting provider.\n\nInteroperability: Our integration follows the SHA FHIR-based exchange profile, supporting eligibility checks, pre-authorizations, and claim submissions across the in-network facility directory.",
      sw: "Phelp Health inaingizwa kwa usalama na viwango vya Mamlaka ya Afya ya Jamii (SHA) / Taifa Care kwa huduma ya dharura, bili ya kulipwa hospitalini, na huduma ya msingi ya nje.\n\nRidhaa ya Wazi: Ridhaa ya mgonjwa inaombwa kwa wazi kabla ya kubadilisha hali ya faida au uthibitisho wa madai na mifumo ya SHA. Hakuna data ya SHA inayoshirikiwa bila ruhusa iliyorekodiwa, iliyo na muda, ambayo mgonjwa anaweza kuiondoa wakati wowote.\n\nUsimbaji wa Njia ya Mwisho hadi Mwisho: Uhamishaji wote wa madai unaohusiana na SHA unatumia TLS 1.3 wakati wa usafirishaji na AES-256 wakati umewekwa. Vifungio vya madai vinatiwa saini na kumbukumbu za ukaguzi ili kila uwasilishaji wezekuwe kufuatiliwa hadi kwa mgonjwa anayetoa ridhaa na mtoa huduma anayewasilisha.\n\nUwezeshaji: Uingizaji wetu unafuata wasifu wa ubadilishanaji wa SHA unaotegemea FHIR, ukiunga mkono ukaguzi wa ustahili, idhini ya awali, na uwasilishaji wa madai kwenye orodha ya vituo vya mtandaoni.",
    },
    faqItems: [
      {
        question: { en: "Is my consent required for SHA claims?", sw: "Je, ridhaa yangu inahitajika kwa madai ya SHA?" },
        answer: {
          en: "Yes. No SHA benefit or claim data is exchanged without your explicit, revocable consent.",
          sw: "Ndiyo. Hakuna data ya faida au madai ya SHA inayobadilishwa bila ridhaa yako ya wazi, inayoweza kuondolewa.",
        },
      },
    ],
    createdAt: BigInt(Date.now() - 25 * 24 * 3600 * 1000),
    updatedAt: BigInt(Date.now() - 3 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(9004),
    slug: "ai-triage-governance",
    category: "aiTriageGovernance",
    title: {
      en: "AI Triage Clinical Governance & Data Safety",
      sw: "Utawala wa Kliniki na Usalama wa Data wa Triage ya AI",
    },
    summary: {
      en: "AI Triage acts strictly as a preliminary risk-stratification tool and does not replace licensed medical diagnosis. Non-essential queries are diverted to home care; emergency red flags trigger immediate doctor routing.",
      sw: "Triage ya AI hufanya kazi kama zana ya awali ya uainishaji wa hatari na haitumiki kubadilisha uaguzi wa kitabibu wenye leseni. Maswali yasiyo muhimu yanaelekezwa kwa huduma ya nyumbani; bendera nyekundu za dharura zinaanzisha uratibu wa daktari mara moja.",
    },
    body: {
      en: "AI Triage Clinical Governance & Data Safety.\n\nRole of AI Triage: The AI Triage assistant acts strictly as a preliminary risk-stratification tool. It does NOT replace licensed medical diagnosis by a qualified clinician. All AI-generated recommendations are advisory and must be confirmed by a licensed provider before clinical action.\n\nRed-Flag Routing: Emergency red flags (e.g. chest pain with shortness of breath, signs of stroke, severe bleeding) trigger immediate routing to a licensed doctor or emergency ambulance dispatch. The patient is never left in a self-care loop when red flags are present.\n\nHome-Care Diversion: Non-essential queries — mild symptoms with no red flags — are safely diverted to evidence-based home-care guidance, reducing unnecessary clinic visits while preserving a clear escalation path if symptoms worsen.\n\nData Safety: Only tokenized payload parameters (Age, Gender, Symptoms, Vital Signs) are sent to external AI models. Names, national IDs, and phone numbers are never transmitted. All triage results and consultation notes are returned directly to the secure backend vault, not stored on the client device.",
      sw: "Utawala wa Kliniki na Usalama wa Data wa Triage ya AI.\n\nJukumu la Triage ya AI: Msaidizi wa triage ya AI hufanya kazi kwa heshima kama zana ya awali ya uainishaji wa hatari. HAIBADILISHI uaguzi wa kitabibu na daktari mwenye sifa. Mapendekezo yote yanayotokana na AI ni ya ushauri na lazima yathibitishwe na mtoa huduma mwenye leseni kabla ya hatua ya kliniki.\n\nUratibu wa Bendera Nyekundu: Bendera nyekundu za dharura (k.m. maumivu ya kifua pamoja na kupumua kwa shida, ishara za kiharusi, kutokwa damu kwa wingi) zinaanzisha uratibu wa moja kwa moja kwa daktari mwenye leseni au upelekaaji wa ambulensi ya dharura. Mgonjwa haachiwi kamwe kwenye mzunguko wa huduma ya kujitunza wakati bendera nyekundu zipo.\n\nUelekezaji wa Huduma ya Nyumbani: Maswali yasiyo muhimu — dalili nyepesi bila bendera nyekundu — yanaelekezwa kwa usalama kwa mwongozo wa huduma ya nyumbani unaotegemea ushahidi, hivyo kupunguza matembezi yasiyo muhimu ya kliniki huku ukihifadhi njia wazi ya kuongeza hatua ikiwa dalili zitazidi.\n\nUsalama wa Data: Ni vigezo tu vya mzigo wenye tokeni (Umri, Jinsia, Dalili, Ishara za Muhimu) vinavyotumwa kwa mifano ya AI ya nje. Majina, kitambulisho cha kitaifa, na nambari za simu hazitumwi kamwe. Matokeo yote ya triage na noti za mashauri yanarudishwa moja kwa moja kwenye hifadhi salama ya nyuma, hayahifadhiwi kwenye kifaa cha mteja.",
    },
    faqItems: [
      {
        question: { en: "Does AI Triage replace a doctor?", sw: "Je, triage ya AI inabadilisha daktari?" },
        answer: {
          en: "No. AI Triage is a preliminary risk-stratification tool only. All recommendations must be confirmed by a licensed clinician.",
          sw: "Hapana. Triage ya AI ni zana ya awali ya uainishaji wa hatari tu. Mapendekezo yote lazima yathibitishwe na daktari mwenye leseni.",
        },
      },
    ],
    createdAt: BigInt(Date.now() - 20 * 24 * 3600 * 1000),
    updatedAt: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
  },
];

/**
 * In-memory developer-feedback stores. Seeded with two realistic feedback
 * submissions so the admin developer section renders populated lists on first
 * load; the 11 methods above mutate these arrays so dev mode mirrors the real
 * backend's create/update/delete behavior.
 */
const mockFeedbackSubmissions: any[] = [
  {
    id: "fb-001",
    submitterPrincipal: { toText: () => "mock-principal-staff-1" } as any,
    submitterPhone: "+254700000001",
    submitterRole: "doctor",
    category: "uiUx" as any,
    description: "The triage page chat header is too small on mobile.",
    impactedWorkflow: "Patient triage",
    pageUrl: "/triage",
    screenshotId: null,
    status: "pending" as any,
    adminNotes: null,
    dismissReason: null,
    createdAt: BigInt(Date.now() - 86400000),
    updatedAt: BigInt(Date.now() - 86400000),
  },
  {
    id: "fb-002",
    submitterPrincipal: { toText: () => "mock-principal-staff-2" } as any,
    submitterPhone: "+254700000002",
    submitterRole: "nurse",
    category: "logicBug" as any,
    description:
      "SHA claim submission fails when patient has no dependents.",
    impactedWorkflow: "SHA claims",
    pageUrl: "/compliance/claims/new",
    screenshotId: null,
    status: "approved" as any,
    adminNotes: "Confirmed reproducible. Needs fix in claim creation logic.",
    dismissReason: null,
    createdAt: BigInt(Date.now() - 172800000),
    updatedAt: BigInt(Date.now() - 43200000),
  },
];
const mockFeatureDrafts: any[] = [];
const mockDeveloperNotes: any[] = [];

/**
 * In-memory AI provider config store. Unset by default so the AiConfigPage
 * renders the "key not set" empty state on first load; setAiConfig /
 * clearAiConfig mutate this object so the status query reflects changes
 * within one React Query invalidation cycle. The raw `apiKey` field holds
 * the unmasked key so the mock can mirror the real backend's stable-storage
 * state — it is NEVER exposed via getAiConfigStatus (which returns only the
 * maskedKey) so the raw key never reaches the frontend store.
 *
 * This store is a PURE IN-MEMORY MIRROR of the real backend's canister
 * stable storage. It is NEVER persisted to localStorage, sessionStorage, or
 * any other client-side storage. The real backend (src/backend/main.mo,
 * lib/triage.mo, mixins/triage-api.mo) stores the admin key in stable
 * aiConfig storage and runs triage server-side via OutCall.httpPostRequest;
 * the mock mirrors that contract within a single mock session so the admin's
 * key persists across page reloads WITHIN the mock session via this
 * in-memory store, but is NEVER written to the browser. The mock does NOT
 * call api.openai.com from the browser — see generateDiagnosis for the
 * mock-diagnosis placeholder behavior.
 */
const mockAiConfigStore: {
  status: {
    isSet: boolean;
    maskedKey: string;
    provider: { __kind__: string };
    model: string;
  };
  // Raw API key held by setAiConfig / setAiApiKey so the mock can mirror
  // the real backend's stable-storage state. Not surfaced in status, and
  // never used to make a browser-side OpenAI call.
  apiKey: string;
} = {
  status: {
    // Seeded UNSET so the first triage query surfaces the actionable
    // "configure a key" error instead of a canned response. No real key is
    // provisioned by default; once the user enters one via Settings,
    // setAiConfig/setAiApiKey flips isSet:true AND holds the raw key in
    // memory for the duration of the mock session.
    isSet: false,
    maskedKey: "",
    // AiProvider variant { #caffeine } — matches the real backend's
    // Caffeine-AI-only configuration and the AiProvider type.
    provider: { __kind__: "caffeine" },
    model: "caffeine-built-in",
  },
  apiKey: "",
};

/**
 * In-memory rate-card store for the billing domain. Seeded with three
 * realistic cards (urban, highway, critical-care) so RateCardEditorPage
 * and AdminBillingOverviewPage render content on first load. upsertRateCard
 * mutates this array in place.
 */
const mockRateCards: Array<{
  id: bigint;
  code: string;
  description: string;
  baseRateKES: bigint;
  perKmRateKES: bigint;
  active: boolean;
  createdAt: bigint;
}> = [
  {
    id: BigInt(1),
    code: "URBAN",
    description: "Standard urban evacuation (Nairobi metro)",
    baseRateKES: BigInt(2500),
    perKmRateKES: BigInt(120),
    active: true,
    createdAt: BigInt(Date.now() - 30 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(2),
    code: "HIGHWAY",
    description: "Highway / inter-county evacuation",
    baseRateKES: BigInt(4000),
    perKmRateKES: BigInt(95),
    active: true,
    createdAt: BigInt(Date.now() - 20 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(3),
    code: "CRITICAL",
    description: "Critical-care transport (ventilator + attendant)",
    baseRateKES: BigInt(8000),
    perKmRateKES: BigInt(180),
    active: false,
    createdAt: BigInt(Date.now() - 10 * 24 * 3600 * 1000),
  },
];

/**
 * In-memory evacuation-bill store for the billing domain. Seeded with two
 * realistic bills (one billed, one paid) so BillingHistoryPage and
 * EvacuationBillViewPage render content on first load. generateBill,
 * markBillBilled, and markBillPaid mutate this array in place.
 */
const mockEvacuationBills: Array<{
  id: bigint;
  evacuationCode: string;
  dispatchId: bigint;
  patientId: bigint;
  patientName: string;
  ambulanceId: bigint;
  unitId: string;
  driverName: string;
  pickupLocation: { latE7: bigint; lngE7: bigint };
  destinationHospitalName?: string;
  distanceKm: number;
  lineItems: Array<{
    id: bigint;
    description: string;
    amountKES: bigint;
    timestamp: bigint;
  }>;
  baseRateKES: bigint;
  perKmRateKES: bigint;
  totalKES: bigint;
  paymentStatus: "unbilled" | "billed" | "paid";
  createdAt: bigint;
  billedAt?: bigint;
  paidAt?: bigint;
}> = [
  {
    id: BigInt(1),
    evacuationCode: "EVAC-000001",
    dispatchId: BigInt(9901),
    patientId: BigInt(7),
    patientName: "Wanjiku Kamau",
    ambulanceId: BigInt(1),
    unitId: "AMB-001",
    driverName: "Joseph Mwangi",
    pickupLocation: { latE7: BigInt(-12864000), lngE7: BigInt(36817200) },
    destinationHospitalName: "Kenyatta National Hospital",
    distanceKm: 18,
    lineItems: [
      {
        id: BigInt(1),
        description: "Base evacuation rate",
        amountKES: BigInt(2500),
        timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
      },
      {
        id: BigInt(2),
        description: "Distance (18 km × KES 120)",
        amountKES: BigInt(2160),
        timestamp: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
      },
    ],
    baseRateKES: BigInt(2500),
    perKmRateKES: BigInt(120),
    totalKES: BigInt(4660),
    paymentStatus: "billed",
    createdAt: BigInt(Date.now() - 2 * 24 * 3600 * 1000),
    billedAt: BigInt(Date.now() - 1 * 24 * 3600 * 1000),
  },
  {
    id: BigInt(2),
    evacuationCode: "EVAC-000002",
    dispatchId: BigInt(9902),
    patientId: BigInt(12),
    patientName: "Brian Otieno",
    ambulanceId: BigInt(3),
    unitId: "AMB-003",
    driverName: "Peter Kimani",
    pickupLocation: { latE7: BigInt(-12500000), lngE7: BigInt(36900000) },
    destinationHospitalName: "Aga Khan University Hospital",
    distanceKm: 42,
    lineItems: [
      {
        id: BigInt(1),
        description: "Base evacuation rate (highway)",
        amountKES: BigInt(4000),
        timestamp: BigInt(Date.now() - 5 * 24 * 3600 * 1000),
      },
      {
        id: BigInt(2),
        description: "Distance (42 km × KES 95)",
        amountKES: BigInt(3990),
        timestamp: BigInt(Date.now() - 5 * 24 * 3600 * 1000),
      },
    ],
    baseRateKES: BigInt(4000),
    perKmRateKES: BigInt(95),
    totalKES: BigInt(7990),
    paymentStatus: "paid",
    createdAt: BigInt(Date.now() - 5 * 24 * 3600 * 1000),
    billedAt: BigInt(Date.now() - 4 * 24 * 3600 * 1000),
    paidAt: BigInt(Date.now() - 3 * 24 * 3600 * 1000),
  },
];
