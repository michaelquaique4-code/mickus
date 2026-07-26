import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic, Parallax } from "@/components/motion/Parallax";
import { ProductCard } from "@/components/site/ProductCard";
import { formatNaira, getProduct, products } from "@/lib/products";
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/shop/$slug")({
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Device not found | M.tech" }, { name: "robots", content: "noindex" }],
      };
    }
    const { product } = loaderData;
    const title = `${product.name} | M.tech Electronics`;
    return {
      meta: [
        { title },
        { name: "description", content: `${product.tagline} ${product.story}`.slice(0, 155) },
        { property: "og:title", content: title },
        { property: "og:description", content: product.tagline },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData();
  const { add } = useCart();
  const related = products.filter((p) => p.slug !== product.slug).slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-muted-foreground uppercase transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Back to shop
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <Parallax speed={0.06}>
          <div className="overflow-hidden rounded-[36px] border border-ink/10 bg-muted">
            <img
              src={product.image}
              alt={product.name}
              width={1024}
              height={1024}
              className="aspect-square w-full object-cover"
            />
          </div>
        </Parallax>

        <div className="lg:sticky lg:top-32 lg:self-start">
          <Reveal>
            <span className="sticker">
              {product.condition === "new" ? "Brand new · sealed" : "UK used · graded"}
            </span>
            <h1 className="display-lg mt-5 text-[clamp(2rem,5vw,3.5rem)] text-ink">{product.name}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{product.tagline}</p>

            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold tracking-[-0.04em] text-ink">
                {formatNaira(product.price)}
              </span>
              {product.compareAt ? (
                <span className="text-base text-muted-foreground line-through">
                  {formatNaira(product.compareAt)}
                </span>
              ) : null}
            </div>

            <p className="mt-6 max-w-prose text-base text-ink/80">{product.story}</p>

            <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-ink/10 bg-ink/10">
              {product.specs.map((spec: { label: string; value: string }) => (
                <div key={spec.label} className="bg-paper p-4">
                  <dt className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                    {spec.label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button
                  type="button"
                  onClick={() => add(product.slug)}
                  className="rounded-full bg-primary px-8 py-4 text-sm font-bold tracking-[0.12em] text-ink uppercase"
                >
                  Add to bag
                </button>
              </Magnetic>
              <Link
                to="/cart"
                className="rounded-full border border-ink/20 px-8 py-4 text-sm font-bold tracking-[0.12em] text-ink uppercase transition-colors hover:border-ink"
              >
                Go to checkout
              </Link>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              {product.stock} in stock · nationwide delivery in 1–3 working days · payment secured by
              Paystack
            </p>
          </Reveal>
        </div>
      </div>

      <section className="mt-24">
        <h2 className="display-lg text-[clamp(1.5rem,3.5vw,2.5rem)] text-ink">Also on the bench</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((item, i) => (
            <Reveal key={item.slug} delay={i * 80} from="scale">
              <ProductCard product={item} />
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}