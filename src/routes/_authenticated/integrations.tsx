import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { agentsQuery } from "@/lib/gds/queries";
import { AI_MODELS, AVAILABLE_TOOLS, TOOLS, TOOL_IDS } from "@/lib/gds/constants";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/integrations")({
  head: () => pageHead("Integrasi API", "Status integrasi produksi dan AI."),
  loader: ({ context }) => context.queryClient.ensureQueryData(agentsQuery()),
  component: Integrations,
});

function Integrations() {
  const { data: agents } = useSuspenseQuery(agentsQuery());
  return (
    <div>
      <PageHeader title="Integrasi API" description="Kunci API tidak pernah ditampilkan di aplikasi, prompt, atau log; semua panggilan berjalan di server." />
      <div className="mb-6 rounded-xl border border-primary/40 bg-primary/5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">Lovable AI (model teks)</p>
          <StatusBadge status="COMPLETED" label="Terhubung" />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Dipakai untuk perencanaan CEO, pekerjaan teks staf, QC, dan laporan. Model tersedia: {AI_MODELS.map((m) => m.label).join(", ")}.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {TOOL_IDS.map((t) => {
          const available = AVAILABLE_TOOLS.includes(t);
          const users = agents.filter((a) => a.allowed_tools.includes(t));
          return (
            <div key={t} className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{TOOLS[t].label}</p>
                <StatusBadge status={available ? "COMPLETED" : "BLOCKED"} label={available ? "Aktif" : "Belum terhubung"} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{TOOLS[t].description}</p>
              <p className="mt-2 text-xs text-muted-foreground">Staf berizin: {users.length ? users.map((u) => u.name).join(", ") : "—"}</p>
              {!available ? (
                <p className="mt-2 text-xs text-warning">Tugas yang membutuhkan tool ini ditandai Terblokir sampai integrasi dan kontrol biaya produksi tersedia pada tahap berikutnya.</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
