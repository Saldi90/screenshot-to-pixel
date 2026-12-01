import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Ban, Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatCard } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { TextBlock } from "@/components/gds/markdown";
import { supabase } from "@/integrations/supabase/client";
import { agentsQuery, projectQuery } from "@/lib/gds/queries";
import { cancelProject, retryTask } from "@/lib/gds.functions";
import { MESSAGE_TYPE_LABEL, PROJECT_STATUS_LABEL, TASK_STATUS_LABEL, TOOLS, type ToolId } from "@/lib/gds/constants";
import { formatDate, formatDateTime, formatIdr } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  head: () => pageHead("Detail Proyek", "Rencana, tugas, komunikasi, dan laporan proyek."),
  loader: async ({ context, params }) => {
    try {
      await Promise.all([context.queryClient.ensureQueryData(projectQuery(params.projectId)), context.queryClient.ensureQueryData(agentsQuery())]);
    } catch {
      throw notFound();
    }
  },
  notFoundComponent: () => (
    <div className="p-8 text-center">
      <p className="font-semibold">Proyek tidak ditemukan.</p>
      <Link to="/projects" className="text-sm text-primary hover:underline">Kembali ke proyek</Link>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-8 text-destructive">{error instanceof Error ? error.message : "Detail proyek gagal dimuat."}</div>,
  component: ProjectDetail,
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const { data } = useSuspenseQuery(projectQuery(projectId));
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const qc = useQueryClient();
  const { project, tasks, deps, messages, runs } = data;
  const agentName = (id: string | null) => agents.find((a) => a.id === id)?.name ?? "—";
  const codeOf = (id: string) => tasks.find((t) => t.id === id)?.code ?? "?";
  const cancel = useServerFn(cancelProject);
  const retry = useServerFn(retryTask);

  const cancelM = useMutation({
    mutationFn: () => cancel({ data: { projectId } }),
    onSuccess: () => { toast.success("Proyek dibatalkan."); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const retryM = useMutation({
    mutationFn: (taskId: string) => retry({ data: { taskId } }),
    onSuccess: () => { toast.success("Tugas dikirim ulang ke antrean."); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const pauseM = useMutation({
    mutationFn: async (paused: boolean) => {
      const { error } = await supabase.from("projects").update({ is_paused: paused }).eq("id", projectId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries(),
    onError: (e) => toast.error(e.message),
  });

  const deliverables = Array.isArray(project.deliverables) ? (project.deliverables as { type?: string; quantity?: number; description?: string }[]) : [];
  const terminal = ["COMPLETED", "CANCELLED", "FAILED"].includes(project.status);

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Proyek
      </Link>
      <div className="mb-6 grid gap-3 sm:flex sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{project.code}</span>
            <StatusBadge status={project.status} label={PROJECT_STATUS_LABEL[project.status]} />
            {project.is_paused ? <StatusBadge status="PAUSED" label="Dijeda" /> : null}
          </div>
          <h1 className="mt-1 text-2xl font-bold">{project.name}</h1>
          <p className="mt-1 max-w-3xl whitespace-pre-wrap text-sm text-muted-foreground">Instruksi: {project.owner_instruction}</p>
        </div>
        {!terminal && project.source !== "manual" ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => pauseM.mutate(!project.is_paused)}>
              {project.is_paused ? <><Play /> Lanjutkan</> : <><Pause /> Jeda proyek</>}
            </Button>
            <Button variant="outline" size="sm" className="text-destructive" onClick={() => { if (window.confirm("Batalkan proyek ini?")) cancelM.mutate(); }}>
              <Ban /> Batalkan
            </Button>
          </div>
        ) : null}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Progres" value={`${project.progress}%`} hint={<Progress value={project.progress} className="mt-1 h-1.5" />} />
        <StatCard label="Estimasi biaya" value={formatIdr(Number(project.estimated_cost_idr))} hint={project.budget_idr !== null ? `disetujui ${formatIdr(Number(project.budget_idr))}` : undefined} />
        <StatCard label="Biaya aktual" value={formatIdr(Number(project.actual_cost_idr))} hint={`${runs.length} eksekusi AI`} />
        <StatCard label="Deadline" value={formatDate(project.deadline)} hint={`PIC: ${agentName(project.pic_agent_id)}`} />
      </div>

      {project.clarifying_question ? (
        <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <p className="font-semibold">AI CEO membutuhkan informasi</p>
          <p className="mt-1">{project.clarifying_question}</p>
          <p className="mt-1 text-xs text-muted-foreground">Kirim perintah baru di Command Center yang menyertakan informasi ini.</p>
        </div>
      ) : null}

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tugas ({tasks.length})</TabsTrigger>
          <TabsTrigger value="plan">Rencana</TabsTrigger>
          <TabsTrigger value="comms">Komunikasi ({messages.length})</TabsTrigger>
          <TabsTrigger value="report">Laporan akhir</TabsTrigger>
        </TabsList>
        <TabsContent value="tasks" className="mt-4 space-y-2">
          {tasks.map((t) => {
            const myDeps = deps.filter((d) => d.task_id === t.id);
            return (
              <details key={t.id} className="rounded-xl border bg-card">
                <summary className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                  <AgentAvatar name={agentName(t.assigned_agent_id)} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-mono">{t.code}</span> · {agentName(t.assigned_agent_id)} · {t.kind === "plan" ? "Perencanaan" : t.kind === "report" ? "Laporan" : TOOLS[t.required_tool as ToolId]?.label ?? t.required_tool}
                      {myDeps.length ? ` · setelah ${myDeps.map((d) => codeOf(d.depends_on_task_id)).join(", ")}` : ""}
                      {t.revision_count ? ` · revisi ${t.revision_count}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={t.status} label={TASK_STATUS_LABEL[t.status]} />
                </summary>
                <div className="space-y-3 border-t px-4 py-3 text-sm">
                  <p><span className="font-medium">Instruksi:</span> {t.instruction}</p>
                  {t.expected_output ? <p><span className="font-medium">Output diharapkan:</span> {t.expected_output}</p> : null}
                  {t.blocked_reason ? <p className="text-warning"><span className="font-medium">Terblokir:</span> {t.blocked_reason}</p> : null}
                  {t.error_log ? <p className="text-destructive"><span className="font-medium">Error:</span> {t.error_log}</p> : null}
                  {t.qc_feedback ? <p><span className="font-medium">QC{t.qc_score !== null ? ` (${t.qc_score})` : ""}:</span> {t.qc_feedback}</p> : null}
                  <p className="text-xs text-muted-foreground">Deadline {formatDate(t.deadline)} · biaya {formatIdr(Number(t.actual_cost_idr))} · percobaan {t.attempt_count}</p>
                  {t.result_text ? (
                    <div className="rounded-lg bg-muted p-3"><TextBlock text={t.result_text} /></div>
                  ) : null}
                  {["FAILED", "BLOCKED"].includes(t.status) ? (
                    <Button size="sm" variant="outline" onClick={() => retryM.mutate(t.id)} disabled={retryM.isPending}>
                      <RotateCcw /> Coba lagi
                    </Button>
                  ) : null}
                </div>
              </details>
            );
          })}
        </TabsContent>
        <TabsContent value="plan" className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-card p-4 text-sm">
            <h3 className="mb-2 font-semibold">Tujuan</h3>
            <p>{project.objective ?? "Belum disusun."}</p>
            <h3 className="mb-2 mt-4 font-semibold">Strategi</h3>
            <TextBlock text={project.strategy ?? "Belum disusun."} />
          </div>
          <div className="rounded-xl border bg-card p-4 text-sm">
            <h3 className="mb-2 font-semibold">Deliverable</h3>
            {deliverables.length === 0 ? <p className="text-muted-foreground">Belum ada.</p> : (
              <ul className="space-y-1">{deliverables.map((d, i) => <li key={i}>• {d.quantity ?? ""} {d.type ?? ""} — {d.description ?? ""}</li>)}</ul>
            )}
            <h3 className="mb-2 mt-4 font-semibold">Acceptance criteria</h3>
            <p>{project.acceptance_criteria ?? "—"}</p>
          </div>
        </TabsContent>
        <TabsContent value="comms" className="mt-4 space-y-2">
          {messages.map((m) => (
            <div key={m.id} className="rounded-lg border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{m.sender_type === "owner" ? "Owner" : m.sender_type === "system" ? "Sistem" : agentName(m.sender_agent_id)}</span>
                → <span>{m.recipient_type === "owner" ? "Owner" : agentName(m.recipient_agent_id)}</span>
                <span className="rounded bg-muted px-1.5 py-0.5">{MESSAGE_TYPE_LABEL[m.message_type]}</span>
                <span>{formatDateTime(m.created_at)}</span>
              </div>
              <p className="mt-1 text-sm font-medium">{m.subject}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="report" className="mt-4">
          <div className="rounded-xl border bg-card p-4">
            {project.final_report ? <TextBlock text={project.final_report} /> : <p className="text-sm text-muted-foreground">Laporan akhir dibuat AI CEO setelah semua tugas selesai atau terblokir.</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
