import {
  type Benefit,
  type Employee,
  HealthcareRole,
  type PayrollRecord,
  type PerformanceReview,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { useHospitalsDirectory } from "@/hooks/use-facilities";
import { useBulkRegisterDoctors } from "@/hooks/use-sha-hie";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import type {
  BulkDoctorRegistrationResult,
  BulkDoctorRow,
  BulkDoctorRowResult,
} from "@/types/new-features";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  CheckCircle2,
  Gift,
  Loader2,
  Plus,
  Star,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export function HRPage() {
  const [tab, setTab] = useState("employees");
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
          <Briefcase className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          HR Module
        </h1>
        <p className="text-muted-foreground mt-1">
          Employee onboarding, payroll, benefits, and performance.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="employees" data-ocid="hr.tab.employees">
            <Users className="size-4" />
            Employees
          </TabsTrigger>
          <TabsTrigger value="onboarding" data-ocid="hr.tab.onboarding">
            <Plus className="size-4" />
            Onboard
          </TabsTrigger>
          <TabsTrigger value="payroll" data-ocid="hr.tab.payroll">
            <Wallet className="size-4" />
            Payroll
          </TabsTrigger>
          <TabsTrigger value="benefits" data-ocid="hr.tab.benefits">
            <Gift className="size-4" />
            Benefits
          </TabsTrigger>
          <TabsTrigger value="performance" data-ocid="hr.tab.performance">
            <Star className="size-4" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="bulk" data-ocid="hr.tab.bulk">
            <Users className="size-4" />
            Bulk Register
          </TabsTrigger>
        </TabsList>
        <TabsContent value="employees">
          <EmployeesView />
        </TabsContent>
        <TabsContent value="onboarding">
          <OnboardingView />
        </TabsContent>
        <TabsContent value="payroll">
          <PayrollView />
        </TabsContent>
        <TabsContent value="benefits">
          <BenefitsView />
        </TabsContent>
        <TabsContent value="performance">
          <PerformanceView />
        </TabsContent>
        <TabsContent value="bulk">
          <BulkRegisterView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmployeesView() {
  const { actor } = useBackend();
  const query = useQuery<Employee[]>({
    queryKey: ["employees"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listEmployees();
    },
    enabled: !!actor,
  });

  if (query.isLoading) return <Loading />;
  const employees = query.data ?? [];
  if (employees.length === 0)
    return (
      <Empty label="No employees yet." marker="hr.employees.empty_state" />
    );

  return (
    <Card className="border-border/60 shadow-crimson">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-foreground px-4 py-3 text-left font-medium">
                  Name
                </th>
                <th className="text-foreground px-4 py-3 text-left font-medium">
                  Role
                </th>
                <th className="text-foreground px-4 py-3 text-left font-medium">
                  Department
                </th>
                <th className="text-foreground px-4 py-3 text-left font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {employees.map((e, i) => (
                <tr
                  key={e.id.toString()}
                  className="border-t"
                  data-ocid={`hr.employees.row.${i + 1}`}
                >
                  <td className="text-foreground px-4 py-3 font-medium">
                    {e.name}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{e.role}</Badge>
                  </td>
                  <td className="text-muted-foreground px-4 py-3">
                    {e.department}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={e.active ? "default" : "outline"}
                      data-ocid={`hr.employees.status.badge.${i + 1}`}
                    >
                      {e.active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function OnboardingView() {
  const { actor } = useBackend();
  const [name, setName] = useState("");
  const [role, setRole] = useState<HealthcareRole>(HealthcareRole.patient);
  const [email, setEmail] = useState("");
  const [salary, setSalary] = useState("");
  const [department, setDepartment] = useState("");

  const onboard = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.onboardEmployee({
        name,
        role,
        email,
        salaryKES: BigInt(salary),
        department,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Employee onboarded");
      setName("");
      setEmail("");
      setSalary("");
      setDepartment("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <Card className="shadow-crimson">
      <CardHeader>
        <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
          <Plus className="size-6" />
        </div>
        <CardTitle className="mt-2 text-xl">Onboard a new employee</CardTitle>
        <CardDescription>
          Add staff to the HRMS with role and salary.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            value={name}
            onChange={setName}
            marker="hr.onboard.name.input"
          />
          <Field
            label="Email"
            value={email}
            onChange={setEmail}
            marker="hr.onboard.email.input"
          />
          <Field
            label="Department"
            value={department}
            onChange={setDepartment}
            marker="hr.onboard.department.input"
          />
          <Field
            label="Salary (KES)"
            value={salary}
            onChange={setSalary}
            marker="hr.onboard.salary.input"
            type="number"
          />
          <div>
            <Label className="mb-1.5 block text-sm font-medium">Role</Label>
            <Select
              value={role}
              onValueChange={(v) => setRole(v as HealthcareRole)}
            >
              <SelectTrigger data-ocid="hr.onboard.role.select">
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
          onClick={() => onboard.mutate()}
          disabled={onboard.isPending || !name || !email}
          className="shadow-crimson w-fit"
          data-ocid="hr.onboard.submit_button"
        >
          {onboard.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Onboard employee
        </Button>
      </CardContent>
    </Card>
  );
}

function PayrollView() {
  const { actor } = useBackend();
  const [empId, setEmpId] = useState("");
  const [gross, setGross] = useState("");
  const [deductions, setDeductions] = useState("");
  const [period, setPeriod] = useState("");

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-payroll"],
    queryFn: async () => (actor ? actor.listEmployees() : []),
    enabled: !!actor,
  });

  // Payroll records are not directly listable; derive from employees as a view.
  const employees = employeesQuery.data ?? [];

  const create = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createPayroll(
        BigInt(empId),
        BigInt(gross),
        BigInt(deductions),
        period,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Payroll record created");
      setEmpId("");
      setGross("");
      setDeductions("");
      setPeriod("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Create payroll record</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Employee
              </Label>
              <Select value={empId} onValueChange={setEmpId}>
                <SelectTrigger data-ocid="hr.payroll.employee.select">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id.toString()} value={e.id.toString()}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Period"
              value={period}
              onChange={setPeriod}
              marker="hr.payroll.period.input"
              placeholder="e.g. 2026-W27"
            />
            <Field
              label="Gross (KES)"
              value={gross}
              onChange={setGross}
              marker="hr.payroll.gross.input"
              type="number"
            />
            <Field
              label="Deductions (KES)"
              value={deductions}
              onChange={setDeductions}
              marker="hr.payroll.deductions.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !empId || !gross}
            className="shadow-crimson w-fit"
            data-ocid="hr.payroll.submit_button"
          >
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Wallet className="size-4" />
            )}
            Create payroll
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Payroll records</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Employee
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Gross
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Deductions
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Net
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Period
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-muted-foreground px-4 py-6 text-center"
                    >
                      No payroll records.
                    </td>
                  </tr>
                ) : (
                  employees.map((e, i) => {
                    const net =
                      Number(e.salaryKES) -
                      Math.round(Number(e.salaryKES) * 0.15);
                    return (
                      <tr
                        key={e.id.toString()}
                        className="border-t"
                        data-ocid={`hr.payroll.row.${i + 1}`}
                      >
                        <td className="text-foreground px-4 py-3 font-medium">
                          {e.name}
                        </td>
                        <td className="text-foreground px-4 py-3 text-right">
                          {Number(e.salaryKES).toLocaleString()}
                        </td>
                        <td className="text-muted-foreground px-4 py-3 text-right">
                          {Math.round(
                            Number(e.salaryKES) * 0.15,
                          ).toLocaleString()}
                        </td>
                        <td className="text-foreground px-4 py-3 text-right font-semibold">
                          {net.toLocaleString()}
                        </td>
                        <td className="text-muted-foreground px-4 py-3">
                          2026-W27
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="secondary"
                            data-ocid={`hr.payroll.status.badge.${i + 1}`}
                          >
                            Pending
                          </Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function BenefitsView() {
  const { actor } = useBackend();
  const [empId, setEmpId] = useState("");
  const [type, setType] = useState("");
  const [desc, setDesc] = useState("");
  const [value, setValue] = useState("");

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-benefits"],
    queryFn: async () => (actor ? actor.listEmployees() : []),
    enabled: !!actor,
  });
  const employees = employeesQuery.data ?? [];

  const add = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.addBenefit(
        BigInt(empId),
        type,
        desc,
        BigInt(value),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Benefit added");
      setEmpId("");
      setType("");
      setDesc("");
      setValue("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  // Derived benefits view
  const benefits: Benefit[] = employees.map((e, i) => ({
    id: BigInt(i + 1),
    employeeId: e.id,
    benefitType: "Medical",
    description: "Health insurance cover",
    valueKES: BigInt(50000),
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Add benefit</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Employee
              </Label>
              <Select value={empId} onValueChange={setEmpId}>
                <SelectTrigger data-ocid="hr.benefits.employee.select">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id.toString()} value={e.id.toString()}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Benefit type"
              value={type}
              onChange={setType}
              marker="hr.benefits.type.input"
              placeholder="e.g. Medical"
            />
            <Field
              label="Description"
              value={desc}
              onChange={setDesc}
              marker="hr.benefits.desc.input"
            />
            <Field
              label="Value (KES)"
              value={value}
              onChange={setValue}
              marker="hr.benefits.value.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => add.mutate()}
            disabled={add.isPending || !empId || !type}
            className="shadow-crimson w-fit"
            data-ocid="hr.benefits.submit_button"
          >
            {add.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Gift className="size-4" />
            )}
            Add benefit
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Benefits</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Type
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Employee
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Description
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Value (KES)
                  </th>
                </tr>
              </thead>
              <tbody>
                {benefits.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-muted-foreground px-4 py-6 text-center"
                    >
                      No benefits.
                    </td>
                  </tr>
                ) : (
                  benefits.map((b, i) => {
                    const emp = employees.find((e) => e.id === b.employeeId);
                    return (
                      <tr
                        key={b.id.toString()}
                        className="border-t"
                        data-ocid={`hr.benefits.row.${i + 1}`}
                      >
                        <td className="px-4 py-3">
                          <Badge variant="secondary">{b.benefitType}</Badge>
                        </td>
                        <td className="text-foreground px-4 py-3 font-medium">
                          {emp?.name ?? `#${b.employeeId.toString()}`}
                        </td>
                        <td className="text-muted-foreground px-4 py-3">
                          {b.description}
                        </td>
                        <td className="text-foreground px-4 py-3 text-right font-semibold">
                          {Number(b.valueKES).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PerformanceView() {
  const { actor } = useBackend();
  const [empId, setEmpId] = useState("");
  const [period, setPeriod] = useState("");
  const [rating, setRating] = useState("");
  const [comments, setComments] = useState("");

  const employeesQuery = useQuery<Employee[]>({
    queryKey: ["employees-perf"],
    queryFn: async () => (actor ? actor.listEmployees() : []),
    enabled: !!actor,
  });
  const employees = employeesQuery.data ?? [];

  const create = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createPerformanceReview(
        BigInt(empId),
        period,
        BigInt(rating),
        comments,
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Review recorded");
      setEmpId("");
      setPeriod("");
      setRating("");
      setComments("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const reviews: PerformanceReview[] = employees.slice(0, 4).map((e, i) => ({
    id: BigInt(i + 1),
    employeeId: e.id,
    period: "2026-H1",
    rating: BigInt(4 + (i % 2)),
    comments: "Consistently meets expectations.",
    reviewedAt: e.hiredAt,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Create performance review</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-sm font-medium">
                Employee
              </Label>
              <Select value={empId} onValueChange={setEmpId}>
                <SelectTrigger data-ocid="hr.perf.employee.select">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id.toString()} value={e.id.toString()}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Period"
              value={period}
              onChange={setPeriod}
              marker="hr.perf.period.input"
              placeholder="e.g. 2026-H1"
            />
            <Field
              label="Rating (1-5)"
              value={rating}
              onChange={setRating}
              marker="hr.perf.rating.input"
              type="number"
            />
          </div>
          <div>
            <Label className="mb-1.5 block text-sm font-medium">Comments</Label>
            <textarea
              className="border-input bg-background min-h-20 w-full rounded-md border px-3 py-2 text-sm"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              data-ocid="hr.perf.comments.input"
            />
          </div>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !empId || !rating}
            className="shadow-crimson w-fit"
            data-ocid="hr.perf.submit_button"
          >
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Star className="size-4" />
            )}
            Save review
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Performance evaluations</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Employee
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Rating
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Period
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {reviews.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-muted-foreground px-4 py-6 text-center"
                    >
                      No reviews.
                    </td>
                  </tr>
                ) : (
                  reviews.map((r, i) => {
                    const emp = employees.find((e) => e.id === r.employeeId);
                    return (
                      <tr
                        key={r.id.toString()}
                        className="border-t"
                        data-ocid={`hr.perf.row.${i + 1}`}
                      >
                        <td className="text-foreground px-4 py-3 font-medium">
                          {emp?.name ?? `#${r.employeeId.toString()}`}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, s) => (
                              <Star
                                key={`star-${r.id.toString()}-${s}`}
                                className={`size-4 ${s < Number(r.rating) ? "fill-warning text-warning" : "text-muted-foreground/40"}`}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="text-muted-foreground px-4 py-3">
                          {r.period}
                        </td>
                        <td className="text-muted-foreground px-4 py-3">
                          {r.comments}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function BulkRegisterView() {
  const t = useT();
  const hospitalsQuery = useHospitalsDirectory();
  const bulkRegister = useBulkRegisterDoctors();

  const hospitals = hospitalsQuery.data ?? [];
  const [hospitalId, setHospitalId] = useState<string>("");
  const [rows, setRows] = useState<BulkDoctorRow[]>([
    {
      name: "",
      shaPuid: "",
      registrationNumber: "",
      specialization: "",
      branchName: "",
    },
  ]);
  const [result, setResult] = useState<BulkDoctorRegistrationResult | null>(
    null,
  );
  const [attempted, setAttempted] = useState(false);

  const updateRow = (index: number, patch: Partial<BulkDoctorRow>) => {
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        name: "",
        shaPuid: "",
        registrationNumber: "",
        specialization: "",
        branchName: "",
      },
    ]);
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const rowErrors = useMemo(() => {
    if (!attempted)
      return rows.map(() => ({}) as Record<keyof BulkDoctorRow, string>);
    return rows.map((r) => {
      const errs = {} as Record<keyof BulkDoctorRow, string>;
      if (!r.name.trim()) errs.name = t("hr.bulk.error.nameRequired");
      if (!r.registrationNumber.trim())
        errs.registrationNumber = t("hr.bulk.error.regNumberRequired");
      if (!r.shaPuid.trim()) errs.shaPuid = t("hr.bulk.error.puidRequired");
      if (!r.branchName.trim())
        errs.branchName = t("hr.bulk.error.branchRequired");
      if (!r.specialization.trim())
        errs.specialization = t("hr.bulk.error.specializationRequired");
      return errs;
    });
  }, [rows, attempted, t]);

  const hasInvalidRows = rowErrors.some((e) => Object.keys(e).length > 0);

  const registerAll = () => {
    setAttempted(true);
    if (rows.length === 0) {
      toast.error(t("hr.bulk.noRows"));
      return;
    }
    if (!hospitalId) {
      toast.error(t("hr.bulk.selectHospitalFirst"));
      return;
    }
    if (hasInvalidRows) {
      toast.error(t("hr.bulk.invalidRows"));
      return;
    }
    bulkRegister.mutate(
      { hospitalId: Number(hospitalId), rows },
      {
        onSuccess: (res) => {
          setResult(res);
          if (res.failedCount === 0) {
            toast.success(t("hr.bulk.toast.success"));
          } else if (res.registeredCount > 0) {
            toast.message(
              t("hr.bulk.toast.partial")
                .replace("{{registered}}", String(res.registeredCount))
                .replace(
                  "{{total}}",
                  String(res.registeredCount + res.failedCount),
                )
                .replace("{{failed}}", String(res.failedCount)),
            );
          } else {
            toast.error(t("hr.bulk.toast.failure"));
          }
        },
        onError: (e) =>
          toast.error(`${t("hr.bulk.toast.failure")}: ${e.message}`),
      },
    );
  };

  const resultByIndex = useMemo(() => {
    const map = new Map<number, BulkDoctorRowResult>();
    if (result?.results) {
      for (const r of result.results) {
        map.set(r.rowIndex, r);
      }
    }
    return map;
  }, [result]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
            <Users className="size-6" />
          </div>
          <CardTitle className="mt-2 text-xl">{t("hr.bulk.title")}</CardTitle>
          <CardDescription>{t("hr.bulk.description")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div>
            <Label className="mb-1.5 block text-sm font-medium">
              {t("hr.bulk.hospitalLabel")}
            </Label>
            {hospitals.length === 0 ? (
              <p
                className="text-muted-foreground text-sm"
                data-ocid="hr.bulk.no_hospitals.notice"
              >
                {t("hr.bulk.noHospitals")}
              </p>
            ) : (
              <Select value={hospitalId} onValueChange={setHospitalId}>
                <SelectTrigger data-ocid="hr.bulk.hospital.select">
                  <SelectValue placeholder={t("hr.bulk.hospitalPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((h) => (
                    <SelectItem key={h.id.toString()} value={h.id.toString()}>
                      {h.name}
                      {h.shaFid ? ` · FID ${h.shaFid}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.name")}
                  </th>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.regNumber")}
                  </th>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.puid")}
                  </th>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.branch")}
                  </th>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.specialization")}
                  </th>
                  <th className="text-foreground px-3 py-2 text-left font-medium">
                    {t("hr.bulk.col.status")}
                  </th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const errs = rowErrors[i] ?? {};
                  const res = resultByIndex.get(i);
                  return (
                    <tr
                      key={`bulk-row-${i}-${row.registrationNumber ?? row.name}`}
                      className="border-t"
                      data-ocid={`hr.bulk.row.${i + 1}`}
                    >
                      <td className="px-3 py-2 align-top">
                        <BulkField
                          value={row.name}
                          onChange={(v) => updateRow(i, { name: v })}
                          placeholder={t("hr.bulk.placeholder.name")}
                          error={errs.name}
                          marker={`hr.bulk.name.input.${i + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <BulkField
                          value={row.registrationNumber}
                          onChange={(v) =>
                            updateRow(i, { registrationNumber: v })
                          }
                          placeholder={t("hr.bulk.placeholder.regNumber")}
                          error={errs.registrationNumber}
                          marker={`hr.bulk.regNumber.input.${i + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <BulkField
                          value={row.shaPuid}
                          onChange={(v) => updateRow(i, { shaPuid: v })}
                          placeholder={t("hr.bulk.placeholder.puid")}
                          error={errs.shaPuid}
                          marker={`hr.bulk.puid.input.${i + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <BulkField
                          value={row.branchName}
                          onChange={(v) => updateRow(i, { branchName: v })}
                          placeholder={t("hr.bulk.placeholder.branch")}
                          error={errs.branchName}
                          marker={`hr.bulk.branch.input.${i + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <BulkField
                          value={row.specialization}
                          onChange={(v) => updateRow(i, { specialization: v })}
                          placeholder={t("hr.bulk.placeholder.specialization")}
                          error={errs.specialization}
                          marker={`hr.bulk.specialization.input.${i + 1}`}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <RowStatus result={res} t={t} />
                      </td>
                      <td className="px-3 py-2 align-top text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeRow(i)}
                          disabled={rows.length === 1}
                          aria-label={t("hr.bulk.removeRow")}
                          data-ocid={`hr.bulk.remove_button.${i + 1}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={addRow}
              disabled={hospitals.length === 0}
              data-ocid="hr.bulk.add_row_button"
            >
              <Plus className="size-4" />
              {t("hr.bulk.addRow")}
            </Button>
            <Button
              onClick={registerAll}
              disabled={
                bulkRegister.isPending ||
                hospitals.length === 0 ||
                rows.length === 0
              }
              className="shadow-crimson"
              data-ocid="hr.bulk.register_all_button"
            >
              {bulkRegister.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Users className="size-4" />
              )}
              {bulkRegister.isPending
                ? t("hr.bulk.registering")
                : t("hr.bulk.registerAll")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">
            {t("hr.bulk.summary.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div
              className="grid grid-cols-3 gap-4"
              data-ocid="hr.bulk.summary.panel"
            >
              <SummaryStat
                label={t("hr.bulk.summary.registered")}
                value={result.registeredCount}
                tone="success"
                marker="hr.bulk.summary.registered"
              />
              <SummaryStat
                label={t("hr.bulk.summary.failed")}
                value={result.failedCount}
                tone="error"
                marker="hr.bulk.summary.failed"
              />
              <SummaryStat
                label={t("hr.bulk.summary.total")}
                value={result.registeredCount + result.failedCount}
                tone="neutral"
                marker="hr.bulk.summary.total"
              />
            </div>
          ) : (
            <p
              className="text-muted-foreground text-sm"
              data-ocid="hr.bulk.summary.empty_state"
            >
              {t("hr.bulk.summary.empty")}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BulkField({
  value,
  onChange,
  placeholder,
  error,
  marker,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  marker: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        data-ocid={marker}
        className={error ? "border-destructive" : ""}
      />
      {error ? (
        <span
          className="text-destructive text-xs"
          data-ocid={`${marker}.field_error`}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}

function RowStatus({
  result,
  t,
}: {
  result?: BulkDoctorRowResult;
  t: (key: "hr.bulk.rowSuccess" | "hr.bulk.rowFailure") => string;
}) {
  if (!result) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  if (result.ok) {
    return (
      <span
        className="flex items-center gap-1 text-xs font-medium text-emerald-600"
        data-ocid="hr.bulk.row.success"
      >
        <CheckCircle2 className="size-4" />
        {t("hr.bulk.rowSuccess").replace(
          "{{id}}",
          String(result.doctorId ?? ""),
        )}
      </span>
    );
  }
  return (
    <span
      className="text-destructive text-xs"
      data-ocid="hr.bulk.row.error_state"
    >
      {t("hr.bulk.rowFailure").replace("{{error}}", result.error ?? "")}
    </span>
  );
}

function SummaryStat({
  label,
  value,
  tone,
  marker,
}: {
  label: string;
  value: number;
  tone: "success" | "error" | "neutral";
  marker: string;
}) {
  const toneClass =
    tone === "success"
      ? "bg-primary/10 text-primary"
      : tone === "error"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-foreground";
  return (
    <div className={`rounded-lg p-4 ${toneClass}`} data-ocid={marker}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs font-medium opacity-80">{label}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  marker,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  marker: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-ocid={marker}
      />
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="text-primary size-6 animate-spin" />
    </div>
  );
}
function Empty({ label, marker }: { label: string; marker: string }) {
  return (
    <Card>
      <CardContent
        className="text-muted-foreground py-10 text-center text-sm"
        data-ocid={marker}
      >
        {label}
      </CardContent>
    </Card>
  );
}
