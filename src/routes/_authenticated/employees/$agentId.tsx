import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Copy, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { StatusBadge } from "@/components/gds/status-badge";
import { StatCard } from "@/components/gds/page-header";
import { TextBlock } from "@/components/gds/markdown";
import { supabase } from "@/integrations/supabase/client";
import { agentQuery, agentsQuery, departmentsQuery, settingsQuery } from "@/lib/gds/queries";
import { AGENT_STATUS_LABEL, AI_MODELS, AVAILABLE_TOOLS, PERMISSIONS, TASK_STATUS_LABEL, TOOLS, TOOL_IDS } from "@/lib/gds/constants";
import { displayAgentStatus, witaMonthStart } from "@/lib/gds/logic";
import { formatDateTime, formatIdr, timeAgo } from "@/lib/gds/format";
import { cloneAgent } from "@/lib/gds/agents-client";
import { pageHead } from "@/lib/gds/head";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/employees/$agentId")({
  head: () => pageHead("Profil Karyawan AI", "Profil, konfigurasi, dan kinerja karyawan AI."),
  loader: async ({ context, params }) => {
    try {
      await Promise.all([
        context.queryClient.ensureQueryData(agentQuery(params.agentId)),
        context.queryClient.ensureQueryData(agentsQuery()),
        context.queryClient.ensureQueryData(departmentsQuery()),
        context.queryClient.ensureQueryData(settingsQuery()),
      ]);
    } catch {
      throw notFound();
    }
  },
  notFoundComponent: () => (
    <div className="p-8 text-center">
      <p className="font-semibold">Karyawan tidak ditemukan.</p>
      <Link to="/employees" className="text-sm text-primary hover:underline">Kembali ke daftar</Link>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-8 text-destructive">{error instanceof Error ? error.message : "Profil karyawan gagal dimuat."}</div>,
  component: AgentDetail,
});

function AgentDetail() {
  const { agentId } = Route.useParams();
  const { data } = useSuspenseQuery(agentQuery(agentId));
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const { agent, prompts, tasks, runs, messages } = data;
  const status = displayAgentStatus(agent, settings.emergency_stop);
  const monthStart = witaMonthStart(new Date()).getTime();
  const monthCost = runs.filter((r) => new Date(r.started_at).getTime() >= monthStart).reduce((s, r) => s + Number(r.cost_idr), 0);
  const scored = tasks.filter((t) => t.qc_score !== null);
  const avgQc = scored.length ? Math.round(scored.reduce((s, t) => s + (t.qc_score ?? 0), 0) / scored.length) : null;
  const succ = runs.filter((r) => r.status === "succeeded").length;

  return (
    <div>
      <Link to="/employees" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Karyawan AI
      </Link>
      <div className="mb-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:flex">
        <AgentAvatar name={agent.name} active={agent.is_active} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{agent.name}</h1>
          <p className="text-sm text-muted-foreground">{agent.title} · <span className="font-mono">{agent.employee_code}</span> · prompt v{agent.prompt_version}</p>
        </div>
        <StatusBadge status={status} label={AGENT_STATUS_LABEL[status]} />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tugas selesai" value={tasks.filter((t) => t.status === "COMPLETED").length} hint={`${tasks.length} tugas total`} />
        <StatCard label="Rata-rata skor QC" value={avgQc ?? "—"} hint={`${scored.length} tugas dinilai`} />
        <StatCard label="Biaya bulan ini" value={formatIdr(monthCost)} hint={agent.monthly_budget_idr !== null ? `batas ${formatIdr(Number(agent.monthly_budget_idr))}` : "tanpa batas staf"} />
        <StatCard label="Eksekusi AI" value={runs.length} hint={`${succ} berhasil · aktif ${timeAgo(agent.last_active_at)}`} />
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profil & konfigurasi</TabsTrigger>
          <TabsTrigger value="work">Riwayat pekerjaan</TabsTrigger>
          <TabsTrigger value="comms">Komunikasi</TabsTrigger>
          <TabsTrigger value="prompts">Versi prompt</TabsTrigger>
        </TabsList>
        <TabsContent value="profile" className="mt-4">
          <AgentForm key={`${agent.id}-${agent.updated_at}`} agent={agent} />
        </TabsContent>
        <TabsContent value="work" className="mt-4">
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada tugas.</p>
          ) : (
            <ul className="divide-y rounded-xl border bg-card">
              {tasks.map((t) => (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                  <Link to="/projects/$projectId" params={{ projectId: t.project_id }} className="min-w-0">
                    <p className="truncate text-sm font-medium hover:text-primary">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.code} · diperbarui {formatDateTime(t.updated_at)}{t.qc_score !== null ? ` · QC ${t.qc_score}` : ""}</p>
                  </Link>
                  <StatusBadge status={t.status} label={TASK_STATUS_LABEL[t.status]} />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="comms" className="mt-4 space-y-2">
          {messages.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada pesan.</p> : null}
          {messages.map((m) => (
            <div key={m.id} className="rounded-lg border bg-card p-3">
              <p className="text-sm font-medium">{m.subject}</p>
              <p className="text-xs text-muted-foreground">{m.sender_agent_id === agent.id ? "Dikirim" : "Diterima"} · {formatDateTime(m.created_at)}</p>
              <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="prompts" className="mt-4 space-y-3">
          {prompts.map((p) => (
            <details key={p.id} className="rounded-lg border bg-card p-3">
              <summary className="cursor-pointer text-sm font-medium">Versi {p.version} · {formatDateTime(p.created_at)}{p.note ? ` · ${p.note}` : ""}</summary>
              <div className="mt-2"><TextBlock text={p.system_prompt} /></div>
            </details>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AgentForm({ agent }: { agent: Tables<"agents"> }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: departments } = useSuspenseQuery(departmentsQuery());
  const [f, setF] = useState({
    name: agent.name,
    title: agent.title,
    department_id: agent.department_id ?? "",
    supervisor_id: agent.supervisor_id ?? "none",
    responsibilities: agent.responsibilities,
    skills: agent.skills.join(", "),
    communication_style: agent.communication_style,
    system_prompt: agent.system_prompt,
    sop: agent.sop,
    model: agent.model,
    allowed_tools: agent.allowed_tools,
    permissions: agent.permissions,
    daily_target: agent.daily_target ?? "",
    weekly_target: agent.weekly_target ?? "",
    monthly_target: agent.monthly_target ?? "",
    kpi: agent.kpi ?? "",
    monthly_budget_idr: agent.monthly_budget_idr === null ? "" : String(agent.monthly_budget_idr),
    is_active: agent.is_active,
    inactive_reason: agent.inactive_reason ?? "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const toggle = (k: "allowed_tools" | "permissions", v: string) =>
    setF((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));

  const save = useMutation({
    mutationFn: async () => {
      const budget = f.monthly_budget_idr.trim() === "" ? null : Number(f.monthly_budget_idr);
      if (budget !== null && (Number.isNaN(budget) || budget < 0)) throw new Error("Batas anggaran tidak valid.");
      const { error } = await supabase
        .from("agents")
        .update({
          name: f.name.trim(),
          title: f.title.trim(),
          department_id: f.department_id || null,
          supervisor_id: f.supervisor_id === "none" ? null : f.supervisor_id,
          responsibilities: f.responsibilities,
          skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
          communication_style: f.communication_style,
          system_prompt: f.system_prompt,
          sop: f.sop,
          model: f.model,
          allowed_tools: f.allowed_tools,
          permissions: f.permissions,
          daily_target: f.daily_target || null,
          weekly_target: f.weekly_target || null,
          monthly_target: f.monthly_target || null,
          kpi: f.kpi || null,
          monthly_budget_idr: budget,
          is_active: f.is_active,
          inactive_reason: f.is_active ? null : f.inactive_reason || "Dinonaktifkan Owner.",
          status: f.is_active ? (agent.is_active ? agent.status : "IDLE") : "OFFLINE",
        })
        .eq("id", agent.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Profil staf disimpan.");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(e.message),
  });

  const clone = useMutation({
    mutationFn: () => cloneAgent(agent),
    onSuccess: async (id) => {
      toast.success("Staf disalin (nonaktif).");
      await qc.invalidateQueries({ queryKey: ["agents"] });
      await navigate({ to: "/employees/$agentId", params: { agentId: id } });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("agents").delete().eq("id", agent.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Staf dihapus dari struktur organisasi.");
      await qc.invalidateQueries({ queryKey: ["agents"] });
      await navigate({ to: "/employees" });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Identitas & jabatan</h2>
        <div className="flex items-center justify-between rounded-lg bg-muted p-3">
          <div>
            <p className="text-sm font-medium">Status aktif</p>
            <p className="text-xs text-muted-foreground">Staf nonaktif tidak menerima atau mengerjakan tugas.</p>
          </div>
          <Switch checked={f.is_active} onCheckedChange={(v) => set("is_active", v)} aria-label="Aktifkan staf" />
        </div>
        {!f.is_active ? (
          <div className="grid gap-1.5"><Label htmlFor="ir">Alasan nonaktif</Label><Input id="ir" value={f.inactive_reason} onChange={(e) => set("inactive_reason", e.target.value)} /></div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="nm">Nama</Label><Input id="nm" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="tt">Jabatan</Label><Input id="tt" value={f.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div className="grid gap-1.5">
            <Label>Departemen</Label>
            <Select value={f.department_id} onValueChange={(v) => set("department_id", v)}>
              <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
              <SelectContent>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Atasan</Label>
            <Select value={f.supervisor_id} onValueChange={(v) => set("supervisor_id", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Langsung ke Owner</SelectItem>
                {agents.filter((a) => a.id !== agent.id).map((a) => <SelectItem key={a.id} value={a.id}>{a.name} — {a.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="rs">Tanggung jawab</Label><Textarea id="rs" rows={3} value={f.responsibilities} onChange={(e) => set("responsibilities", e.target.value)} /></div>
        <div className="grid gap-1.5"><Label htmlFor="sk">Keahlian (pisahkan dengan koma)</Label><Input id="sk" value={f.skills} onChange={(e) => set("skills", e.target.value)} /></div>
        <div className="grid gap-1.5"><Label htmlFor="cs">Karakter komunikasi</Label><Input id="cs" value={f.communication_style} onChange={(e) => set("communication_style", e.target.value)} /></div>
        <h2 className="pt-2 font-semibold">Target & KPI</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1.5"><Label htmlFor="dt">Harian</Label><Input id="dt" value={f.daily_target} onChange={(e) => set("daily_target", e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="wt">Mingguan</Label><Input id="wt" value={f.weekly_target} onChange={(e) => set("weekly_target", e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="mt">Bulanan</Label><Input id="mt" value={f.monthly_target} onChange={(e) => set("monthly_target", e.target.value)} /></div>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="kpi">KPI</Label><Textarea id="kpi" rows={2} value={f.kpi} onChange={(e) => set("kpi", e.target.value)} /></div>
        <div className="grid gap-1.5">
          <Label htmlFor="bud">Batas anggaran bulanan staf (Rp, kosongkan = mengikuti anggaran perusahaan)</Label>
          <Input id="bud" inputMode="numeric" value={f.monthly_budget_idr} onChange={(e) => set("monthly_budget_idr", e.target.value)} />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">AI, prompt & hak akses</h2>
        <div className="grid gap-1.5">
          <Label>Model AI</Label>
          <Select value={f.model} onValueChange={(v) => set("model", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{AI_MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="sp">System prompt (setiap perubahan disimpan sebagai versi baru)</Label>
          <Textarea id="sp" rows={8} value={f.system_prompt} onChange={(e) => set("system_prompt", e.target.value)} />
        </div>
        <div className="grid gap-1.5"><Label htmlFor="sop">SOP</Label><Textarea id="sop" rows={3} value={f.sop} onChange={(e) => set("sop", e.target.value)} /></div>
        <div>
          <p className="mb-2 text-sm font-medium">Tools yang diizinkan</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {TOOL_IDS.map((t) => (
              <label key={t} className="flex items-start gap-2 rounded-md border p-2 text-sm">
                <Checkbox checked={f.allowed_tools.includes(t)} onCheckedChange={() => toggle("allowed_tools", t)} className="mt-0.5" />
                <span>
                  {TOOLS[t].label}
                  {!AVAILABLE_TOOLS.includes(t) ? <span className="block text-[11px] text-warning">Integrasi belum tersedia</span> : null}
                </span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Hak akses</p>
          <div className="grid gap-2">
            {Object.entries(PERMISSIONS).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <Checkbox checked={f.permissions.includes(k)} onCheckedChange={() => toggle("permissions", k)} />
                {label}
              </label>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 lg:col-span-2">
        <Button onClick={() => save.mutate()} disabled={save.isPending}><Save /> Simpan perubahan</Button>
        <Button variant="outline" onClick={() => clone.mutate()} disabled={clone.isPending}><Copy /> Salin staf</Button>
        {agent.role_code !== "ceo" ? (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              if (window.confirm(`Hapus ${agent.name} dari organisasi? Tugasnya akan kehilangan PIC.`)) remove.mutate();
            }}
            disabled={remove.isPending}
          >
            <Trash2 /> Hapus
          </Button>
        ) : null}
      </div>
    </div>
  );
}
