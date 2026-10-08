-- Real iPhone 18 Pro / Pro Max prices from the shop owner's lists (see catalogue/iphone-18-prices.json).
-- Run after 20261008000000_apple_catalogue_2019_2026.sql. Safe to run more than once: re-running updates prices.
-- Sizes the lists do not price (18 Pro 1TB and 2TB) keep their EST- estimates.

-- 1. Remove the estimated variants for sizes that now have real prices.
DELETE FROM public.variants v
USING public.devices d, public.series s, (VALUES ('iphone-18-pro', '256GB'), ('iphone-18-pro', '512GB'), ('iphone-18-pro-max', '1TB'), ('iphone-18-pro-max', '256GB'), ('iphone-18-pro-max', '512GB')) AS t(device_slug, storage_label)
WHERE v.device_id = d.id AND d.series_id = s.id AND s.slug = 'iphone-18'
  AND d.slug = t.device_slug AND v.storage_label = t.storage_label AND v.sku LIKE 'EST-%';

-- 2. Add the real variants (brand new, 1 unit in stock each).
INSERT INTO public.variants (device_id, condition, storage_label, storage_gb, sim_type, model_variant, price_ghs, stock_quantity, sku, is_active)
SELECT d.id, 'new', v.storage_label, v.storage_gb, v.sim, v.colour, v.price, 1, v.sku, true
FROM (VALUES
  ('iphone-18-pro', '256GB', 256, 'physical', 'Glacier', 19300, 'SUP-iphone-18-pro-256GB-physical-glacier'),
  ('iphone-18-pro', '256GB', 256, 'esim', 'Burgundy', 18300, 'SUP-iphone-18-pro-256GB-esim-burgundy'),
  ('iphone-18-pro', '512GB', 512, 'physical', 'Burgundy', 21500, 'SUP-iphone-18-pro-512GB-physical-burgundy'),
  ('iphone-18-pro', '512GB', 512, 'esim', 'Burgundy', 21000, 'SUP-iphone-18-pro-512GB-esim-burgundy'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Silver', 21000, 'SUP-iphone-18-pro-max-256GB-physical-silver'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Glacier', 21000, 'SUP-iphone-18-pro-max-256GB-physical-glacier'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Black', 21000, 'SUP-iphone-18-pro-max-256GB-physical-black'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Black', 19500, 'SUP-iphone-18-pro-max-256GB-esim-black'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Glacier', 19500, 'SUP-iphone-18-pro-max-256GB-esim-glacier'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Burgundy', 21000, 'SUP-iphone-18-pro-max-256GB-esim-burgundy'),
  ('iphone-18-pro-max', '512GB', 512, 'physical', 'Burgundy', 24000, 'SUP-iphone-18-pro-max-512GB-physical-burgundy'),
  ('iphone-18-pro-max', '512GB', 512, 'esim', 'Black', 22000, 'SUP-iphone-18-pro-max-512GB-esim-black'),
  ('iphone-18-pro-max', '1TB', 1024, 'physical', 'Black', 29700, 'SUP-iphone-18-pro-max-1TB-physical-black'),
  ('iphone-18-pro-max', '1TB', 1024, 'esim', 'Burgundy', 29300, 'SUP-iphone-18-pro-max-1TB-esim-burgundy')
) AS v(device_slug, storage_label, storage_gb, sim, colour, price, sku)
JOIN public.series s ON s.slug = 'iphone-18'
JOIN public.devices d ON d.series_id = s.id AND d.slug = v.device_slug
WHERE NOT EXISTS (SELECT 1 FROM public.variants x WHERE x.device_id = d.id AND x.sku = v.sku);

-- 3. On a re-run, keep prices current without touching stock you have since edited.
UPDATE public.variants x SET price_ghs = v.price
FROM (VALUES
  ('iphone-18-pro', '256GB', 256, 'physical', 'Glacier', 19300, 'SUP-iphone-18-pro-256GB-physical-glacier'),
  ('iphone-18-pro', '256GB', 256, 'esim', 'Burgundy', 18300, 'SUP-iphone-18-pro-256GB-esim-burgundy'),
  ('iphone-18-pro', '512GB', 512, 'physical', 'Burgundy', 21500, 'SUP-iphone-18-pro-512GB-physical-burgundy'),
  ('iphone-18-pro', '512GB', 512, 'esim', 'Burgundy', 21000, 'SUP-iphone-18-pro-512GB-esim-burgundy'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Silver', 21000, 'SUP-iphone-18-pro-max-256GB-physical-silver'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Glacier', 21000, 'SUP-iphone-18-pro-max-256GB-physical-glacier'),
  ('iphone-18-pro-max', '256GB', 256, 'physical', 'Black', 21000, 'SUP-iphone-18-pro-max-256GB-physical-black'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Black', 19500, 'SUP-iphone-18-pro-max-256GB-esim-black'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Glacier', 19500, 'SUP-iphone-18-pro-max-256GB-esim-glacier'),
  ('iphone-18-pro-max', '256GB', 256, 'esim', 'Burgundy', 21000, 'SUP-iphone-18-pro-max-256GB-esim-burgundy'),
  ('iphone-18-pro-max', '512GB', 512, 'physical', 'Burgundy', 24000, 'SUP-iphone-18-pro-max-512GB-physical-burgundy'),
  ('iphone-18-pro-max', '512GB', 512, 'esim', 'Black', 22000, 'SUP-iphone-18-pro-max-512GB-esim-black'),
  ('iphone-18-pro-max', '1TB', 1024, 'physical', 'Black', 29700, 'SUP-iphone-18-pro-max-1TB-physical-black'),
  ('iphone-18-pro-max', '1TB', 1024, 'esim', 'Burgundy', 29300, 'SUP-iphone-18-pro-max-1TB-esim-burgundy')
) AS v(device_slug, storage_label, storage_gb, sim, colour, price, sku)
WHERE x.sku = v.sku AND x.price_ghs <> v.price;
