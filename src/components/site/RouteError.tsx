import { Link, useRouter } from "@tanstack/react-router";

/** Error state for data routes: say what happened, then give a way forward. */
export function RouteError({ message }: { message: string }) {
  const router = useRouter();
  return (
    <div role="alert" className="mx-auto max-w-2xl px-6 py-40 text-center">
      <p className="text-lg text-muted-foreground">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => void router.invalidate()}
          className="min-h-11 rounded-full bg-ink px-6 py-3 text-sm font-bold tracking-[0.1em] text-paper uppercase"
        >
          Try again
        </button>
        <Link
          to="/shop"
          className="inline-flex min-h-11 items-center rounded-full border border-ink/15 px-6 py-3 text-sm font-bold tracking-[0.1em] text-ink uppercase hover:border-ink"
        >
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
