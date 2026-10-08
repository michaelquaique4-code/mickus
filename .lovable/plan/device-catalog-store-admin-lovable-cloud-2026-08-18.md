# Device Catalog + Store Admin (Lovable Cloud)

Replaces the demo catalog with a real, database-backed Apple-style store in GH₵, plus an admin console for pricing, stock, images and orders.

## What you get

**Shop**

- `/shop` — grid of series cards (iPhone 17 → XR, Apple Watch, iPad, PlayStation 5), each with a live price range from in-stock variants.
- `/shop/{series}` — model cards for that series with their own price ranges.
- `/shop/{series}/{model}` — Apple-style product page: sticky image gallery on the left, selectors on the right (Condition → Model → Storage → SIM, each hidden when only one option exists), live price straight from the matching variant row, quantity stepper, stock status, warranty note and spec sheet. Invalid combinations are disabled and the nearest valid one auto-selects. Sticky Add-to-Cart bar on mobile.
- Cart drawer from the fixed nav (kept, rewired to variants) with line items, options, qty and running total.

**Checkout & orders**

- Contact/delivery details → order summary → Paystack payment (card + MTN MoMo / Telecel / AirtelTigo).
- Payment is initialised and verified server-side; on success the order is marked paid, stock decrements on the purchased variants, and a confirmation page shows the order number.
- Every order stored with items, prices at purchase, contact details and payment status.

**Admin** (separate from the trade-in console, which stays at its current URL)

- `/admin` login (existing staff accounts; no public sign-up) and `/admin/dashboard`.
- Manage series (add/remove/reorder/rename), models (name, description, specs), and variants — every condition/model/storage/SIM row priced and stocked individually.
- Image uploads to Cloud Storage, gallery reordering, images attached to a model or a specific variant.
- Orders list with customer, items, status and payment status; order status editable.
- All edits appear on the live site immediately.
- Small "Admin" link at the bottom of the footer.

**Seed data**

- Every model and variant from your list, exact GH₵ prices, stock 5, placeholder images you can replace in the admin panel.

## Removed

- The old demo catalog (`src/lib/products.ts`, Naira pricing, old product cards/routes). Prices site-wide become GH₵.

## Technical notes

- Tables: `series`, `devices`, `variants` (condition, model_variant, storage_gb, sim_type, price_ghs, stock, sku), `product_images`, `orders`, `order_items`. Public read via narrow `anon` SELECT policies; all writes admin-only through `private.has_role`/`is_staff`, consistent with existing tables. GRANTs included per table.
- Catalog reads come from public server functions (publishable key), so shop pages stay SSR-friendly and shareable with real OG tags.
- Paystack: `initialize` and `verify` run in server functions; a `/api/public/webhooks/paystack` route with signature verification handles async confirmation. Stock decrement and order finalisation happen once, server-side.
- Storage bucket `product-images` (public read, admin write) with signed uploads from the dashboard.
- Existing header/footer, fixed-nav behaviour, brand tokens, Reveal/Parallax animations and SF Pro stack all reused unchanged.

## Needed from you

Your Paystack **public key** and **secret key** (test keys are fine to start) — I'll ask for the secret via the secure secrets prompt when I get there.

TEST SECRET KEY: sk_test_420bf6714efc4fca2799ca6522d792817875cddf
