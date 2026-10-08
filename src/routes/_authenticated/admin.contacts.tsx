import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Loader2, Search, Trash2 } from "lucide-react";
import { deleteSubscriber, listSubscribers, setSubscriberStatus } from "@/lib/account.functions";

export const Route = createFileRoute("/_authenticated/admin/contacts")({
  head: () => ({
    meta: [
      { title: "Contacts | M.tech admin" },
      { name: "description", content: "Customers who opted in to M.tech updates." },
      { property: "og:title", content: "Contacts | M.tech admin" },
      { property: "og:description", content: "Internal contact list console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ContactsPage,
});

const sourceLabel: Record<string, string> = {
  signup: "Account",
  checkout: "Checkout",
  footer: "Website",
};

function ContactsPage() {
  const qc = useQueryClient();
  const fetchList = useServerFn(listSubscribers);
  const setStatus = useServerFn(setSubscriberStatus);
  const remove = useServerFn(deleteSubscriber);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "on" | "off">("all");

  const list = useQuery({ queryKey: ["admin-contacts"], queryFn: () => fetchList() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-contacts"] });

  const toggle = useMutation({
    mutationFn: (v: { id: string; subscribed: boolean }) => setStatus({ data: v }),
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Contact deleted.");
      void refresh();
    },
  });

  const rows = useMemo(() => list.data ?? [], [list.data]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filter === "all" || (filter === "on" ? r.is_subscribed : !r.is_subscribed)) &&
        (!s || [r.email, r.full_name, r.phone].some((x) => x?.toLowerCase().includes(s))),
    );
  }, [rows, q, filter]);

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const stats = [
    { label: "Total contacts", value: rows.length },
    { label: "Subscribed", value: rows.filter((r) => r.is_subscribed).length },
    {
      label: "New this month",
      value: rows.filter((r) => new Date(r.created_at).getTime() >= monthStart).length,
    },
  ];

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      ["Name", "Email", "Phone", "Source", "Subscribed", "Joined"].join(","),
      ...shown.map((r) =>
        [
          r.full_name,
          r.email,
          r.phone,
          sourceLabel[r.source] ?? r.source,
          r.is_subscribed ? "yes" : "no",
          r.created_at.slice(0, 10),
        ]
          .map(esc)
          .join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `mtech-contacts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-28 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted-foreground">Marketing</p>
          <h1 className="display-lg mt-2 text-[clamp(1.8rem,4vw,3rem)] text-ink">Contact list</h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!shown.length}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-bold tracking-[0.12em] text-paper uppercase disabled:opacity-40"
        >
          <Download className="size-3.5" /> Export CSV
        </button>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[24px] border border-ink/10 bg-card p-5">
            <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              {s.label}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="flex flex-1 items-center gap-2 rounded-full border border-ink/15 bg-card px-4 py-2.5">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email or phone"
            className="w-full bg-transparent text-sm text-ink outline-none"
          />
        </label>
        <div className="flex gap-1 rounded-full border border-ink/15 p-1">
          {(["all", "on", "off"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.1em] uppercase ${filter === f ? "bg-primary text-ink" : "text-ink/60"}`}
            >
              {f === "all" ? "All" : f === "on" ? "Subscribed" : "Unsubscribed"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[24px] border border-ink/10 bg-card">
        {list.isLoading ? (
          <div className="grid place-items-center p-12">
            <Loader2 className="size-5 animate-spin text-ink/40" />
          </div>
        ) : list.isError ? (
          <p className="p-8 text-sm text-ink">
            Couldn't load contacts. You may not have staff access.
          </p>
        ) : !shown.length ? (
          <p className="p-8 text-sm text-muted-foreground">No contacts yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-xs tracking-[0.1em] text-muted-foreground uppercase">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Source</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Subscribed</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-ink/5 last:border-0">
                  <td className="p-3 font-semibold text-ink">{r.full_name || "—"}</td>
                  <td className="p-3 text-ink">{r.email}</td>
                  <td className="p-3 text-ink">{r.phone || "—"}</td>
                  <td className="p-3 text-muted-foreground">{sourceLabel[r.source] ?? r.source}</td>
                  <td className="p-3 text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("en-GB")}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={r.is_subscribed}
                      aria-label={`Subscribed: ${r.email}`}
                      onClick={() => toggle.mutate({ id: r.id, subscribed: !r.is_subscribed })}
                      className={`relative h-6 w-11 rounded-full transition-colors ${r.is_subscribed ? "bg-primary" : "bg-ink/15"}`}
                    >
                      <span
                        className={`absolute top-0.5 size-5 rounded-full bg-paper shadow transition-all ${r.is_subscribed ? "left-[22px]" : "left-0.5"}`}
                      />
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      aria-label={`Delete ${r.email}`}
                      onClick={() => {
                        if (confirm(`Delete ${r.email}?`)) del.mutate(r.id);
                      }}
                      className="grid size-8 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
