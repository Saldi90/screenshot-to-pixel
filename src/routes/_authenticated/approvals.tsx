import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { TextBlock } from "@/components/gds/markdown";
import { approvalsQuery } from "@/lib/gds/queries";
import { decideApproval } from "@/lib/gds.functions";
import { formatDateTime, formatIdr } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => pageHead("Pusat Persetujuan", "Keputusan Owner atas proyek dan pengeluaran."),
  loader: ({ context }) => context.queryClient.ensureQueryData(approvalsQuery()),
  component: Approvals,
});

const statusLabel: Record<string, string> = { pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak" };

function Approvals() {
  const { data: approvals } = useSuspenseQuery(approvalsQuery());
  const qc = useQueryClient();
  const decide = useServerFn(decideApproval);
  const m = useMutation({
    mutationFn: (v: { id: string; approve: boolean }) => decide({ data: v }),
    onSuccess: (_d, v) => { toast.success(v.approve ? "Disetujui. Tugas masuk antrean." : "Ditolak. Proyek dibatalkan."); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  const pending = approvals.filter((a) => a.status === "pending");
  const history = approvals.filter((a) => a.status !== "pending");
  return (
    <div>
      <PageHeader title="Pusat Persetujuan" description="Proyek dengan estimasi biaya di atas batas persetujuan menunggu keputusan Owner sebelum dikerjakan." />
      <h2 className="mb-3 font-semibold">Menunggu keputusan ({pending.length})</h2>
      {pending.length === 0 ? <EmptyState title="Tidak ada yang menunggu" description="Atur batas persetujuan di Pengaturan." /> : (
        <div className="space-y-3">
          {pending.map((a) => (
            <div key={a.id} className="rounded-xl border border-warning/40 bg-card p-4">
              <div className="grid gap-3 sm:flex sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">Estimasi {formatIdr(a.amount_idr)} · {formatDateTime(a.created_at)}</p>
                  {a.project_id ? <Link to="/projects/$projectId" params={{ projectId: a.project_id }} className="text-xs text-primary hover:underline">Lihat rencana proyek</Link> : null}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => m.mutate({ id: a.id, approve: true })} disabled={m.isPending}><Check /> Setujui</Button>
                  <Button size="sm" variant="outline" onClick={() => m.mutate({ id: a.id, approve: false })} disabled={m.isPending}><X /> Tolak</Button>
                </div>
              </div>
              {a.details ? <div className="mt-3 rounded-lg bg-muted p-3"><TextBlock text={a.details} /></div> : null}
            </div>
          ))}
        </div>
      )}
      <h2 className="mb-3 mt-8 font-semibold">Riwayat</h2>
      {history.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada keputusan.</p> : (
        <ul className="divide-y rounded-xl border bg-card">
          {history.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">{formatIdr(a.amount_idr)} · diputuskan {formatDateTime(a.decided_at)}{a.decision_note ? ` · ${a.decision_note}` : ""}</p>
              </div>
              <StatusBadge status={a.status} label={statusLabel[a.status]} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
