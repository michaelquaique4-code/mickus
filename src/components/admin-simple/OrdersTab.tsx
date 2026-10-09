import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { MessageCircle, Phone } from "lucide-react";
import { updateOrderStatus } from "@/lib/catalog.functions";
import {
  money,
  needsPacking,
  orderNextAction,
  orderWords,
  whatsappLink,
  type SimpleOrder,
} from "@/lib/admin-simple";
import type { SimpleData } from "./data";
import { KEYS, when } from "./data";
import { btn, Chips, Failed, Pill, Skeleton, Teach } from "./parts";

type Filter = "pack" | "way" | "all";
type Status = "pending" | "processing" | "shipped" | "delivered" | "cancelled";

export function OrdersTab({ data }: { data: SimpleData }) {
  const { orders, orderList } = data;
  const [filter, setFilter] = useState<Filter>("pack");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const qc = useQueryClient();
  const update = useServerFn(updateOrderStatus);

  const change = useMutation({
    mutationFn: (v: { id: string; status: Status }) => update({ data: v }),
    onSettled: () => qc.invalidateQueries({ queryKey: KEYS.orders }),
  });

  function move(o: SimpleOrder, to: Status, said: string, back: Status) {
    change.mutate(
      { id: o.id, status: to },
      {
        onSuccess: () =>
          toast(said, {
            duration: 8000,
            action: { label: "Undo", onClick: () => change.mutate({ id: o.id, status: back }) },
          }),
        onError: () => toast.error("That didn't save. Check your connection and try again."),
      },
    );
  }

  if (orders.isError) return <Failed what="orders" onRetry={() => void orders.refetch()} />;
  if (!orders.data) return <Skeleton />;

  const pack = orderList.filter(needsPacking);
  const way = orderList.filter((o) => o.status === "shipped");
  const shown = filter === "pack" ? pack : filter === "way" ? way : orderList;

  return (
    <div className="space-y-4">
      <h1 className="t-heading text-ink">Orders</h1>
      <Chips
        label="Show orders"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "pack", label: "To pack", count: pack.length },
          { value: "way", label: "On the way", count: way.length },
          { value: "all", label: "All" },
        ]}
      />

      {shown.length === 0 ? (
        orderList.length === 0 ? (
          <Teach
            title="Your orders will show up here"
            why="When a customer pays on your shop, the order lands here with a button for what to do next. Share your shop link on WhatsApp to get your first one."
          />
        ) : (
          <Teach
            title={filter === "pack" ? "Nothing to pack" : "Nothing on the way"}
            why={
              filter === "pack"
                ? "Paid orders waiting to be sent will appear here."
                : "Orders you mark as sent will appear here until they're delivered."
            }
          />
        )
      ) : (
        <ul className="space-y-3">
          {shown.map((o) => {
            const words = orderWords(o.status, o.paymentStatus);
            const next = orderNextAction(o.status, o.paymentStatus);
            const wa = whatsappLink(
              o.phone,
              `Hi ${o.customerName.split(" ")[0]}, this is M.tech about your order ${o.orderNumber}. `,
            );
            const canCancel = o.status !== "cancelled" && o.status !== "delivered";
            const bits = o.items.map(
              (i) => `${i.quantity}× ${i.name}${i.options ? ` (${i.options})` : ""}`,
            );
            return (
              <li key={o.id} className="rounded-3xl bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="t-sub truncate text-ink">{o.customerName}</p>
                    <p className="t-caption text-muted-foreground">
                      {o.orderNumber} · {when(o.createdAt)}
                    </p>
                  </div>
                  <p className="t-sub shrink-0 text-ink">{money(o.totalGhs)}</p>
                </div>
                <div className="mt-2">
                  <Pill tone={words.tone}>{words.text}</Pill>
                </div>
                {bits.length ? (
                  <p className="t-secondary mt-3 text-ink/80">{bits.join(", ")}</p>
                ) : null}
                <p className="t-secondary mt-1 text-muted-foreground">
                  {[o.address, o.city].filter(Boolean).join(", ")}
                </p>
                {o.notes ? (
                  <p className="t-secondary mt-1 text-muted-foreground">Note: {o.notes}</p>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  {next ? (
                    <button
                      type="button"
                      disabled={change.isPending}
                      onClick={() =>
                        move(
                          o,
                          next.to,
                          next.to === "shipped"
                            ? `${o.orderNumber} marked as sent.`
                            : `${o.orderNumber} marked as delivered.`,
                          o.status as Status,
                        )
                      }
                      className={btn("dark")}
                    >
                      {next.label}
                    </button>
                  ) : null}
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer" className={btn("line")}>
                      <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
                      <span className="sr-only"> {o.customerName}</span>
                    </a>
                  ) : null}
                  {o.phone ? (
                    <a href={`tel:${o.phone}`} className={btn("line")}>
                      <Phone className="size-4" aria-hidden="true" /> Call
                      <span className="sr-only"> {o.customerName}</span>
                    </a>
                  ) : null}
                  {canCancel && cancelling !== o.id ? (
                    <button
                      type="button"
                      onClick={() => setCancelling(o.id)}
                      className={btn("quiet")}
                    >
                      Cancel order
                    </button>
                  ) : null}
                </div>

                {cancelling === o.id ? (
                  <div
                    role="alertdialog"
                    aria-label="Cancel this order"
                    className="mt-4 rounded-2xl bg-muted p-4"
                  >
                    <p className="t-secondary font-semibold text-ink">Cancel {o.orderNumber}?</p>
                    <p className="t-secondary mt-1 text-muted-foreground">
                      The customer isn't told automatically
                      {o.paymentStatus === "paid"
                        ? ", and the money isn't refunded. Do the refund yourself in Paystack."
                        : "."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCancelling(null);
                          move(o, "cancelled", `${o.orderNumber} cancelled.`, o.status as Status);
                        }}
                        className={btn("danger")}
                      >
                        Cancel this order
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelling(null)}
                        className={btn("quiet")}
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
