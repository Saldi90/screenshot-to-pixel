import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/gds/page-header";
import { AgentAvatar } from "@/components/gds/agent-avatar";
import { StatusBadge } from "@/components/gds/status-badge";
import { supabase } from "@/integrations/supabase/client";
import { agentsQuery, departmentsQuery, settingsQuery } from "@/lib/gds/queries";
import { AGENT_STATUS_LABEL } from "@/lib/gds/constants";
import { displayAgentStatus } from "@/lib/gds/logic";
import { pageHead } from "@/lib/gds/head";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/organization")({
  head: () => pageHead("Struktur Organisasi", "Owner, manajemen eksekutif, dan departemen karyawan AI."),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(agentsQuery()),
      context.queryClient.ensureQueryData(departmentsQuery()),
      context.queryClient.ensureQueryData(settingsQuery()),
    ]),
  component: Organization,
});

type Agent = Tables<"agents">;

function AgentNode({ agent, all, emergency, depth }: { agent: Agent; all: Agent[]; emergency: boolean; depth: number }) {
  const children = all.filter((a) => a.supervisor_id === agent.id);
  const status = displayAgentStatus(agent, emergency);
  return (
    <li>
      <Link
        to="/employees/$agentId"
        params={{ agentId: agent.id }}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border bg-card px-3 py-2 hover:border-primary/50"
      >
        <AgentAvatar name={agent.name} active={agent.is_active} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{agent.name}</p>
          <p className="truncate text-xs text-muted-foreground">{agent.title}</p>
        </div>
        <StatusBadge status={status} label={AGENT_STATUS_LABEL[status]} />
      </Link>
      {children.length > 0 && depth < 6 ? (
        <ul className="ml-4 mt-2 space-y-2 border-l pl-4">
          {children.map((c) => (
            <AgentNode key={c.id} agent={c} all={all} emergency={emergency} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Organization() {
  const { data: agents } = useSuspenseQuery(agentsQuery());
  const { data: departments } = useSuspenseQuery(departmentsQuery());
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const qc = useQueryClient();
  const roots = agents.filter((a) => !a.supervisor_id || !agents.some((x) => x.id === a.supervisor_id));

  const pause = useMutation({
    mutationFn: async ({ id, paused }: { id: string; paused: boolean }) => {
      const { error } = await supabase.from("departments").update({ is_paused: paused }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Status departemen diperbarui.");
      void qc.invalidateQueries({ queryKey: ["departments"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Struktur Organisasi" description={`1 Owner manusia dan ${agents.length} posisi karyawan AI. Klik staf untuk mengubah jabatan, atasan, atau status.`} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3">
            <Crown className="size-5 text-primary" />
            <div>
              <p className="font-semibold">Owner & Founder</p>
              <p className="text-xs text-muted-foreground">Manusia · otoritas tertinggi</p>
            </div>
          </div>
          <ul className="ml-4 space-y-2 border-l pl-4">
            {roots.map((a) => (
              <AgentNode key={a.id} agent={a} all={agents} emergency={settings.emergency_stop} depth={0} />
            ))}
          </ul>
        </section>
        <aside className="space-y-3">
          <h2 className="font-semibold">Departemen</h2>
          {departments.map((d) => {
            const members = agents.filter((a) => a.department_id === d.id);
            return (
              <div key={d.id} className="rounded-xl border bg-card p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{d.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {members.length} staf · {members.filter((m) => m.is_active).length} aktif
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    {d.is_paused ? "Dijeda" : "Aktif"}
                    <Switch checked={!d.is_paused} onCheckedChange={(v) => pause.mutate({ id: d.id, paused: !v })} aria-label={`Jalankan departemen ${d.name}`} />
                  </label>
                </div>
                {d.description ? <p className="mt-2 text-xs text-muted-foreground">{d.description}</p> : null}
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
