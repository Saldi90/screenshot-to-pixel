import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Clock3, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { PageHeader } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { agentsQuery, departmentsQuery, heartbeatsQuery, logsQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { AGENT_STATUS_LABEL } from "@/lib/gds/constants";
import { timeAgo } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";
import officeImage from "@/assets/gds-office.jpg";
import { VirtualOfficeScene } from "@/components/gds/virtual-office-scene";

const MOVING_STATUSES = new Set([
  "PLANNING",
  "RESEARCHING",
  "WORKING",
  "GENERATING",
  "RENDERING",
  "IN_MEETING",
  "REVIEWING",
  "REVISING",
]);

export const Route = createFileRoute("/_authenticated/office")({
  head: () => pageHead("Kantor Virtual AI", "Suasana kerja virtual dan aktivitas aktual tim Gesit Digital Studio."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(departmentsQuery()),
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(heartbeatsQuery()),
      context.queryClient.ensureQueryData(logsQuery()),
    ]),
  component: VirtualOffice,
});

function isMoving(agent: { is_active: boolean; status: string }, emergencyStop: boolean) {
  return agent.is_active && !emergencyStop && MOVING_STATUSES.has(agent.status);
}

function motionKind(status: string) {
  if (status === "IN_MEETING") return "meeting";
  if (status === "PLANNING" || status === "REVIEWING" || status === "REVISING") return "think";
  return "focus";
}

function VirtualOffice() {
  const { data: departments } = useSuspenseQuery(departmentsQuery());
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const { data: heartbeats } = useSuspenseQuery(heartbeatsQuery());
  const { data: logs } = useSuspenseQuery(logsQuery());
  const activeAgents = agents.filter((agent) => isMoving(agent, settings.emergency_stop));
  const latestCron = heartbeats.find((beat) => beat.source === "cron");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);



  const witaTime = now
    ? new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Makassar",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now)
    : "--:--:--";

  return (
    <div>
      <PageHeader title="Kantor Virtual AI" description="Suasana kerja dan aktivitas aktual tim Gesit Digital Studio." />

      <section aria-label="Suasana kantor virtual" className="relative isolate mb-6 min-h-72 overflow-hidden rounded-lg border sm:min-h-80">
        <img src={officeImage} alt="Ruang kerja Gesit Digital Studio dengan area kerja dan ruang rapat" className="absolute inset-0 size-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/65 to-transparent" />
        <div className="relative flex min-h-72 flex-col justify-between gap-6 p-5 sm:min-h-80 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-md border bg-background/85 px-3 py-2 text-sm font-medium backdrop-blur">
              <span className={`size-2 rounded-full ${activeAgents.length > 0 ? "animate-pulse bg-success" : "bg-muted-foreground"}`} />
              <span>{activeAgents.length} staf sedang bergerak</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-md border bg-background/85 px-3 py-2 font-mono text-sm tabular-nums backdrop-blur" aria-label="Waktu WITA">
              <Clock3 className="size-4 text-primary" />
              <span>{witaTime}</span>
              <span className="font-sans text-xs text-muted-foreground">WITA</span>
            </div>
          </div>

          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Gesit Digital Studio</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">One Vision. One Command. Infinite Creativity.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex -space-x-2">
                {activeAgents.slice(0, 6).map((agent) => (
                  <div
                    key={agent.id}
                    className={`office-scene-avatar office-scene-avatar--${motionKind(agent.status)} rounded-full ring-2 ring-background`}
                    role="img"
                    aria-label={`${agent.name} — ${AGENT_STATUS_LABEL[agent.status] ?? agent.status}`}
                  >
                    <AgentAvatar name={agent.name} size="sm" />
                  </div>
                ))}
              </div>
              <p className="text-sm text-foreground">
                {activeAgents.length > 0
                  ? `${activeAgents.length} aktivitas kerja tercatat sekarang`
                  : "Kantor tetap dalam mode standby — suasana kerja tetap berjalan meski staf sedang idle"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <VirtualOfficeScene departments={departments} agents={agents} tasks={tasks} emergencyStop={settings.emergency_stop} />



      {settings.emergency_stop || settings.worker_paused_reason ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-l-2 border-warning px-3 py-2 text-sm">
          <StatusBadge status="PAUSED" label={settings.emergency_stop ? "Operasional dihentikan" : "Worker dijeda"} />
          <span className="text-muted-foreground">{settings.emergency_stop ? "Emergency Stop aktif." : settings.worker_paused_reason}</span>
        </div>
      ) : null}

      <section aria-label="Aktivitas dan status worker" className="mt-7 grid gap-6 rounded-xl border bg-card/70 p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,.5fr)]">
        <div>
          <div className="mb-3 flex items-center gap-2 border-b pb-3">
            <Activity className="size-4 text-primary" />
            <h2 className="font-semibold">Aktivitas terbaru</h2>
          </div>
          {logs.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">Belum ada aktivitas yang tercatat.</p>
          ) : (
            <ol className="divide-y">
              {logs.slice(0, 6).map((log) => (
                <li key={log.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5">
                  <p className="min-w-0 text-sm leading-5">
                    <span className="font-medium">{log.actor}</span>
                    <span className="text-muted-foreground"> · {log.action}</span>
                  </p>
                  <time className="whitespace-nowrap pt-0.5 text-xs text-muted-foreground" dateTime={log.created_at}>{timeAgo(log.created_at)}</time>
                </li>
              ))}
            </ol>
          )}
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/logs">Log sistem <ArrowUpRight /></Link></Button>
        </div>
        <aside className="border-t pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="mb-3 flex items-center gap-2">
            <UsersRound className="size-4 text-primary" />
            <h2 className="font-semibold">Pemeriksaan worker</h2>
          </div>
          {settings.emergency_stop ? (
            <StatusBadge status="PAUSED" label="Emergency Stop aktif" />
          ) : latestCron ? (
            <div className="space-y-2">
              <StatusBadge status={latestCron.status} label={latestCron.note ?? latestCron.status} />
              <p className="text-xs text-muted-foreground">Terakhir diperiksa {timeAgo(latestCron.started_at)} · {latestCron.steps_processed} langkah</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Belum ada pemeriksaan worker yang tercatat.</p>
          )}
        </aside>
      </section>
  );
}

