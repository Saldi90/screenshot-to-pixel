import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { TextBlock } from "@/components/gds/markdown";
import { projectsQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { submitCommand } from "@/lib/gds.functions";
import { PROJECT_STATUS_LABEL } from "@/lib/gds/constants";
import { formatDateTime, formatIdr } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/command")({
  head: () => pageHead("Owner Command Center", "Berikan satu perintah, AI CEO menyusun rencana dan tim mengerjakannya."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(projectsQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
    ]),
  component: CommandCenter,
});

function CommandCenter() {
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const qc = useQueryClient();
  const submit = useServerFn(submitCommand);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const thread = projects.filter((p) => p.source !== "manual").slice().reverse();

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread.length]);

  const mutation = useMutation({
    mutationFn: (instruction: string) => submit({ data: { instruction } }),
    onSuccess: () => {
      setText("");
      toast.success("Perintah diterima. AI CEO mulai menyusun rencana.");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Gagal mengirim perintah."),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 5) return;
    mutation.mutate(text.trim());
  }

  const budgetMissing = settings.monthly_budget_idr === null || settings.cost_per_1k_tokens_idr === null;

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      <PageHeader title="Owner Command Center" description="Satu perintah → strategi → proyek → tugas → eksekusi → QC → laporan." />

      {budgetMissing ? (
        <div className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
          Perintah tetap diterima dan masuk antrean, tetapi staf AI baru mulai bekerja setelah anggaran bulanan dan tarif biaya diisi di{" "}
          <Link to="/settings" className="font-medium text-primary hover:underline">Pengaturan</Link>.
        </div>
      ) : null}

      <div className="flex-1 space-y-6 pb-6">
        {thread.length === 0 ? (
          <div className="rounded-2xl border bg-card bg-hero-glow p-8 text-center">
            <Sparkles className="mx-auto size-8 text-primary" />
            <p className="mt-3 text-lg font-semibold">Apa target Anda hari ini?</p>
            <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">
              Contoh: "Buatkan 30 video pendek, 30 gambar promosi, dan caption untuk kebutuhan konten satu bulan."
            </p>
          </div>
        ) : null}
        {thread.map((p) => {
          const pt = tasks.filter((t) => t.project_id === p.id && t.kind === "work");
          const done = pt.filter((t) => t.status === "COMPLETED").length;
          const blocked = pt.filter((t) => t.status === "BLOCKED").length;
          const failedPlan = tasks.find((t) => t.project_id === p.id && t.kind === "plan" && t.status === "FAILED");
          return (
            <div key={p.id} className="space-y-3">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm text-primary-foreground">
                <p className="whitespace-pre-wrap">{p.owner_instruction}</p>
                <p className="mt-1 text-[11px] opacity-75">{p.source === "scheduled" ? "Perintah terjadwal" : "Owner"} · {formatDateTime(p.created_at)}</p>
              </div>
              <div className="grid max-w-[90%] grid-cols-[auto_minmax(0,1fr)] gap-3">
                <AgentAvatar name="Arka" size="sm" />
                <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">AI CEO</span>
                    <StatusBadge status={p.status} label={PROJECT_STATUS_LABEL[p.status]} />
                    <Link to="/projects/$projectId" params={{ projectId: p.id }} className="text-xs text-primary hover:underline">
                      {p.code}
                    </Link>
                  </div>
                  {p.status === "PLANNING" && !failedPlan ? (
                    <p className="text-sm text-muted-foreground">Rencana sedang disusun. Perintah masuk antrean worker.</p>
                  ) : null}
                  {failedPlan ? <p className="text-sm text-destructive">Perencanaan gagal: {failedPlan.error_log}</p> : null}
                  {p.clarifying_question ? (
                    <p className="text-sm">
                      <span className="font-medium">Butuh informasi:</span> {p.clarifying_question}
                      <span className="mt-1 block text-xs text-muted-foreground">Kirim perintah baru dengan informasi tersebut.</span>
                    </p>
                  ) : null}
                  {p.objective ? (
                    <div className="space-y-1 text-sm">
                      <p><span className="font-medium">Proyek:</span> {p.name}</p>
                      <p><span className="font-medium">Tujuan:</span> {p.objective}</p>
                      <p className="text-muted-foreground">
                        {pt.length} tugas · {done} selesai · {blocked} terblokir · estimasi {formatIdr(Number(p.estimated_cost_idr))} · aktual {formatIdr(Number(p.actual_cost_idr))}
                      </p>
                    </div>
                  ) : null}
                  {p.final_report ? (
                    <details className="mt-3 rounded-lg bg-muted p-3">
                      <summary className="cursor-pointer text-sm font-medium">Laporan akhir</summary>
                      <div className="mt-2">
                        <TextBlock text={p.final_report} />
                      </div>
                    </details>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="sticky bottom-0 -mx-1 rounded-2xl border bg-card p-2 shadow-glow">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tulis perintah untuk AI CEO… (Ctrl+Enter untuk kirim)"
          aria-label="Perintah untuk AI CEO"
          className="min-h-20 resize-none border-0 bg-transparent focus-visible:ring-0"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) onSubmit(e);
          }}
        />
        <div className="flex items-center justify-between px-2 pb-1">
          <p className="text-xs text-muted-foreground">CEO memakai data perusahaan yang tersimpan dan hanya bertanya bila informasi penting belum ada.</p>
          <Button type="submit" size="sm" disabled={mutation.isPending || text.trim().length < 5}>
            <Send /> Kirim perintah
          </Button>
        </div>
      </form>
    </div>
  );
}
