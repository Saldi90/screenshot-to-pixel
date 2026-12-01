import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { StatusBadge } from "@/components/gds/status-badge";
import { logsQuery } from "@/lib/gds/queries";
import { formatDateTime } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";

export const Route = createFileRoute("/_authenticated/logs")({
  head: () => pageHead("Log Sistem", "Audit aktivitas, keamanan, worker, dan error."),
  loader: ({ context }) => context.queryClient.ensureQueryData(logsQuery()),
  component: Logs,
});

const levelStatus: Record<string, string> = { info: "QUEUED", warn: "WAITING_FOR_APPROVAL", error: "FAILED" };

function Logs() {
  const { data: logs } = useSuspenseQuery(logsQuery());
  const [level, setLevel] = useState("all");
  const list = logs.filter((l) => level === "all" || l.level === level);
  return (
    <div>
      <PageHeader title="Log Sistem" description="Catatan audit permanen: perintah, keputusan, worker, keamanan, dan error. 300 entri terbaru." />
      <div className="mb-4 flex gap-2">
        {["all", "info", "warn", "error"].map((l) => (
          <Button key={l} size="sm" variant={level === l ? "default" : "outline"} onClick={() => setLevel(l)}>{l === "all" ? "Semua" : l.toUpperCase()}</Button>
        ))}
      </div>
      {list.length === 0 ? <EmptyState title="Belum ada log" /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Level</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Pelaku</th><th className="px-4 py-3">Aksi</th></tr>
            </thead>
            <tbody className="divide-y">
              {list.map((l) => (
                <tr key={l.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted-foreground">{formatDateTime(l.created_at)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={levelStatus[l.level] ?? "QUEUED"} label={l.level.toUpperCase()} /></td>
                  <td className="px-4 py-2.5 text-xs">{l.category}</td>
                  <td className="px-4 py-2.5 text-xs">{l.actor}</td>
                  <td className="px-4 py-2.5">
                    {l.action}
                    {l.details && typeof l.details === "object" && Object.keys(l.details).length ? (
                      <pre className="mt-1 max-w-xl overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">{JSON.stringify(l.details)}</pre>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
