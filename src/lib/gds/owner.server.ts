import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Backend authorization: only the Owner may run company actions. Checked with the caller's own session. */
export async function assertOwner(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "owner" });
  if (error || !data) throw new Error("Akses ditolak: hanya Owner yang dapat melakukan tindakan ini.");
}
