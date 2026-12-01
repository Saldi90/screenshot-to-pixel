import { describe, expect, it } from "vitest";
import { checkBudget, computeNextRun, displayAgentStatus, findStuckTasks, needsApproval, normalizePlan, type RawPlanTask } from "@/lib/gds/logic";

const base = { monthlyBudget: 100000, ratePer1k: 10, spentThisMonth: 0, estimatedCost: 40, agentBudget: null, agentSpentThisMonth: 0 };
const task = (o: Partial<RawPlanTask>): RawPlanTask => ({ ref: "t1", title: "Tulis caption", role_code: "copywriter", instruction: "x", expected_output: "y", required_tool: "text", priority: 3, due_in_days: 2, depends_on: [], ...o });
const agents = [
  { id: "a1", role_code: "copywriter", name: "Tara", is_active: true, allowed_tools: ["text"], inactive_reason: null },
  { id: "a2", role_code: "image_creator", name: "Wira", is_active: false, allowed_tools: ["image_generation"], inactive_reason: null },
];

describe("budget control", () => {
  it("blocks paid AI calls until the Owner sets a budget and a cost rate", () => {
    expect(checkBudget({ ...base, monthlyBudget: null }).ok).toBe(false);
    expect(checkBudget({ ...base, ratePer1k: null }).ok).toBe(false);
    expect(checkBudget(base).ok).toBe(true);
  });
  it("blocks when the step exceeds the company or employee budget", () => {
    expect(checkBudget({ ...base, spentThisMonth: 99990 })).toMatchObject({ ok: false, scope: "company" });
    expect(checkBudget({ ...base, agentBudget: 100, agentSpentThisMonth: 90 })).toMatchObject({ ok: false, scope: "agent" });
  });
  it("asks Owner approval only above the threshold", () => {
    expect(needsApproval(500, 400)).toBe(true);
    expect(needsApproval(300, 400)).toBe(false);
    expect(needsApproval(300, null)).toBe(false);
  });
});

describe("plan normalization", () => {
  it("drops duplicate tasks and caps the count", () => {
    const out = normalizePlan([task({}), task({ ref: "t2", title: "tulis  CAPTION!" }), task({ ref: "t3", title: "Lain" })], agents, 2);
    expect(out.map((t) => t.ref)).toEqual(["t1", "t3"]);
  });
  it("blocks tasks needing an unavailable integration or unknown role", () => {
    const out = normalizePlan([task({ ref: "i", title: "Gambar", role_code: "image_creator", required_tool: "image_generation" }), task({ ref: "u", title: "Aneh", role_code: "nope" })], agents, 10);
    expect(out.map((t) => t.status)).toEqual(["BLOCKED", "BLOCKED"]);
  });
  it("keeps only dependencies on earlier tasks", () => {
    const out = normalizePlan([task({ depends_on: ["t2"] }), task({ ref: "t2", title: "B", depends_on: ["t1"] })], agents, 10);
    expect(out[0]?.depends_on).toEqual([]);
    expect(out[1]?.depends_on).toEqual(["t1"]);
  });
});

describe("status and schedule", () => {
  it("shows inactive staff as OFFLINE and Emergency Stop as PAUSED", () => {
    expect(displayAgentStatus({ is_active: false, status: "WORKING" }, false)).toBe("OFFLINE");
    expect(displayAgentStatus({ is_active: true, status: "WORKING" }, true)).toBe("PAUSED");
    expect(displayAgentStatus({ is_active: true, status: "WORKING" }, false)).toBe("WORKING");
  });
  it("computes the next run in WITA", () => {
    // 2026-12-01 00:48 UTC = 08:48 WITA (Tuesday)
    const now = new Date("2026-12-01T00:48:00Z");
    expect(computeNextRun({ frequency: "daily", run_hour: 8, run_weekday: null, run_monthday: null }, now).toISOString()).toBe("2026-12-02T00:00:00.000Z");
    expect(computeNextRun({ frequency: "daily", run_hour: 9, run_weekday: null, run_monthday: null }, now).toISOString()).toBe("2026-12-01T01:00:00.000Z");
    expect(computeNextRun({ frequency: "weekly", run_hour: 8, run_weekday: 1, run_monthday: null }, now).toISOString()).toBe("2026-12-07T00:00:00.000Z");
    expect(computeNextRun({ frequency: "monthly", run_hour: 8, run_weekday: null, run_monthday: 1 }, now).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
  it("finds queued tasks stuck behind blocked work", () => {
    const tasks = [{ id: "1", code: "T1", status: "BLOCKED" }, { id: "2", code: "T2", status: "QUEUED" }, { id: "3", code: "T3", status: "QUEUED" }];
    expect(findStuckTasks(tasks, [{ task_id: "2", depends_on_task_id: "1" }])).toEqual([{ id: "2", blockerCode: "T1" }]);
  });
});
