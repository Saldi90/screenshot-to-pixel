// Client-side reads. Row-level security limits every table to the Owner.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { witaMonthStart } from "./logic";

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("Data tidak ditemukan");
  return data as NonNullable<T>;
}

export const LIVE_MS = 5000;

export const settingsQuery = () =>
  queryOptions({
    queryKey: ["settings"],
    queryFn: () => must(supabase.from("company_settings").select("*").eq("id", 1).single()),
    refetchInterval: LIVE_MS,
  });

export const departmentsQuery = () =>
  queryOptions({ queryKey: ["departments"], queryFn: () => must(supabase.from("departments").select("*").order("sort_order")) });

export const agentsQuery = () =>
  queryOptions({
    queryKey: ["agents"],
    queryFn: () => must(supabase.from("agents").select("*").order("sort_order")),
    refetchInterval: LIVE_MS,
  });

export const agentQuery = (id: string) =>
  queryOptions({
    queryKey: ["agent", id],
    queryFn: async () => {
      const agent = await must(supabase.from("agents").select("*").eq("id", id).single());
      const [prompts, tasks, runs, msgs] = await Promise.all([
        must(supabase.from("agent_prompts").select("*").eq("agent_id", id).order("version", { ascending: false })),
        must(supabase.from("tasks").select("id, code, title, status, deadline, project_id, qc_score, updated_at").eq("assigned_agent_id", id).order("updated_at", { ascending: false }).limit(50)),
        must(supabase.from("task_runs").select("id, phase, status, cost_idr, started_at, input_tokens, output_tokens").eq("agent_id", id).order("started_at", { ascending: false }).limit(200)),
        must(supabase.from("messages").select("*").or(`sender_agent_id.eq.${id},recipient_agent_id.eq.${id}`).order("created_at", { ascending: false }).limit(30)),
      ]);
      return { agent, prompts, tasks, runs, messages: msgs };
    },
    refetchInterval: LIVE_MS,
  });

export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: () => must(supabase.from("projects").select("*").order("created_at", { ascending: false }).limit(200)),
    refetchInterval: LIVE_MS,
  });

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ["project", id],
    queryFn: async () => {
      const project = await must(supabase.from("projects").select("*").eq("id", id).single());
      const tasks = await must(supabase.from("tasks").select("*").eq("project_id", id).order("sort_order").order("created_at"));
      const ids = tasks.map((t) => t.id);
      const [deps, messages, runs] = await Promise.all([
        ids.length ? must(supabase.from("task_dependencies").select("*").in("task_id", ids)) : Promise.resolve([]),
        must(supabase.from("messages").select("*").eq("project_id", id).order("created_at", { ascending: true }).limit(300)),
        ids.length ? must(supabase.from("task_runs").select("*").in("task_id", ids).order("started_at", { ascending: false }).limit(300)) : Promise.resolve([]),
      ]);
      return { project, tasks, deps, messages, runs };
    },
    refetchInterval: LIVE_MS,
  });

export const tasksQuery = () =>
  queryOptions({
    queryKey: ["tasks"],
    queryFn: () => must(supabase.from("tasks").select("*").order("created_at", { ascending: false }).limit(500)),
    refetchInterval: LIVE_MS,
  });

export const messagesQuery = () =>
  queryOptions({
    queryKey: ["messages"],
    queryFn: () => must(supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(300)),
    refetchInterval: LIVE_MS,
  });

export const knowledgeQuery = () =>
  queryOptions({ queryKey: ["knowledge"], queryFn: () => must(supabase.from("company_knowledge").select("*").order("updated_at", { ascending: false })) });

export const schedulesQuery = () =>
  queryOptions({ queryKey: ["schedules"], queryFn: () => must(supabase.from("schedules").select("*").order("created_at", { ascending: false })) });

export const approvalsQuery = () =>
  queryOptions({
    queryKey: ["approvals"],
    queryFn: () => must(supabase.from("approvals").select("*").order("created_at", { ascending: false }).limit(200)),
    refetchInterval: LIVE_MS,
  });

export const logsQuery = () =>
  queryOptions({
    queryKey: ["logs"],
    queryFn: () => must(supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(300)),
    refetchInterval: LIVE_MS,
  });

export const heartbeatsQuery = () =>
  queryOptions({
    queryKey: ["heartbeats"],
    queryFn: () => must(supabase.from("worker_heartbeats").select("*").order("started_at", { ascending: false }).limit(50)),
    refetchInterval: LIVE_MS * 2,
  });

export const monthSpendQuery = () =>
  queryOptions({
    queryKey: ["month-spend"],
    queryFn: async () => {
      const rows = await must(
        supabase.from("task_runs").select("cost_idr, agent_id, status").gte("started_at", witaMonthStart(new Date()).toISOString()).limit(10000),
      );
      const byAgent: Record<string, number> = {};
      let total = 0;
      for (const r of rows) {
        const c = Number(r.cost_idr);
        total += c;
        if (r.agent_id) byAgent[r.agent_id] = (byAgent[r.agent_id] ?? 0) + c;
      }
      return { total, byAgent, runs: rows.length };
    },
    refetchInterval: LIVE_MS * 2,
  });

/** Count of tasks the worker could pick up now; drives the in-browser worker pump. */
export const runnableCountQuery = () =>
  queryOptions({
    queryKey: ["runnable-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("tasks").select("id", { count: "exact", head: true }).in("status", ["QUEUED", "IN_REVIEW"]);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
    refetchInterval: 15_000,
  });
