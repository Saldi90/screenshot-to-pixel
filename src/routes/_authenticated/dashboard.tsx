import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PageHeader, StatCard, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { agentsQuery, approvalsQuery, heartbeatsQuery, logsQuery, monthSpendQuery, projectsQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { AGENT_STATUS_LABEL, PROJECT_STATUS_LABEL } from "@/lib/gds/constants";
import { displayAgentStatus } from "@/lib/gds/logic";
import { formatIdr, timeAgo, formatDateTime } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Executive Dashboard", "Ringkasan operasional Gesit Digital Studio."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(projectsQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
    ]),
  component: Dashboard,
});

function Dashboard() {
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: spend } = useQuery(monthSpendQuery());
  const { data: approvals } = useQuery(approvalsQuery());
  const { data: heartbeats } = useQuery(heartbeatsQuery());
  const { data: logs } = useQuery(logsQuery());

  const real = projects.filter((p) => p.source !== "manual");
  const activeProjects = real.filter((p) => ["PLANNING", "IN_PROGRESS", "WAITING_FOR_APPROVAL"].includes(p.status));
  const count = (s: string[]) => tasks.filter((t) => s.includes(t.status)).length;
  const working = agents.filter((a) => a.is_active && ["WORKING", "PLANNING", "REVIEWING", "REVISING"].includes(a.status));
  const budget = settings.monthly_budget_idr === null ? null : Number(settings.monthly_budget_idr);
  const spent = spend?.total ?? 0;
  const pending = (approvals ?? []).filter((a) => a.status === "pending");
  const lastCron = (heartbeats ?? []).find((h) => h.source === "cron");

  const setup = [
    { ok: budget !== null, label: "Anggaran bulanan" },
    { ok: settings.cost_per_1k_tokens_idr !== null, label: "Tarif biaya AI per 1.000 token" },
    { ok: !!settings.brand_description || !!settings.products, label: "Profil brand & produk/topik konten" },
    { ok: !!settings.audience, label: "Target audiens" },
  ];
  const setupMissing = setup.filter((s) => !s.ok);

  return (
    <div>
      <PageHeader
        title="Executive Dashboard"
        description={`${settings.company_name} · ${settings.slogan}`}
        actions={
          <Button asChild>
            <Link to="/command">
              Beri perintah <ArrowRight />
            </Link>
          </Button>
        }
      />

      {setupMissing.length > 0 ? (
        <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Onboarding belum lengkap</p>
              <p className="text-sm text-muted-foreground">
                Staf AI tidak akan menjalankan panggilan AI berbayar sampai anggaran dan tarif biaya diisi. Lengkapi:
              </p>
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {setup.map((s) => (
                  <li key={s.label} className="flex items-center gap-2">
                    {s.ok ? <CheckCircle2 className="size-4 text-success" /> : <span className="size-4 rounded-full border-2 border-warning" />}
                    {s.label}
                  </li>
                ))}
              </ul>
              <Button asChild size="sm" variant="outline" className="mt-3">
                <Link to="/settings">Buka Pengaturan</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Proyek aktif" value={activeProjects.length} hint={`${real.length} proyek total`} />
        <StatCard label="Tugas berjalan" value={count(["IN_PROGRESS", "IN_REVIEW"])} hint={`${count(["QUEUED"])} antre · ${count(["BLOCKED"])} terblokir`} />
        <StatCard label="Tugas selesai" value={count(["COMPLETED"])} hint={`${count(["FAILED"])} gagal`} />
        <StatCard
          label="Biaya AI bulan ini"
          value={formatIdr(spent)}
          hint={budget !== null ? `dari anggaran ${formatIdr(budget)}` : "Anggaran belum ditetapkan"}
        />
      </div>
      {budget !== null ? <Progress value={Math.min(100, (spent / Math.max(1, budget)) * 100)} className="mt-3 h-1.5" /> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border bg-card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Proyek terbaru</h2>
            <Link to="/projects" className="text-xs text-primary hover:underline">Semua proyek</Link>
          </div>
          {real.length === 0 ? (
            <EmptyState title="Belum ada proyek" description="Berikan perintah pertama di Owner Command Center." />
          ) : (
            <ul className="divide-y">
              {real.slice(0, 6).map((p) => (
                <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <Link to="/projects/$projectId" params={{ projectId: p.id }} className="min-w-0">
                    <p className="truncate text-sm font-medium hover:text-primary">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.code} · {formatDateTime(p.created_at)} · progres {p.progress}%
                    </p>
                  </Link>
                  <StatusBadge status={p.status} label={PROJECT_STATUS_LABEL[p.status]} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 font-semibold">Sedang bekerja</h2>
          {working.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada staf yang sedang mengeksekusi tugas. Semua staf aktif dalam status Idle.</p>
          ) : (
            <ul className="space-y-3">
              {working.map((a) => (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <AgentAvatar name={a.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.title}</p>
                  </div>
                  <StatusBadge status={displayAgentStatus(a, settings.emergency_stop)} label={AGENT_STATUS_LABEL[displayAgentStatus(a, settings.emergency_stop)]} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            <p>Worker terjadwal terakhir: {lastCron ? `${timeAgo(lastCron.started_at)} (${lastCron.note ?? lastCron.status})` : "belum berjalan"}</p>
            <p className="mt-1">{agents.filter((a) => a.is_active).length} dari {agents.length} staf aktif</p>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Menunggu persetujuan</h2>
            <Link to="/approvals" className="text-xs text-primary hover:underline">Buka</Link>
          </div>
          {pending.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada permintaan persetujuan.</p>
          ) : (
            <ul className="space-y-2">
              {pending.slice(0, 5).map((a) => (
                <li key={a.id} className="text-sm">
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{formatIdr(a.amount_idr)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Aktivitas terbaru</h2>
            <Link to="/logs" className="text-xs text-primary hover:underline">Log sistem</Link>
          </div>
          {(logs ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>
          ) : (
            <ul className="space-y-2">
              {(logs ?? []).slice(0, 8).map((l) => (
                <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                  <p className="min-w-0 truncate">
                    <span className="font-medium">{l.actor}</span> · {l.action}
                  </p>
                  <span className="text-xs text-muted-foreground">{timeAgo(l.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
