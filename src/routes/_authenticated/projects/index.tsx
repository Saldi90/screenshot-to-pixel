import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { projectsQuery } from "@/lib/gds/queries";
import { PROJECT_STATUS_LABEL } from "@/lib/gds/constants";
import { formatDate, formatIdr } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/projects/")({
  head: () => pageHead("Proyek", "Semua proyek dari perintah Owner, jadwal, dan tugas manual."),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  component: Projects,
});

const filters = [
  { id: "all", label: "Semua" },
  { id: "active", label: "Aktif" },
  { id: "BLOCKED", label: "Terblokir" },
  { id: "COMPLETED", label: "Selesai" },
] as const;

function Projects() {
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const list = projects.filter((p) =>
    filter === "all" ? true : filter === "active" ? ["PLANNING", "IN_PROGRESS", "WAITING_FOR_APPROVAL"].includes(p.status) : p.status === filter,
  );
  return (
    <div>
      <PageHeader title="Proyek" description="Setiap perintah Owner menjadi proyek dengan tujuan, strategi, tugas, PIC, anggaran, dan laporan." />
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Button key={f.id} size="sm" variant={filter === f.id ? "default" : "outline"} onClick={() => setFilter(f.id)}>{f.label}</Button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState title="Tidak ada proyek" description="Berikan perintah di Owner Command Center untuk membuat proyek." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Proyek</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Progres</th>
                <th className="px-4 py-3">Biaya (est./aktual)</th>
                <th className="px-4 py-3">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-muted/50">
                  <td className="max-w-md px-4 py-3">
                    <Link to="/projects/$projectId" params={{ projectId: p.id }} className="font-medium hover:text-primary">{p.name}</Link>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{p.code}</span> · {p.source === "owner_command" ? "Perintah Owner" : p.source === "scheduled" ? "Terjadwal" : "Manual"}
                      {p.is_paused ? " · dijeda" : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} label={PROJECT_STATUS_LABEL[p.status]} /></td>
                  <td className="w-40 px-4 py-3">
                    <Progress value={p.progress} className="h-1.5" />
                    <span className="text-xs text-muted-foreground">{p.progress}%</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatIdr(Number(p.estimated_cost_idr))} / {formatIdr(Number(p.actual_cost_idr))}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(p.deadline)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
