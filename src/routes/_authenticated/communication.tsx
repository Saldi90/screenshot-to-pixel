import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState } from "@/components/gds/page-header";
import { supabase } from "@/integrations/supabase/client";
import { agentsQuery, messagesQuery } from "@/lib/gds/queries";
import { MESSAGE_TYPE_LABEL } from "@/lib/gds/constants";
import { formatDateTime } from "@/lib/gds/format";
import { pageHead } from "@/lib/gds/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/communication")({
  head: () => pageHead("Komunikasi Internal", "Brief, hasil kerja, feedback, revisi, dan laporan antarstaf AI."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(messagesQuery()), context.queryClient.ensureQueryData(agentsQuery())]),
  component: Communication,
});

function Communication() {
  const { data: messages } = useSuspenseQuery(messagesQuery());
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const qc = useQueryClient();
  const [type, setType] = useState("all");
  const [toOwner, setToOwner] = useState(false);
  const name = (id: string | null) => agents.find((a) => a.id === id)?.name ?? "—";
  const list = messages.filter((m) => (type === "all" || m.message_type === type) && (!toOwner || m.recipient_type === "owner"));
  const unread = messages.filter((m) => m.recipient_type === "owner" && m.status === "sent").length;

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("messages").update({ status: "read" }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["messages"] }),
  });

  return (
    <div>
      <PageHeader title="Komunikasi Internal" description="Semua pesan kerja tersimpan dengan pengirim, penerima, proyek, tugas, tipe, dan prioritas." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={toOwner ? "default" : "outline"} onClick={() => setToOwner((v) => !v)}>Untuk Owner{unread ? ` (${unread} baru)` : ""}</Button>
        <Button size="sm" variant={type === "all" ? "default" : "outline"} onClick={() => setType("all")}>Semua tipe</Button>
        {Object.entries(MESSAGE_TYPE_LABEL).map(([k, v]) => (
          <Button key={k} size="sm" variant={type === k ? "default" : "outline"} onClick={() => setType(k)}>{v}</Button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState title="Belum ada pesan" description="Pesan muncul saat staf AI menerima brief, menyerahkan hasil, atau melaporkan masalah." />
      ) : (
        <div className="space-y-2">
          {list.map((m) => (
            <div key={m.id} className={cn("rounded-xl border bg-card p-4", m.recipient_type === "owner" && m.status === "sent" && "border-primary/50")}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{m.sender_type === "owner" ? "Owner" : m.sender_type === "system" ? "Sistem" : name(m.sender_agent_id)}</span>
                <span>→</span>
                <span className="font-medium text-foreground">{m.recipient_type === "owner" ? "Owner" : name(m.recipient_agent_id)}</span>
                <span className="rounded bg-muted px-1.5 py-0.5">{MESSAGE_TYPE_LABEL[m.message_type]}</span>
                <span>P{m.priority}</span>
                <span>{formatDateTime(m.created_at)}</span>
                {m.project_id ? <Link to="/projects/$projectId" params={{ projectId: m.project_id }} className="text-primary hover:underline">lihat proyek</Link> : null}
              </div>
              <p className="mt-1.5 text-sm font-semibold">{m.subject}</p>
              <p className="mt-1 line-clamp-6 whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</p>
              {m.recipient_type === "owner" && m.status === "sent" ? (
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => markRead.mutate(m.id)}>Tandai sudah dibaca</Button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
