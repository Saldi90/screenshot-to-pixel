import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/gds/page-header";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { StatusBadge } from "@/components/gds/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { agentsQuery, departmentsQuery, monthSpendQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { AGENT_STATUS_LABEL, DEFAULT_MODEL } from "@/lib/gds/constants";
import { displayAgentStatus } from "@/lib/gds/logic";
import { formatIdr, timeAgo } from "@/lib/gds/format";
import { nextEmployeeCode } from "@/lib/gds/agents-client";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/employees/")({
  head: () => pageHead("Karyawan AI", "Kelola profil, status, dan kinerja 31 karyawan AI."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(departmentsQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
    ]),
  component: Employees,
});

function Employees() {
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: departments } = useSuspenseQuery(departmentsQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: spend } = useQuery(monthSpendQuery());
  const [dept, setDept] = useState("all");
  const filtered = agents.filter((a) => dept === "all" || a.department_id === dept);

  return (
    <div>
      <PageHeader
        title="Karyawan AI"
        description={`${agents.filter((a) => a.is_active).length} aktif dari ${agents.length} posisi. Status berasal dari eksekusi nyata worker.`}
        actions={<CreateAgentDialog departments={departments} />}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={dept === "all" ? "default" : "outline"} onClick={() => setDept("all")}>Semua</Button>
        {departments.map((d) => (
          <Button key={d.id} size="sm" variant={dept === d.id ? "default" : "outline"} onClick={() => setDept(d.id)}>
            {d.name}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((a) => {
          const status = displayAgentStatus(a, settings.emergency_stop);
          const mine = tasks.filter((t) => t.assigned_agent_id === a.id);
          const active = mine.filter((t) => ["QUEUED", "IN_PROGRESS", "IN_REVIEW"].includes(t.status)).length;
          const done = mine.filter((t) => t.status === "COMPLETED").length;
          return (
            <Link key={a.id} to="/employees/$agentId" params={{ agentId: a.id }} className="rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                <AgentAvatar name={a.name} active={a.is_active} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.title}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{a.employee_code}</p>
                </div>
                <StatusBadge status={status} label={AGENT_STATUS_LABEL[status]} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md bg-muted p-2"><p className="font-semibold tabular-nums">{active}</p><p className="text-muted-foreground">aktif</p></div>
                <div className="rounded-md bg-muted p-2"><p className="font-semibold tabular-nums">{done}</p><p className="text-muted-foreground">selesai</p></div>
                <div className="rounded-md bg-muted p-2"><p className="truncate font-semibold tabular-nums">{formatIdr(spend?.byAgent[a.id] ?? 0)}</p><p className="text-muted-foreground">biaya</p></div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">Aktivitas terakhir: {timeAgo(a.last_active_at)}</p>
              {!a.is_active && a.inactive_reason ? <p className="mt-1 text-[11px] text-warning">{a.inactive_reason}</p> : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function CreateAgentDialog({ departments }: { departments: { id: string; name: string }[] }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("");
  const [deptId, setDeptId] = useState(departments[0]?.id ?? "");
  const create = useMutation({
    mutationFn: async () => {
      const code = await nextEmployeeCode();
      const roleCode = role.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_") || `staff_${code.toLowerCase().replace("-", "")}`;
      const { data, error } = await supabase
        .from("agents")
        .insert({
          employee_code: code,
          role_code: roleCode,
          name: name.trim(),
          title: title.trim(),
          department_id: deptId || null,
          model: DEFAULT_MODEL,
          system_prompt: `Kamu adalah ${name.trim()}, ${title.trim()} di Gesit Digital Studio. Kerjakan tugas yang diberikan secara profesional dan laporkan hambatan dengan jujur.`,
          permissions: ["execute_assigned_tasks"],
          is_active: false,
          status: "OFFLINE",
          inactive_reason: "Staf baru — lengkapi profil lalu aktifkan.",
          sort_order: 500,
        })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Gagal membuat staf.");
      return data.id;
    },
    onSuccess: async (id) => {
      toast.success("Staf baru dibuat (nonaktif). Lengkapi profilnya.");
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["agents"] });
      await navigate({ to: "/employees/$agentId", params: { agentId: id } });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus /> Tambah staf</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Tambah karyawan AI</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="n">Nama</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="t">Jabatan</Label><Input id="t" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="r">Kode jabatan (huruf kecil, unik)</Label><Input id="r" value={role} onChange={(e) => setRole(e.target.value)} placeholder="contoh: podcast_producer" /></div>
          <div className="grid gap-1.5">
            <Label>Departemen</Label>
            <Select value={deptId} onValueChange={setDeptId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => create.mutate()} disabled={create.isPending || name.trim().length < 2 || title.trim().length < 2}>Buat staf</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
