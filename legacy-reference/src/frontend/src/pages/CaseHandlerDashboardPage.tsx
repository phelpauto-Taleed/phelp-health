import {
  type Case,
  type CaseEvent,
  CaseStatus,
  type TriageConversation,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { ConversationThread } from "@/components/triage/ConversationThread";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBackend } from "@/hooks/use-backend";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquareText,
  Phone,
  Pill,
  Stethoscope,
  Truck,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_VARIANT: Record<
  CaseStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  [CaseStatus.open]: "secondary",
  [CaseStatus.inProgress]: "default",
  [CaseStatus.escalated]: "destructive",
  [CaseStatus.transferred]: "outline",
  [CaseStatus.discharged]: "outline",
};

const STAGES = [
  { key: "triage", label: "Triage", icon: ClipboardList },
  { key: "telemedicine", label: "Telemedicine", icon: Phone },
  { key: "ambulance", label: "Ambulance", icon: Truck },
  { key: "pharmacy", label: "Pharmacy", icon: Pill },
  { key: "discharge", label: "Discharge", icon: CheckCircle2 },
];

export function CaseHandlerDashboardPage() {
  const { actor } = useBackend();
  const casesQuery = useQuery<Case[]>({
    queryKey: ["cases"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listCases();
    },
    enabled: !!actor,
  });

  const [selectedCase, setSelectedCase] = useState<Case | null>(null);

  if (casesQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="text-primary size-6 animate-spin" />
      </div>
    );
  }

  const cases = casesQuery.data ?? [];
  const counts = {
    total: cases.length,
    open: cases.filter((c) => c.status === CaseStatus.open).length,
    inProgress: cases.filter((c) => c.status === CaseStatus.inProgress).length,
    escalated: cases.filter((c) => c.status === CaseStatus.escalated).length,
    discharged: cases.filter((c) => c.status === CaseStatus.discharged).length,
  };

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
          <ClipboardList className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Case Handler Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Monitor patient journeys, update statuses, and view case timelines.
        </p>
      </motion.header>

      {/* Workload overview */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <OverviewCard
          label="Total"
          value={counts.total}
          icon={ClipboardList}
          index={0}
        />
        <OverviewCard
          label="Open"
          value={counts.open}
          icon={Activity}
          index={1}
        />
        <OverviewCard
          label="In progress"
          value={counts.inProgress}
          icon={Stethoscope}
          index={2}
        />
        <OverviewCard
          label="Escalated"
          value={counts.escalated}
          icon={Activity}
          index={3}
        />
        <OverviewCard
          label="Discharged"
          value={counts.discharged}
          icon={CheckCircle2}
          index={4}
        />
      </div>

      {/* Case list */}
      {cases.length === 0 ? (
        <Card>
          <CardContent
            className="text-muted-foreground py-12 text-center"
            data-ocid="cases.empty_state"
          >
            <ClipboardList className="mx-auto mb-3 size-10 opacity-40" />
            No cases assigned yet.
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/60 shadow-crimson">
          <CardHeader>
            <CardTitle className="text-lg">Active cases</CardTitle>
            <CardDescription>
              Click a row to view the full timeline and update status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Case ID
                    </th>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Patient
                    </th>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Status
                    </th>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Handler
                    </th>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Created
                    </th>
                    <th className="text-foreground px-3 py-2 text-left font-medium">
                      Last update
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c, i) => (
                    <tr
                      key={c.id.toString()}
                      onClick={() => setSelectedCase(c)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedCase(c);
                        }
                      }}
                      tabIndex={0}
                      className="border-t transition-smooth hover:bg-muted/40 cursor-pointer"
                      data-ocid={`cases.row.${i + 1}`}
                    >
                      <td className="text-foreground px-3 py-3 font-mono font-medium">
                        #{c.id.toString()}
                      </td>
                      <td className="text-foreground px-3 py-3">
                        Patient #{c.patientId.toString()}
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={STATUS_VARIANT[c.status]}
                          data-ocid={`cases.status.badge.${i + 1}`}
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="text-muted-foreground px-3 py-3 text-xs">
                        {c.caseHandlerId
                          ? `${c.caseHandlerId.toText().slice(0, 8)}…`
                          : "Unassigned"}
                      </td>
                      <td className="text-muted-foreground px-3 py-3 text-xs">
                        {new Date(
                          Number(c.createdAt / 1_000_000n),
                        ).toLocaleDateString()}
                      </td>
                      <td className="text-muted-foreground px-3 py-3 text-xs">
                        {new Date(
                          Number(c.updatedAt / 1_000_000n),
                        ).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedCase && (
        <CaseDetailDialog
          caseItem={selectedCase}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  );
}

function OverviewCard({
  label,
  value,
  icon: Icon,
  index,
}: { label: string; value: number; icon: typeof Activity; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="border-border/60">
        <CardContent className="flex flex-col gap-1 py-4">
          <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
            <Icon className="size-4" />
          </div>
          <p className="text-foreground text-2xl font-bold">{value}</p>
          <p className="text-muted-foreground text-xs">{label}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CaseDetailDialog({
  caseItem: c,
  onClose,
}: { caseItem: Case; onClose: () => void }) {
  const { actor } = useBackend();
  const [newStatus, setNewStatus] = useState<CaseStatus>(c.status);
  const [note, setNote] = useState("");

  const eventsQuery = useQuery<CaseEvent[]>({
    queryKey: ["case-events", c.id.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listCaseEvents(c.id);
    },
    enabled: !!actor,
  });

  const updateStatus = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const res = await actor.updateCaseStatus({
        caseId: c.id,
        status: newStatus,
        note: note || undefined,
      });
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success("Case status updated");
      setNote("");
      onClose();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const events = eventsQuery.data ?? [];
  const stageStatus = (stageKey: string) => {
    const ev = events.find((e) => e.eventType.toLowerCase().includes(stageKey));
    if (!ev) return "pending";
    return "done";
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl" data-ocid="cases.dialog">
        <DialogHeader>
          <DialogTitle>Case #{c.id.toString()}</DialogTitle>
          <DialogDescription>{c.summary}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Timeline */}
          <div>
            <h4 className="text-foreground mb-3 text-sm font-semibold">
              Patient journey timeline
            </h4>
            <div className="flex flex-col gap-2">
              {STAGES.map((s, i) => {
                const status = stageStatus(s.key);
                const ev = events.find((e) =>
                  e.eventType.toLowerCase().includes(s.key),
                );
                return (
                  <div
                    key={s.key}
                    className="flex items-start gap-3"
                    data-ocid={`cases.timeline.item.${i + 1}`}
                  >
                    <div
                      className={`flex size-8 items-center justify-center rounded-full ${status === "done" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      <s.icon className="size-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-foreground text-sm font-medium">
                        {s.label}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {ev
                          ? new Date(
                              Number(ev.timestamp / 1_000_000n),
                            ).toLocaleString()
                          : "Pending"}
                      </p>
                    </div>
                    <Badge variant={status === "done" ? "default" : "outline"}>
                      {status === "done" ? "Done" : "Pending"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Triage conversation review */}
          {c.triageSessionId !== undefined && (
            <TriageConversationSection sessionId={c.triageSessionId} />
          )}

          {/* Status update */}
          <div className="border-border bg-muted/30 rounded-lg border p-4">
            <h4 className="text-foreground mb-3 text-sm font-semibold">
              Update case status
            </h4>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as CaseStatus)}
              >
                <SelectTrigger
                  className="sm:w-48"
                  data-ocid="cases.status.select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(CaseStatus).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input
                className="border-input bg-background flex-1 rounded-md border px-3 py-2 text-sm"
                placeholder="Optional note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                data-ocid="cases.note.input"
              />
              <Button
                onClick={() => updateStatus.mutate()}
                disabled={updateStatus.isPending}
                data-ocid="cases.update_button"
              >
                {updateStatus.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                Update
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * TriageConversationSection — loads and displays the full triage conversation
 * transcript for a case's triageSessionId, rendered as a doctor-reviewable
 * Q&A thread. Hidden entirely when the case has no triageSessionId (handled
 * by the parent). Handles loading, error, empty, and ok Result variants.
 */
function TriageConversationSection({ sessionId }: { sessionId: bigint }) {
  const { actor } = useBackend();
  const t = useT();

  const conversationQuery = useQuery<TriageConversation | null>({
    queryKey: ["triage-conversation", sessionId.toString()],
    queryFn: async () => {
      if (!actor) return null;
      const res = await actor.getTriageConversation(sessionId);
      if (res.__kind__ === "err") {
        throw new Error(errorToString(res.err));
      }
      return res.ok;
    },
    enabled: !!actor,
    retry: 1,
  });

  return (
    <div
      className="border-border bg-muted/30 rounded-lg border p-4"
      data-ocid="cases.triage_conversation.section"
    >
      <div className="mb-3 flex items-center gap-2">
        <div className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-lg">
          <MessageSquareText className="size-4" />
        </div>
        <h4 className="text-foreground text-sm font-semibold">
          {t("triage.conversation.title")}
        </h4>
      </div>

      {conversationQuery.isLoading ? (
        <div
          className="flex items-center justify-center gap-2 py-10"
          data-ocid="cases.triage_conversation.loading_state"
        >
          <Loader2 className="text-primary size-5 animate-spin" />
          <span className="text-muted-foreground text-sm">
            Loading conversation…
          </span>
        </div>
      ) : conversationQuery.isError ? (
        <div
          className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm"
          data-ocid="cases.triage_conversation.error_state"
        >
          <MessageSquareText className="size-8 opacity-40" />
          <p>Could not load the triage conversation.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => conversationQuery.refetch()}
            data-ocid="cases.triage_conversation.retry_button"
          >
            Try again
          </Button>
        </div>
      ) : (
        <ConversationThread
          variant="doctor"
          steps={conversationQuery.data?.steps ?? []}
          className="h-[40vh] w-full"
          marker="cases.triage_conversation"
        />
      )}
    </div>
  );
}
