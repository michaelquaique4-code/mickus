"""Builds the migration that loads the owner's real iPhone 18 Pro / Pro Max prices (catalogue/iphone-18-prices.json)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "catalogue" / "iphone-18-prices.json").read_text(encoding="utf-8"))
label = lambda gb: f"{gb // 1024}TB" if gb >= 1024 else f"{gb}GB"
q = lambda s: "'" + str(s).replace("'", "''") + "'"

rows = []
for v in data["variants"]:
    sku = f"SUP-{v['device']}-{label(v['gb'])}-{v['sim']}-{v['colour'].lower()}"
    rows.append(f"({q(v['device'])}, {q(label(v['gb']))}, {v['gb']}, {q(v['sim'])}, {q(v['colour'])}, {v['price']}, {q(sku)})")
values = ",\n  ".join(rows)
sizes = sorted({(v["device"], label(v["gb"])) for v in data["variants"]})
sized = ", ".join(f"({q(d)}, {q(s)})" for d, s in sizes)

sql = f"""-- Real iPhone 18 Pro / Pro Max prices from the shop owner's lists (see catalogue/iphone-18-prices.json).
-- Run after 20261008000000_apple_catalogue_2019_2026.sql. Safe to run more than once: re-running updates prices.
-- Sizes the lists do not price (18 Pro 1TB and 2TB) keep their EST- estimates.

-- 1. Remove the estimated variants for sizes that now have real prices.
DELETE FROM public.variants v
USING public.devices d, public.series s, (VALUES {sized}) AS t(device_slug, storage_label)
WHERE v.device_id = d.id AND d.series_id = s.id AND s.slug = 'iphone-18'
  AND d.slug = t.device_slug AND v.storage_label = t.storage_label AND v.sku LIKE 'EST-%';

-- 2. Add the real variants (brand new, 1 unit in stock each).
INSERT INTO public.variants (device_id, condition, storage_label, storage_gb, sim_type, model_variant, price_ghs, stock_quantity, sku, is_active)
SELECT d.id, 'new', v.storage_label, v.storage_gb, v.sim, v.colour, v.price, {data['stock_each']}, v.sku, true
FROM (VALUES
  {values}
) AS v(device_slug, storage_label, storage_gb, sim, colour, price, sku)
JOIN public.series s ON s.slug = 'iphone-18'
JOIN public.devices d ON d.series_id = s.id AND d.slug = v.device_slug
WHERE NOT EXISTS (SELECT 1 FROM public.variants x WHERE x.device_id = d.id AND x.sku = v.sku);

-- 3. On a re-run, keep prices current without touching stock you have since edited.
UPDATE public.variants x SET price_ghs = v.price
FROM (VALUES
  {values}
) AS v(device_slug, storage_label, storage_gb, sim, colour, price, sku)
WHERE x.sku = v.sku AND x.price_ghs <> v.price;
"""
dest = ROOT / "supabase" / "migrations" / "20261008010000_iphone_18_owner_prices.sql"
dest.write_text(sql, encoding="utf-8", newline="\n")
print("wrote", dest.name, len(rows), "variants")
