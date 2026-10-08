# M.tech website — checklist

Status as of 2026-10-08 (fifth pass: product finder). `[x]` done in code, `[ ]` still to do. Everything left is either a setting only you can change, content only you have, or a test that needs the live services.

## 1. Before going live (needs you)

- [ ] Run the two new migrations on your Supabase project, in this order:
  - `supabase/migrations/20261005000000_apply_stock_skips_unlimited.sql` (unlimited-stock items stop counting down).
  - `supabase/migrations/20261008000000_apple_catalogue_2019_2026.sql` (121 Apple models, 307 priced variants, Apple images, Apple Trade In values, a new exchange rate of GH₵11.82/US$). Safe to run twice; it never overwrites your existing devices, prices or uploaded images.
- [ ] Set the server secrets from `.env.example` on your host: `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `LOVABLE_API_KEY`, and optionally `SITE_URL`.
- [ ] In the Paystack dashboard, set the webhook URL to `https://<your-domain>/api/public/paystack-webhook`.
- [ ] In Supabase Auth, turn **Confirm email** on (orders are matched by email).
- [ ] In Supabase Auth, add `https://<your-domain>/reset-password` to the allowed redirect URLs (password reset emails link there).
- [ ] Make one real test payment end to end: order created, Paystack paid, webhook fires, order shows paid, stock drops.
- [ ] Test an abandoned payment: it should show "still waiting", not "failed".
- [ ] Confirm the GH₵60 delivery fee is the number you want (`DELIVERY_FEE_GHS` in `src/lib/catalog-types.ts`).
- [ ] Give at least one account the admin or staff role and test the admin console signed in.
- [ ] Test "Forgot password?" on `/account` and `/auth` with a real email.

## 1b. Product finder (Help me choose)

- [ ] Merge the `product-finder` branch, then deploy.
- [ ] Confirm the AI key is available where the site runs. Lovable creates and manages `LOVABLE_API_KEY` for the project itself; on any other host you must set it. Without it the finder still works (plain-rules matching), it just isn't "smart".
- [ ] Test it for real on the live site with 5 questions, for example: _"UK used phone under GHS 8,000"_, _"brand new iPhone around 20,000"_, _"laptop for university"_, _"gift for my dad"_, _"AirPods under 3,000"_. Check the results are in stock, in budget and make sense.
- [ ] The finder only recommends items with stock above 0. Until you add stock to the new catalogue models, it will mostly suggest the iPhone 18 Pro / Pro Max and whatever you already stocked.
- [ ] If answers say "Smart matching is busy", the AI is failing or out of credit. Check Lovable credits. Optional: set `FINDER_MODEL` to try another model (default `openai/gpt-6-astra`; Lovable's docs also list Gemini and Claude models).

## 2. Content only you can supply

- [ ] Add real Instagram/TikTok post URLs to `socialPosts` in `src/components/site/SocialEmbeds.tsx` (until then the home page shows follow cards instead of fake embeds).
- [ ] Decide the brand name: "M.tech Electronics" vs "Mickus Tech Electronics" (still mixed in the hero sticker and footer).
- [ ] Read the new `/privacy` and `/delivery-warranty` pages and correct anything that isn't how you work. They only restate what the site already says.
- [ ] Write a returns / refund policy (the site has none; I didn't invent one).
- [ ] Add real per-model product photos (every model in a family shares one generic image).
- [ ] Add an `og:image` (needs an absolute image URL on your domain) so link previews show a picture.
- [ ] Confirm every claim on the site is true: 42-point check, 12-month and 3-month cover, same-day payout, 98% buy again, 6,100+ delivered.

## 2b. Review the new catalogue (after the migration is applied)

- [ ] Open `catalogue/price-review.csv`. Every price is an **estimate**: `jiji` = median of public Jiji Ghana asking prices (41 prices), `derived` = formula from US launch price x exchange rate x age (103 prices). The SKU starts with `EST-J-` or `EST-D-` so you can find them in the admin.
- [ ] Set real prices and **stock** for the models you actually sell. New variants start at stock 0, so customers see "Ask if it's in stock" (opens WhatsApp) until you add stock.
- [ ] No price yet (shown as "Ask us for a price"): iPhone 17e, iPhone 18 Pro Max, iPhone Duo. Apple hasn't shown their US prices and no Ghana listings exist yet.
- [ ] MacBooks are listed at base storage only (chip and memory change the price far more than storage). Add other configurations in the admin if you stock them.
- [ ] Check the 18-series release dates (September 2026 is approximate) and the Apple Watch Series 12 / Ultra 4 / AirPods 5 / AirPods Max 2 entries; they come from Apple's own pages but their launch prices are from the researcher's notes (see `price_verified` in `catalogue/apple-other-lines.json`).
- [ ] Apple's images are copyrighted. You chose to use them; keep a note of the source (Apple support "identify" pages) in case of a takedown request.
- [ ] AirPods Max, AirPods Max (USB-C) and AirPods Pro (1st generation) have no image yet.

## 2c. Trade-in (Apple's values in cedis)

- [ ] After the migration, test a quote for an iPhone 15 Pro Max: Apple's "up to US$455" x 11.82 = about GH₵5,380 for a top-condition phone, before your cash/credit rate.
- [ ] Decide whether Apple's US values are generous enough for Ghana. They sit well below local resale prices (a used 15 Pro Max sells around GH₵8,800), so offers may look low. To lift them, edit `apple_benchmark_usd` per model in the admin, or set the cash-out and store-credit rates to 1.0.
- [ ] Apple has no published value for iPhone 17e, 18 Pro, 18 Pro Max or Duo yet, so they are not in the trade-in list.
- [ ] iPad, MacBook and AirPods have no per-model Apple values (Apple only gives one "up to" figure per Mac family, and none for iPad), so they are not in the trade-in list.

## 3. Still open (optional)

- [ ] Replace the in-memory rate limiter with edge or database rate limiting if abuse shows up.
- [ ] Add more automated tests. The finder now has 14 (`npm test`); next are checkout totals and payment verification.
- [ ] Load a licensed webfont if you want the exact SF Pro / Helvetica Neue look on every device (Windows and Android now fall back to Segoe UI / Roboto).

## 4. Re-test after changes

**Desktop and phone width (375px)**

- [ ] Home: header readable on the dark hero, no sideways scroll, stats count up, follow cards open TikTok and Instagram.
- [ ] Shop → series → device: choices reset when you switch models.
- [ ] Bag drawer: opens, closes with Escape, page behind doesn't scroll, + / − respect stock.
- [ ] Checkout form: Enter submits, autofill works, total = subtotal + delivery.
- [ ] Trade-in: all four steps, booking clears if you change answers.
- [ ] Finder: results, "nothing matches" message, rate-limit message.
- [ ] Sign-in, forgot password, account and orders list.
- [ ] 404 page, error pages (try again button works), `/privacy`, `/delivery-warranty`.

**Admin (signed in as staff)**

- [ ] A customer account is turned away from `/admin/*`.
- [ ] Staff can open Overview, Products, Trade-in, Contacts.
- [ ] Saving pricing rules works; a failed save leaves the old rules active.

**Accessibility**

- [ ] Tab through every page: skip link works, focus is always visible, nothing hidden is focusable.
- [ ] "Reduce motion" turns off tilt, magnetic buttons, count-up and slide-ins.

## 5. Housekeeping

- [x] Typecheck, lint (0 errors) and production build pass.
- [x] `npm audit`: 0 vulnerabilities.
- [x] Line endings fixed (`.gitattributes`); code formatted with Prettier.
- [x] README, `.env.example`, `robots.txt` and `/sitemap.xml` added.
- [x] Changes committed on the `audit-fixes` branch (not pushed).
- [ ] Review the branch, merge it, and push when you're happy.
- [ ] Run `npx tsc --noEmit`, `npm run lint` and `npm run build` before each deploy.

## 6. Done so far

**First audit pass (2026-10-05)**

- [x] Header unreadable on dark hero; sideways scroll on phones; "Electrons" typo.
- [x] Delivery fee shown but not charged; payments only confirmed if the customer came back.
- [x] Paid amount and currency checked; payment references made unguessable; Paystack return URL built by the server.
- [x] Quantity field deleting items; stale and sold-out items in the bag; unlimited stock ignored.
- [x] Device page keeping the previous model's choices.
- [x] Customers able to open admin pages; public subscribe call overwriting details; rate limits added.
- [x] Pricing-rules save and trade-in booking leaving half-saved data.
- [x] Form labels, autofill and Enter-to-submit on login, account, checkout and trade-in.
- [x] Branded 404 and error pages, skip link, reduced-motion support.

**Second pass (2026-10-08)**

- [x] Password reset flow (`/reset-password`, "Forgot password?" links).
- [x] Fake social embeds replaced with real follow cards.
- [x] Privacy and Delivery & warranty pages, linked from the footer.
- [x] Public "Admin" link removed from the header (Staff login stays in the footer).
- [x] Retry buttons on shop error screens; larger tap targets on footer links and auth buttons.
- [x] Product structured data (JSON-LD), `robots.txt`, `/sitemap.xml`.
- [x] Faster shop series query; content now visible without JavaScript; tall sections reveal correctly.
- [x] Windows/Android-friendly font fallbacks; package renamed to `mtech-website`.

**Third pass (2026-10-08)**

- [x] Series and device cards redesigned: light photo surface, watermark number, arrow badge, hover lift (no more black cards).
- [x] Replaced the near-black placeholder iPhone image that every series shared.
- [x] Footer logo mark no longer overlaps the footer text.
- [x] Device photo frame lightened to match the rest of the site.

**Fourth pass (2026-10-08)**

- [x] Apple catalogue 2019 to 2026: 34 iPhones (including iPhone 18 Pro / Pro Max / Duo / 17e / Air), 27 iPads, 32 MacBooks, 15 Apple Watches, 13 AirPods. Verified against Apple's own pages.
- [x] 118 official Apple product images downloaded, compressed to WebP (45.6 MB to 3.4 MB) and wired into cards, product pages, bag, finder and orders.
- [x] Shop cards redesigned for the new images; "Ask if it's in stock" WhatsApp button for unstocked models.
- [x] Trade-in now uses Apple's published Trade In values (US$, converted to cedis at the current rate) for 30 iPhones and 12 Apple Watches; Apple-style questions (turns on? damage? what's broken? Find My off); upgrade price taken from your shop price.
- [x] Real Ghana prices researched from public sites (Jiji): 34 models with data; the rest derived and clearly flagged.
- [x] Migration tested on a local Postgres and proven safe to run twice.
- [x] Real iPhone 18 Pro / Pro Max prices from your lists (new list wins, old list fills gaps), a Colour picker on product pages, and a migration to load them.

**Fifth pass (2026-10-08): product finder**

- [x] Finder reads budget ("under GHS 6,000", "6k", "between 3000 and 5000", "around 10,000"), new / UK used, and category (phone, laptop, watch, tablet, earbuds, console).
- [x] Shortlists stock before the AI sees it (60 best lines instead of the whole catalogue), so it is faster, cheaper and less likely to invent things.
- [x] Never recommends out-of-stock items; shows colour, storage and SIM for each pick.
- [x] Works without the AI: plain-rules fallback when there is no key, no credit, or the AI errors.
- [x] "Tell us on WhatsApp" hand-off that pre-fills what the shopper typed.
- [x] 14 automated tests (budget parsing, ranking, fallback, ignoring made-up AI answers). Run with `npm test`.
