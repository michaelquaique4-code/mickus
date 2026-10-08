import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminOverview,
  getMyAccess,
  getQuoteDetail,
  logManagerOverride,
  saveBusinessRules,
  saveDeviceModel,
  saveMarketValue,
  saveRepairCost,
  setQuoteStatus,
  toggleDeviceModel,
} from "@/lib/tradein.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/recommerce")({
  head: () => ({
    meta: [
      { title: "Recommerce console — M.tech Electronics" },
      { name: "description", content: "Internal trade-in operations console." },
      { property: "og:title", content: "Recommerce console — M.tech" },
      { property: "og:description", content: "Internal trade-in operations console." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminRecommerce,
});

type Overview = Awaited<ReturnType<typeof getAdminOverview>>;
type ModelRow = Overview["models"][number];
type RulesRow = Overview["rules"][number];
type QuoteDetail = Awaited<ReturnType<typeof getQuoteDetail>>;
type MarketInput = {
  deviceModelId: string;
  storageGb: number;
  ghanaMarketValueGhs: number;
  appleBenchmarkUsd: number | null;
  source: string | null;
  notes: string | null;
};
type RepairInput = {
  deviceModelId: string;
  repairType: string;
  costGhs: number;
  vendor: string | null;
};
type ModelInput = {
  brand: string;
  family: string;
  modelName: string;
  releaseDate: string;
  originalMsrpUsd: number;
  storageOptions: number[];
  colors: string[];
};
type RulesInput = {
  versionLabel: string;
  marginByAgeTier: Record<string, number>;
  conditionDeductions: Record<string, number>;
  storageUplift: Record<string, number>;
  batteryDegradationCurve: Record<string, number[]>;
  warrantyReservePct: number;
  targetRoiPct: number;
  inventoryAdjustmentPct: number;
  cashOutRate: number;
  storeCreditRate: number;
};
type BreakdownLine = { label: string; amountGhs: number };
/** `breakdown` is stored as JSON, so give the parts the console reads a shape. */
const breakdownOf = (value: unknown) =>
  (value ?? {}) as { grade?: string; lines?: BreakdownLine[] };

const ghs = (n: number) =>
  new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

const tabs = ["Dashboard", "Quotes", "Devices", "Market", "Repairs", "Rules", "Reporting"] as const;
type Tab = (typeof tabs)[number];

function AdminRecommerce() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("Dashboard");
  const [openQuote, setOpenQuote] = useState<string | null>(null);

  const overviewFn = useServerFn(getAdminOverview);
  const accessFn = useServerFn(getMyAccess);
  const detailFn = useServerFn(getQuoteDetail);

  const access = useQuery({ queryKey: ["rc-access"], queryFn: () => accessFn({}) });
  const overview = useQuery({
    queryKey: ["rc-overview"],
    queryFn: () => overviewFn({}),
    enabled: access.data?.isStaff === true,
  });
  const detail = useQuery({
    queryKey: ["rc-quote", openQuote],
    queryFn: () => detailFn({ data: { quoteId: openQuote! } }),
    enabled: !!openQuote,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["rc-overview"] });

  const statusMut = useMutation({
    mutationFn: useServerFn(setQuoteStatus),
    onSuccess: invalidate,
  });
  const marketMut = useMutation({
    mutationFn: useServerFn(saveMarketValue),
    onSuccess: invalidate,
  });
  const repairMut = useMutation({ mutationFn: useServerFn(saveRepairCost), onSuccess: invalidate });
  const modelMut = useMutation({ mutationFn: useServerFn(saveDeviceModel), onSuccess: invalidate });
  const toggleMut = useMutation({
    mutationFn: useServerFn(toggleDeviceModel),
    onSuccess: invalidate,
  });
  const rulesMut = useMutation({
    mutationFn: useServerFn(saveBusinessRules),
    onSuccess: invalidate,
  });
  const overrideMut = useMutation({
    mutationFn: useServerFn(logManagerOverride),
    onSuccess: invalidate,
  });

  const data = overview.data;
  const models = data?.models ?? [];
  const quotes = useMemo(() => data?.quotes ?? [], [data?.quotes]);
  const activeRules = (data?.rules ?? []).find((r) => r.is_active) ?? (data?.rules ?? [])[0];

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todays = quotes.filter((q) => new Date(q.created_at).toDateString() === today);
    const week = quotes.filter((q) => Date.now() - new Date(q.created_at).getTime() < 7 * 864e5);
    const margin =
      week.length > 0
        ? week.reduce(
            (s: number, q) =>
              s +
              (Number(q.calculated_offer_ghs) > 0
                ? 1 - Number(q.published_customer_price_ghs) / Number(q.calculated_offer_ghs)
                : 0),
            0,
          ) / week.length
        : 0;
    return {
      today: todays.length,
      pending: quotes.filter((q) => q.status === "submitted").length,
      week: week.length,
      volume: week.reduce((s: number, q) => s + Number(q.published_customer_price_ghs || 0), 0),
      margin,
      expiring: quotes.filter(
        (q) =>
          q.status === "submitted" && new Date(q.expires_at).getTime() - Date.now() < 2 * 864e5,
      ).length,
    };
  }, [quotes]);

  if (access.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink text-paper">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  if (!access.data?.isStaff) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink px-4 text-center text-paper">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.04em]">No console access</h1>
          <p className="mt-3 max-w-sm text-sm text-paper/60">
            Your account isn't on the recommerce team yet. Ask an admin to grant you staff access.
          </p>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/auth" });
            }}
            className="mt-6 rounded-full border border-paper/25 px-5 py-2 text-sm font-semibold"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink pb-24 pt-28 text-paper">
      <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-primary">Internal</p>
            <h1 className="display-lg mt-2 text-[clamp(1.8rem,4vw,3rem)]">Recommerce console</h1>
          </div>
        </div>

        <div className="sticky top-20 z-30 mt-8 flex gap-1 overflow-x-auto rounded-full border border-paper/10 bg-ink/80 p-1 backdrop-blur-xl">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold tracking-[0.12em] uppercase transition-colors",
                tab === t ? "bg-primary text-ink" : "text-paper/55 hover:text-paper",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {overview.isLoading ? (
          <p className="mt-10 flex items-center gap-2 text-sm text-paper/60">
            <Loader2 className="size-4 animate-spin" /> Loading console data…
          </p>
        ) : null}

        {tab === "Dashboard" ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Quotes today", value: String(stats.today) },
              { label: "Pending verification", value: String(stats.pending) },
              { label: "Quotes this week", value: String(stats.week) },
              { label: "Payout volume (7d)", value: ghs(stats.volume) },
              { label: "Avg margin held (7d)", value: `${(stats.margin * 100).toFixed(1)}%` },
              { label: "Expiring in 48h", value: String(stats.expiring) },
            ].map((c) => (
              <div key={c.label} className="rounded-3xl border border-paper/10 bg-paper/5 p-6">
                <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
                  {c.label}
                </p>
                <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">{c.value}</p>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "Quotes" ? (
          <div className="mt-10 overflow-x-auto rounded-3xl border border-paper/10">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-paper/5 text-xs tracking-[0.14em] text-paper/50 uppercase">
                <tr>
                  {[
                    "Quote",
                    "Customer",
                    "Target",
                    "Mode",
                    "Internal",
                    "Published",
                    "Status",
                    "",
                  ].map((h) => (
                    <th key={h} className="px-4 py-3 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id} className="border-t border-paper/8">
                    <td className="px-4 py-3 font-mono text-xs">{q.quote_number}</td>
                    <td className="px-4 py-3">
                      {q.customer_name}
                      <span className="block text-xs text-paper/45">{q.customer_phone}</span>
                    </td>
                    <td className="px-4 py-3 text-paper/70">{q.target_new_device_label ?? "—"}</td>
                    <td className="px-4 py-3 text-paper/70">{q.payout_mode}</td>
                    <td className="px-4 py-3">{ghs(q.calculated_offer_ghs)}</td>
                    <td className="px-4 py-3 font-semibold text-primary">
                      {ghs(q.published_customer_price_ghs)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          statusMut.mutate({
                            data: { quoteId: q.id, status: e.target.value as never },
                          })
                        }
                        className="rounded-full border border-paper/20 bg-transparent px-3 py-1 text-xs"
                      >
                        {["draft", "submitted", "verified", "accepted", "declined", "expired"].map(
                          (s) => (
                            <option key={s} value={s} className="text-ink">
                              {s}
                            </option>
                          ),
                        )}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setOpenQuote(openQuote === q.id ? null : q.id)}
                        className="text-xs font-bold tracking-[0.12em] text-primary uppercase"
                      >
                        {openQuote === q.id ? "Close" : "Inspect"}
                      </button>
                    </td>
                  </tr>
                ))}
                {quotes.length === 0 && !overview.isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-paper/50">
                      No quotes yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>

            {openQuote ? (
              <div className="border-t border-paper/10 bg-paper/5 p-6">
                {detail.isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <QuoteInspector
                    detail={detail.data}
                    onOverride={(payload) => overrideMut.mutate({ data: payload })}
                    saving={overrideMut.isPending}
                  />
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "Devices" ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="overflow-x-auto rounded-3xl border border-paper/10">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-paper/5 text-xs tracking-[0.14em] text-paper/50 uppercase">
                  <tr>
                    {["Brand", "Model", "Released", "MSRP", "Storage", "Active"].map((h) => (
                      <th key={h} className="px-4 py-3 font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {models.map((m) => (
                    <tr key={m.id} className="border-t border-paper/8">
                      <td className="px-4 py-3">{m.brand}</td>
                      <td className="px-4 py-3 font-semibold">{m.model_name}</td>
                      <td className="px-4 py-3 text-paper/60">{m.release_date}</td>
                      <td className="px-4 py-3 text-paper/60">${Number(m.original_msrp_usd)}</td>
                      <td className="px-4 py-3 text-paper/60">
                        {(m.storage_options as number[]).join(" / ")}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleMut.mutate({ data: { id: m.id, isActive: !m.is_active } })
                          }
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-bold",
                            m.is_active ? "bg-primary text-ink" : "bg-paper/10 text-paper/60",
                          )}
                        >
                          {m.is_active ? "Live" : "Retired"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <NewModelForm
              onSave={(p) => modelMut.mutate({ data: p })}
              saving={modelMut.isPending}
            />
          </div>
        ) : null}

        {tab === "Market" ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="overflow-x-auto rounded-3xl border border-paper/10">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-paper/5 text-xs tracking-[0.14em] text-paper/50 uppercase">
                  <tr>
                    {["Device", "Storage", "Benchmark USD", "Ghana GHS", "Source", "Effective"].map(
                      (h) => (
                        <th key={h} className="px-4 py-3 font-bold">
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(data?.market ?? []).map((r) => {
                    const m = models.find((x) => x.id === r.device_model_id);
                    return (
                      <tr key={r.id} className="border-t border-paper/8">
                        <td className="px-4 py-3">{m ? `${m.brand} ${m.model_name}` : "—"}</td>
                        <td className="px-4 py-3 text-paper/60">{r.storage_gb}GB</td>
                        <td className="px-4 py-3 text-paper/60">
                          {r.apple_benchmark_usd ? `$${Number(r.apple_benchmark_usd)}` : "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-primary">
                          {ghs(r.ghana_market_value_ghs)}
                        </td>
                        <td className="px-4 py-3 text-paper/50">{r.ghana_market_source ?? "—"}</td>
                        <td className="px-4 py-3 text-paper/50">{r.effective_date}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <MarketForm
              models={models}
              saving={marketMut.isPending}
              onSave={(p) => marketMut.mutate({ data: p })}
            />
          </div>
        ) : null}

        {tab === "Repairs" ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="overflow-x-auto rounded-3xl border border-paper/10">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-paper/5 text-xs tracking-[0.14em] text-paper/50 uppercase">
                  <tr>
                    {["Device", "Repair", "Cost GHS", "Vendor"].map((h) => (
                      <th key={h} className="px-4 py-3 font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.repairs ?? []).map((r) => {
                    const m = models.find((x) => x.id === r.device_model_id);
                    return (
                      <tr key={r.id} className="border-t border-paper/8">
                        <td className="px-4 py-3">{m ? `${m.brand} ${m.model_name}` : "—"}</td>
                        <td className="px-4 py-3 text-paper/70">{r.repair_type}</td>
                        <td className="px-4 py-3 font-semibold">{ghs(r.cost_ghs)}</td>
                        <td className="px-4 py-3 text-paper/50">{r.vendor ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <RepairForm
              models={models}
              saving={repairMut.isPending}
              onSave={(p) => repairMut.mutate({ data: p })}
            />
          </div>
        ) : null}

        {tab === "Rules" ? (
          <RulesPanel
            rules={data?.rules ?? []}
            active={activeRules}
            isAdmin={access.data?.isAdmin === true}
            saving={rulesMut.isPending}
            onSave={(p) => rulesMut.mutate({ data: p })}
          />
        ) : null}

        {tab === "Reporting" ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(() => {
              const buckets = [
                { label: "Today", ms: 864e5 },
                { label: "7 days", ms: 7 * 864e5 },
                { label: "30 days", ms: 30 * 864e5 },
                { label: "All time", ms: Number.MAX_SAFE_INTEGER },
              ];
              return buckets.map((b) => {
                const rows = quotes.filter(
                  (q) => Date.now() - new Date(q.created_at).getTime() < b.ms,
                );
                const payout = rows.reduce(
                  (s: number, q) => s + Number(q.published_customer_price_ghs || 0),
                  0,
                );
                const internal = rows.reduce(
                  (s: number, q) => s + Number(q.calculated_offer_ghs || 0),
                  0,
                );
                const accepted = rows.filter((q) => q.status === "accepted").length;
                return (
                  <div key={b.label} className="rounded-3xl border border-paper/10 bg-paper/5 p-6">
                    <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
                      {b.label}
                    </p>
                    <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">{rows.length}</p>
                    <p className="mt-1 text-xs text-paper/50">quotes</p>
                    <dl className="mt-5 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-paper/50">Payout</dt>
                        <dd>{ghs(payout)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-paper/50">Internal basis</dt>
                        <dd>{ghs(internal)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-paper/50">Accepted</dt>
                        <dd>{accepted}</dd>
                      </div>
                    </dl>
                  </div>
                );
              });
            })()}
            <div className="rounded-3xl border border-paper/10 bg-paper/5 p-6 sm:col-span-2 lg:col-span-4">
              <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
                Manager overrides
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {(data?.overrides ?? []).map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap justify-between gap-3 border-b border-paper/8 pb-2"
                  >
                    <span className="text-paper/70">{o.reason}</span>
                    <span>
                      {ghs(o.original_offer)} → {ghs(o.approved_offer)}{" "}
                      <span className="text-primary">(-{ghs(o.lost_margin)})</span>
                    </span>
                  </li>
                ))}
                {(data?.overrides ?? []).length === 0 ? (
                  <li className="text-paper/50">No overrides logged.</li>
                ) : null}
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function QuoteInspector({
  detail,
  onOverride,
  saving,
}: {
  detail: QuoteDetail | undefined;
  onOverride: (p: {
    quoteId: string;
    originalOffer: number;
    approvedOffer: number;
    reason: string;
  }) => void;
  saving: boolean;
}) {
  const [approved, setApproved] = useState("");
  const [reason, setReason] = useState("");
  const quote = detail?.quote;
  if (!quote) return <p className="text-sm text-paper/50">Quote not found.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">Breakdown</p>
        {(detail.devices ?? []).map((d) => {
          const breakdown = breakdownOf(d.breakdown);
          return (
            <div key={d.id} className="mt-4 rounded-2xl border border-paper/10 p-4">
              <p className="font-semibold">{d.device_label}</p>
              <p className="text-xs text-paper/45">
                Grade {breakdown.grade ?? "—"} · battery {d.reported_battery_health_pct ?? "—"}%
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {(breakdown.lines ?? []).map((l, i) => (
                  <li key={i} className="flex justify-between">
                    <span className="text-paper/60">{l.label}</span>
                    <span className={l.amountGhs < 0 ? "text-paper/80" : "text-primary"}>
                      {ghs(l.amountGhs)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between border-t border-paper/10 pt-2 text-sm font-bold">
                <span>Final</span>
                <span>{ghs(d.estimated_value_ghs)}</span>
              </p>
              <p className="mt-3 rounded-xl bg-paper/5 p-3 text-xs text-paper/60">
                Authenticity: <strong className="text-paper">{d.battery_authenticity_flag}</strong>
                {d.authenticity_note ? ` — ${d.authenticity_note}` : ""}
              </p>
            </div>
          );
        })}
      </div>

      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
          Manager override
        </p>
        <p className="mt-3 text-sm text-paper/60">
          Recommended payout {ghs(quote.published_customer_price_ghs)} · rules version{" "}
          <span className="font-mono text-xs">
            {String(quote.business_rules_version).slice(0, 8)}
          </span>
        </p>
        <input
          value={approved}
          onChange={(e) => setApproved(e.target.value)}
          placeholder="Approved offer (GHS)"
          inputMode="decimal"
          className="mt-4 w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary"
        />
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (required)"
          maxLength={400}
          rows={3}
          className="mt-3 w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary"
        />
        <button
          type="button"
          disabled={saving || !approved || reason.trim().length < 5}
          onClick={() =>
            onOverride({
              quoteId: quote.id,
              originalOffer: Number(quote.published_customer_price_ghs),
              approvedOffer: Number(approved),
              reason: reason.trim(),
            })
          }
          className="mt-3 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-40"
        >
          Log override
        </button>
      </div>
    </div>
  );
}

const fieldClass =
  "mt-2 w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-primary";
const panelClass = "h-fit rounded-3xl border border-paper/10 bg-paper/5 p-6";

function MarketForm({
  models,
  onSave,
  saving,
}: {
  models: ModelRow[];
  onSave: (p: MarketInput) => void;
  saving: boolean;
}) {
  const [modelId, setModelId] = useState("");
  const [storage, setStorage] = useState("");
  const [value, setValue] = useState("");
  const [benchmark, setBenchmark] = useState("");
  const [source, setSource] = useState("");
  const model = models.find((m) => m.id === modelId);

  return (
    <div className={panelClass}>
      <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
        New market snapshot
      </p>
      <select value={modelId} onChange={(e) => setModelId(e.target.value)} className={fieldClass}>
        <option value="" className="text-ink">
          Device…
        </option>
        {models.map((m) => (
          <option key={m.id} value={m.id} className="text-ink">
            {m.brand} {m.model_name}
          </option>
        ))}
      </select>
      <select value={storage} onChange={(e) => setStorage(e.target.value)} className={fieldClass}>
        <option value="" className="text-ink">
          Storage…
        </option>
        {((model?.storage_options as number[]) ?? []).map((s) => (
          <option key={s} value={s} className="text-ink">
            {s}GB
          </option>
        ))}
      </select>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ghana market GHS"
        className={fieldClass}
      />
      <input
        value={benchmark}
        onChange={(e) => setBenchmark(e.target.value)}
        placeholder="Benchmark USD (optional)"
        className={fieldClass}
      />
      <input
        value={source}
        onChange={(e) => setSource(e.target.value)}
        placeholder="Source"
        className={fieldClass}
      />
      <button
        type="button"
        disabled={saving || !modelId || !storage || !value}
        onClick={() =>
          onSave({
            deviceModelId: modelId,
            storageGb: Number(storage),
            ghanaMarketValueGhs: Number(value),
            appleBenchmarkUsd: benchmark ? Number(benchmark) : null,
            source: source || null,
            notes: null,
          })
        }
        className="mt-4 w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-40"
      >
        Append snapshot
      </button>
    </div>
  );
}

function RepairForm({
  models,
  onSave,
  saving,
}: {
  models: ModelRow[];
  onSave: (p: RepairInput) => void;
  saving: boolean;
}) {
  const [modelId, setModelId] = useState("");
  const [type, setType] = useState("");
  const [cost, setCost] = useState("");
  const [vendor, setVendor] = useState("");
  return (
    <div className={panelClass}>
      <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">Add repair cost</p>
      <select value={modelId} onChange={(e) => setModelId(e.target.value)} className={fieldClass}>
        <option value="" className="text-ink">
          Device…
        </option>
        {models.map((m) => (
          <option key={m.id} value={m.id} className="text-ink">
            {m.brand} {m.model_name}
          </option>
        ))}
      </select>
      <input
        value={type}
        onChange={(e) => setType(e.target.value)}
        placeholder="Repair type (e.g. screen)"
        className={fieldClass}
      />
      <input
        value={cost}
        onChange={(e) => setCost(e.target.value)}
        placeholder="Cost GHS"
        className={fieldClass}
      />
      <input
        value={vendor}
        onChange={(e) => setVendor(e.target.value)}
        placeholder="Vendor"
        className={fieldClass}
      />
      <button
        type="button"
        disabled={saving || !modelId || type.length < 2 || !cost}
        onClick={() =>
          onSave({
            deviceModelId: modelId,
            repairType: type,
            costGhs: Number(cost),
            vendor: vendor || null,
          })
        }
        className="mt-4 w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-40"
      >
        Save cost
      </button>
    </div>
  );
}

function NewModelForm({ onSave, saving }: { onSave: (p: ModelInput) => void; saving: boolean }) {
  const [f, setF] = useState({
    brand: "",
    family: "",
    modelName: "",
    releaseDate: "",
    msrp: "",
    storage: "",
    colors: "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });
  return (
    <div className={panelClass}>
      <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
        Add device model
      </p>
      <input value={f.brand} onChange={set("brand")} placeholder="Brand" className={fieldClass} />
      <input
        value={f.family}
        onChange={set("family")}
        placeholder="Family"
        className={fieldClass}
      />
      <input
        value={f.modelName}
        onChange={set("modelName")}
        placeholder="Model name"
        className={fieldClass}
      />
      <input
        value={f.releaseDate}
        onChange={set("releaseDate")}
        placeholder="Release date YYYY-MM-DD"
        className={fieldClass}
      />
      <input
        value={f.msrp}
        onChange={set("msrp")}
        placeholder="Original MSRP USD"
        className={fieldClass}
      />
      <input
        value={f.storage}
        onChange={set("storage")}
        placeholder="Storage options e.g. 128,256"
        className={fieldClass}
      />
      <input
        value={f.colors}
        onChange={set("colors")}
        placeholder="Colours e.g. Black,Silver"
        className={fieldClass}
      />
      <button
        type="button"
        disabled={saving || !f.brand || !f.modelName || !/^\d{4}-\d{2}-\d{2}$/.test(f.releaseDate)}
        onClick={() =>
          onSave({
            brand: f.brand,
            family: f.family || f.brand,
            modelName: f.modelName,
            releaseDate: f.releaseDate,
            originalMsrpUsd: Number(f.msrp || 0),
            storageOptions: f.storage
              .split(",")
              .map((s) => Number(s.trim()))
              .filter((n) => n > 0),
            colors: f.colors
              .split(",")
              .map((c) => c.trim())
              .filter(Boolean),
          })
        }
        className="mt-4 w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-40"
      >
        Add model
      </button>
    </div>
  );
}

function RulesPanel({
  rules,
  active,
  isAdmin,
  onSave,
  saving,
}: {
  rules: RulesRow[];
  active: RulesRow | undefined;
  isAdmin: boolean;
  onSave: (p: RulesInput) => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState(() => JSON.stringify(active ?? {}, null, 2));
  const [label, setLabel] = useState("");
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className={panelClass}>
        <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
          Active rules — {active?.version_label ?? "none"}
        </p>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={22}
          spellCheck={false}
          className="mt-4 w-full rounded-2xl border border-paper/15 bg-ink/60 p-4 font-mono text-xs text-paper outline-none focus:border-primary"
        />
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="New version label"
          className={fieldClass}
        />
        {err ? <p className="mt-2 text-sm text-primary">{err}</p> : null}
        <button
          type="button"
          disabled={!isAdmin || saving || label.trim().length < 2}
          onClick={() => {
            try {
              const parsed = JSON.parse(draft);
              setErr(null);
              onSave({
                versionLabel: label.trim(),
                marginByAgeTier: parsed.margin_by_age_tier,
                conditionDeductions: parsed.condition_deductions,
                storageUplift: parsed.storage_uplift,
                batteryDegradationCurve: parsed.battery_degradation_curve,
                warrantyReservePct: Number(parsed.warranty_reserve_pct),
                targetRoiPct: Number(parsed.target_roi_pct),
                inventoryAdjustmentPct: Number(parsed.inventory_adjustment_pct),
                cashOutRate: Number(parsed.cash_out_rate),
                storeCreditRate: Number(parsed.store_credit_rate),
              });
            } catch {
              setErr("That isn't valid JSON.");
            }
          }}
          className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-40"
        >
          {isAdmin ? "Publish new version" : "Admins only"}
        </button>
      </div>

      <div className={panelClass}>
        <p className="text-xs font-bold tracking-[0.16em] text-paper/45 uppercase">
          Version history
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {rules.map((r) => (
            <li key={r.id} className="flex justify-between border-b border-paper/8 pb-2">
              <span>{r.version_label}</span>
              <span className={r.is_active ? "text-primary" : "text-paper/40"}>
                {r.is_active ? "active" : new Date(r.created_at).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
