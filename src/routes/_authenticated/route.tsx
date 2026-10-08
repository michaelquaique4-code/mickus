import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminNav } from "@/components/admin/AdminNav";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    // Anyone can create an account, so being signed in is not enough: the console needs a staff role.
    // (Every admin server function re-checks this; this guard just keeps customers out of a broken UI.)
    const { data: roles, error: rolesError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    const isStaff = (roles ?? []).some((r) => r.role === "admin" || r.role === "staff");
    if (rolesError || !isStaff) throw redirect({ to: "/auth", search: { denied: true } });

    return { user: data.user };
  },
  component: () => (
    <>
      <AdminNav />
      <Outlet />
    </>
  ),
});
