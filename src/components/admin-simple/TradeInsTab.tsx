import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { MessageCircle, Phone } from "lucide-react";
import { setQuoteStatus } from "@/lib/tradein.functions";
import {
  money,
  quoteDeviceLabel,
  quoteNeedsAnswer,
  quoteWords,
  whatsappLink,
  type SimpleQuote,
} from "@/lib/admin-simple";
import { setAdminMode } from "@/lib/admin-mode";
import { KEYS, when, type SimpleData } from "./data";
import { btn, Chips, Failed, Pill, Skeleton, Teach } from "./parts";

type Filter = "answer" | "all";
type Status = "draft" | "submitted" | "verified" | "accepted" | "declined" | "expired";

export function TradeInsTab({ data }: { data: SimpleData }) {
  const { tradeins, quoteList } = data;
  const [filter, setFilter] = useState<Filter>("answer");
  const qc = useQueryClient();
  const set = useServerFn(setQuoteStatus);
  const change = useMutation({
    mutationFn: (v: { quoteId: string; status: Status }) => set({ data: v }),
    onSettled: () => qc.invalidateQueries({ queryKey: KEYS.quotes }),
  });

  function answer(q: SimpleQuote, status: "accepted" | "declined") {
    change.mutate(
      { quoteId: q.id, status },
      {
        onSuccess: () =>
          toast(`${q.quote_number} ${status === "accepted" ? "accepted" : "declined"}.`, {
            duration: 8000,
            action: {
              label: "Undo",
              onClick: () => change.mutate({ quoteId: q.id, status: q.status as Status }),
            },
          }),
        onError: () => toast.error("That didn't save. Check your connection and try again."),
      },
    );
  }

  if (tradeins.isError) return <Failed what="trade-ins" onRetry={() => void tradeins.refetch()} />;
  if (!tradeins.data) return <Skeleton />;

  const waiting = quoteList.filter((q) => quoteNeedsAnswer(q));
  const shown = filter === "answer" ? waiting : quoteList;

  return (
    <div className="space-y-4">
      <h1 className="t-heading text-ink">Trade-ins</h1>
      <Chips
        label="Show trade-ins"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "answer", label: "Needs an answer", count: waiting.length },
          { value: "all", label: "All" },
        ]}
      />

      {shown.length === 0 ? (
        quoteList.length === 0 ? (
          <Teach
            title="No trade-in quotes yet"
            why="When a customer prices their old phone on your shop and books it, it shows up here for you to accept or decline."
          />
        ) : (
          <Teach
            title="Nothing waiting on you"
            why="New quotes that need an answer will appear here."
          />
        )
      ) : (
        <ul className="space-y-3">
          {shown.map((q) => {
            const needs = quoteNeedsAnswer(q);
            const first = (q.customer_name ?? "there").split(" ")[0];
            const price = q.published_customer_price_ghs;
            const wa = whatsappLink(
              q.customer_phone,
              `Hi ${first}, this is M.tech about your trade-in ${q.quote_number}${price ? ` (${money(price)})` : ""}. `,
            );
            return (
              <li key={q.id} className="rounded-3xl bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="t-sub truncate text-ink">{q.customer_name ?? "Customer"}</p>
                    <p className="t-caption text-muted-foreground">
                      {q.quote_number} · {when(q.created_at)}
                    </p>
                  </div>
                  <p className="t-sub shrink-0 text-ink">{price ? money(price) : "No offer"}</p>
                </div>
                <p className="t-body mt-2 text-ink/80">{quoteDeviceLabel(q)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Pill tone={needs ? "action" : "muted"}>
                    {q.status === "submitted" && !needs ? "Expired" : quoteWords(q.status)}
                  </Pill>
                  <span className="t-caption text-muted-foreground">
                    {q.payout_mode === "credit" ? "Store credit" : "Cash"}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {needs ? (
                    <>
                      <button
                        type="button"
                        disabled={change.isPending}
                        onClick={() => answer(q, "accepted")}
                        className={btn("dark")}
                      >
                        Accept {price ? money(price) : "quote"}
                      </button>
                      <button
                        type="button"
                        disabled={change.isPending}
                        onClick={() => answer(q, "declined")}
                        className={btn("line")}
                      >
                        Decline
                      </button>
                    </>
                  ) : null}
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer" className={btn("line")}>
                      <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
                      <span className="sr-only"> {q.customer_name}</span>
                    </a>
                  ) : null}
                  {q.customer_phone ? (
                    <a href={`tel:${q.customer_phone}`} className={btn("line")}>
                      <Phone className="size-4" aria-hidden="true" /> Call
                      <span className="sr-only"> {q.customer_name}</span>
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="t-secondary text-center text-muted-foreground">
        To change prices or trade-in rules,{" "}
        <Link
          to="/admin/recommerce"
          onClick={() => setAdminMode("pro")}
          className="font-semibold text-ink underline underline-offset-4"
        >
          open the full system
        </Link>
        .
      </p>
    </div>
  );
}
