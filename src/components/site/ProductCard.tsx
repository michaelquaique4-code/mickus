import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { formatNaira, type Product } from "@/lib/products";
import { useCart } from "@/lib/cart";

const accentBg: Record<Product["accent"], string> = {
  supernova: "bg-supernova",
  magenta: "bg-magenta",
  vividblue: "bg-vividblue",
  turquoise: "bg-turquoise",
  salmon: "bg-salmon",
};

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        setTilt({
          x: ((e.clientY - rect.top) / rect.height - 0.5) * -6,
          y: ((e.clientX - rect.left) / rect.width - 0.5) * 6,
        });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="group relative flex flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-card"
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: "transform 500ms cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      <Link
        to="/shop/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-square overflow-hidden bg-muted"
      >
        <span
          className={`absolute inset-x-0 top-0 z-10 h-1 ${accentBg[product.accent]} origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100`}
        />
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width={1024}
          height={1024}
          className="size-full object-cover transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
        />
        <span className="sticker absolute left-4 top-4">
          {product.condition === "new" ? "Brand new" : "UK used"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <Link to="/shop/$slug" params={{ slug: product.slug }}>
            <h3 className="text-base font-bold tracking-[-0.02em] text-ink">{product.name}</h3>
          </Link>
          <span className="shrink-0 text-sm font-extrabold tracking-[-0.02em] text-ink">
            {formatNaira(product.price)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{product.tagline}</p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => add(product.slug)}
            className="flex-1 rounded-full bg-ink py-2.5 text-xs font-bold tracking-[0.14em] text-paper uppercase transition-colors duration-300 hover:bg-primary hover:text-ink"
          >
            Add to bag
          </button>
          <Link
            to="/shop/$slug"
            params={{ slug: product.slug }}
            className="rounded-full border border-ink/15 px-4 py-2.5 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}