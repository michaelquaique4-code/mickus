import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { needsPacking, quoteNeedsAnswer, type SimpleTab } from "@/lib/admin-simple";
import { setAdminMode } from "@/lib/admin-mode";
import { useSimpleData } from "@/components/admin-simple/data";
import { SimpleShell } from "@/components/admin-simple/shell";
import { HomeTab } from "@/components/admin-simple/HomeTab";
import { OrdersTab } from "@/components/admin-simple/OrdersTab";
import { StockTab } from "@/components/admin-simple/StockTab";
import { TradeInsTab } from "@/components/admin-simple/TradeInsTab";
import { PeopleTab } from "@/components/admin-simple/PeopleTab";

const TAB_IDS: SimpleTab[] = ["home", "orders", "stock", "tradeins", "people"];

export const Route = createFileRoute("/_authenticated/admin/simple")({
  head: () => ({ meta: [{ title: "Your shop · M.tech" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { tab: SimpleTab } => ({
    tab: TAB_IDS.includes(s.tab as SimpleTab) ? (s.tab as SimpleTab) : "home",
  }),
  component: SimpleConsole,
});

function SimpleConsole() {
  const { tab } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const data = useSimpleData();

  useEffect(() => setAdminMode("simple"), []);

  const go = (t: SimpleTab) => {
    void navigate({ to: "/admin/simple", search: { tab: t }, replace: true });
    window.scrollTo({ top: 0 });
  };

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const badges = {
    orders: data.orderList.filter(needsPacking).length || undefined,
    tradeins: data.quoteList.filter((q) => quoteNeedsAnswer(q)).length || undefined,
  };

  return (
    <SimpleShell
      tab={tab}
      onTab={go}
      badges={badges}
      updatedAt={data.updatedAt}
      refreshing={[data.orders, data.products, data.tradeins].some((q) => q.isFetching)}
      onRefresh={() => {
        void qc.invalidateQueries({ queryKey: ["simple"] });
      }}
      onSignOut={() => void signOut()}
    >
      {tab === "home" && <HomeTab data={data} go={go} />}
      {tab === "orders" && <OrdersTab data={data} />}
      {tab === "stock" && <StockTab data={data} />}
      {tab === "tradeins" && <TradeInsTab data={data} />}
      {tab === "people" && <PeopleTab data={data} />}
    </SimpleShell>
  );
}
