// Pure business rules for the autonomous work engine. No I/O here: covered by src/test/gds-logic.test.ts.
import { AVAILABLE_TOOLS, TOOLS, type ToolId } from "./constants";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const WITA_OFFSET_MS = 8 * HOUR; // Asia/Makassar, no daylight saving

/** Start of the current calendar month in WITA, as a UTC instant. */
export function witaMonthStart(now: Date): Date {
  const w = new Date(now.getTime() + WITA_OFFSET_MS);
  return new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), 1) - WITA_OFFSET_MS);
}

export type ScheduleRule = {
  frequency: "daily" | "weekly" | "monthly";
  run_hour: number;
  run_weekday: number | null; // 0 = Minggu
  run_monthday: number | null;
};

/** Next run strictly after `after`, evaluated in WITA wall-clock time. */
export function computeNextRun(rule: ScheduleRule, after: Date): Date {
  const w = new Date(after.getTime() + WITA_OFFSET_MS);
  const y = w.getUTCFullYear();
  const mo = w.getUTCMonth();
  const d = w.getUTCDate();
  const toUtc = (yy: number, mm: number, dd: number) => new Date(Date.UTC(yy, mm, dd, rule.run_hour) - WITA_OFFSET_MS);

  if (rule.frequency === "monthly") {
    const day = Math.min(Math.max(rule.run_monthday ?? 1, 1), 28);
    let c = toUtc(y, mo, day);
    if (c.getTime() <= after.getTime()) c = toUtc(y, mo + 1, day);
    return c;
  }
  let c = toUtc(y, mo, d);
  if (rule.frequency === "daily") {
    if (c.getTime() <= after.getTime()) c = new Date(c.getTime() + DAY);
    return c;
  }
  const target = rule.run_weekday ?? 1;
  for (let i = 0; i < 8; i++) {
    const cand = new Date(c.getTime() + i * DAY);
    const wd = new Date(cand.getTime() + WITA_OFFSET_MS).getUTCDay();
    if (wd === target && cand.getTime() > after.getTime()) return cand;
  }
  return new Date(c.getTime() + 7 * DAY);
}

export function costFromTokens(tokens: number, ratePer1k: number): number {
  return Math.round((tokens / 1000) * ratePer1k * 10000) / 10000;
}

export type BudgetInput = {
  monthlyBudget: number | null;
  ratePer1k: number | null;
  spentThisMonth: number;
  estimatedCost: number;
  agentBudget: number | null;
  agentSpentThisMonth: number;
};
export type BudgetResult = { ok: true } | { ok: false; scope: "company" | "agent"; reason: string };

/** Paid AI calls only run when the Owner has set a budget and a cost rate, and the step fits in both budgets. */
export function checkBudget(i: BudgetInput): BudgetResult {
  if (i.monthlyBudget === null || i.monthlyBudget <= 0)
    return { ok: false, scope: "company", reason: "Anggaran bulanan belum ditetapkan Owner." };
  if (i.ratePer1k === null || i.ratePer1k <= 0)
    return { ok: false, scope: "company", reason: "Tarif biaya per 1.000 token belum diisi Owner." };
  if (i.spentThisMonth + i.estimatedCost > i.monthlyBudget)
    return { ok: false, scope: "company", reason: "Sisa anggaran bulanan tidak cukup untuk langkah berikutnya." };
  if (i.agentBudget !== null && i.agentSpentThisMonth + i.estimatedCost > i.agentBudget)
    return { ok: false, scope: "agent", reason: "Batas anggaran bulanan staf ini sudah tercapai." };
  return { ok: true };
}

export type PlanAgent = {
  id: string;
  role_code: string;
  name: string;
  is_active: boolean;
  allowed_tools: string[];
  inactive_reason: string | null;
};

export type RawPlanTask = {
  ref: string;
  title: string;
  role_code: string;
  instruction: string;
  expected_output: string;
  required_tool: string;
  priority: number;
  due_in_days: number;
  depends_on: string[];
};

export type NormalizedTask = {
  ref: string;
  title: string;
  instruction: string;
  expected_output: string;
  required_tool: string;
  priority: number;
  due_in_days: number;
  agent_id: string | null;
  status: "QUEUED" | "BLOCKED";
  blocked_reason: string | null;
  depends_on: string[];
};

export function normalizeTitle(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function toolLabel(tool: string): string {
  return tool in TOOLS ? TOOLS[tool as ToolId].label : tool;
}

/**
 * Turns the CEO's raw plan into tasks the worker can run: drops duplicates, caps the count,
 * keeps only dependencies on earlier tasks (no cycles), and blocks tasks that need a missing
 * role, an unavailable integration, an inactive employee or a tool the employee may not use.
 */
export function normalizePlan(
  raw: RawPlanTask[],
  agents: PlanAgent[],
  maxTasks: number,
  availableTools: readonly string[] = AVAILABLE_TOOLS,
): NormalizedTask[] {
  const seen = new Set<string>();
  const out: NormalizedTask[] = [];
  const refs = new Set<string>();
  for (const t of raw) {
    if (out.length >= maxTasks) break;
    const key = normalizeTitle(t.title);
    if (!key || seen.has(key) || refs.has(t.ref)) continue;
    seen.add(key);
    const agent = agents.find((a) => a.role_code === t.role_code) ?? null;
    let blocked: string | null = null;
    if (!agent) blocked = `Jabatan "${t.role_code}" tidak ada di struktur organisasi.`;
    else if (!availableTools.includes(t.required_tool))
      blocked = `Membutuhkan integrasi "${toolLabel(t.required_tool)}" yang belum tersedia.`;
    else if (!agent.is_active) blocked = `Staf ${agent.name} nonaktif${agent.inactive_reason ? `: ${agent.inactive_reason}` : "."}`;
    else if (!agent.allowed_tools.includes(t.required_tool))
      blocked = `Staf ${agent.name} tidak memiliki izin tool "${toolLabel(t.required_tool)}".`;
    out.push({
      ref: t.ref,
      title: t.title.trim().slice(0, 200),
      instruction: t.instruction,
      expected_output: t.expected_output,
      required_tool: t.required_tool,
      priority: Math.min(5, Math.max(1, Math.round(t.priority || 3))),
      due_in_days: Math.min(90, Math.max(0, Math.round(t.due_in_days || 1))),
      agent_id: agent?.id ?? null,
      status: blocked ? "BLOCKED" : "QUEUED",
      blocked_reason: blocked,
      depends_on: t.depends_on.filter((r) => refs.has(r)),
    });
    refs.add(t.ref);
  }
  return out;
}

/** Each runnable task costs one execution step plus one QC review step. */
export function estimatePlanCost(runnableTasks: number, estTokensPerStep: number, ratePer1k: number | null): number {
  if (!ratePer1k) return 0;
  const steps = runnableTasks * 2 + 1; // + final report
  return costFromTokens(steps * estTokensPerStep, ratePer1k);
}

export function needsApproval(estimatedCost: number, threshold: number | null): boolean {
  return threshold !== null && threshold >= 0 && estimatedCost > threshold;
}

/** The status shown for an employee comes from real state: inactive or emergency override the stored execution status. */
export function displayAgentStatus(agent: { is_active: boolean; status: string }, emergencyStop: boolean): string {
  if (!agent.is_active) return "OFFLINE";
  if (emergencyStop) return "PAUSED";
  return agent.status;
}

const TERMINAL_BAD = new Set(["BLOCKED", "FAILED", "CANCELLED"]);

/** Queued tasks that can never run because a task they depend on is blocked, failed or cancelled. */
export function findStuckTasks(
  tasks: { id: string; code: string; status: string }[],
  deps: { task_id: string; depends_on_task_id: string }[],
): { id: string; blockerCode: string }[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const out: { id: string; blockerCode: string }[] = [];
  for (const t of tasks) {
    if (t.status !== "QUEUED" && t.status !== "WAITING_FOR_APPROVAL") continue;
    const bad = deps
      .filter((d) => d.task_id === t.id)
      .map((d) => byId.get(d.depends_on_task_id))
      .find((dt) => dt && TERMINAL_BAD.has(dt.status));
    if (bad) out.push({ id: t.id, blockerCode: bad.code });
  }
  return out;
}

export function projectProgress(tasks: { kind: string; status: string }[]): number {
  const work = tasks.filter((t) => t.kind === "work" && t.status !== "CANCELLED");
  if (work.length === 0) return 0;
  const done = work.filter((t) => t.status === "COMPLETED" || t.status === "APPROVED").length;
  return Math.round((done / work.length) * 100);
}

/** Exponential backoff for retries after a known failure: 2, 4, 8... minutes, capped at 60. */
export function backoffMs(attempt: number): number {
  return Math.min(60, 2 ** Math.max(1, attempt)) * 60_000;
}
