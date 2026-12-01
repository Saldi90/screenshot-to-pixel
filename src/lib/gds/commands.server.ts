// Server-only helpers shared by server functions and the background worker.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

export type Admin = SupabaseClient<Database>;

export async function logActivity(
  admin: Admin,
  entry: {
    level?: "info" | "warn" | "error";
    category: "worker" | "command" | "agent" | "system" | "security" | "budget" | "schedule" | "approval";
    actor?: string;
    action: string;
    details?: Json;
    project_id?: string | null;
    task_id?: string | null;
  },
) {
  await admin.from("activity_logs").insert({
    level: entry.level ?? "info",
    category: entry.category,
    actor: entry.actor ?? "system",
    action: entry.action,
    details: entry.details ?? {},
    project_id: entry.project_id ?? null,
    task_id: entry.task_id ?? null,
  });
}

export async function agentByRole(admin: Admin, role: string) {
  const { data } = await admin.from("agents").select("*").eq("role_code", role).maybeSingle();
  return data;
}

/** Turns one Owner (or schedule) instruction into a project with a CEO planning task in the queue. */
export async function createCommandProject(
  admin: Admin,
  instruction: string,
  source: "owner_command" | "scheduled",
  scheduleId: string | null = null,
): Promise<{ projectId: string }> {
  const ceo = await agentByRole(admin, "ceo");
  if (!ceo) throw new Error("AI CEO tidak ditemukan di struktur organisasi.");
  const name = instruction.replace(/\s+/g, " ").trim().slice(0, 70);
  const { data: project, error } = await admin
    .from("projects")
    .insert({ name, owner_instruction: instruction, source, schedule_id: scheduleId, status: "PLANNING", pic_agent_id: ceo.id })
    .select("id, code")
    .single();
  if (error || !project) throw new Error(error?.message ?? "Gagal membuat proyek.");

  const { data: task, error: taskErr } = await admin
    .from("tasks")
    .insert({
      project_id: project.id,
      assigned_agent_id: ceo.id,
      kind: "plan",
      title: "Susun rencana proyek dari instruksi",
      instruction,
      expected_output: "Rencana proyek terstruktur: tujuan, strategi, deliverable, tugas, PIC, deadline.",
      priority: 5,
      status: "QUEUED",
      idempotency_key: `${project.id}:plan`,
    })
    .select("id")
    .single();
  if (taskErr || !task) throw new Error(taskErr?.message ?? "Gagal membuat tugas perencanaan.");

  await admin.from("messages").insert({
    sender_type: source === "owner_command" ? "owner" : "system",
    recipient_type: "agent",
    recipient_agent_id: ceo.id,
    project_id: project.id,
    task_id: task.id,
    message_type: "instruction",
    priority: 5,
    subject: source === "owner_command" ? "Perintah Owner" : "Perintah terjadwal",
    body: instruction,
  });
  await logActivity(admin, {
    category: source === "owner_command" ? "command" : "schedule",
    actor: source === "owner_command" ? "Owner" : "Scheduler",
    action: `Proyek ${project.code} dibuat dari ${source === "owner_command" ? "perintah Owner" : "jadwal"}`,
    project_id: project.id,
    task_id: task.id,
  });
  return { projectId: project.id };
}
