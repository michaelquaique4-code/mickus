import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MtechMark } from "@/components/brand/MtechMark";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set a new password — M.tech Electronics" },
      { name: "description", content: "Choose a new password for your M.tech account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

const inputClass =
  "w-full rounded-2xl border border-paper/20 bg-transparent px-4 py-3 text-base text-paper placeholder:text-paper/40 outline-none focus:border-primary";

function ResetPasswordPage() {
  const navigate = useNavigate();
  // The emailed link signs the person in temporarily; wait until Supabase has processed it.
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
      setChecked(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const mismatch = confirm.length > 0 && password !== confirm;
  const canSubmit = password.length >= 8 && password === confirm && !busy;

  async function submit() {
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) {
      setError(e.message);
      return;
    }
    setDone(true);
    setTimeout(() => navigate({ to: "/account" }), 1800);
  }

  return (
    <section className="theme-fixed flex min-h-screen items-center justify-center bg-ink px-4 py-32 text-paper">
      <div className="w-full max-w-md rounded-[32px] border border-paper/12 bg-paper/5 p-8 backdrop-blur-xl">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-ink">
          <MtechMark className="h-5 w-auto" />
        </span>
        <h1 className="display-lg mt-6 text-[clamp(1.8rem,5vw,2.5rem)]">Set a new password.</h1>

        {done ? (
          <p role="status" className="mt-6 text-sm text-primary">
            Password changed. Taking you to your account…
          </p>
        ) : !checked ? (
          <p role="status" className="mt-6 flex items-center gap-2 text-sm text-paper/60">
            <Loader2 className="size-4 animate-spin" /> Checking your link…
          </p>
        ) : !ready ? (
          <div className="mt-6 text-sm text-paper/70">
            <p>
              This reset link has expired or was already used. Ask for a new one from the sign-in
              page.
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-ink"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) void submit();
            }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (at least 8 characters)"
              aria-label="New password"
              autoComplete="new-password"
              maxLength={100}
              className={inputClass}
            />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type it again"
              aria-label="Confirm new password"
              autoComplete="new-password"
              maxLength={100}
              className={inputClass}
            />
            {mismatch ? (
              <p role="alert" className="text-sm text-[oklch(0.72_0.17_15)]">
                The two passwords don't match yet.
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-[oklch(0.72_0.17_15)]">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-ink disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Save new password
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
