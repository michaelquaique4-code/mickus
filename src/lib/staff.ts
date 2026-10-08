import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** The slice of the `requireSupabaseAuth` middleware context that staff checks need. */
export type StaffContext = { supabase: SupabaseClient<Database>; userId: string };

export async function getRoles(context: StaffContext): Promise<string[]> {
  const { data, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId);
  if (error) throw new Error("Forbidden");
  return (data ?? []).map((r) => r.role);
}

/** Throws unless the signed-in user has the admin or staff role. Every admin server function calls this. */
export async function assertStaff(context: StaffContext) {
  const roles = await getRoles(context);
  if (!roles.some((r) => r === "admin" || r === "staff")) throw new Error("Forbidden");
  return roles;
}
