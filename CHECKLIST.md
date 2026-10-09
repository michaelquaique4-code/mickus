# M.tech website — checklist

Status as of 2026-10-08 (sixth pass: sections 2 to 5). `[x]` done in code, `[ ]` still to do. Everything left is either a setting only you can change, content only you have, or a test that needs the live services.

## 1. Before going live (needs you)

- [x] **Live (verified 8 Oct):** the catalogue migration is applied. The shop lists 121 devices across iPhone 18 to XR, Apple Watch, iPad, MacBook and AirPods.
- [ ] **Still to run:** `20261008010000_iphone_18_owner_prices.sql`. The iPhone 18 Pro Max page still says "Ask us for a price", which means your real prices are not loaded yet.
- [ ] For reference, the migrations in order:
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
- [x] Link previews: every page now has a branded share image (`public/og-image.jpg`, 1200x630) with an absolute URL. Check it on your real domain by pasting a link into WhatsApp. Regenerate with `python scripts/make_og_image.py`.
- [ ] Confirm every claim on the site is true: 42-point check, 12-month and 3-month cover, same-day payout, 98% buy again, 6,100+ delivered.

## 2b. Review the new catalogue (after the migration is applied)

- [ ] Open `catalogue/price-review.csv`. Every price is an **estimate**: `jiji` = median of public Jiji Ghana asking prices (41 prices), `derived` = formula from US launch price x exchange rate x age (103 prices). The SKU starts with `EST-J-` or `EST-D-` so you can find them in the admin.
- [ ] Set real prices and **stock** for the models you actually sell. New variants start at stock 0, so customers see "Ask if it's in stock" (opens WhatsApp) until you add stock.
- [ ] No price yet (shown as "Ask us for a price"): iPhone 17e, iPhone 18 Pro Max, iPhone Duo. Apple hasn't shown their US prices and no Ghana listings exist yet.
- [ ] MacBooks are listed at base storage only (chip and memory change the price far more than storage). Add other configurations in the admin if you stock them.
- [ ] Check the 18-series release dates (September 2026 is approximate) and the Apple Watch Series 12 / Ultra 4 / AirPods 5 / AirPods Max 2 entries; they come from Apple's own pages but their launch prices are from the researcher's notes (see `price_verified` in `catalogue/apple-other-lines.json`).
- [ ] Apple's images are copyrighted. You chose to use them; keep a note of the source (Apple support "identify" pages) in case of a takedown request.
- [ ] AirPods Max, AirPods Max (USB-C) and AirPods Pro (1st generation) have no image. Apple's pages now show only the new AirPods Max 2, and I won't show a different model's picture. Upload your own photo in the admin, or send me one.

## 2c. Trade-in (Apple's values in cedis)

- [ ] After the migration, test a quote for an iPhone 15 Pro Max: Apple's "up to US$455" x 11.82 = about GH₵5,380 for a top-condition phone, before your cash/credit rate.
- [ ] Decide whether Apple's US values are generous enough for Ghana. They sit well below local resale prices (a used 15 Pro Max sells around GH₵8,800), so offers may look low. To lift them, edit `apple_benchmark_usd` per model in the admin, or set the cash-out and store-credit rates to 1.0.
- [ ] Apple has no published value for iPhone 17e, 18 Pro, 18 Pro Max or Duo yet, so they are not in the trade-in list.
- [ ] iPad, MacBook and AirPods have no per-model Apple values (Apple only gives one "up to" figure per Mac family, and none for iPad), so they are not in the trade-in list.

## 3. Still open (optional)

- [ ] Replace the in-memory rate limiter with edge or database rate limiting if abuse shows up. (It is a speed bump per server instance, not a full defence. Only worth doing if you see spam.)
- [x] Automated tests: 26 now (`npm test`). They cover the product finder (14) and checkout totals and payment verification (12): delivery fee added, over-stock refused, wrong amount or currency rejected, abandoned payments stay pending, stock taken only once. I broke the code on purpose to confirm the tests catch it.
- [ ] More tests worth adding later: the Paystack webhook signature check, trade-in pricing, and the cart.
- [ ] Load a licensed webfont if you want the exact SF Pro / Helvetica Neue look on every device. This needs a licence you buy, so I can't do it. Windows and Android now fall back to Segoe UI / Roboto.

## 4. Re-test after changes

Tested by me on 8 Oct against the running site (desktop and a 375px phone) with an automated accessibility scanner (axe, WCAG A/AA + best practice):

- [x] **Accessibility scan:** 0 violations on 13 pages (home, shop, series, device, bag/checkout, account, sign-in, about, contact, privacy, delivery, finder, 404). I fixed what it found: low-contrast text, invalid list markup, skipped heading levels.
- [x] **Phone width (375px):** no sideways scroll on any page tested; tap targets enlarged to 44px (footer links, logo, toggles, "See everything").
- [x] **Home:** header readable on the dark hero, stats count up to 42 / 6,100+ / 98%, follow cards link to your TikTok and Instagram.
- [x] **Shop to device:** choices reset when you switch models; colour picker works.
- [x] **Bag drawer:** opens, focuses inside, locks page scroll, Escape closes it, nothing inside is focusable when closed, + stops at the stock limit.
- [x] **Checkout form:** Pay stays disabled until the details are valid, autofill hints set, total = subtotal + GH₵60.
- [x] 404 page, privacy and delivery pages render and pass the scan.

**Needs you (I can't test these here)**

- [ ] **Trade-in, all four steps** and **Finder, real answers**: both need your server secret (`SUPABASE_SERVICE_ROLE_KEY`) which isn't on my machine. Try them on the live site.
- [ ] **Sign-in, forgot password (a real email arrives), orders list.**
- [ ] **Admin (signed in as staff):** a customer account is turned away from `/admin/*`; staff can open Overview, Products, Trade-in, Contacts; saving pricing rules works.
- [ ] **A real payment** end to end (see section 1).
- [ ] **Reduce motion:** switch it on in your device settings and confirm tilt, magnetic buttons, count-up and slide-ins stop. The code respects it, but I can't toggle it from here.
- [ ] **Screen reader:** a quick pass with VoiceOver or TalkBack on checkout.

## 1c. Help me choose: keywords and search (branch `finder-search`)

- [x] Understands model names ("iphone 15 pro max", "15 promax", "iphone15pro", "iPhone 16e", "macbook air m2", "airpods pro 2", "apple watch ultra 2", "ipad 10"), storage ("256gb", "1tb"), eSIM / physical SIM, colour, and typos ("iphne", "macbok", "ifone").
- [x] Keeps "iPhone 15" apart from "15 Pro" and "16" apart from "16e"; a size like "512gb" is no longer read as a GH₵512 budget.
- [x] Shows items you list but don't have on the shelf, last, tagged "Ask if available" with an **Ask on WhatsApp** button (before, they were hidden, so most searches found nothing). In-stock items always come first.
- [x] If nothing fits, it says what it loosened (the budget, then the model) instead of showing nothing.
- [x] Shows chips of what it understood ("iPhone 15 Pro Max", "256GB", "Under GH₵9,000").
- [x] The smart (AI) matcher can no longer recommend something outside the budget, condition or model asked for.
- [x] Tested: 92 automated tests (44 new, including a stand-in for the whole Apple catalogue), and ~20 real searches in the browser against the live catalogue on desktop and phone.
- [ ] **Needs you:** the smart (AI) path needs the `LOVABLE_API_KEY` on the server, which I can't use here, so only the rules path was tested live. Try three searches on the live site.

## 4b. Simple mode (branch `simple-mode`)

Built: shop with bottom tabs on phones (header + Menu + bag), new Home, Help, plain-words checkout, Light/Dark/Auto, Reduce motion, undo in the bag. Owner's **Simple view** at `/admin/simple` (Home, Orders, Stock, Trade-ins, People) over the same data as the full console, with "Open the full system" and a "Simple view" button in the full console. Signing in lands on whichever you used last (Simple by default). Word list: `docs/simple-mode-words.md`.

**Needs you (I can't sign in as staff)**

- [ ] Sign in as staff and try the Simple view on your phone: Mark an order as sent then Undo; change a stock number; Accept/Decline a trade-in then Undo; WhatsApp buttons open the right chat.
- [ ] Check Light and Dark on the shop and Simple view; try Reduce motion.
- [ ] Merge the `simple-mode` branch when happy.

## 5. Housekeeping

- [x] Typecheck, lint (0 errors), 26 tests and production build pass; `npm audit`: 0 vulnerabilities.
- [x] Line endings fixed (`.gitattributes`); code formatted with Prettier.
- [x] README, `.env.example`, `robots.txt` and `/sitemap.xml` added.
- [x] Earlier work merged into `main` (pull requests #1 and #3).
- [x] **Automatic checks on GitHub** (`.github/workflows/ci.yml`): every pull request now runs types, lint, tests, build and a security audit. Turn on "Require status checks" for `main` in GitHub settings if you want a failing check to block merging.
- [x] Lovable can overwrite `main` from an old copy (it did once). Before editing in Lovable, check it has pulled the latest from GitHub.
- [ ] Merge the `product-finder` branch (finder, tests, share image, accessibility fixes, CI) and let the new checks run on it.
- [ ] Run `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` before each deploy (CI now does this on pull requests).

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

**Sixth pass (2026-10-08): sections 2 to 5**

- [x] Branded share image on every page (absolute URL, 1200x630).
- [x] 12 tests for checkout and payment verification, proven to catch regressions (26 total).
- [x] Accessibility: 0 axe violations on 13 pages; contrast, list structure, heading order and 44px tap targets fixed.
- [x] GitHub Actions checks on every pull request.
- [x] Browser re-test of home, shop, bag, checkout, 404 and legal pages on desktop and phone.
