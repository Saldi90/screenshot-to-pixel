import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { VirtualOfficeScene } from "@/components/gds/virtual-office-scene";
import { agentsQuery, departmentsQuery, settingsQuery, tasksQuery } from "@/lib/gds/queries";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/office")({
  head: () => pageHead("Kantor Virtual AI", "Suasana studio kantor virtual Gesit Digital Studio dengan ambience animatif dan status kerja aktual."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(departmentsQuery()),
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(tasksQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
    ]),
  component: VirtualOffice,
});

function VirtualOffice() {
  const { data: departments } = useSuspenseQuery(departmentsQuery());
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: tasks } = useSuspenseQuery(tasksQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());

  return (
    <main className="office-immersive-page">
      <PageHeader title="Kantor Virtual AI" description="Masuk ke suasana studio kreatif Gesit Digital Studio." />
      <VirtualOfficeScene
        departments={departments}
        agents={agents}
        tasks={tasks}
        emergencyStop={settings.emergency_stop}
      />
      {settings.emergency_stop || settings.worker_paused_reason ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-l-2 border-warning px-3 py-2 text-sm">
          <StatusBadge status="PAUSED" label={settings.emergency_stop ? "Operasional dihentikan" : "Worker dijeda"} />
          <span className="text-muted-foreground">{settings.emergency_stop ? "Emergency Stop aktif." : settings.worker_paused_reason}</span>
        </div>
      ) : null}
    </main>
  );
}
