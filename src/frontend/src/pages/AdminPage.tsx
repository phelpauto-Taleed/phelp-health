import {
  type Case,
  type Doctor,
  type DoctorPanelRow,
  HealthcareRole,
  type Hospital,
  type Patient,
  UserRole,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import {
  VerificationStatus,
  type VerificationStatusValue,
  isVerified,
  statusTag,
} from "@/lib/verification-status";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  Eye,
  Loader2,
  Phone,
  Plus,
  Radio,
  ShieldCheck,
  Stethoscope,
  UserCog,
  UserPlus,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export function AdminPage() {
  const [tab, setTab] = useState("roles");
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <UserCog className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Admin
        </h1>
        <p className="text-muted-foreground mt-1">
          Role management, USSD flow, and doctor panel oversight.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="roles" data-ocid="admin.tab.roles">
            <ShieldCheck className="size-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="ussd" data-ocid="admin.tab.ussd">
            <Phone className="size-4" />
            USSD Flow
          </TabsTrigger>
          <TabsTrigger value="doctors" data-ocid="admin.tab.doctors">
            <Stethoscope className="size-4" />
            Doctor Panel
          </TabsTrigger>
        </TabsList>
        <TabsContent value="roles">
          <RolesView />
        </TabsContent>
        <TabsContent value="ussd">
          <USSDFlowView />
        </TabsContent>
        <TabsContent value="doctors">
          <DoctorPanelView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RolesView() {
  const { actor } = useBackend();
  const patientsQuery = useQuery<Patient[]>({
    queryKey: ["patients-admin"],
    queryFn: async () => (actor ? actor.listPatients() : []),
    enabled: !!actor,
  });

  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedRole, setSelectedRole] = useState<HealthcareRole>(
    HealthcareRole.patient,
  );

  const assign = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const patient = patientsQuery.data?.find(
        (p) => p.id.toString() === selectedPatient,
      );
      if (!patient) throw new Error("Select a user");
      // assignCallerUserRole expects a Principal and a UserRole (admin/user/guest).
      // Map HealthcareRole to admin for non-patient roles for now.
      const targetRole: UserRole =
        selectedRole === HealthcareRole.patient
          ? UserRole.user
          : UserRole.admin;
      await actor.assignCallerUserRole(patient.principal, targetRole);
    },
    onSuccess: () => toast.success("Role assigned"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const patients = patientsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Assign role</CardTitle>
          <CardDescription>
            Select a user and a healthcare role to grant access.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="admin-roles-user-select"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                User
              </label>
              <Select
                value={selectedPatient}
                onValueChange={setSelectedPatient}
              >
                <SelectTrigger
                  id="admin-roles-user-select"
                  data-ocid="admin.roles.user.select"
                >
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {patients.length === 0 ? (
                    <SelectItem value="1">Default User</SelectItem>
                  ) : (
                    patients.map((p) => (
                      <SelectItem key={p.id.toString()} value={p.id.toString()}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label
                htmlFor="admin-roles-role-select"
                className="text-foreground mb-1.5 block text-sm font-medium"
              >
                Role
              </label>
              <Select
                value={selectedRole}
                onValueChange={(v) => setSelectedRole(v as HealthcareRole)}
              >
                <SelectTrigger
                  id="admin-roles-role-select"
                  data-ocid="admin.roles.role.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(HealthcareRole).map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={() => assign.mutate()}
            disabled={assign.isPending || !selectedPatient}
            className="shadow-crimson w-fit"
            data-ocid="admin.roles.assign_button"
          >
            {assign.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
            Assign role
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Users & current roles</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Name
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Phone
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Principal
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Current role
                  </th>
                </tr>
              </thead>
              <tbody>
                {patients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-muted-foreground px-4 py-6 text-center"
                      data-ocid="admin.roles.empty_state"
                    >
                      No users yet.
                    </td>
                  </tr>
                ) : (
                  patients.map((p, i) => (
                    <tr
                      key={p.id.toString()}
                      className="border-t"
                      data-ocid={`admin.roles.row.${i + 1}`}
                    >
                      <td className="text-foreground px-4 py-3 font-medium">
                        {p.name}
                      </td>
                      <td className="text-muted-foreground px-4 py-3">
                        {p.phone}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 font-mono text-xs">
                        {p.principal.toText().slice(0, 12)}…
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="secondary"
                          data-ocid={`admin.roles.badge.${i + 1}`}
                        >
                          {p.onboardingPhase === "complete"
                            ? "patient"
                            : "guest"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const USSD_STAGES = [
  {
    key: "registration",
    label: "Registration",
    icon: UserCog,
    desc: "Dial *483*PHHELP# — enter national ID & phone to create account.",
    options: ["1. Register", "2. Login"],
  },
  {
    key: "basic-triage",
    label: "Basic Triage",
    icon: ClipboardList,
    desc: "Answer guided symptom questions via keypad. Vitals entered manually.",
    options: ["1. Fever", "2. Pain", "3. Breathing", "4. Other"],
  },
  {
    key: "audio-telemedicine",
    label: "Audio Telemedicine",
    icon: Stethoscope,
    desc: "Escalation triggers a callback to a doctor for audio consultation.",
    options: ["1. Connect doctor", "2. Request ambulance"],
  },
  {
    key: "emergency",
    label: "Emergency Dispatch",
    icon: Radio,
    desc: "Severe cases dispatch the nearest ambulance with ETA & hospital pre-notification.",
    options: ["1. Confirm location", "2. Cancel"],
  },
];

function USSDFlowView() {
  return (
    <Card className="border-border/60 shadow-crimson">
      <CardHeader>
        <CardTitle className="text-lg">USSD state machine</CardTitle>
        <CardDescription>
          Registration → Basic triage → Audio telemedicine → Emergency dispatch.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="bg-primary/5 border-primary/20 rounded-lg border p-3">
          <p className="text-foreground text-sm font-medium">Entry point</p>
          <p className="text-muted-foreground text-xs">
            Dial{" "}
            <span className="text-foreground font-mono font-semibold">
              *483*PHHELP#
            </span>{" "}
            on any Safaricom line.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {USSD_STAGES.map((s, i) => (
            <motion.div
              key={s.key}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.08 }}
              data-ocid={`admin.ussd.item.${i + 1}`}
            >
              <div className="border-border/60 bg-card flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center">
                <div className="bg-primary text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-full font-bold">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <s.icon className="text-primary size-4" />
                    <p className="text-foreground font-semibold">{s.label}</p>
                  </div>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {s.desc}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {s.options.map((o) => (
                      <span
                        key={o}
                        className="bg-muted text-foreground rounded-md px-2 py-0.5 font-mono text-xs"
                      >
                        {o}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {i < USSD_STAGES.length - 1 && (
                <div className="text-muted-foreground my-1 flex justify-center">
                  <ArrowRight className="size-4 rotate-90" />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        <div className="bg-success/10 border-success/30 rounded-lg border p-3">
          <p className="text-foreground text-sm font-medium">Terminal state</p>
          <p className="text-muted-foreground text-xs">
            Case closed after discharge or pharmacy fulfilment. Patient receives
            SMS summary.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/* ----------------------------- Doctor Panel ----------------------------- */

const VERIFICATION_BADGE: Record<
  VerificationStatusValue,
  { label: string; className: string }
> = {
  [VerificationStatus.verified]: {
    label: "Verified",
    className: "bg-success/15 text-success border-success/30 border",
  },
  [VerificationStatus.pending]: {
    label: "Pending",
    className: "bg-warning/15 text-warning border-warning/30 border",
  },
  [VerificationStatus.rejected]: {
    label: "Rejected",
    className:
      "bg-destructive/15 text-destructive border-destructive/30 border",
  },
  [VerificationStatus.suspended]: {
    label: "Suspended",
    className:
      "bg-destructive/15 text-destructive border-destructive/30 border",
  },
};

function DoctorPanelView() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();

  const panelQuery = useQuery<DoctorPanelRow[]>({
    queryKey: ["doctor-panel"],
    queryFn: async () => (actor ? actor.getDoctorPanel() : []),
    enabled: !!actor,
  });
  const hospitalsQuery = useQuery<Hospital[]>({
    queryKey: ["hospitals-panel"],
    queryFn: async () => (actor ? actor.listHospitals() : []),
    enabled: !!actor,
  });
  const casesQuery = useQuery<Case[]>({
    queryKey: ["cases-panel"],
    queryFn: async () => (actor ? actor.listCases() : []),
    enabled: !!actor,
  });

  const hospitalName = useMemo(() => {
    const map = new Map<string, Hospital>();
    for (const h of hospitalsQuery.data ?? []) {
      map.set(h.id.toString(), h);
    }
    return (id: bigint) => map.get(id.toString());
  }, [hospitalsQuery.data]);

  const invalidatePanel = () =>
    queryClient.invalidateQueries({ queryKey: ["doctor-panel"] });

  const setAvailability = useMutation({
    mutationFn: async ({
      doctorId,
      isOnline,
      currentCallCount,
    }: {
      doctorId: bigint;
      isOnline: boolean;
      currentCallCount: bigint;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.setDoctorAvailability(
        doctorId,
        isOnline,
        currentCallCount,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Availability updated");
      invalidatePanel();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const verify = useMutation({
    mutationFn: async (doctorId: bigint) => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.verifyDoctor(doctorId);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Doctor verified");
      invalidatePanel();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const rows = panelQuery.data ?? [];
  const hospitals = hospitalsQuery.data ?? [];
  const allCases = casesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <DoctorRegistrationForm hospitals={hospitals} onDone={invalidatePanel} />

      <Card className="border-border/60 shadow-crimson">
        <CardHeader>
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Stethoscope className="size-6" />
          </div>
          <CardTitle className="mt-2 text-xl">Doctor panel</CardTitle>
          <CardDescription>
            Verification, availability, and case load across all registered
            practitioners.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  {[
                    "Name",
                    "Specialization",
                    "Hospital",
                    "Branch",
                    "Verification",
                    "Availability",
                    "Cases handled",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-foreground px-4 py-3 text-left font-medium whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {panelQuery.isLoading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-muted-foreground px-4 py-8 text-center"
                      data-ocid="admin.doctors.loading_state"
                    >
                      <Loader2 className="text-primary mx-auto size-5 animate-spin" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-muted-foreground px-4 py-8 text-center"
                      data-ocid="admin.doctors.empty_state"
                    >
                      No doctors registered yet.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, i) => (
                    <DoctorPanelRowItem
                      key={row.doctor.id.toString()}
                      row={row}
                      index={i}
                      hospital={hospitalName(row.doctor.hospitalId)}
                      cases={allCases.filter(
                        (c) =>
                          c.doctorId?.toString() === row.doctor.id.toString(),
                      )}
                      isOnline={row.doctor.availability?.isOnline ?? false}
                      currentCallCount={
                        row.doctor.availability?.currentCallCount ?? BigInt(0)
                      }
                      onToggleAvailability={(next) =>
                        setAvailability.mutate({
                          doctorId: row.doctor.id,
                          isOnline: next,
                          currentCallCount:
                            row.doctor.availability?.currentCallCount ??
                            BigInt(0),
                        })
                      }
                      onVerify={() => verify.mutate(row.doctor.id)}
                      verifying={
                        verify.isPending &&
                        verify.variables?.toString() ===
                          row.doctor.id.toString()
                      }
                      toggling={
                        setAvailability.isPending &&
                        setAvailability.variables?.doctorId.toString() ===
                          row.doctor.id.toString()
                      }
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DoctorPanelRowItem({
  row,
  index,
  hospital,
  cases,
  isOnline,
  currentCallCount,
  onToggleAvailability,
  onVerify,
  verifying,
  toggling,
}: {
  row: DoctorPanelRow;
  index: number;
  hospital?: Hospital;
  cases: Case[];
  isOnline: boolean;
  currentCallCount: bigint;
  onToggleAvailability: (next: boolean) => void;
  onVerify: () => void;
  verifying: boolean;
  toggling: boolean;
}) {
  const [casesOpen, setCasesOpen] = useState(false);
  const doctor = row.doctor;
  const vBadge = VERIFICATION_BADGE[statusTag(doctor.verificationStatus)];
  const callCount = Number(currentCallCount);

  return (
    <tr className="border-t" data-ocid={`admin.doctors.row.${index + 1}`}>
      <td className="text-foreground px-4 py-3 font-medium whitespace-nowrap">
        {doctor.name}
      </td>
      <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
        {doctor.specialization}
      </td>
      <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
        {hospital?.name ?? "—"}
      </td>
      <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
        {doctor.branchName ?? "Main"}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${vBadge.className}`}
          data-ocid={`admin.doctors.verification.${index + 1}`}
        >
          {vBadge.label}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={isOnline}
            onCheckedChange={onToggleAvailability}
            disabled={toggling}
            aria-label={`Toggle availability for ${doctor.name}`}
            data-ocid={`admin.doctors.availability_switch.${index + 1}`}
          />
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${
              isOnline ? "text-success" : "text-muted-foreground"
            }`}
            data-ocid={`admin.doctors.availability_status.${index + 1}`}
          >
            <span
              className={`inline-block size-1.5 rounded-full ${
                isOnline ? "bg-success" : "bg-muted-foreground/50"
              }`}
            />
            {isOnline ? "Online" : "Offline"}
            {isOnline && callCount > 0 && (
              <span className="text-muted-foreground">
                · {callCount} call{callCount === 1 ? "" : "s"}
              </span>
            )}
          </span>
        </div>
      </td>
      <td className="text-foreground px-4 py-3 text-right font-mono tabular-nums">
        {row.casesHandled.toString()}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCasesOpen(true)}
            data-ocid={`admin.doctors.view_cases_button.${index + 1}`}
          >
            <Eye className="size-4" />
            View cases
          </Button>
          {!isVerified(doctor.verificationStatus) && (
            <Button
              size="sm"
              variant="outline"
              onClick={onVerify}
              disabled={verifying}
              className="border-primary/40 text-primary hover:bg-primary/10"
              data-ocid={`admin.doctors.verify_button.${index + 1}`}
            >
              {verifying ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <BadgeCheck className="size-4" />
              )}
              Verify
            </Button>
          )}
        </div>
      </td>

      <CasesDialog
        open={casesOpen}
        onOpenChange={setCasesOpen}
        doctor={doctor}
        cases={cases}
        index={index}
      />
    </tr>
  );
}

function CasesDialog({
  open,
  onOpenChange,
  doctor,
  cases,
  index,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  doctor: Doctor;
  cases: Case[];
  index: number;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[80vh] max-w-2xl overflow-y-auto"
        data-ocid={`admin.doctors.cases_dialog.${index + 1}`}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg">
            Cases for {doctor.name}
          </DialogTitle>
          <DialogDescription>
            {doctor.specialization} · {cases.length} case
            {cases.length === 1 ? "" : "s"} handled
          </DialogDescription>
        </DialogHeader>

        {cases.length === 0 ? (
          <div
            className="text-muted-foreground py-8 text-center text-sm"
            data-ocid={`admin.doctors.cases_empty_state.${index + 1}`}
          >
            No cases assigned to this doctor yet.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {cases.slice(0, 12).map((c, i) => (
              <li
                key={c.id.toString()}
                className="border-border/60 bg-muted/30 flex flex-col gap-1 rounded-lg border p-3"
                data-ocid={`admin.doctors.case_item.${index + 1}.${i + 1}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground text-sm font-medium">
                    Case #{c.id.toString()}
                  </span>
                  <Badge
                    variant="secondary"
                    data-ocid={`admin.doctors.case_status.${index + 1}.${i + 1}`}
                  >
                    {c.status}
                  </Badge>
                </div>
                <p className="text-muted-foreground line-clamp-2 text-xs">
                  {c.summary || "No summary recorded."}
                </p>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DoctorRegistrationForm({
  hospitals,
  onDone,
}: {
  hospitals: Hospital[];
  onDone: () => void;
}) {
  const { actor } = useBackend();
  const [name, setName] = useState("");
  const [reg, setReg] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [hospitalId, setHospitalId] = useState("");
  const [branchName, setBranchName] = useState("");
  const [region, setRegion] = useState("");

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id.toString() === hospitalId),
    [hospitals, hospitalId],
  );
  const branches = selectedHospital?.branches ?? [];

  const register = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.registerDoctor({
        name,
        registrationNumber: reg,
        specialization,
        hospitalId: BigInt(hospitalId),
        branchName: branchName ? branchName : undefined,
        region,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Doctor registered — pending verification");
      setName("");
      setReg("");
      setSpecialization("");
      setHospitalId("");
      setBranchName("");
      setRegion("");
      onDone();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <UserPlus className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Register a practitioner</CardTitle>
        <CardDescription>
          Add a doctor to the panel. New registrations start pending
          verification.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <PanelField
            label="Full name"
            value={name}
            onChange={setName}
            marker="admin.doctors.register.name.input"
          />
          <PanelField
            label="Certificate of Registration No."
            value={reg}
            onChange={setReg}
            marker="admin.doctors.register.reg.input"
          />
          <PanelField
            label="Specialization"
            value={specialization}
            onChange={setSpecialization}
            marker="admin.doctors.register.specialization.input"
          />
          <PanelField
            label="Region"
            value={region}
            onChange={setRegion}
            marker="admin.doctors.register.region.input"
          />
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              Affiliated hospital
            </Label>
            <Select
              value={hospitalId}
              onValueChange={(v) => {
                setHospitalId(v);
                setBranchName("");
              }}
            >
              <SelectTrigger
                className="w-full"
                data-ocid="admin.doctors.register.hospital.select"
              >
                <SelectValue placeholder="Select a hospital" />
              </SelectTrigger>
              <SelectContent>
                {hospitals.map((h) => (
                  <SelectItem
                    key={h.id.toString()}
                    value={h.id.toString()}
                    data-ocid={`admin.doctors.register.hospital.item.${h.id}`}
                  >
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block text-sm font-medium">Branch</Label>
            <Select
              value={branchName}
              onValueChange={setBranchName}
              disabled={branches.length === 0}
            >
              <SelectTrigger
                className="w-full"
                data-ocid="admin.doctors.register.branch.select"
              >
                <SelectValue
                  placeholder={
                    branches.length === 0
                      ? selectedHospital
                        ? "No branches — main only"
                        : "Select a hospital first"
                      : "Select a branch"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {branches.map((b, i) => (
                  <SelectItem
                    key={`${b.name}-${i}`}
                    value={b.name}
                    data-ocid={`admin.doctors.register.branch.item.${i + 1}`}
                  >
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button
          onClick={() => register.mutate()}
          disabled={
            register.isPending || !name || !reg || !hospitalId || !region
          }
          className="shadow-crimson w-fit"
          data-ocid="admin.doctors.register.submit_button"
        >
          {register.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Register doctor
        </Button>
      </CardContent>
    </Card>
  );
}

function PanelField({
  label,
  value,
  onChange,
  marker,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-ocid={marker}
      />
    </div>
  );
}
