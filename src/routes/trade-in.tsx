import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Parallax";
import { bookTradeIn, getEstimate, getTradeInCatalog } from "@/lib/tradein.functions";
import type {
  CustomerEstimate,
  EstimatorCatalog,
  PayoutMode,
  SubmittedQuote,
  TradeInDeviceInput,
} from "@/lib/tradein-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/trade-in")({
  head: () => ({
    meta: [
      { title: "Trade-in — Turn Your Old Phone Into Your Next One | M.tech" },
      {
        name: "description",
        content:
          "Get an honest trade-in estimate in under two minutes. Tell us about your device, pick what you want next, and we'll show you exactly what you pay.",
      },
      { property: "og:title", content: "M.tech Trade-in — your old phone is worth something" },
      {
        property: "og:description",
        content: "Free estimate in two minutes. Cash, store credit or straight upgrade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TradeInPage,
});

const ghs = (n: number) =>
  new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0,
  }).format(n);
const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

type Draft = TradeInDeviceInput;

const emptyDraft = (): Draft => ({
  deviceModelId: "",
  storageGb: 0,
  color: "",
  conditionCodes: [],
  batteryHealthPct: null,
  batteryReplaced: "unsure",
});

const steps = ["Your device", "Its condition", "What's next", "Your estimate"] as const;

function TradeInPage() {
  const catalogQuery = useQuery({
    queryKey: ["tradein-catalog"],
    queryFn: () => getTradeInCatalog(),
    staleTime: 5 * 60 * 1000,
  });

  const [step, setStep] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([emptyDraft()]);
  const [payoutMode, setPayoutMode] = useState<PayoutMode>("store_credit");
  const [targetDeviceId, setTargetDeviceId] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<CustomerEstimate | null>(null);
  const [booked, setBooked] = useState<SubmittedQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [contact, setContact] = useState({ name: "", phone: "", whatsapp: "" });

  const catalog: EstimatorCatalog = useMemo(
    () => catalogQuery.data ?? { devices: [], conditions: [] },
    [catalogQuery.data],
  );

  const estimateFn = useServerFn(getEstimate);
  const bookFn = useServerFn(bookTradeIn);

  const estimateMutation = useMutation({
    mutationFn: () => estimateFn({ data: { devices: drafts, targetDeviceId, payoutMode } }),
    onSuccess: (data) => {
      setEstimate(data);
      setError(null);
      setStep(3);
    },
    onError: (e: Error) => setError(e.message || "We couldn't price that just yet."),
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      bookFn({
        data: {
          devices: drafts,
          targetDeviceId,
          payoutMode,
          contact: {
            name: contact.name,
            phone: contact.phone,
            whatsapp: contact.whatsapp.trim() ? contact.whatsapp.trim() : null,
          },
        },
      }),
    onSuccess: (data) => setBooked(data),
    onError: (e: Error) => setError(e.message || "Booking failed. Try again."),
  });

  const readyStep0 = drafts.every((d) => d.deviceModelId);
  const readyStep1 = drafts.every((d) => d.storageGb > 0);

  // Any change to the devices or payout choice invalidates a booking made against the old numbers.
  const update = (i: number, patch: Partial<Draft>) => {
    setBooked(null);
    setDrafts((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  };

  const conditionGroups = useMemo(() => {
    const map = new Map<string, typeof catalog.conditions>();
    for (const c of catalog.conditions) {
      if (!map.has(c.group_key)) map.set(c.group_key, []);
      map.get(c.group_key)!.push(c);
    }
    return Array.from(map.entries());
  }, [catalog]);

  return (
    <>
      <section className="relative overflow-hidden bg-ink pb-16 pt-36 text-paper sm:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-primary/20 blur-3xl"
        />
        <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
          <p className="eyebrow text-primary">Trade-in</p>
          <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.2rem,6vw,4.5rem)]">
            Your old phone is already part of the next one.
          </h1>
          <p className="mt-5 max-w-xl text-base text-paper/70">
            Two minutes, no account, no pressure. We'll show you a real range — and exactly what
            you'd pay after we take yours off your hands.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1100px] px-4 py-14 sm:px-6">
        {/* progress */}
        <div className="sticky top-20 z-30 -mx-4 mb-10 bg-paper/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold tracking-[0.1em] uppercase">
            {steps.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-[11px]",
                    i < step
                      ? "bg-ink text-paper"
                      : i === step
                        ? "bg-primary text-ink"
                        : "bg-ink/10 text-ink/50",
                  )}
                >
                  {i < step ? <Check className="size-3" /> : i + 1}
                </span>
                <span className={i === step ? "text-ink" : "text-ink/45"}>{label}</span>
              </li>
            ))}
          </ol>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700"
              style={{ width: `${((step + 1) / steps.length) * 100}%` }}
            />
          </div>
        </div>

        {catalogQuery.isError ? (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink"
          >
            We couldn't load the device list.{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void catalogQuery.refetch()}
            >
              Try again
            </button>
          </p>
        ) : null}

        {catalogQuery.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading the device list…
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink"
          >
            {error}
          </p>
        ) : null}

        {/* STEP 0 */}
        {step === 0 ? (
          <Reveal>
            <h2 className="display-lg text-[clamp(1.6rem,4vw,2.6rem)] text-ink">
              Which device are you trading?
            </h2>
            <div className="mt-8 space-y-4">
              {drafts.map((d, i) => (
                <div key={i} className="rounded-[28px] border border-ink/10 bg-white/60 p-5 sm:p-7">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold tracking-[0.18em] text-ink/50 uppercase">
                      Device {i + 1}
                    </p>
                    {drafts.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setBooked(null);
                          setDrafts((p) => p.filter((_, idx) => idx !== i));
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-ink"
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </button>
                    ) : null}
                  </div>
                  <select
                    aria-label={`Device ${i + 1}`}
                    value={d.deviceModelId}
                    onChange={(e) =>
                      update(i, { deviceModelId: e.target.value, storageGb: 0, color: "" })
                    }
                    className="mt-4 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base font-semibold text-ink outline-none focus:border-ink"
                  >
                    <option value="">Choose your device…</option>
                    {catalog.devices.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.brand} {m.model_name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {drafts.length < 5 ? (
              <button
                type="button"
                onClick={() => {
                  setBooked(null);
                  setDrafts((p) => [...p, emptyDraft()]);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-primary/25"
              >
                <Plus className="size-4" /> Add another device
              </button>
            ) : null}
          </Reveal>
        ) : null}

        {/* STEP 1 */}
        {step === 1 ? (
          <Reveal>
            <h2 className="display-lg text-[clamp(1.6rem,4vw,2.6rem)] text-ink">
              Tell us how it's held up.
            </h2>
            <p className="mt-3 max-w-lg text-sm text-muted-foreground">
              Be honest — an accurate answer now means no surprises at handover.
            </p>
            <div className="mt-8 space-y-6">
              {drafts.map((d, i) => {
                const model = catalog.devices.find((m) => m.id === d.deviceModelId);
                return (
                  <div
                    key={i}
                    className="rounded-[28px] border border-ink/10 bg-white/60 p-5 sm:p-7"
                  >
                    <p className="text-lg font-extrabold tracking-[-0.03em] text-ink">
                      {model ? `${model.brand} ${model.model_name}` : `Device ${i + 1}`}
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                          Storage
                        </span>
                        <select
                          value={d.storageGb || ""}
                          onChange={(e) => update(i, { storageGb: Number(e.target.value) })}
                          className="mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-ink"
                        >
                          <option value="">Pick storage</option>
                          {(model?.storage_options ?? []).map((s) => (
                            <option key={s} value={s}>
                              {s}GB
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                          Colour
                        </span>
                        <select
                          value={d.color}
                          onChange={(e) => update(i, { color: e.target.value })}
                          className="mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-ink"
                        >
                          <option value="">Pick colour</option>
                          {(model?.colors ?? []).map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {conditionGroups.map(([group, options]) => (
                      <div key={group} className="mt-6">
                        <p className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                          {group.replace(/_/g, " ")}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {options.map((opt) => {
                            const on = d.conditionCodes.includes(opt.code);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                title={opt.helper ?? undefined}
                                aria-pressed={on}
                                onClick={() =>
                                  update(i, {
                                    conditionCodes: on
                                      ? d.conditionCodes.filter((c) => c !== opt.code)
                                      : [...d.conditionCodes, opt.code],
                                  })
                                }
                                className={cn(
                                  "rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300",
                                  on
                                    ? "border-ink bg-ink text-paper"
                                    : "border-ink/15 text-ink/70 hover:border-ink hover:text-ink",
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                          Battery health %
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={d.batteryHealthPct ?? ""}
                          onChange={(e) =>
                            update(i, {
                              batteryHealthPct: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="e.g. 87"
                          className="mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-ink"
                        />
                        <span className="mt-2 block text-xs text-muted-foreground">
                          iPhone: Settings → Battery → Battery Health. Android: dial *#*#4636#*#*.
                        </span>
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                          Battery or screen ever replaced?
                        </span>
                        <select
                          value={d.batteryReplaced}
                          onChange={(e) =>
                            update(i, {
                              batteryReplaced: e.target.value as Draft["batteryReplaced"],
                            })
                          }
                          className="mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-ink"
                        >
                          <option value="unsure">Not sure</option>
                          <option value="no">No, all original</option>
                          <option value="yes">Yes, it's been replaced</option>
                        </select>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        ) : null}

        {/* STEP 2 */}
        {step === 2 ? (
          <Reveal>
            <h2 className="display-lg text-[clamp(1.6rem,4vw,2.6rem)] text-ink">
              What would you like instead?
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {(
                [
                  { key: "upgrade", title: "Upgrade", body: "Put it towards a new device." },
                  {
                    key: "store_credit",
                    title: "Store credit",
                    body: "Full value, spend anytime.",
                  },
                  { key: "cash", title: "Cash out", body: "Mobile money or transfer." },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={payoutMode === opt.key}
                  onClick={() => {
                    setBooked(null);
                    setPayoutMode(opt.key);
                    if (opt.key !== "upgrade") setTargetDeviceId(null);
                  }}
                  className={cn(
                    "rounded-[26px] border p-6 text-left transition-all duration-300",
                    payoutMode === opt.key
                      ? "border-ink bg-primary text-ink"
                      : "border-ink/12 bg-white/60 text-ink hover:border-ink",
                  )}
                >
                  <p className="text-xl font-extrabold tracking-[-0.03em]">{opt.title}</p>
                  <p className="mt-2 text-sm opacity-70">{opt.body}</p>
                </button>
              ))}
            </div>

            {payoutMode === "upgrade" ? (
              <label className="mt-8 block">
                <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                  Device you want
                </span>
                <select
                  value={targetDeviceId ?? ""}
                  onChange={(e) => {
                    setBooked(null);
                    setTargetDeviceId(e.target.value || null);
                  }}
                  className="mt-2 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base font-semibold text-ink outline-none focus:border-ink"
                >
                  <option value="">Choose a device…</option>
                  {catalog.devices.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.brand} {m.model_name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </Reveal>
        ) : null}

        {/* STEP 3 */}
        {step === 3 && estimate ? (
          <Reveal>
            <h2 className="display-lg text-[clamp(1.6rem,4vw,2.6rem)] text-ink">
              Here's where you land.
            </h2>

            <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              <div className="rounded-[28px] border border-ink/10 bg-white/60 p-6 sm:p-8">
                <ul className="space-y-4">
                  {estimate.devices.map((d) => (
                    <li
                      key={d.label}
                      className="flex items-baseline justify-between gap-4 border-b border-ink/8 pb-4"
                    >
                      <span className="text-sm font-semibold text-ink">{d.label}</span>
                      <span className="text-right">
                        <span className="block text-lg font-extrabold tracking-[-0.03em] text-ink">
                          {ghs(d.lowGhs)} – {ghs(d.highGhs)}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {usd(d.lowUsd)} – {usd(d.highUsd)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex items-baseline justify-between">
                  <span className="text-xs font-bold tracking-[0.16em] text-ink/50 uppercase">
                    Your trade-in value
                  </span>
                  <span className="text-2xl font-extrabold tracking-[-0.04em] text-ink">
                    {ghs(estimate.combinedGhs)}
                  </span>
                </div>
                {estimate.targetLabel && estimate.targetPriceGhs !== null ? (
                  <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink/60">{estimate.targetLabel}</span>
                      <span className="font-semibold text-ink">{ghs(estimate.targetPriceGhs)}</span>
                    </div>
                  </div>
                ) : null}
                <p className="mt-6 text-xs text-muted-foreground">
                  This is an estimate based on what you told us. Final value is confirmed after a
                  quick physical check — usually the same day. Valid 7 days once booked.
                </p>
              </div>

              <div className="rounded-[28px] bg-ink p-6 text-paper sm:p-8">
                <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
                  {estimate.deltaGhs === null
                    ? "We pay you"
                    : estimate.deltaGhs > 0
                      ? "You pay"
                      : "We pay you"}
                </p>
                <p className="mt-3 text-[clamp(2.2rem,7vw,3.6rem)] font-extrabold leading-none tracking-[-0.05em]">
                  {ghs(Math.abs(estimate.deltaGhs ?? estimate.combinedGhs))}
                </p>
                <p className="mt-2 text-sm text-paper/60">
                  ≈ {usd(Math.abs(estimate.deltaUsd ?? estimate.combinedUsd))}
                </p>

                {booked ? (
                  <div className="mt-8 rounded-2xl bg-primary p-5 text-ink">
                    <p className="text-sm font-bold">Booked — {booked.quoteNumber}</p>
                    <p className="mt-2 text-sm">
                      We'll message you to arrange pickup. Your quote holds until{" "}
                      {new Date(booked.expiresAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      .
                    </p>
                  </div>
                ) : (
                  <div className="mt-8 space-y-3">
                    <input
                      value={contact.name}
                      onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                      placeholder="Your name"
                      aria-label="Your name"
                      autoComplete="name"
                      maxLength={80}
                      className="w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm text-paper placeholder:text-paper/40 outline-none focus:border-primary"
                    />
                    <input
                      value={contact.phone}
                      onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                      placeholder="Phone number"
                      aria-label="Phone number"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={24}
                      className="w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm text-paper placeholder:text-paper/40 outline-none focus:border-primary"
                    />
                    <input
                      value={contact.whatsapp}
                      onChange={(e) => setContact((c) => ({ ...c, whatsapp: e.target.value }))}
                      placeholder="WhatsApp (optional)"
                      aria-label="WhatsApp number (optional)"
                      type="tel"
                      inputMode="tel"
                      maxLength={24}
                      className="w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm text-paper placeholder:text-paper/40 outline-none focus:border-primary"
                    />
                    <Magnetic>
                      <button
                        type="button"
                        disabled={
                          bookMutation.isPending ||
                          contact.name.trim().length < 2 ||
                          contact.phone.trim().length < 7
                        }
                        onClick={() => bookMutation.mutate()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-ink transition-transform duration-300 disabled:opacity-40"
                      >
                        {bookMutation.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : null}
                        Book your trade-in
                      </button>
                    </Magnetic>
                  </div>
                )}
              </div>
            </div>

            <Link
              to="/shop"
              className="mt-8 inline-block text-sm font-semibold text-ink underline decoration-primary decoration-2 underline-offset-8"
            >
              Browse what you could get instead
            </Link>
          </Reveal>
        ) : null}

        {/* nav */}
        <div className="mt-12 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
          >
            <ArrowLeft className="size-4" /> Back
          </button>

          {step < 3 ? (
            <Magnetic>
              <button
                type="button"
                disabled={
                  (step === 0 && !readyStep0) ||
                  (step === 1 && !readyStep1) ||
                  estimateMutation.isPending
                }
                onClick={() => {
                  setError(null);
                  if (step === 2) estimateMutation.mutate();
                  else setStep((s) => s + 1);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-bold text-paper transition-transform duration-300 disabled:opacity-30"
              >
                {estimateMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {step === 2 ? "See my estimate" : "Continue"}
                <ArrowRight className="size-4" />
              </button>
            </Magnetic>
          ) : null}
        </div>
      </section>
    </>
  );
}
