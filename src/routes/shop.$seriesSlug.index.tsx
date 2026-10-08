import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { RouteError } from "@/components/site/RouteError";
import { Reveal } from "@/components/motion/Reveal";
import { DeviceCard } from "@/components/site/CatalogCards";
import { getSeries } from "@/lib/catalog.functions";

export const Route = createFileRoute("/shop/$seriesSlug/")({
  loader: async ({ params }) => {
    const detail = await getSeries({ data: { slug: params.seriesSlug } });
    if (!detail) throw notFound();
    return detail;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.series.name ?? "Series";
    const title = `${name} — New & UK Used | M.tech Electronics`;
    const description =
      loaderData?.series.tagline ??
      `Every ${name} model we stock, brand new or bench-checked UK used, priced in cedis.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-40 text-center">
      <h1 className="display-lg text-3xl text-ink">We don't stock that series.</h1>
      <Link
        to="/shop"
        className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-bold text-paper"
      >
        Back to the shop
      </Link>
    </div>
  ),
  errorComponent: () => (
    <RouteError message="That page didn't load. Check your connection and try again." />
  ),
  component: SeriesPage,
});

function SeriesPage() {
  const { series, devices } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <Link
          to="/shop"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase transition-colors hover:text-ink"
        >
          <ChevronLeft className="size-3.5" /> All series
        </Link>
        <h1 className="display-lg mt-5 text-[clamp(2.25rem,6vw,4.5rem)] text-ink">{series.name}</h1>
        {series.tagline ? (
          <p className="mt-4 max-w-xl text-base text-muted-foreground">{series.tagline}</p>
        ) : null}
      </Reveal>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {devices.map((d, i) => (
          <Reveal key={d.id} delay={(i % 4) * 80} from="scale">
            <DeviceCard device={d} seriesSlug={series.slug} headingLevel="h2" />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
