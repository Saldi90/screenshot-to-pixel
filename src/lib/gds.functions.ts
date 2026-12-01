import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertOwner } from "./gds/owner.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const submitCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ instruction: z.string().trim().min(5).max(4000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const { createCommandProject } = await import("./gds/commands.server");
    return createCommandProject(await admin(), data.instruction, "owner_command");
  });

export const runWorkerNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context.supabase, context.userId);
    const { runTick } = await import("./gds/worker.server");
    return runTick({ source: "owner", maxSteps: 3, timeBudgetMs: 60_000 });
  });

export const setEmergencyStop = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ active: z.boolean(), reason: z.string().max(500).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    const { logActivity } = await import("./gds/commands.server");
    await db
      .from("company_settings")
      .update({
        emergency_stop: data.active,
        emergency_reason: data.active ? (data.reason ?? "Dihentikan Owner") : null,
        emergency_at: data.active ? new Date().toISOString() : null,
      })
      .eq("id", 1);
    if (data.active) await db.from("agents").update({ status: "PAUSED" }).in("status", ["WORKING", "PLANNING", "REVIEWING", "REVISING"]);
    await logActivity(db, {
      level: data.active ? "warn" : "info",
      category: "security",
      actor: "Owner",
      action: data.active ? "EMERGENCY STOP diaktifkan" : "Emergency Stop dicabut, operasional dilanjutkan",
      details: { reason: data.reason ?? null },
    });
    return { ok: true };
  });

export const resumeWorker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    await db.from("company_settings").update({ worker_paused_reason: null, worker_paused_at: null }).eq("id", 1);
    const { logActivity } = await import("./gds/commands.server");
    await logActivity(db, { category: "worker", actor: "Owner", action: "Worker dilanjutkan oleh Owner" });
    return { ok: true };
  });

export const decideApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), approve: z.boolean(), note: z.string().max(1000).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    const { data: ap } = await db.from("approvals").select("*").eq("id", data.id).eq("status", "pending").maybeSingle();
    if (!ap) throw new Error("Permintaan persetujuan tidak ditemukan atau sudah diputuskan.");
    await db
      .from("approvals")
      .update({ status: data.approve ? "approved" : "rejected", decision_note: data.note ?? null, decided_at: new Date().toISOString() })
      .eq("id", ap.id);
    if (ap.project_id) {
      if (data.approve) {
        await db.from("projects").update({ status: "IN_PROGRESS", budget_idr: ap.amount_idr }).eq("id", ap.project_id).eq("status", "WAITING_FOR_APPROVAL");
        await db.from("tasks").update({ status: "QUEUED" }).eq("project_id", ap.project_id).eq("status", "WAITING_FOR_APPROVAL");
      } else {
        await db.from("projects").update({ status: "CANCELLED" }).eq("id", ap.project_id);
        await db.from("tasks").update({ status: "CANCELLED" }).eq("project_id", ap.project_id).in("status", ["WAITING_FOR_APPROVAL", "QUEUED", "BLOCKED"]);
      }
    }
    const { logActivity } = await import("./gds/commands.server");
    await logActivity(db, {
      category: "approval",
      actor: "Owner",
      action: `${data.approve ? "Menyetujui" : "Menolak"}: ${ap.title}`,
      project_id: ap.project_id,
      details: { note: data.note ?? null },
    });
    return { ok: true };
  });

export const createManualTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        agentId: z.string().uuid(),
        title: z.string().trim().min(3).max(200),
        instruction: z.string().trim().min(5).max(4000),
        expectedOutput: z.string().max(1000).optional(),
        priority: z.number().int().min(1).max(5),
        deadline: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    const { data: project } = await db.from("projects").select("id").eq("source", "manual").order("created_at").limit(1).maybeSingle();
    if (!project) throw new Error("Wadah tugas manual tidak ditemukan.");
    const { data: agent } = await db.from("agents").select("id, name, is_active, inactive_reason, allowed_tools").eq("id", data.agentId).single();
    if (!agent) throw new Error("Staf tidak ditemukan.");
    const blocked = !agent.is_active
      ? `Staf ${agent.name} nonaktif${agent.inactive_reason ? `: ${agent.inactive_reason}` : "."}`
      : !agent.allowed_tools.includes("text")
        ? `Staf ${agent.name} membutuhkan integrasi produksi yang belum tersedia.`
        : null;
    const { data: task, error } = await db
      .from("tasks")
      .insert({
        project_id: project.id,
        assigned_agent_id: agent.id,
        kind: "work",
        title: data.title,
        instruction: data.instruction,
        expected_output: data.expectedOutput ?? null,
        priority: data.priority,
        deadline: data.deadline ? new Date(data.deadline).toISOString() : null,
        status: blocked ? "BLOCKED" : "QUEUED",
        blocked_reason: blocked,
      })
      .select("id, code")
      .single();
    if (error || !task) throw new Error(error?.message ?? "Gagal membuat tugas.");
    await db.from("messages").insert({
      sender_type: "owner",
      recipient_type: "agent",
      recipient_agent_id: agent.id,
      project_id: project.id,
      task_id: task.id,
      message_type: "instruction",
      priority: data.priority,
      subject: `Tugas langsung: ${data.title}`,
      body: data.instruction,
    });
    const { logActivity } = await import("./gds/commands.server");
    await logActivity(db, { category: "command", actor: "Owner", action: `Tugas manual ${task.code} untuk ${agent.name}`, task_id: task.id, project_id: project.id });
    return { taskId: task.id };
  });

export const retryTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ taskId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    const { data: task } = await db.from("tasks").select("id, code, project_id, status, kind").eq("id", data.taskId).single();
    if (!task) throw new Error("Tugas tidak ditemukan.");
    if (!["FAILED", "BLOCKED", "CANCELLED"].includes(task.status)) throw new Error("Hanya tugas gagal, terblokir, atau dibatalkan yang bisa dicoba ulang.");
    await db
      .from("tasks")
      .update({ status: "QUEUED", error_log: null, blocked_reason: null, attempt_count: 0, not_before: null, locked_until: null, locked_by: null })
      .eq("id", task.id);
    const { data: project } = await db.from("projects").select("status, source").eq("id", task.project_id).single();
    if (project && project.source !== "manual" && ["BLOCKED", "FAILED", "COMPLETED"].includes(project.status)) {
      await db.from("projects").update({ status: task.kind === "plan" ? "PLANNING" : "IN_PROGRESS" }).eq("id", task.project_id);
      if (task.kind === "work") await db.from("tasks").delete().eq("project_id", task.project_id).eq("kind", "report");
    }
    const { logActivity } = await import("./gds/commands.server");
    await logActivity(db, { category: "worker", actor: "Owner", action: `${task.code} dikirim ulang ke antrean`, task_id: task.id, project_id: task.project_id });
    return { ok: true };
  });

export const cancelProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const db = await admin();
    await db.from("projects").update({ status: "CANCELLED" }).eq("id", data.projectId).neq("source", "manual");
    await db
      .from("tasks")
      .update({ status: "CANCELLED", locked_until: null })
      .eq("project_id", data.projectId)
      .in("status", ["QUEUED", "WAITING_FOR_APPROVAL", "BLOCKED", "IN_REVIEW", "BACKLOG", "PLANNED", "ASSIGNED"]);
    await db.from("approvals").update({ status: "rejected", decision_note: "Proyek dibatalkan Owner", decided_at: new Date().toISOString() }).eq("project_id", data.projectId).eq("status", "pending");
    const { logActivity } = await import("./gds/commands.server");
    await logActivity(db, { level: "warn", category: "command", actor: "Owner", action: "Proyek dibatalkan", project_id: data.projectId });
    return { ok: true };
  });
