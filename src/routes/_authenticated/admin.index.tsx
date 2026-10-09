import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAdminMode } from "@/lib/admin-mode";

// /admin goes to whichever console the owner used last. Simple is the default.
export const Route = createFileRoute("/_authenticated/admin/")({
  beforeLoad: () => {
    throw redirect(
      getAdminMode() === "pro"
        ? { to: "/admin/dashboard" }
        : { to: "/admin/simple", search: { tab: "home" } },
    );
  },
});
