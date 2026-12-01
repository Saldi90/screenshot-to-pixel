import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export async function nextEmployeeCode(): Promise<string> {
  const { data } = await supabase.from("agents").select("employee_code");
  const max = (data ?? []).reduce((m, a) => Math.max(m, Number(a.employee_code.replace(/\D/g, "")) || 0), 0);
  return `GDS-${String(max + 1).padStart(3, "0")}`;
}

export async function cloneAgent(a: Tables<"agents">): Promise<string> {
  const code = await nextEmployeeCode();
  const row: TablesInsert<"agents"> = {
    employee_code: code,
    role_code: `${a.role_code}_${code.toLowerCase().replace("-", "")}`,
    name: `${a.name} (salinan)`,
    title: a.title,
    department_id: a.department_id,
    supervisor_id: a.supervisor_id,
    avatar_color: a.avatar_color,
    responsibilities: a.responsibilities,
    skills: a.skills,
    communication_style: a.communication_style,
    system_prompt: a.system_prompt,
    sop: a.sop,
    model: a.model,
    allowed_tools: a.allowed_tools,
    permissions: a.permissions,
    daily_target: a.daily_target,
    weekly_target: a.weekly_target,
    monthly_target: a.monthly_target,
    kpi: a.kpi,
    monthly_budget_idr: a.monthly_budget_idr,
    is_active: false,
    inactive_reason: "Salinan baru — aktifkan setelah ditinjau.",
    status: "OFFLINE",
    sort_order: a.sort_order + 100,
  };
  const { data, error } = await supabase.from("agents").insert(row).select("id").single();
  if (error || !data) throw new Error(error?.message ?? "Gagal menyalin staf.");
  return data.id;
}
