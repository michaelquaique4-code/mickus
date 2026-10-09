import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MtechMark } from "@/components/brand/MtechMark";
import { setAdminMode } from "@/lib/admin-mode";

const links = [
  { to: "/admin/dashboard", label: "Overview" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/recommerce", label: "Trade-in" },
  { to: "/admin/contacts", label: "Contacts" },
] as const;

export function AdminNav() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1500px] items-center gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/admin/dashboard"
          className="flex items-center gap-2"
          aria-label="M.tech admin home"
        >
          <span className="grid size-8 place-items-center rounded-full bg-ink text-primary">
            <MtechMark className="h-4 w-auto" />
          </span>
          <span className="hidden text-sm font-extrabold tracking-[-0.04em] text-ink sm:block">
            m.tech console
          </span>
        </Link>

        <nav
          className="ml-2 flex flex-1 items-center gap-1 overflow-x-auto"
          aria-label="Admin sections"
        >
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold tracking-[0.12em] text-ink/60 uppercase transition-colors hover:text-ink data-[status=active]:bg-primary data-[status=active]:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <Link
          to="/admin/simple"
          search={{ tab: "home" }}
          onClick={() => setAdminMode("simple")}
          className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-bold tracking-[0.12em] text-ink uppercase"
        >
          Simple view
        </Link>
        <Link
          to="/"
          className="hidden items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:border-ink sm:flex"
        >
          <Store className="size-3.5" /> Storefront
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3.5 py-2 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:border-ink"
        >
          <LogOut className="size-3.5" /> <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </div>
  );
}
