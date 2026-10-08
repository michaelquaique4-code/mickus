import { createFileRoute, Link } from "@tanstack/react-router";
import { RouteError } from "@/components/site/RouteError";
import { Reveal } from "@/components/motion/Reveal";
import { SeriesCard } from "@/components/site/CatalogCards";
import { getSeriesList } from "@/lib/catalog.functions";

export const Route = createFileRoute("/shop/")({
  head: () => ({
    meta: [
      { title: "Shop iPhone, Apple Watch, iPad & PS5 | M.tech Electronics" },
      {
        name: "description",
        content:
          "Browse every series we stock — iPhone 17 down to XR, Apple Watch, iPad and PlayStation 5. Brand new and UK used, priced in cedis and delivered.",
      },
      {
        property: "og:title",
        content: "Shop iPhone, Apple Watch, iPad & PS5 | M.tech Electronics",
      },
      {
        property: "og:description",
        content: "Every series on the bench, priced in cedis. Brand new and UK used.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: () => getSeriesList(),
  errorComponent: () => (
    <RouteError message="The catalog didn't load. Check your connection and try again." />
  ),
  component: ShopPage,
});

function ShopPage() {
  const series = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <p className="eyebrow text-muted-foreground">The shop</p>
        <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.25rem,6vw,4.5rem)] text-ink">
          Pick a family. We'll show you every model in it.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground">
          Brand new and UK used, side by side, priced in cedis. Every used unit is opened, tested
          and graded on our bench before it's listed.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {series.map((s, i) => (
          <Reveal key={s.id} delay={(i % 3) * 80} from="scale">
            <SeriesCard series={s} headingLevel="h2" />
          </Reveal>
        ))}
      </div>

      {series.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">
          The catalog is being restocked.{" "}
          <Link to="/contact" className="underline">
            Talk to us
          </Link>{" "}
          and we'll source it.
        </p>
      ) : null}
    </div>
  );
}
