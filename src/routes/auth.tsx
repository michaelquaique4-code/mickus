import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { MtechMark } from "@/components/brand/MtechMark";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { denied?: boolean } =>
    search.denied === true || search.denied === "true" ? { denied: true } : {},
  head: () => ({
    meta: [
      { title: "Team sign in — M.tech Electronics" },
      { name: "description", content: "Sign in to the M.tech recommerce console." },
      { property: "og:title", content: "Team sign in — M.tech Electronics" },
      { property: "og:description", content: "Staff access to the M.tech recommerce console." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const inputClass =
  "w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-sm text-paper placeholder:text-paper/40 outline-none focus:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const { denied } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    denied ? "That account doesn't have staff access. Ask an admin to add your role." : null,
  );

  useEffect(() => {
    // Send people who are already signed in on to the console; the console re-checks their role,
    // and bounces non-staff back here with ?denied, so skip the redirect in that case to avoid a loop.
    if (denied) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: "/admin/recommerce" });
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) navigate({ to: "/admin/recommerce" });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, denied]);

  async function submit() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === "signup") {
        const { data, error: e } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim() },
          },
        });
        if (e) throw e;
        if (!data.session) setMessage("Check your email to confirm your account.");
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (e) throw e;
        if (denied) navigate({ to: "/admin/recommerce", search: {} });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    setError(null);
    setMessage(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Type your email above first, then tap “Forgot password?”.");
      return;
    }
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (e) setError(e.message);
    else setMessage("If that email has an account, a reset link is on its way.");
  }

  async function google() {
    setError(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result?.error) throw result.error;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in failed. Please try again.");
    }
  }

  return (
    <section className="theme-fixed flex min-h-screen items-center justify-center bg-ink px-4 py-32 text-paper">
      <div className="w-full max-w-md rounded-[32px] border border-paper/12 bg-paper/5 p-8 backdrop-blur-xl">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-ink">
          <MtechMark className="h-5 w-auto" />
        </span>
        <h1 className="display-lg mt-6 text-[clamp(1.8rem,5vw,2.5rem)]">
          {mode === "signin" ? "Welcome back." : "Create your team account."}
        </h1>
        <p className="mt-3 text-sm text-paper/60">Staff access to the recommerce console.</p>

        <form
          className="mt-8 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && email && password.length >= 6) void submit();
          }}
        >
          {mode === "signup" ? (
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              aria-label="Full name"
              autoComplete="name"
              maxLength={80}
              className={inputClass}
            />
          ) : null}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            maxLength={255}
            className={inputClass}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            maxLength={100}
            className={inputClass}
          />

          {error ? (
            <p role="alert" className="text-sm text-[oklch(0.72_0.17_15)]">
              {error}
            </p>
          ) : null}
          {message ? (
            <p role="status" className="text-sm text-primary">
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy || !email || password.length < 6}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-ink disabled:opacity-40"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {mode === "signin" ? "Sign in" : "Create account"}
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
            onClick={() => void google()}
            className="inline-flex w-full items-center justify-center rounded-full border border-paper/25 px-6 py-3 text-sm font-semibold text-paper transition-colors hover:bg-paper hover:text-ink"
          >
            Continue with Google
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="min-h-11 w-full text-xs font-semibold tracking-[0.14em] text-paper/50 uppercase hover:text-primary"
          >
            {mode === "signin" ? "Need an account?" : "Already have one? Sign in"}
          </button>
        </form>
      </div>
    </section>
  );
}
