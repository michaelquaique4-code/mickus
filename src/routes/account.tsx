import { createFileRoute, Link } from "@tanstack/react-router";
import { imageFit } from "@/lib/image-fit";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, LogOut, MessageCircle, PackageCheck } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { getMyOrders, joinUpdatesList } from "@/lib/account.functions";
import { orderStepIndex, statusLabel, ORDER_STEPS } from "@/lib/account-types";
import { Reveal } from "@/components/motion/Reveal";
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/paystack";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your orders — M.tech Electronics" },
      {
        name: "description",
        content:
          "Sign in to track your M.tech order, follow delivery progress and reach the team on WhatsApp.",
      },
      { property: "og:title", content: "Your orders — M.tech Electronics" },
      {
        property: "og:description",
        content: "Track your M.tech order and delivery progress in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

const field =
  "w-full rounded-2xl border border-ink/15 bg-card px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink";

function AccountPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data: s }) => {
      setSession(s.session);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <Loader2 className="size-5 animate-spin text-ink/40" />
      </div>
    );
  }

  return session ? <OrdersView email={session.user.email ?? ""} /> : <SignInView />;
}

/* ---------------- signed out ---------------- */

function SignInView() {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [optIn, setOptIn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const subscribe = useServerFn(joinUpdatesList);

  async function submit() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signup") {
        const { data, error: e } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/account`,
            data: { full_name: form.name.trim(), phone: form.phone.trim() },
          },
        });
        if (e) throw e;
        if (optIn) {
          // The account already exists at this point, so a failed opt-in must not read as a failed sign-up.
          await subscribe({
            data: {
              email: form.email.trim(),
              phone: form.phone.trim() || null,
              fullName: form.name.trim() || null,
              source: "signup",
            },
          }).catch(() => undefined);
        }
        if (!data.session)
          setNotice("Check your inbox to confirm your email, then come back here.");
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (e) throw e;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    setError(null);
    setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError("Type your email above first, then tap “Forgot password?”.");
      return;
    }
    const { error: e } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (e) setError(e.message);
    else setNotice("If that email has an account, a reset link is on its way.");
  }

  return (
    <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-4 pb-24 pt-32 sm:px-6 sm:pt-40 lg:grid-cols-2">
      <Reveal>
        <p className="eyebrow text-muted-foreground">Your account</p>
        <h1 className="display-lg mt-4 text-[clamp(2.25rem,6vw,4rem)] text-ink">
          Track every order. Reach a human in one tap.
        </h1>
        <p className="mt-6 max-w-md text-lg text-muted-foreground">
          Create an account with the same email you used at checkout and every past order appears
          here automatically — with live delivery progress.
        </p>
        <div className="mt-8 space-y-3">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-2xl border border-ink/10 bg-card px-5 py-4 transition-colors hover:border-ink"
          >
            <span className="text-sm font-semibold text-ink">WhatsApp us</span>
            <span className="text-sm text-muted-foreground">{WHATSAPP_DISPLAY}</span>
          </a>
        </div>
      </Reveal>

      <Reveal delay={120} from="right">
        <div className="theme-fixed rounded-[32px] border border-ink/10 bg-ink p-7 text-paper sm:p-9">
          <h2 className="eyebrow text-primary">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h2>

          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && form.email && form.password.length >= 6) void submit();
            }}
          >
            {mode === "signup" ? (
              <>
                <input
                  className={field}
                  placeholder="Full name"
                  aria-label="Full name"
                  autoComplete="name"
                  maxLength={80}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Phone number"
                  aria-label="Phone number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={24}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </>
            ) : null}
            <input
              className={field}
              type="email"
              placeholder="Email"
              aria-label="Email"
              autoComplete="email"
              maxLength={160}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              className={field}
              type="password"
              placeholder="Password"
              aria-label="Password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              maxLength={100}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            {mode === "signup" ? (
              <label className="flex items-start gap-3 rounded-2xl bg-paper/5 p-4 text-xs text-paper/75">
                <input
                  type="checkbox"
                  checked={optIn}
                  onChange={(e) => setOptIn(e.target.checked)}
                  className="mt-0.5 size-4 accent-[oklch(0.86_0.176_92)]"
                />
                <span>
                  Keep me posted about new arrivals, price drops and promos on WhatsApp and email.
                </span>
              </label>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-[oklch(0.72_0.17_15)]">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="text-sm text-primary">
                {notice}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy || !form.email || form.password.length < 6}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-sm font-bold tracking-[0.12em] text-ink uppercase transition-transform duration-300 hover:scale-[1.02] disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {mode === "signup" ? "Create account" : "Sign in"}
            </button>

            {mode === "signin" ? (
              <button
                type="button"
                onClick={() => void forgotPassword()}
                className="min-h-11 w-full text-xs font-semibold tracking-[0.14em] text-paper/60 uppercase hover:text-primary"
              >
                Forgot password?
              </button>
            ) : null}

            <button
              type="button"
              onClick={() =>
                lovable.auth.signInWithOAuth("google", {
                  redirect_uri: `${window.location.origin}/account`,
                })
              }
              className="w-full rounded-full border border-paper/25 py-4 text-sm font-semibold text-paper transition-colors hover:bg-paper hover:text-ink"
            >
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
              className="min-h-11 w-full text-xs font-semibold tracking-[0.14em] text-paper/50 uppercase hover:text-primary"
            >
              {mode === "signup"
                ? "Already have an account? Sign in"
                : "New here? Create an account"}
            </button>
          </form>
        </div>
      </Reveal>
    </div>
  );
}

/* ---------------- signed in ---------------- */

function OrdersView({ email }: { email: string }) {
  const queryClient = useQueryClient();
  const fetchOrders = useServerFn(getMyOrders);
  const subscribe = useServerFn(joinUpdatesList);

  const orders = useQuery({ queryKey: ["my-orders"], queryFn: () => fetchOrders() });

  const optIn = useMutation({
    mutationFn: () => subscribe({ data: { email, phone: null, fullName: null, source: "footer" } }),
    onSuccess: () => toast.success("You're on the list — we'll keep you posted."),
  });

  const money = useMemo(
    () =>
      new Intl.NumberFormat("en-GH", {
        style: "currency",
        currency: "GHS",
        maximumFractionDigits: 0,
      }),
    [],
  );

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
  }

  const list = orders.data ?? [];

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted-foreground">Signed in as {email}</p>
          <h1 className="display-lg mt-3 text-[clamp(2rem,5vw,3.25rem)] text-ink">Your orders</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-xs font-bold tracking-[0.12em] text-ink uppercase"
          >
            <MessageCircle className="size-3.5" /> Message us
          </a>
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-3 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:border-ink"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </div>

      {orders.isLoading ? (
        <div className="mt-16 grid place-items-center">
          <Loader2 className="size-5 animate-spin text-ink/40" />
        </div>
      ) : orders.isError ? (
        <div
          role="alert"
          className="mt-12 rounded-[32px] border border-ink/10 bg-card p-10 text-center"
        >
          <h2 className="text-xl font-extrabold tracking-[-0.03em] text-ink">
            We couldn't load your orders
          </h2>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
            Your orders are safe — this is just a connection hiccup.
          </p>
          <button
            type="button"
            onClick={() => void orders.refetch()}
            className="mt-6 rounded-full bg-ink px-6 py-3 text-xs font-bold tracking-[0.12em] text-paper uppercase"
          >
            Try again
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="mt-12 rounded-[32px] border border-ink/10 bg-card p-10 text-center">
          <PackageCheck className="mx-auto size-8 text-ink/30" />
          <h2 className="t-sub mt-4 text-ink">You haven't ordered yet</h2>
          <p className="t-secondary mx-auto mt-2 max-w-sm text-muted-foreground">
            When you do, it shows up here with a progress bar from Paid to Delivered. Orders made
            with this email ({email}) appear automatically.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              to="/shop"
              className="t-secondary inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-bold text-ink"
            >
              Browse the shop
            </Link>
            <Link
              to="/finder"
              className="t-secondary inline-flex min-h-12 items-center rounded-full border border-ink/15 px-6 font-semibold text-ink"
            >
              Help me choose
            </Link>
          </div>
          <button
            type="button"
            onClick={() => optIn.mutate()}
            disabled={optIn.isPending}
            className="t-secondary mt-4 inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 disabled:opacity-40"
          >
            Tell me when new phones arrive
          </button>
        </div>
      ) : (
        <div className="mt-10 space-y-5">
          {list.map((o) => {
            const step = orderStepIndex(o.status);
            const cancelled = o.status === "cancelled";
            return (
              <article key={o.id} className="rounded-3xl border border-ink/10 bg-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      {o.orderNumber}
                    </p>
                    <p className="mt-1 text-lg font-extrabold tracking-[-0.03em] text-ink">
                      {statusLabel(o.status)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {o.paymentStatus === "paid" ? "Paid" : "Payment " + o.paymentStatus}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-ink">{money.format(o.totalGhs)}</p>
                </div>

                {!cancelled ? (
                  <div className="mt-6 flex gap-1.5">
                    {ORDER_STEPS.map((s, i) => (
                      <div key={s} className="flex-1">
                        <div
                          className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-ink/10"}`}
                        />
                        <p className="mt-2 text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                          {statusLabel(s)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 rounded-2xl bg-ink/5 p-4 text-xs text-muted-foreground">
                    This order was cancelled. Message us on WhatsApp if that looks wrong.
                  </p>
                )}

                <ul className="mt-6 space-y-3 border-t border-ink/10 pt-5">
                  {o.items.map((it, i) => (
                    <li key={i} className="flex items-center gap-3">
                      {it.imageUrl ? (
                        <img
                          src={it.imageUrl}
                          alt=""
                          className={`size-12 rounded-xl bg-muted ${imageFit(it.imageUrl, "p-0.5")}`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="size-12 rounded-xl bg-ink/5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{it.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {it.options ? `${it.options} · ` : ""}Qty {it.quantity}
                        </p>
                      </div>
                      <p className="text-sm text-ink">{money.format(it.price * it.quantity)}</p>
                    </li>
                  ))}
                </ul>

                <p className="mt-5 text-xs text-muted-foreground">
                  Delivering to {o.address}
                  {o.city ? `, ${o.city}` : ""}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-14 flex flex-wrap gap-2 text-xs font-semibold tracking-[0.1em] uppercase">
        <a
          href={TIKTOK_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-ink/15 px-4 py-2 text-ink hover:border-ink"
        >
          TikTok
        </a>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-ink/15 px-4 py-2 text-ink hover:border-ink"
        >
          Instagram
        </a>
      </div>
    </div>
  );
}
