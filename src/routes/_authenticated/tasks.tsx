import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { agentsQuery, projectsQuery, tasksQuery } from "@/lib/gds/queries";
import { createManualTask } from "@/lib/gds.functions";
import { TASK_STATUS_LABEL } from "@/lib/gds/constants";
import { formatDate, formatDateTime } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";
import type { Tables } from "@/integrations/supabase/types";

type View = "kanban" | "list" | "calendar" | "timeline";

export const Route = createFileRoute("/_authenticated/tasks")({
  validateSearch: (s: Record<string, unknown>): { view?: View } => {
    const v = s["view"];
    return v === "kanban" || v === "list" || v === "calendar" || v === "timeline" ? { view: v } : {};
  },
  head: () => pageHead("Manajemen Tugas", "Kanban, daftar, kalender, dan timeline semua tugas."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery()),
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(projectsQuery()),
    ]),
  component: TasksPage,
});

const columns: { title: string; statuses: string[] }[] = [
  { title: "Antre", statuses: ["BACKLOG", "PLANNED", "ASSIGNED", "QUEUED"] },
  { title: "Dikerjakan", statuses: ["IN_PROGRESS", "RENDERING", "REVISION_REQUIRED"] },
  { title: "Review QC", statuses: ["IN_REVIEW"] },
  { title: "Menunggu", statuses: ["WAITING_FOR_APPROVAL", "WAITING_FOR_DEPENDENCY", "APPROVED"] },
  { title: "Terblokir / Gagal", statuses: ["BLOCKED", "FAILED"] },
  { title: "Selesai", statuses: ["COMPLETED", "CANCELLED"] },
];

function TasksPage() {
  const { view = "kanban" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const agentName = (id: string | null) => agents.find((a) => a.id === id)?.name ?? "—";

  return (
    <div>
      <PageHeader
        title="Manajemen Tugas"
        description="Status tugas diperbarui langsung oleh worker. Duplikat dicegah per proyek."
        actions={<ManualTaskDialog agents={agents} />}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["kanban", "list", "calendar", "timeline"] as const).map((v) => (
          <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => void navigate({ to: ".", search: { view: v } })}>
            {v === "kanban" ? "Kanban" : v === "list" ? "Daftar" : v === "calendar" ? "Kalender" : "Timeline"}
          </Button>
        ))}
      </div>
      {tasks.length === 0 ? (
        <EmptyState title="Belum ada tugas" description="Tugas dibuat otomatis dari perintah Owner, atau berikan tugas manual." />
      ) : view === "kanban" ? (
        <div className="grid gap-3 overflow-x-auto pb-2 lg:grid-cols-6">
          {columns.map((c) => {
            const items = tasks.filter((t) => c.statuses.includes(t.status));
            return (
              <div key={c.title} className="min-w-56 rounded-xl border bg-muted/40 p-2">
                <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.title} · {items.length}</p>
                <div className="space-y-2">
                  {items.slice(0, 40).map((t) => <TaskCard key={t.id} task={t} agent={agentName(t.assigned_agent_id)} />)}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === "list" ? (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-3">Tugas</th><th className="px-4 py-3">PIC</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Prioritas</th><th className="px-4 py-3">Deadline</th></tr>
            </thead>
            <tbody className="divide-y">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="max-w-md px-4 py-2.5">
                    <Link to="/projects/$projectId" params={{ projectId: t.project_id }} className="font-medium hover:text-primary">{t.title}</Link>
                    <p className="font-mono text-[11px] text-muted-foreground">{t.code}</p>
                  </td>
                  <td className="px-4 py-2.5">{agentName(t.assigned_agent_id)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={t.status} label={TASK_STATUS_LABEL[t.status]} /></td>
                  <td className="px-4 py-2.5 tabular-nums">{t.priority}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{formatDate(t.deadline)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : view === "calendar" ? (
        <CalendarView tasks={tasks} agentName={agentName} />
      ) : (
        <ol className="relative ml-3 space-y-4 border-l pl-6">
          {tasks.slice(0, 100).map((t) => (
            <li key={t.id}>
              <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-background bg-primary" />
              <p className="text-xs text-muted-foreground">{formatDateTime(t.completed_at ?? t.started_at ?? t.created_at)} · {t.completed_at ? "selesai" : t.started_at ? "dimulai" : "dibuat"}</p>
              <Link to="/projects/$projectId" params={{ projectId: t.project_id }} className="text-sm font-medium hover:text-primary">{t.title}</Link>
              <div className="mt-1"><StatusBadge status={t.status} label={TASK_STATUS_LABEL[t.status]} /></div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TaskCard({ task, agent }: { task: Tables<"tasks">; agent: string }) {
  return (
    <Link to="/projects/$projectId" params={{ projectId: task.project_id }} className="block rounded-lg border bg-card p-2.5 text-sm hover:border-primary/50">
      <p className="line-clamp-2 font-medium">{task.title}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{task.code} · {agent}</p>
      <div className="mt-2"><StatusBadge status={task.status} label={TASK_STATUS_LABEL[task.status]} /></div>
    </Link>
  );
}

function CalendarView({ tasks, agentName }: { tasks: Tables<"tasks">[]; agentName: (id: string | null) => string }) {
  const withDeadline = tasks.filter((t) => t.deadline).sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  const groups = new Map<string, Tables<"tasks">[]>();
  for (const t of withDeadline) {
    const key = formatDate(t.deadline);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  if (groups.size === 0) return <EmptyState title="Belum ada tugas dengan deadline" />;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[...groups.entries()].map(([day, items]) => (
        <div key={day} className="rounded-xl border bg-card p-3">
          <p className="mb-2 text-sm font-semibold">{day}</p>
          <ul className="space-y-1.5">
            {items.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className="truncate">{t.title} <span className="text-xs text-muted-foreground">· {agentName(t.assigned_agent_id)}</span></span>
                <StatusBadge status={t.status} label={TASK_STATUS_LABEL[t.status]} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ManualTaskDialog({ agents }: { agents: Tables<"agents">[] }) {
  const qc = useQueryClient();
  const create = useServerFn(createManualTask);
  const [open, setOpen] = useState(false);
  const [agentId, setAgentId] = useState("");
  const [title, setTitle] = useState("");
  const [instruction, setInstruction] = useState("");
  const [expected, setExpected] = useState("");
  const [priority, setPriority] = useState("3");
  const [deadline, setDeadline] = useState("");
  const m = useMutation({
    mutationFn: () =>
      create({
        data: {
          agentId,
          title,
          instruction,
          priority: Number(priority),
          ...(expected ? { expectedOutput: expected } : {}),
          ...(deadline ? { deadline } : {}),
        },
      }),
    onSuccess: () => {
      toast.success("Tugas manual dikirim ke staf.");
      setOpen(false);
      setTitle(""); setInstruction(""); setExpected("");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus /> Tugas manual</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Beri tugas langsung (Manual Mode)</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Staf</Label>
            <Select value={agentId} onValueChange={setAgentId}>
              <SelectTrigger><SelectValue placeholder="Pilih staf" /></SelectTrigger>
              <SelectContent>
                {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name} — {a.title}{a.is_active ? "" : " (nonaktif)"}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="mt-title">Judul</Label><Input id="mt-title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="mt-ins">Instruksi</Label><Textarea id="mt-ins" rows={4} value={instruction} onChange={(e) => setInstruction(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="mt-exp">Output yang diharapkan (opsional)</Label><Input id="mt-exp" value={expected} onChange={(e) => setExpected(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Prioritas</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["1", "2", "3", "4", "5"].map((p) => <SelectItem key={p} value={p}>{p}{p === "5" ? " (tertinggi)" : ""}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5"><Label htmlFor="mt-dl">Deadline</Label><Input id="mt-dl" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => m.mutate()} disabled={m.isPending || !agentId || title.trim().length < 3 || instruction.trim().length < 5}>Kirim tugas</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
