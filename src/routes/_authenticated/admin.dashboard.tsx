import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { formatCedi } from "@/lib/catalog-types";
import type { AdminOrder, AdminSeries, StoreOverview } from "@/lib/catalog-admin.server";
import {
  deactivateVariant,
  getAdminCatalog,
  getAdminOrders,
  getStoreOverview,
  updateOrderStatus,
  upsertDevice,
  upsertSeries,
  upsertVariant,
} from "@/lib/catalog.functions";

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Store admin | M.tech Electronics" },
      {
        name: "description",
        content: "Manage the M.tech device catalog, stock, pricing and orders.",
      },
      { property: "og:title", content: "Store admin | M.tech Electronics" },
      { property: "og:description", content: "Internal catalog and order console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StoreAdmin,
});

const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;

const input =
  "w-full rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm text-ink outline-none focus:border-ink";
const tabClass = (active: boolean) =>
  `rounded-full px-5 py-2.5 text-xs font-bold tracking-[0.14em] uppercase transition-colors ${
    active ? "bg-ink text-paper" : "border border-ink/15 text-ink hover:border-ink"
  }`;

function StoreAdmin() {
  const [tab, setTab] = useState<"overview" | "orders" | "catalog">("overview");
  const [overview, setOverview] = useState<StoreOverview | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [catalog, setCatalog] = useState<AdminSeries[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useServerFn(getStoreOverview);
  const loadOrders = useServerFn(getAdminOrders);
  const loadCatalog = useServerFn(getAdminCatalog);
  const setStatus = useServerFn(updateOrderStatus);
  const saveVariant = useServerFn(upsertVariant);
  const saveDevice = useServerFn(upsertDevice);
  const saveSeries = useServerFn(upsertSeries);
  const removeVariant = useServerFn(deactivateVariant);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [o, ord, cat] = await Promise.all([
        loadOverview(),
        loadOrders({ data: { status: null } }),
        loadCatalog(),
      ]);
      setOverview(o);
      setOrders(ord);
      setCatalog(cat);
    } catch {
      toast.error("Couldn't load the store data. Are you signed in as staff?");
    } finally {
      setLoading(false);
    }
  }, [loadOverview, loadOrders, loadCatalog]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      toast.success(message);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That didn't save.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted-foreground">Store admin</p>
          <h1 className="display-lg mt-3 text-[clamp(2rem,5vw,3.25rem)] text-ink">
            Catalog &amp; orders
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/products"
            className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-paper uppercase"
          >
            Products
          </Link>
          <Link
            to="/admin/recommerce"
            className="rounded-full border border-ink/15 px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:border-ink"
          >
            Trade-in console
          </Link>
        </div>
      </div>

      <div className="sticky top-24 z-30 -mx-4 mt-8 flex flex-wrap gap-2 bg-paper/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        {(["overview", "orders", "catalog"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={tabClass(tab === t)}>
            {t}
          </button>
        ))}
      </div>

      {loading ? <p className="mt-10 text-muted-foreground">Loading…</p> : null}

      {!loading && tab === "overview" && overview ? (
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          <div className="rounded-[28px] bg-ink p-6 text-paper">
            <p className="eyebrow text-primary">Paid revenue</p>
            <p className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-primary">
              {formatCedi(overview.revenueGhs)}
            </p>
            <p className="mt-2 text-sm text-paper/60">
              {overview.paidCount} paid of {overview.orderCount} orders
            </p>
          </div>
          <div className="rounded-[28px] border border-ink/10 bg-card p-6 lg:col-span-2">
            <p className="eyebrow text-ink">Low stock</p>
            {overview.lowStock.length ? (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {overview.lowStock.map((l) => (
                  <li key={l.label} className="flex justify-between text-sm">
                    <span className="text-ink">{l.label}</span>
                    <span className="font-bold text-magenta">{l.stock} left</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Everything is comfortably stocked.
              </p>
            )}
          </div>
          <div className="rounded-[28px] border border-ink/10 bg-card p-6 lg:col-span-3">
            <p className="eyebrow text-ink">Recent orders</p>
            <ul className="mt-4 flex flex-col gap-3">
              {overview.recentOrders.map((o) => (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <span className="font-semibold text-ink">{o.orderNumber}</span>
                  <span className="text-muted-foreground">{o.customerName}</span>
                  <span className="text-muted-foreground">{o.paymentStatus}</span>
                  <span className="font-bold text-ink">{formatCedi(o.totalGhs)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {!loading && tab === "orders" ? (
        <div className="mt-10 flex flex-col gap-4">
          {orders.map((o) => (
            <div key={o.id} className="rounded-[28px] border border-ink/10 bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-extrabold tracking-[-0.02em] text-ink">{o.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {o.customerName} · {o.phone} · {o.email}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {o.address}
                    {o.city ? `, ${o.city}` : ""}
                    {o.notes ? ` — ${o.notes}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-ink">{formatCedi(o.totalGhs)}</p>
                  <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                    payment: {o.paymentStatus}
                  </p>
                </div>
              </div>
              <ul className="mt-4 border-t border-ink/10 pt-4 text-sm">
                {o.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span className="text-ink">
                      {i.name}
                      {i.options ? ` · ${i.options}` : ""}
                    </span>
                    <span className="text-muted-foreground">
                      {i.quantity} × {formatCedi(i.price)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      run(() => setStatus({ data: { id: o.id, status: s } }), "Order updated.")
                    }
                    className={tabClass(o.status === s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {orders.length === 0 ? <p className="text-muted-foreground">No orders yet.</p> : null}
        </div>
      ) : null}

      {!loading && tab === "catalog" ? (
        <div className="mt-10 flex flex-col gap-6">
          <SeriesEditor
            onSave={(payload) => run(() => saveSeries({ data: payload }), "Series saved.")}
          />
          {catalog.map((s) => (
            <details key={s.id} className="rounded-[28px] border border-ink/10 bg-card p-6">
              <summary className="cursor-pointer text-lg font-extrabold tracking-[-0.03em] text-ink">
                {s.name}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  · {s.devices.length} models {s.isActive ? "" : "· hidden"}
                </span>
              </summary>

              <div className="mt-5 flex flex-col gap-5">
                <DeviceEditor
                  seriesId={s.id}
                  onSave={(payload) => run(() => saveDevice({ data: payload }), "Device saved.")}
                />
                {s.devices.map((d) => (
                  <div key={d.id} className="rounded-2xl border border-ink/10 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-bold text-ink">{d.name}</p>
                      <span className="text-xs text-muted-foreground">/{d.slug}</span>
                    </div>
                    <ul className="mt-3 flex flex-col gap-2">
                      {d.variants.map((v) => (
                        <li key={v.id} className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="min-w-[10rem] text-ink">
                            {v.condition === "new" ? "Brand new" : "UK used"}
                            {v.storageLabel ? ` · ${v.storageLabel}` : ""}
                            {v.simType ? ` · ${v.simType === "esim" ? "eSIM" : "Physical"}` : ""}
                          </span>
                          <label className="sr-only" htmlFor={`p-${v.id}`}>
                            Price
                          </label>
                          <input
                            id={`p-${v.id}`}
                            type="number"
                            defaultValue={v.priceGhs}
                            className="w-28 rounded-xl border border-ink/15 px-3 py-1.5 text-sm"
                            onBlur={(e) =>
                              Number(e.target.value) !== v.priceGhs &&
                              run(
                                () =>
                                  saveVariant({
                                    data: {
                                      id: v.id,
                                      deviceId: d.id,
                                      condition: v.condition as "new" | "used",
                                      storageLabel: v.storageLabel,
                                      storageGb: v.storageGb,
                                      simType: (v.simType as "physical" | "esim" | null) ?? null,
                                      modelVariant: v.modelVariant,
                                      priceGhs: Number(e.target.value),
                                      stockQuantity: v.stockQuantity,
                                      isActive: v.isActive,
                                    },
                                  }),
                                "Price updated.",
                              )
                            }
                          />
                          <label className="sr-only" htmlFor={`s-${v.id}`}>
                            Stock
                          </label>
                          <input
                            id={`s-${v.id}`}
                            type="number"
                            defaultValue={v.stockQuantity}
                            className="w-20 rounded-xl border border-ink/15 px-3 py-1.5 text-sm"
                            onBlur={(e) =>
                              Number(e.target.value) !== v.stockQuantity &&
                              run(
                                () =>
                                  saveVariant({
                                    data: {
                                      id: v.id,
                                      deviceId: d.id,
                                      condition: v.condition as "new" | "used",
                                      storageLabel: v.storageLabel,
                                      storageGb: v.storageGb,
                                      simType: (v.simType as "physical" | "esim" | null) ?? null,
                                      modelVariant: v.modelVariant,
                                      priceGhs: v.priceGhs,
                                      stockQuantity: Number(e.target.value),
                                      isActive: v.isActive,
                                    },
                                  }),
                                "Stock updated.",
                              )
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              run(() => removeVariant({ data: { id: v.id } }), "Variant hidden.")
                            }
                            className="text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                          >
                            Hide
                          </button>
                        </li>
                      ))}
                    </ul>
                    <VariantEditor
                      deviceId={d.id}
                      onSave={(payload) =>
                        run(() => saveVariant({ data: payload }), "Variant added.")
                      }
                    />
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SeriesEditor({
  onSave,
}: {
  onSave: (payload: {
    id: null;
    name: string;
    slug: string;
    tagline: string | null;
    heroImageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
  }) => void;
}) {
  const [form, setForm] = useState({ name: "", slug: "", tagline: "", hero: "", sort: 50 });
  return (
    <div className="rounded-[28px] border border-dashed border-ink/20 p-5">
      <p className="eyebrow text-ink">Add a series</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-5">
        <input
          className={input}
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          className={input}
          placeholder="slug"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
        />
        <input
          className={input}
          placeholder="Tagline"
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
        />
        <input
          className={input}
          placeholder="Hero image URL"
          value={form.hero}
          onChange={(e) => setForm({ ...form, hero: e.target.value })}
        />
        <button
          type="button"
          disabled={!form.name || !form.slug}
          onClick={() =>
            onSave({
              id: null,
              name: form.name.trim(),
              slug: form.slug.trim(),
              tagline: form.tagline.trim() || null,
              heroImageUrl: form.hero.trim() || null,
              sortOrder: form.sort,
              isActive: true,
            })
          }
          className="rounded-xl bg-ink px-4 py-2 text-xs font-bold tracking-[0.14em] text-paper uppercase disabled:opacity-40"
        >
          Add
        </button>
      </div>
    </div>
  );
}

function DeviceEditor({
  seriesId,
  onSave,
}: {
  seriesId: string;
  onSave: (payload: {
    id: null;
    seriesId: string;
    name: string;
    slug: string;
    description: string | null;
    sortOrder: number;
    isActive: boolean;
    specSheet: { label: string; value: string }[];
    imageUrl: string | null;
  }) => void;
}) {
  const [form, setForm] = useState({ name: "", slug: "", description: "", image: "" });
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 p-4">
      <p className="eyebrow text-ink">Add a model</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-5">
        <input
          className={input}
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          className={input}
          placeholder="slug"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
        />
        <input
          className={input}
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          className={input}
          placeholder="Image URL"
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
        />
        <button
          type="button"
          disabled={!form.name || !form.slug}
          onClick={() =>
            onSave({
              id: null,
              seriesId,
              name: form.name.trim(),
              slug: form.slug.trim(),
              description: form.description.trim() || null,
              sortOrder: 50,
              isActive: true,
              specSheet: [],
              imageUrl: form.image.trim() || null,
            })
          }
          className="rounded-xl bg-ink px-4 py-2 text-xs font-bold tracking-[0.14em] text-paper uppercase disabled:opacity-40"
        >
          Add
        </button>
      </div>
    </div>
  );
}

function VariantEditor({
  deviceId,
  onSave,
}: {
  deviceId: string;
  onSave: (payload: {
    id: null;
    deviceId: string;
    condition: "new" | "used";
    storageLabel: string | null;
    storageGb: number | null;
    simType: "physical" | "esim" | null;
    modelVariant: string | null;
    priceGhs: number;
    stockQuantity: number;
    isActive: boolean;
  }) => void;
}) {
  const [form, setForm] = useState({
    condition: "new" as "new" | "used",
    storage: "",
    sim: "" as "" | "physical" | "esim",
    price: "",
    stock: "1",
  });
  return (
    <div className="mt-4 grid gap-2 border-t border-ink/10 pt-4 sm:grid-cols-6">
      <select
        className={input}
        aria-label="Condition"
        value={form.condition}
        onChange={(e) => setForm({ ...form, condition: e.target.value as "new" | "used" })}
      >
        <option value="new">Brand new</option>
        <option value="used">UK used</option>
      </select>
      <input
        className={input}
        placeholder="256GB"
        value={form.storage}
        onChange={(e) => setForm({ ...form, storage: e.target.value })}
      />
      <select
        className={input}
        aria-label="SIM"
        value={form.sim}
        onChange={(e) => setForm({ ...form, sim: e.target.value as "" | "physical" | "esim" })}
      >
        <option value="">No SIM option</option>
        <option value="physical">Physical SIM</option>
        <option value="esim">eSIM</option>
      </select>
      <input
        className={input}
        placeholder="Price GH₵"
        value={form.price}
        onChange={(e) => setForm({ ...form, price: e.target.value })}
      />
      <input
        className={input}
        placeholder="Stock"
        value={form.stock}
        onChange={(e) => setForm({ ...form, stock: e.target.value })}
      />
      <button
        type="button"
        disabled={!form.price}
        onClick={() =>
          onSave({
            id: null,
            deviceId,
            condition: form.condition,
            storageLabel: form.storage.trim() || null,
            storageGb: Number(form.storage.replace(/[^0-9]/g, "")) || null,
            simType: form.sim || null,
            modelVariant: null,
            priceGhs: Number(form.price),
            stockQuantity: Number(form.stock) || 0,
            isActive: true,
          })
        }
        className="rounded-xl bg-primary px-4 py-2 text-xs font-bold tracking-[0.14em] text-ink uppercase disabled:opacity-40"
      >
        Add variant
      </button>
    </div>
  );
}
