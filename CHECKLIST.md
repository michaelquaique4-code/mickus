# M.tech website — checklist

Status as of 2026-10-08 (third pass). `[x]` done in code, `[ ]` still to do. Everything left is either a setting only you can change, content only you have, or a test that needs the live services.

## 1. Before going live (needs you)

- [ ] Run both new migrations on your Supabase project (`supabase/migrations/20261005000000_apply_stock_skips_unlimited.sql`). Unlimited-stock items otherwise count down when sold.
- [ ] Set the server secrets from `.env.example` on your host: `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `LOVABLE_API_KEY`, and optionally `SITE_URL`.
- [ ] In the Paystack dashboard, set the webhook URL to `https://<your-domain>/api/public/paystack-webhook`.
- [ ] In Supabase Auth, turn **Confirm email** on (orders are matched by email).
- [ ] In Supabase Auth, add `https://<your-domain>/reset-password` to the allowed redirect URLs (password reset emails link there).
- [ ] Make one real test payment end to end: order created, Paystack paid, webhook fires, order shows paid, stock drops.
- [ ] Test an abandoned payment: it should show "still waiting", not "failed".
- [ ] Confirm the GH₵60 delivery fee is the number you want (`DELIVERY_FEE_GHS` in `src/lib/catalog-types.ts`).
- [ ] Give at least one account the admin or staff role and test the admin console signed in.
- [ ] Test "Forgot password?" on `/account` and `/auth` with a real email.

## 2. Content only you can supply

- [ ] Add real Instagram/TikTok post URLs to `socialPosts` in `src/components/site/SocialEmbeds.tsx` (until then the home page shows follow cards instead of fake embeds).
- [ ] Decide the brand name: "M.tech Electronics" vs "Mickus Tech Electronics" (still mixed in the hero sticker and footer).
- [ ] Read the new `/privacy` and `/delivery-warranty` pages and correct anything that isn't how you work. They only restate what the site already says.
- [ ] Write a returns / refund policy (the site has none; I didn't invent one).
- [ ] Add real per-model product photos (every model in a family shares one generic image).
- [ ] Add an `og:image` (needs an absolute image URL on your domain) so link previews show a picture.
- [ ] Confirm every claim on the site is true: 42-point check, 12-month and 3-month cover, same-day payout, 98% buy again, 6,100+ delivered.

## 2b. Waiting on your decisions (catalogue, images, trade-in)

- [ ] **Product images:** choose where they come from (your own photos, Apple's official images, or licensed stock). Every iPhone series still uses one shared placeholder photo.
- [ ] **Catalogue 2019 → 2026:** confirm which Apple lines to include and what this year's newest iPhone range is. I can list models and storage options, but not the Ghana prices.
- [ ] **Prices:** send me your price list (or the competitor prices you track). I can't read Instagram or TikTok listings, and I won't invent averages.
- [ ] **Trade-in:** Apple's actual trade-in values are private. Decide whether to mirror Apple's _questions_ and keep your own market-based prices (recommended).

## 3. Still open (optional)

- [ ] Replace the in-memory rate limiter with edge or database rate limiting if abuse shows up.
- [ ] Confirm the AI finder model name in `src/lib/finder.server.ts` is valid and the key has credit.
- [ ] Add automated tests (there are none yet), starting with checkout totals and payment verification.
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
