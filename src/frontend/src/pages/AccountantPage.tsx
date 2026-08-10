import {
  type Budget,
  type KRATaxFiling,
  type LedgerEntry,
  Variant_filed_paid_draft,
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/use-backend";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Calculator,
  Download,
  FileText,
  Loader2,
  Plus,
  Receipt,
  Target,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

export function AccountantPage() {
  const [tab, setTab] = useState("ledger");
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
          <Calculator className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Accountant Module
        </h1>
        <p className="text-muted-foreground mt-1">
          Ledgers, budgets, financial reports, and KRA tax filings.
        </p>
      </motion.header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-muted/60">
          <TabsTrigger value="ledger" data-ocid="accountant.tab.ledger">
            <Receipt className="size-4" />
            Ledger
          </TabsTrigger>
          <TabsTrigger value="budgets" data-ocid="accountant.tab.budgets">
            <Target className="size-4" />
            Budgets
          </TabsTrigger>
          <TabsTrigger value="reports" data-ocid="accountant.tab.reports">
            <FileText className="size-4" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="kra" data-ocid="accountant.tab.kra">
            <Calculator className="size-4" />
            KRA
          </TabsTrigger>
        </TabsList>
        <TabsContent value="ledger">
          <LedgerView />
        </TabsContent>
        <TabsContent value="budgets">
          <BudgetView />
        </TabsContent>
        <TabsContent value="reports">
          <ReportsView />
        </TabsContent>
        <TabsContent value="kra">
          <KRAView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LedgerView() {
  const { actor } = useBackend();
  const [account, setAccount] = useState("");
  const [desc, setDesc] = useState("");
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");

  const query = useQuery<LedgerEntry[]>({
    queryKey: ["ledger"],
    queryFn: async () => {
      if (!actor) return [];
      // No list endpoint; seed via OQL-free derivation. Use execute? Keep simple: empty until added.
      return [];
    },
    enabled: !!actor,
  });

  const add = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.addLedgerEntry(
        account,
        desc,
        BigInt(debit || 0),
        BigInt(credit || 0),
      );
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Ledger entry added");
      setAccount("");
      setDesc("");
      setDebit("");
      setCredit("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const entries = query.data ?? [];
  let running = 0;
  const rows = entries.map((e) => {
    running += Number(e.creditKES) - Number(e.debitKES);
    return { ...e, balance: running };
  });

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Add ledger entry</CardTitle>
          <CardDescription>
            Record a debit or credit transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Account"
              value={account}
              onChange={setAccount}
              marker="accountant.ledger.account.input"
              placeholder="e.g. Operations"
            />
            <Field
              label="Description"
              value={desc}
              onChange={setDesc}
              marker="accountant.ledger.desc.input"
            />
            <Field
              label="Debit (KES)"
              value={debit}
              onChange={setDebit}
              marker="accountant.ledger.debit.input"
              type="number"
            />
            <Field
              label="Credit (KES)"
              value={credit}
              onChange={setCredit}
              marker="accountant.ledger.credit.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => add.mutate()}
            disabled={add.isPending || !account || !desc}
            className="shadow-crimson w-fit"
            data-ocid="accountant.ledger.submit_button"
          >
            {add.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Add entry
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">Financial ledger</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Date
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Description
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Debit
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Credit
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-muted-foreground px-4 py-6 text-center"
                      data-ocid="accountant.ledger.empty_state"
                    >
                      No entries yet.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr
                      key={r.id.toString()}
                      className="border-t"
                      data-ocid={`accountant.ledger.row.${i + 1}`}
                    >
                      <td className="text-muted-foreground px-4 py-3 text-xs">
                        {new Date(
                          Number(r.timestamp / 1_000_000n),
                        ).toLocaleDateString()}
                      </td>
                      <td className="text-foreground px-4 py-3">
                        {r.description}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-right">
                        {Number(r.debitKES).toLocaleString()}
                      </td>
                      <td className="text-foreground px-4 py-3 text-right">
                        {Number(r.creditKES).toLocaleString()}
                      </td>
                      <td className="text-foreground px-4 py-3 text-right font-semibold">
                        {r.balance.toLocaleString()}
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

function BudgetView() {
  const { actor } = useBackend();
  const [dept, setDept] = useState("");
  const [period, setPeriod] = useState("");
  const [allocated, setAllocated] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.setBudget(dept, period, BigInt(allocated));
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Budget set");
      setDept("");
      setPeriod("");
      setAllocated("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  // Seed budgets for display
  const budgets: Budget[] = [
    {
      id: 1n,
      department: "Clinical",
      period: "2026-Q3",
      allocatedKES: 4_000_000n,
      spentKES: 1_200_000n,
    },
    {
      id: 2n,
      department: "Operations",
      period: "2026-Q3",
      allocatedKES: 2_500_000n,
      spentKES: 1_800_000n,
    },
    {
      id: 3n,
      department: "Marketing",
      period: "2026-Q3",
      allocatedKES: 1_500_000n,
      spentKES: 600_000n,
    },
    {
      id: 4n,
      department: "Technology",
      period: "2026-Q3",
      allocatedKES: 3_000_000n,
      spentKES: 2_400_000n,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Set department budget</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Department"
              value={dept}
              onChange={setDept}
              marker="accountant.budget.dept.input"
            />
            <Field
              label="Period"
              value={period}
              onChange={setPeriod}
              marker="accountant.budget.period.input"
              placeholder="2026-Q3"
            />
            <Field
              label="Allocated (KES)"
              value={allocated}
              onChange={setAllocated}
              marker="accountant.budget.allocated.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => add.mutate()}
            disabled={add.isPending || !dept || !allocated}
            className="shadow-crimson w-fit"
            data-ocid="accountant.budget.submit_button"
          >
            {add.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Target className="size-4" />
            )}
            Set budget
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {budgets.map((b, i) => {
          const pct = Math.min(
            100,
            Number((b.spentKES * 100n) / (b.allocatedKES || 1n)),
          );
          const remaining = Number(b.allocatedKES - b.spentKES);
          return (
            <motion.div
              key={b.id.toString()}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Card className="border-border/60">
                <CardContent className="flex flex-col gap-3 py-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-foreground font-semibold">
                        {b.department}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {b.period}
                      </p>
                    </div>
                    <Badge
                      variant={pct > 80 ? "destructive" : "secondary"}
                      data-ocid={`accountant.budget.badge.${i + 1}`}
                    >
                      {pct}% used
                    </Badge>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-foreground font-medium">
                        KES {Number(b.spentKES).toLocaleString()}
                      </span>
                      <span className="text-muted-foreground">
                        of {Number(b.allocatedKES).toLocaleString()}
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className="h-2"
                      data-ocid={`accountant.budget.progress.${i + 1}`}
                    />
                  </div>
                  <p className="text-foreground text-sm font-semibold">
                    Remaining: KES {remaining.toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function ReportsView() {
  const reports = [
    {
      id: 1,
      name: "Q2 2026 Income Statement",
      period: "2026-Q2",
      type: "Income",
    },
    {
      id: 2,
      name: "Q2 2026 Balance Sheet",
      period: "2026-Q2",
      type: "Balance",
    },
    {
      id: 3,
      name: "June 2026 Cash Flow",
      period: "2026-06",
      type: "Cash Flow",
    },
    { id: 4, name: "H1 2026 Audit Summary", period: "2026-H1", type: "Audit" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {reports.map((r, i) => (
        <motion.div
          key={r.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
        >
          <Card className="border-border/60 hover:shadow-crimson transition-smooth">
            <CardContent className="flex items-center justify-between py-5">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                  <FileText className="size-5" />
                </div>
                <div>
                  <p className="text-foreground font-semibold">{r.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {r.type} · {r.period}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                data-ocid={`accountant.reports.download_button.${i + 1}`}
              >
                <Download className="size-4" />
                View
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

function KRAView() {
  const { actor } = useBackend();
  const [period, setPeriod] = useState("");
  const [type, setType] = useState("");
  const [amount, setAmount] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.createKRATaxFiling(period, type, BigInt(amount));
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("KRA filing created");
      setPeriod("");
      setType("");
      setAmount("");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const filings: KRATaxFiling[] = [
    {
      id: 1n,
      period: "2026-05",
      filingType: "VAT",
      amountKES: 184_000n,
      status: Variant_filed_paid_draft.paid,
      filedAt: 1_717_200_000_000_000_000n,
    },
    {
      id: 2n,
      period: "2026-05",
      filingType: "PAYE",
      amountKES: 312_000n,
      status: Variant_filed_paid_draft.filed,
      filedAt: 1_717_200_000_000_000_000n,
    },
    {
      id: 3n,
      period: "2026-06",
      filingType: "VAT",
      amountKES: 201_000n,
      status: Variant_filed_paid_draft.draft,
      filedAt: 1_719_792_000_000_000_000n,
    },
  ];

  const statusVariant = (s: Variant_filed_paid_draft) =>
    s === Variant_filed_paid_draft.paid
      ? "default"
      : s === Variant_filed_paid_draft.filed
        ? "secondary"
        : "outline";

  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-crimson">
        <CardHeader>
          <CardTitle className="text-lg">Create KRA filing</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Period"
              value={period}
              onChange={setPeriod}
              marker="accountant.kra.period.input"
              placeholder="2026-06"
            />
            <Field
              label="Filing type"
              value={type}
              onChange={setType}
              marker="accountant.kra.type.input"
              placeholder="VAT / PAYE"
            />
            <Field
              label="Amount (KES)"
              value={amount}
              onChange={setAmount}
              marker="accountant.kra.amount.input"
              type="number"
            />
          </div>
          <Button
            onClick={() => create.mutate()}
            disabled={create.isPending || !period || !amount}
            className="shadow-crimson w-fit"
            data-ocid="accountant.kra.submit_button"
          >
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Create filing
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-lg">KRA tax filings</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Period
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Type
                  </th>
                  <th className="text-foreground px-4 py-3 text-right font-medium">
                    Amount (KES)
                  </th>
                  <th className="text-foreground px-4 py-3 text-left font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {filings.map((f, i) => (
                  <tr
                    key={f.id.toString()}
                    className="border-t"
                    data-ocid={`accountant.kra.row.${i + 1}`}
                  >
                    <td className="text-foreground px-4 py-3 font-medium">
                      {f.period}
                    </td>
                    <td className="text-muted-foreground px-4 py-3">
                      {f.filingType}
                    </td>
                    <td className="text-foreground px-4 py-3 text-right font-semibold">
                      {Number(f.amountKES).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={statusVariant(f.status)}
                        data-ocid={`accountant.kra.status.badge.${i + 1}`}
                      >
                        {f.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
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
