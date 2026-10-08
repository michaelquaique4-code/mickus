import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreVertical,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveProductFn,
  duplicateProductFn,
  getAdminProduct,
  patchVariant,
  removeDeliveryZone,
  removeDiscountCode,
  removeProductOption,
  saveAfterPurchase,
  saveProductInfo,
  setProductStatusFn,
  upsertDeliveryZone,
  upsertDiscountCode,
  upsertProductOption,
  uploadProductImage,
  removeProductImage,
} from "@/lib/products.functions";
import { updateOrderStatus } from "@/lib/catalog.functions";
import {
  formatGhs,
  variantLabel,
  type ProductDetail,
  type ProductOrder,
} from "@/lib/products-types";

export const Route = createFileRoute("/_authenticated/admin/products/$productId")({
  head: () => ({
    meta: [
      { title: "Product detail | M.tech admin" },
      {
        name: "description",
        content: "Orders, inventory, discounts and delivery for a single product.",
      },
      { property: "og:title", content: "Product detail | M.tech admin" },
      { property: "og:description", content: "Internal product management console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductDetailPage,
});

const TABS = [
  "Orders",
  "Inventory",
  "Customize Product",
  "Discount Codes",
  "Delivery",
  "After Purchase",
] as const;
type Tab = (typeof TABS)[number];

const field =
  "w-full rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm text-ink outline-none focus:border-ink";
const btn =
  "rounded-full bg-ink px-4 py-2 text-xs font-bold tracking-[0.12em] text-paper uppercase transition-opacity hover:opacity-90 disabled:opacity-40";
const ghost =
  "rounded-full border border-ink/15 px-4 py-2 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:border-ink";

function confirmed(message: string) {
  return typeof window === "undefined" ? true : window.confirm(message);
}

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const load = useServerFn(getAdminProduct);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("Orders");

  const refresh = useCallback(async () => {
    try {
      setProduct(await load({ data: { id: productId } }));
    } catch {
      toast.error("Couldn't load this product.");
    } finally {
      setLoading(false);
    }
  }, [load, productId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = useCallback(
    async (action: () => Promise<unknown>, message: string) => {
      try {
        await action();
        toast.success(message);
        await refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "That didn't save.");
      }
    },
    [refresh],
  );

  const setStatus = useServerFn(setProductStatusFn);
  const duplicate = useServerFn(duplicateProductFn);
  const archive = useServerFn(archiveProductFn);

  if (loading) {
    return (
      <p className="mx-auto max-w-[1400px] px-6 pt-40 text-muted-foreground">Loading product…</p>
    );
  }
  if (!product) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-40">
        <p className="text-lg font-extrabold text-ink">Product not found.</p>
        <Link
          to="/admin/products"
          className="mt-4 inline-block text-sm underline underline-offset-4"
        >
          Back to products
        </Link>
      </div>
    );
  }

  const publicUrl =
    typeof window === "undefined"
      ? ""
      : `${window.location.origin}/shop/${product.seriesSlug}/${product.slug}`;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <nav className="flex items-center gap-2 text-xs tracking-[0.12em] text-muted-foreground uppercase">
        <Link to="/admin/products" className="hover:text-ink">
          Products
        </Link>
        <span>/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="display-lg text-[clamp(1.8rem,4vw,3rem)] text-ink">{product.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {product.seriesName} · {product.variants.length} variants
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={publicUrl} target="_blank" rel="noreferrer" className={ghost}>
            Preview
          </a>
          <button
            type="button"
            className={ghost}
            onClick={() => {
              void navigator.clipboard.writeText(publicUrl);
              toast.success("Link copied.");
            }}
          >
            <span className="flex items-center gap-2">
              <Copy className="size-3.5" /> Copy link
            </span>
          </button>
          <StatusToggle
            status={product.status}
            onChange={(s) =>
              run(() => setStatus({ data: { id: product.id, status: s } }), "Status updated.")
            }
          />
          <OverflowMenu
            onDuplicate={() =>
              run(async () => {
                const res = (await duplicate({ data: { id: product.id } })) as { id: string };
                void navigate({ to: "/admin/products/$productId", params: { productId: res.id } });
              }, "Product duplicated.")
            }
            onArchive={() => {
              if (!confirmed("Archive this product? It will be hidden from the shop.")) return;
              void run(() => archive({ data: { id: product.id } }), "Product archived.");
            }}
          />
        </div>
      </div>

      <div className="sticky top-24 z-30 -mx-4 mt-8 flex gap-1 overflow-x-auto border-b border-ink/10 bg-paper/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`relative whitespace-nowrap px-4 py-3 text-sm font-semibold transition-colors ${
              tab === t ? "text-ink" : "text-muted-foreground hover:text-ink"
            }`}
          >
            {t}
            {t === "Discount Codes" ? (
              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-ink">
                NEW
              </span>
            ) : null}
            {tab === t ? (
              <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-primary" />
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "Orders" ? <OrdersTab product={product} run={run} /> : null}
        {tab === "Inventory" ? <InventoryTab product={product} run={run} /> : null}
        {tab === "Customize Product" ? (
          <CustomizeTab product={product} run={run} publicUrl={publicUrl} />
        ) : null}
        {tab === "Discount Codes" ? <DiscountsTab product={product} run={run} /> : null}
        {tab === "Delivery" ? <DeliveryTab product={product} run={run} /> : null}
        {tab === "After Purchase" ? <AfterPurchaseTab product={product} run={run} /> : null}
      </div>
    </div>
  );
}

type Run = (action: () => Promise<unknown>, message: string) => Promise<void>;

function StatusToggle({
  status,
  onChange,
}: {
  status: "live" | "draft";
  onChange: (s: "live" | "draft") => void;
}) {
  return (
    <div className="flex rounded-full border border-ink/15 p-1">
      {(["live", "draft"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`rounded-full px-3 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase ${
            status === s
              ? s === "live"
                ? "bg-emerald-500 text-white"
                : "bg-ink text-paper"
              : "text-ink/60"
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function OverflowMenu({
  onDuplicate,
  onArchive,
}: {
  onDuplicate: () => void;
  onArchive: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="More actions"
        onClick={() => setOpen((v) => !v)}
        className="grid size-9 place-items-center rounded-full border border-ink/15 text-ink hover:border-ink"
      >
        <MoreVertical className="size-4" />
      </button>
      {open ? (
        <div className="absolute right-0 top-11 z-40 w-44 overflow-hidden rounded-2xl border border-ink/10 bg-card shadow-xl">
          <button
            type="button"
            className="block w-full px-4 py-3 text-left text-sm text-ink hover:bg-ink/5"
            onClick={() => {
              setOpen(false);
              onDuplicate();
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="block w-full px-4 py-3 text-left text-sm text-red-600 hover:bg-red-500/10"
            onClick={() => {
              setOpen(false);
              onArchive();
            }}
          >
            Archive
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ---------------- Orders ---------------- */

function OrdersTab({ product, run }: { product: ProductDetail; run: Run }) {
  const [selected, setSelected] = useState<ProductOrder | null>(null);
  const [panelTab, setPanelTab] = useState<"overview" | "shipping">("overview");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const setOrderStatus = useServerFn(updateOrderStatus);

  const orders = product.orders.filter((o) => {
    if (status !== "all" && o.status !== status) return false;
    if (
      q &&
      !`${o.customerName} ${o.orderNumber} ${o.email}`.toLowerCase().includes(q.toLowerCase())
    )
      return false;
    return true;
  });

  function exportCsv() {
    const rows = [
      ["Order", "Customer", "Email", "Phone", "Status", "Payment", "Total", "Date"],
      ...orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.email,
        o.phone,
        o.status,
        o.paymentStatus,
        String(o.totalGhs),
        new Date(o.createdAt).toISOString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${product.slug}-orders.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by customer"
              className="w-full rounded-full border border-ink/15 bg-card py-2 pl-9 pr-4 text-sm outline-none focus:border-ink"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-40 rounded-full border border-ink/15 bg-card px-4 py-2 text-sm"
          >
            <option value="all">All statuses</option>
            {["pending", "processing", "shipped", "delivered", "cancelled"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="button" onClick={exportCsv} className={ghost}>
            <span className="flex items-center gap-2">
              <Download className="size-3.5" /> Export
            </span>
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-[28px] border border-ink/10 bg-card">
          {orders.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted-foreground">
              No orders for this product yet.
            </p>
          ) : (
            orders.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setSelected(o);
                  setPanelTab("overview");
                }}
                className={`flex w-full items-center justify-between gap-4 border-b border-ink/5 px-5 py-4 text-left last:border-0 hover:bg-ink/[0.03] ${
                  selected?.id === o.id ? "bg-ink/[0.04]" : ""
                }`}
              >
                <div>
                  <p className="font-semibold text-ink">{o.customerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.orderNumber} · {new Date(o.createdAt).toLocaleDateString("en-GB")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-ink">{formatGhs(o.totalGhs)}</p>
                  <span className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                    <span
                      className={`size-2 rounded-full ${
                        o.status === "delivered"
                          ? "bg-emerald-500"
                          : o.status === "cancelled"
                            ? "bg-red-500"
                            : "bg-amber-500"
                      }`}
                    />
                    {o.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[28px] bg-ink p-6 text-paper">
            <p className="eyebrow text-primary">Units sold</p>
            <p className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-primary">
              {product.unitsSold}
            </p>
          </div>
          <div className="rounded-[28px] border border-ink/10 bg-card p-6">
            <p className="eyebrow text-ink">Revenue</p>
            <p className="mt-3 text-2xl font-extrabold tracking-[-0.04em] text-ink">
              {formatGhs(product.revenueGhs)}
            </p>
          </div>
        </div>

        {selected ? (
          <div className="rounded-[28px] border border-ink/10 bg-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {(["overview", "shipping"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPanelTab(t)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold tracking-[0.12em] uppercase ${
                      panelTab === t ? "bg-ink text-paper" : "text-ink/60"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Close" onClick={() => setSelected(null)}>
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>

            {panelTab === "overview" ? (
              <>
                <ul className="mt-5 flex flex-col gap-2 text-sm">
                  {selected.items.map((i, idx) => (
                    <li key={idx} className="flex justify-between gap-3">
                      <span className="text-ink">
                        {i.name}
                        {i.options ? ` · ${i.options}` : ""} × {i.quantity}
                      </span>
                      <span className="text-muted-foreground">
                        {formatGhs(i.price * i.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex justify-between border-t border-ink/10 pt-4 text-sm font-bold text-ink">
                  <span>Total</span>
                  <span>{formatGhs(selected.totalGhs)}</span>
                </div>
                <div className="mt-5 flex flex-col gap-2 text-sm">
                  {[
                    ["Name", selected.customerName],
                    ["Email", selected.email],
                    ["Phone", selected.phone],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">{label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(value);
                          toast.success(`${label} copied.`);
                        }}
                        className="flex items-center gap-2 text-ink hover:underline"
                      >
                        {value} <Copy className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <ol className="mt-6 flex flex-col gap-3 border-t border-ink/10 pt-5">
                  {["Received", "Processing", "Delivered"].map((step, idx) => {
                    const order = ["pending", "processing", "delivered"];
                    const reached =
                      order.indexOf(selected.status) >= idx || selected.status === "shipped"
                        ? true
                        : idx === 0;
                    return (
                      <li key={step} className="flex items-center gap-3 text-sm">
                        <span
                          className={`size-2.5 rounded-full ${reached ? "bg-emerald-500" : "bg-ink/15"}`}
                        />
                        <span className={reached ? "text-ink" : "text-muted-foreground"}>
                          {step}
                        </span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {idx === 0 ? new Date(selected.createdAt).toLocaleString("en-GB") : ""}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                {selected.status !== "cancelled" ? (
                  <button
                    type="button"
                    className="mt-6 w-full rounded-full border border-red-500/40 px-4 py-2 text-xs font-bold tracking-[0.12em] text-red-600 uppercase hover:bg-red-500/10"
                    onClick={() => {
                      if (!confirmed(`Cancel order ${selected.orderNumber}?`)) return;
                      void run(
                        () => setOrderStatus({ data: { id: selected.id, status: "cancelled" } }),
                        "Order cancelled.",
                      ).then(() => setSelected(null));
                    }}
                  >
                    Cancel order
                  </button>
                ) : null}
              </>
            ) : (
              <div className="mt-5 flex flex-col gap-2 text-sm">
                <p className="text-muted-foreground">Delivery address</p>
                <p className="text-ink">
                  {selected.address}
                  {selected.city ? `, ${selected.city}` : ""}
                </p>
                {selected.notes ? (
                  <>
                    <p className="mt-3 text-muted-foreground">Delivery note</p>
                    <p className="text-ink">{selected.notes}</p>
                  </>
                ) : null}
                <p className="mt-3 text-muted-foreground">Payment</p>
                <p className="text-ink">{selected.paymentStatus}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[28px] border border-dashed border-ink/20 p-8 text-center text-sm text-muted-foreground">
            Select an order to see its details.
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Inventory ---------------- */

function InventoryTab({ product, run }: { product: ProductDetail; run: Run }) {
  const patch = useServerFn(patchVariant);
  const saveOption = useServerFn(upsertProductOption);
  const deleteOption = useServerFn(removeProductOption);
  const [optionModal, setOptionModal] = useState<{
    id: string | null;
    name: string;
    values: string[];
  } | null>(null);
  const [filter, setFilter] = useState("");
  const [checked, setChecked] = useState<string[]>([]);

  const variants = useMemo(
    () =>
      product.variants.filter((v) => variantLabel(v).toLowerCase().includes(filter.toLowerCase())),
    [product.variants, filter],
  );

  const save = (id: string, payload: Record<string, unknown>) =>
    run(() => patch({ data: { id, ...payload } as never }), "Variant updated.");

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[28px] border border-ink/10 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">Options</h2>
          <button
            type="button"
            className={ghost}
            onClick={() => setOptionModal({ id: null, name: "", values: [""] })}
          >
            <span className="flex items-center gap-2">
              <Plus className="size-3.5" /> Add option
            </span>
          </button>
        </div>
        <ul className="mt-4 flex flex-col divide-y divide-ink/5">
          {product.options.length === 0 ? (
            <li className="py-4 text-sm text-muted-foreground">
              No option dimensions yet — add Colour, Storage or Condition.
            </li>
          ) : null}
          {product.options.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="font-semibold text-ink">{o.name}</p>
                <p className="text-xs text-muted-foreground">{o.values.join(", ")}</p>
              </div>
              <div className="flex gap-3 text-xs">
                <button
                  type="button"
                  className="text-ink underline underline-offset-4"
                  onClick={() =>
                    setOptionModal({
                      id: o.id,
                      name: o.name,
                      values: o.values.length ? o.values : [""],
                    })
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="text-red-600 underline underline-offset-4"
                  onClick={() => {
                    if (!confirmed(`Delete the "${o.name}" option?`)) return;
                    void run(() => deleteOption({ data: { id: o.id } }), "Option deleted.");
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[28px] border border-ink/10 bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">
            {product.variants.length} Variants
          </h2>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter for a variant"
            className="w-56 rounded-full border border-ink/15 bg-card px-4 py-2 text-sm outline-none focus:border-ink"
          />
        </div>

        {checked.length ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-ink/5 px-4 py-3 text-sm">
            <span className="text-ink">{checked.length} selected</span>
            <button
              type="button"
              className={ghost}
              onClick={() =>
                run(async () => {
                  for (const id of checked) await patch({ data: { id, isActive: true } });
                }, "Variants enabled.").then(() => setChecked([]))
              }
            >
              Enable
            </button>
            <button
              type="button"
              className={ghost}
              onClick={() =>
                run(async () => {
                  for (const id of checked) await patch({ data: { id, isActive: false } });
                }, "Variants disabled.").then(() => setChecked([]))
              }
            >
              Disable
            </button>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[68rem] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs tracking-[0.12em] text-muted-foreground uppercase">
              <tr>
                <th className="p-3" />
                <th className="p-3">Variant</th>
                <th className="p-3">Price</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Low stock</th>
                <th className="p-3">Min / Max</th>
                <th className="p-3">Images</th>
                <th className="p-3">Sold</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.id} className="border-b border-ink/5 last:border-0">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${variantLabel(v)}`}
                      checked={checked.includes(v.id)}
                      onChange={(e) =>
                        setChecked((c) =>
                          e.target.checked ? [...c, v.id] : c.filter((x) => x !== v.id),
                        )
                      }
                    />
                  </td>
                  <td className="p-3 font-semibold text-ink">{variantLabel(v)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">GH₵</span>
                      <input
                        type="number"
                        aria-label="Price"
                        defaultValue={v.priceGhs}
                        className="w-24 rounded-lg border border-ink/15 px-2 py-1"
                        onBlur={(e) =>
                          Number(e.target.value) !== v.priceGhs &&
                          save(v.id, { priceGhs: Number(e.target.value) })
                        }
                      />
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Quantity mode"
                        value={v.unlimitedStock ? "unlimited" : "limited"}
                        onChange={(e) =>
                          save(v.id, { unlimitedStock: e.target.value === "unlimited" })
                        }
                        className="rounded-lg border border-ink/15 px-2 py-1"
                      >
                        <option value="unlimited">Unlimited</option>
                        <option value="limited">Limited</option>
                      </select>
                      {!v.unlimitedStock ? (
                        <input
                          type="number"
                          aria-label="Stock"
                          defaultValue={v.stockQuantity}
                          className="w-20 rounded-lg border border-ink/15 px-2 py-1"
                          onBlur={(e) =>
                            Number(e.target.value) !== v.stockQuantity &&
                            save(v.id, { stockQuantity: Number(e.target.value) })
                          }
                        />
                      ) : null}
                    </div>
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      aria-label="Low stock threshold"
                      defaultValue={v.lowStockThreshold ?? ""}
                      placeholder="Not set"
                      className="w-20 rounded-lg border border-ink/15 px-2 py-1"
                      onBlur={(e) =>
                        save(v.id, {
                          lowStockThreshold: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        aria-label="Minimum order"
                        defaultValue={v.minOrder ?? ""}
                        placeholder="Min"
                        className="w-16 rounded-lg border border-ink/15 px-2 py-1"
                        onBlur={(e) =>
                          save(v.id, {
                            minOrder: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                      <input
                        type="number"
                        aria-label="Maximum order"
                        defaultValue={v.maxOrder ?? ""}
                        placeholder="Max"
                        className="w-16 rounded-lg border border-ink/15 px-2 py-1"
                        onBlur={(e) =>
                          save(v.id, {
                            maxOrder: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-ink/5 px-3 py-1 text-xs text-ink">
                      {v.imageCount} image{v.imageCount === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td className="p-3 text-ink">
                    {v.unitsSold} · {formatGhs(v.revenueGhs)}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      aria-label={v.isActive ? "Disable variant" : "Enable variant"}
                      onClick={() => save(v.id, { isActive: !v.isActive })}
                      className={`h-6 w-11 rounded-full transition-colors ${v.isActive ? "bg-emerald-500" : "bg-ink/20"}`}
                    >
                      <span
                        className={`block size-5 rounded-full bg-white transition-transform ${
                          v.isActive ? "translate-x-5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {optionModal ? (
        <Modal
          title={optionModal.id ? "Edit option" : "Add option"}
          onClose={() => setOptionModal(null)}
        >
          <label className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Option name
          </label>
          <input
            className={`${field} mt-2`}
            value={optionModal.name}
            onChange={(e) => setOptionModal({ ...optionModal, name: e.target.value })}
            placeholder="Colour"
          />
          <p className="mt-4 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Option values
          </p>
          <div className="mt-2 flex flex-col gap-2">
            {optionModal.values.map((val, i) => (
              <input
                key={i}
                className={field}
                value={val}
                aria-label={`Value ${i + 1}`}
                onChange={(e) => {
                  const values = [...optionModal.values];
                  values[i] = e.target.value;
                  setOptionModal({ ...optionModal, values });
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="mt-3 text-xs font-semibold text-ink underline underline-offset-4"
            onClick={() => setOptionModal({ ...optionModal, values: [...optionModal.values, ""] })}
          >
            + Add value
          </button>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className={ghost} onClick={() => setOptionModal(null)}>
              Cancel
            </button>
            <button
              type="button"
              className={btn}
              disabled={!optionModal.name.trim()}
              onClick={() =>
                run(
                  () =>
                    saveOption({
                      data: {
                        id: optionModal.id,
                        deviceId: product.id,
                        name: optionModal.name.trim(),
                        values: optionModal.values.map((v) => v.trim()).filter(Boolean),
                        sortOrder: product.options.length,
                      },
                    }),
                  "Option saved.",
                ).then(() => setOptionModal(null))
              }
            >
              Save
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ---------------- Customize ---------------- */

function CustomizeTab({
  product,
  run,
  publicUrl,
}: {
  product: ProductDetail;
  run: Run;
  publicUrl: string;
}) {
  const saveInfo = useServerFn(saveProductInfo);
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    backgroundColor: product.backgroundColor ?? "#f5f5f5",
  });
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function wrap(prefix: string, suffix = prefix) {
    const el = areaRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const next = `${value.slice(0, s)}${prefix}${value.slice(s, e)}${suffix}${value.slice(e)}`;
    setForm((f) => ({ ...f, description: next }));
  }

  const images = product.images.length ? product.images : [{ url: "", alt: null }];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-[28px] border border-ink/10 bg-card p-6">
        <div
          className="relative aspect-square overflow-hidden rounded-2xl"
          style={{ background: form.backgroundColor }}
        >
          {images[index]?.url ? (
            <img src={images[index].url} alt={product.name} className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-sm text-muted-foreground">
              No image
            </div>
          )}
          {images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
                className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-paper/80 text-ink"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setIndex((i) => (i + 1) % images.length)}
                className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-paper/80 text-ink"
              >
                <ChevronRight className="size-4" />
              </button>
            </>
          ) : null}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Image ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`size-2 rounded-full ${i === index ? "bg-ink" : "bg-ink/20"}`}
              />
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Background
            <input
              type="color"
              aria-label="Background colour"
              value={form.backgroundColor}
              onChange={(e) => setForm({ ...form, backgroundColor: e.target.value })}
              className="size-7 rounded-full border border-ink/15"
            />
          </label>
        </div>
        <PhotoManager product={product} run={run} />
      </div>

      <div className="rounded-[28px] border border-ink/10 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">Product info</h2>
          {editing ? null : (
            <button type="button" className={ghost} onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>

        <label className="mt-5 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Name
        </label>
        <input
          className={`${field} mt-2`}
          value={form.name}
          disabled={!editing}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Description
        </label>
        {editing ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {[
              ["B", () => wrap("**")],
              ["I", () => wrap("_")],
              ["H2", () => wrap("## ", "")],
              ["•", () => wrap("- ", "")],
              ["❝", () => wrap("> ", "")],
              ["🔗", () => wrap("[", "](https://)")],
            ].map(([label, fn]) => (
              <button
                key={label as string}
                type="button"
                onClick={fn as () => void}
                className="rounded-lg border border-ink/15 px-2.5 py-1 text-xs font-bold text-ink hover:border-ink"
              >
                {label as string}
              </button>
            ))}
          </div>
        ) : null}
        <textarea
          ref={areaRef}
          rows={7}
          className={`${field} mt-2`}
          value={form.description}
          disabled={!editing}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Shareable link
        </label>
        <div className="mt-2 flex gap-2">
          <input
            className={field}
            value={form.slug}
            disabled={!editing}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />
          <button
            type="button"
            className={ghost}
            onClick={() => {
              void navigator.clipboard.writeText(publicUrl);
              toast.success("Link copied.");
            }}
          >
            Copy
          </button>
        </div>
        <p className="mt-2 break-all text-xs text-muted-foreground">{publicUrl}</p>

        {editing ? (
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              className={ghost}
              onClick={() => {
                setForm({
                  name: product.name,
                  slug: product.slug,
                  description: product.description ?? "",
                  backgroundColor: product.backgroundColor ?? "#f5f5f5",
                });
                setEditing(false);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className={btn}
              onClick={() =>
                run(
                  () =>
                    saveInfo({
                      data: {
                        id: product.id,
                        name: form.name.trim(),
                        slug: form.slug.trim(),
                        description: form.description.trim() || null,
                        backgroundColor: form.backgroundColor || null,
                      },
                    }),
                  "Product saved.",
                ).then(() => setEditing(false))
              }
            >
              Save
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Discounts ---------------- */

const emptyDiscount = {
  id: null as string | null,
  code: "",
  discountType: "fixed" as "fixed" | "percentage",
  discountValue: 0,
  minOrderAmount: null as number | null,
  maxUsePerCustomer: null as number | null,
  maxClaims: null as number | null,
  startsAt: null as string | null,
  endsAt: null as string | null,
};

function DiscountsTab({ product, run }: { product: ProductDetail; run: Run }) {
  const save = useServerFn(upsertDiscountCode);
  const remove = useServerFn(removeDiscountCode);
  const [draft, setDraft] = useState<typeof emptyDiscount | null>(null);
  const prices = product.variants.map((v) => v.priceGhs);
  const hint = prices.length
    ? `${formatGhs(Math.min(...prices))} – ${formatGhs(Math.max(...prices))}`
    : "no priced variants";

  return (
    <div>
      {product.discounts.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-ink/20 p-16 text-center">
          <Tag className="mx-auto size-8 text-ink/30" />
          <p className="mt-4 text-lg font-extrabold tracking-[-0.03em] text-ink">No discounts</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Drive sales and increase order size with targeted discounts.
          </p>
          <button
            type="button"
            onClick={() => setDraft({ ...emptyDiscount })}
            className="mt-6 rounded-full bg-emerald-500 px-5 py-2.5 text-xs font-bold tracking-[0.12em] text-white uppercase"
          >
            + New discount code
          </button>
        </div>
      ) : (
        <div className="rounded-[28px] border border-ink/10 bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">Discount codes</h2>
            <button
              type="button"
              onClick={() => setDraft({ ...emptyDiscount })}
              className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold tracking-[0.12em] text-white uppercase"
            >
              + New
            </button>
          </div>
          <ul className="mt-4 divide-y divide-ink/5">
            {product.discounts.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold tracking-[-0.01em] text-ink">{d.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.discountType === "fixed"
                      ? formatGhs(d.discountValue)
                      : `${d.discountValue}%`}{" "}
                    off · {d.usageCount} used{d.maxClaims ? ` / ${d.maxClaims}` : ""}
                  </p>
                </div>
                <div className="flex gap-3 text-xs">
                  <button
                    type="button"
                    className="text-ink underline underline-offset-4"
                    onClick={() =>
                      setDraft({
                        id: d.id,
                        code: d.code,
                        discountType: d.discountType,
                        discountValue: d.discountValue,
                        minOrderAmount: d.minOrderAmount,
                        maxUsePerCustomer: d.maxUsePerCustomer,
                        maxClaims: d.maxClaims,
                        startsAt: d.startsAt,
                        endsAt: d.endsAt,
                      })
                    }
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-red-600 underline underline-offset-4"
                    onClick={() => {
                      if (!confirmed(`Delete discount ${d.code}?`)) return;
                      void run(() => remove({ data: { id: d.id } }), "Discount deleted.");
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {draft ? (
        <Modal
          title={draft.id ? "Edit discount code" : "New discount code"}
          onClose={() => setDraft(null)}
        >
          <label className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Discount code
          </label>
          <input
            className={`${field} mt-2`}
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
            placeholder="MTECH10"
          />
          <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Discount type
          </label>
          <select
            className={`${field} mt-2`}
            value={draft.discountType}
            onChange={(e) =>
              setDraft({ ...draft, discountType: e.target.value as "fixed" | "percentage" })
            }
          >
            <option value="fixed">Fixed amount</option>
            <option value="percentage">Percentage</option>
          </select>
          <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Discount value
          </label>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {draft.discountType === "fixed" ? "GH₵" : "%"}
            </span>
            <input
              type="number"
              className={field}
              value={draft.discountValue}
              onChange={(e) => setDraft({ ...draft, discountValue: Number(e.target.value) })}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Product price range: {hint}</p>

          <details className="mt-5 rounded-2xl border border-ink/10 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Preferences</summary>
            <div className="mt-4 flex flex-col gap-4">
              <Pref
                label="Set minimum order amount"
                value={draft.minOrderAmount}
                onChange={(v) => setDraft({ ...draft, minOrderAmount: v })}
              />
              <Pref
                label="Set maximum use per customer"
                value={draft.maxUsePerCustomer}
                onChange={(v) => setDraft({ ...draft, maxUsePerCustomer: v })}
              />
              <Pref
                label="Set maximum number of claims"
                value={draft.maxClaims}
                onChange={(v) => setDraft({ ...draft, maxClaims: v })}
              />
              <div>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={draft.startsAt !== null || draft.endsAt !== null}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        startsAt: e.target.checked ? new Date().toISOString().slice(0, 10) : null,
                        endsAt: e.target.checked ? draft.endsAt : null,
                      })
                    }
                  />
                  Set validity period
                </label>
                {draft.startsAt !== null || draft.endsAt !== null ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="date"
                      aria-label="Starts at"
                      className={field}
                      value={draft.startsAt?.slice(0, 10) ?? ""}
                      onChange={(e) => setDraft({ ...draft, startsAt: e.target.value || null })}
                    />
                    <input
                      type="date"
                      aria-label="Ends at"
                      className={field}
                      value={draft.endsAt?.slice(0, 10) ?? ""}
                      onChange={(e) => setDraft({ ...draft, endsAt: e.target.value || null })}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </details>

          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className={ghost} onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button
              type="button"
              className={btn}
              disabled={draft.code.trim().length < 2}
              onClick={() =>
                run(
                  () =>
                    save({
                      data: {
                        id: draft.id,
                        deviceId: product.id,
                        code: draft.code.trim(),
                        discountType: draft.discountType,
                        discountValue: draft.discountValue,
                        minOrderAmount: draft.minOrderAmount,
                        maxUsePerCustomer: draft.maxUsePerCustomer,
                        maxClaims: draft.maxClaims,
                        startsAt: draft.startsAt,
                        endsAt: draft.endsAt,
                        isActive: true,
                      },
                    }),
                  "Discount saved.",
                ).then(() => setDraft(null))
              }
            >
              Save
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function Pref({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={value !== null}
          onChange={(e) => onChange(e.target.checked ? 0 : null)}
        />
        {label}
      </label>
      {value !== null ? (
        <input
          type="number"
          aria-label={label}
          className={`${field} mt-2`}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      ) : null}
    </div>
  );
}

/* ---------------- Delivery ---------------- */

function DeliveryTab({ product, run }: { product: ProductDetail; run: Run }) {
  const saveSettings = useServerFn(saveAfterPurchase);
  const saveZone = useServerFn(upsertDeliveryZone);
  const deleteZone = useServerFn(removeDeliveryZone);
  const [editingZone, setEditingZone] = useState<{
    id: string | null;
    name: string;
    feeGhs: number;
  } | null>(null);
  const s = product.settings;

  const persist = (patch: Partial<typeof s>) =>
    run(
      () =>
        saveSettings({
          data: {
            deviceId: product.id,
            deliveryAddressMode: s.deliveryAddressMode,
            deliveryNoteMode: s.deliveryNoteMode,
            redirectUrl: s.redirectUrl,
            successMessage: s.successMessage,
            notificationEmails: s.notificationEmails,
            splitMode: s.splitMode,
            ...patch,
          },
        }),
      "Delivery settings saved.",
    );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-[28px] border border-ink/10 bg-card p-6">
        <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">Delivery fields</h2>
        {(
          [
            ["Delivery address", "deliveryAddressMode"],
            ["Delivery note", "deliveryNoteMode"],
          ] as const
        ).map(([label, key]) => (
          <div key={key} className="mt-4 flex items-center justify-between gap-4">
            <span className="text-sm text-ink">{label}</span>
            <select
              aria-label={label}
              className="w-40 rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm"
              value={s[key]}
              onChange={(e) => persist({ [key]: e.target.value } as Partial<typeof s>)}
            >
              <option value="disabled">Disabled</option>
              <option value="optional">Optional</option>
              <option value="required">Required</option>
            </select>
          </div>
        ))}
      </section>

      <section className="rounded-[28px] border border-ink/10 bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">Delivery fees</h2>
          <button
            type="button"
            className={ghost}
            onClick={() => setEditingZone({ id: null, name: "", feeGhs: 0 })}
          >
            + Add delivery fee
          </button>
        </div>
        <ul className="mt-4 divide-y divide-ink/5">
          {product.deliveryZones.map((z) =>
            editingZone?.id === z.id ? (
              <li key={z.id} className="flex flex-wrap items-center gap-2 py-3">
                <input
                  className={`${field} flex-1`}
                  aria-label="Location"
                  value={editingZone.name}
                  onChange={(e) => setEditingZone({ ...editingZone, name: e.target.value })}
                />
                <input
                  type="number"
                  aria-label="Fee"
                  className="w-28 rounded-xl border border-ink/15 px-3 py-2 text-sm"
                  value={editingZone.feeGhs}
                  onChange={(e) =>
                    setEditingZone({ ...editingZone, feeGhs: Number(e.target.value) })
                  }
                />
                <button
                  type="button"
                  className={btn}
                  onClick={() =>
                    run(
                      () =>
                        saveZone({
                          data: {
                            id: editingZone.id,
                            name: editingZone.name.trim(),
                            feeGhs: editingZone.feeGhs,
                            sortOrder: z.sortOrder,
                          },
                        }),
                      "Delivery fee saved.",
                    ).then(() => setEditingZone(null))
                  }
                >
                  Save
                </button>
                <button type="button" className={ghost} onClick={() => setEditingZone(null)}>
                  Cancel
                </button>
              </li>
            ) : (
              <li key={z.id} className="flex items-center justify-between gap-3 py-3">
                <span className="text-sm text-ink">
                  {z.name} — {formatGhs(z.feeGhs)}
                </span>
                <div className="flex gap-3 text-xs">
                  <button
                    type="button"
                    className="text-ink underline underline-offset-4"
                    onClick={() => setEditingZone({ id: z.id, name: z.name, feeGhs: z.feeGhs })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-red-600 underline underline-offset-4"
                    onClick={() => {
                      if (!confirmed(`Delete the "${z.name}" delivery fee?`)) return;
                      void run(() => deleteZone({ data: { id: z.id } }), "Delivery fee deleted.");
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ),
          )}
          {editingZone && editingZone.id === null ? (
            <li className="flex flex-wrap items-center gap-2 py-3">
              <input
                className={`${field} flex-1`}
                aria-label="Location"
                placeholder="Location"
                value={editingZone.name}
                onChange={(e) => setEditingZone({ ...editingZone, name: e.target.value })}
              />
              <input
                type="number"
                aria-label="Fee"
                className="w-28 rounded-xl border border-ink/15 px-3 py-2 text-sm"
                value={editingZone.feeGhs}
                onChange={(e) => setEditingZone({ ...editingZone, feeGhs: Number(e.target.value) })}
              />
              <button
                type="button"
                className={btn}
                disabled={!editingZone.name.trim()}
                onClick={() =>
                  run(
                    () =>
                      saveZone({
                        data: {
                          id: null,
                          name: editingZone.name.trim(),
                          feeGhs: editingZone.feeGhs,
                          sortOrder: product.deliveryZones.length,
                        },
                      }),
                    "Delivery fee added.",
                  ).then(() => setEditingZone(null))
                }
              >
                Add
              </button>
              <button type="button" className={ghost} onClick={() => setEditingZone(null)}>
                Cancel
              </button>
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

/* ---------------- After purchase ---------------- */

function AfterPurchaseTab({ product, run }: { product: ProductDetail; run: Run }) {
  const save = useServerFn(saveAfterPurchase);
  const s = product.settings;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    redirectUrl: s.redirectUrl ?? "",
    successMessage: s.successMessage ?? "",
    emails: s.notificationEmails,
    splitMode: s.splitMode,
  });
  const [emailDraft, setEmailDraft] = useState("");

  return (
    <div className="max-w-2xl rounded-[28px] border border-ink/10 bg-card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold tracking-[-0.03em] text-ink">After purchase</h2>
        {editing ? null : (
          <button type="button" className={ghost} onClick={() => setEditing(true)}>
            Edit
          </button>
        )}
      </div>

      <label className="mt-5 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        Redirect after payment
      </label>
      <input
        className={`${field} mt-2`}
        disabled={!editing}
        placeholder="https://mtech.gh/thank-you"
        value={form.redirectUrl}
        onChange={(e) => setForm({ ...form, redirectUrl: e.target.value })}
      />

      <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        Success message
      </label>
      <input
        className={`${field} mt-2`}
        disabled={!editing}
        placeholder="Thanks — we're prepping your device."
        value={form.successMessage}
        onChange={(e) => setForm({ ...form, successMessage: e.target.value })}
      />

      <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        Send notifications
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        {form.emails.map((email) => (
          <span
            key={email}
            className="flex items-center gap-2 rounded-full bg-ink/5 px-3 py-1.5 text-sm text-ink"
          >
            {email}
            {editing ? (
              <button
                type="button"
                aria-label={`Remove ${email}`}
                onClick={() => setForm({ ...form, emails: form.emails.filter((e) => e !== email) })}
              >
                <Trash2 className="size-3.5" />
              </button>
            ) : null}
          </span>
        ))}
      </div>
      {editing ? (
        <input
          className={`${field} mt-2`}
          placeholder="Add an email and press Enter"
          value={emailDraft}
          onChange={(e) => setEmailDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const val = emailDraft.trim();
            if (!val || form.emails.includes(val)) return;
            setForm({ ...form, emails: [...form.emails, val] });
            setEmailDraft("");
          }}
        />
      ) : null}

      <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
        Split payments
      </label>
      <select
        className={`${field} mt-2`}
        disabled={!editing}
        value={form.splitMode}
        onChange={(e) => setForm({ ...form, splitMode: e.target.value as typeof form.splitMode })}
      >
        <option value="none">None</option>
        <option value="percentage">By percentage</option>
        <option value="fixed">By fixed amount</option>
      </select>

      {editing ? (
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            className={ghost}
            onClick={() => {
              setForm({
                redirectUrl: s.redirectUrl ?? "",
                successMessage: s.successMessage ?? "",
                emails: s.notificationEmails,
                splitMode: s.splitMode,
              });
              setEditing(false);
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            className={btn}
            onClick={() =>
              run(
                () =>
                  save({
                    data: {
                      deviceId: product.id,
                      deliveryAddressMode: s.deliveryAddressMode,
                      deliveryNoteMode: s.deliveryNoteMode,
                      redirectUrl: form.redirectUrl.trim() || null,
                      successMessage: form.successMessage.trim() || null,
                      notificationEmails: form.emails,
                      splitMode: form.splitMode,
                    },
                  }),
                "After-purchase settings saved.",
              ).then(() => setEditing(false))
            }
          >
            Save
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ---------------- Modal ---------------- */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4 backdrop-blur-sm">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-ink/10 bg-paper p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold tracking-[-0.03em] text-ink">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X className="size-4 text-muted-foreground" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

function PhotoManager({ product, run }: { product: ProductDetail; run: Run }) {
  const upload = useServerFn(uploadProductImage);
  const remove = useServerFn(removeProductImage);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      if (file.size > 8 * 1024 * 1024) {
        toast.error(`${file.name} is over 8 MB.`);
        continue;
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      await run(
        () =>
          upload({
            data: {
              deviceId: product.id,
              fileName: file.name,
              contentType: (file.type || "image/jpeg") as "image/jpeg",
              base64,
              altText: product.name,
            },
          }),
        "Photo added.",
      );
    }
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mt-6 border-t border-ink/10 pt-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Photos
        </p>
        <button
          type="button"
          className={btn}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : "Add photos"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          hidden
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>
      {product.images.length ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {product.images.map((img) => (
            <div
              key={img.id}
              className="group relative aspect-square overflow-hidden rounded-xl border border-ink/10"
            >
              <img
                src={img.url}
                alt={img.alt ?? product.name}
                className="size-full object-cover"
                loading="lazy"
              />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => void run(() => remove({ data: { id: img.id } }), "Photo removed.")}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink text-paper opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          No photos yet — add a few to show in the shop.
        </p>
      )}
    </div>
  );
}
