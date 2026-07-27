## Trade-In & Recommerce module for M.tech Electronics

A new "Trade-in" nav item and a full recommerce system: a friendly public estimator for customers, and a private console where your team controls the pricing maths. Customers never receive the business logic — the breakdown is computed server-side and stripped before responding.

Pricing runs in GHS with a USD figure alongside, using a stored exchange rate snapshot per quote.

### Backend (Lovable Cloud)

Enable Cloud, then create these tables with row-level security and grants:

- `device_models` — brand, family, model name, release date, MSRP, storage options, colors, active flag
- `market_values` — versioned snapshots per model/storage: benchmark USD, Ghana market GHS, source, effective date
- `business_rules` — versioned: margin-by-age tiers, condition deductions, storage uplift, warranty reserve, target ROI, battery degradation curve, cash-out vs store-credit payout rates
- `repair_costs` — per model + repair type, GHS/USD
- `condition_options` — customer-facing checklist labels mapped to internal deduction rules
- `quotes` — immutable, quote number, guest-allowed, device snapshot, rules version, internal offer, published price, status, 7-day expiry
- `trade_in_devices` — per-device line items, condition answers, battery health, authenticity flag, values
- `manager_overrides` — original vs approved offer, reason, lost margin, approver
- `exchange_rates` — USD→GHS snapshots
- `user_roles` + `app_role` enum (`admin`/`staff`) with a `has_role` security-definer function — roles in their own table, never on profiles

Access rules: `anon` gets SELECT only on active device models, their storage/color options and the customer-facing checklist labels. Market values, business rules, repair costs, quotes, overrides and internal columns are staff/admin-only. Seed with a starter Apple/Samsung catalogue, a default rules version, sample market values and repair costs so the estimator works immediately.

Auth: email/password + Google sign-in for staff, `/auth` route, admin area under the authenticated gate. First admin granted via migration/role assignment.

### Customer estimator — `/trade-in`

Mobile-first, 4-step flow with a progress bar and a persistent running-estimate mini-summary so it never feels like a black box.

1. **Pick your device** — brand → family → model searchable picker, "+ Add another device" for multi-device trade-ins, editable summary list
2. **Tell us about it** — storage, colour, plain-language "How does it look?" and "Does everything work?" checklists (no grading labels shown), battery health input with a helper on where to find it, optional "ever been replaced?"
3. **What do you want instead** — pick a new device from your shop catalogue, or choose cash / store credit
4. **Your estimate** — value range per device in GHS and USD, combined value, new device price, the big final "you pay / we pay you" number, expectations note, and a "Book your trade-in" CTA capturing name/phone/WhatsApp and writing a `submitted` quote with 7-day expiry

The calculation runs entirely in a server function: market value → condition deductions → storage uplift → repair deductions → warranty reserve → age-tiered margin → battery authenticity flag (informational only) → sum devices → GHS conversion → write full breakdown. The response to the browser contains only published price, quote number and expiry.

Styling follows the existing M.tech system — Supernova/Woodsmoke on Rice Cake, SF Pro Display, fixed elements, scroll reveals — but calmer and more trustworthy than the shop pages, since this is a money decision. No gamification.

### Homepage + navigation

- "Trade-in" added to the main navbar (desktop and mobile menu), keeping the nav to six items max
- A dedicated homepage section between the "two ways to buy" block and featured products: bold Supernova panel, plain-language pitch ("Turn your old phone into your next one"), a three-step how-it-works strip, and a primary CTA into the estimator
- A trade-in line in the footer, and a "Trade in towards this" prompt on product detail pages that deep-links into the estimator with that device preselected
- Route gets its own head metadata (title, description, OG)

### Admin console — `/admin/recommerce`

Behind auth, staff/admin only, not linked from public nav. Dense, table-first, keyboard-friendly, visually distinct from the storefront.

- **Dashboard** — today's quotes, pending verifications, average margin this week, repair queue, aging alerts
- **Device registry** — CRUD on models, storage/colour options, retire old models
- **Market intelligence** — editable market values, every edit appends a new snapshot, trend indicator vs previous
- **Business rules engine** — edit active rules; saving creates a new version, old versions read-only in a history log, with a live preview of the offer change on a sample device
- **Repair cost catalogue** — per model/repair type in GHS and USD
- **Quote inspector** — full line-by-line breakdown (market value, repair deductions, inventory adjustment, warranty reserve, target profit, final offer), traceable to the exact rules version and market snapshot
- **Authenticity panel** — battery flag with expected-vs-reported comparison and an inspection note
- **Manager override** — propose an above-recommended offer with a mandatory reason, logging original/approved/lost margin/approver
- **Reverse trade-in console** — same breakdown ending in "Cash returned", with separate cash-out and store-credit payout rates
- **Reporting** — purchases/sales, average margin, ROI, repair costs, fastest/slowest movers, inventory value, projected profit, daily/weekly/monthly

### Technical notes

- All pricing logic in `createServerFn` handlers; no calculation constants shipped to the client bundle
- Quotes immutable: rule or market changes never alter existing quotes
- Battery authenticity is a prioritisation signal only — never auto-deducts, never shown to customers
- Zod validation on every input, both client and server
- Build order: Cloud + schema + seed → estimator + engine → navbar/homepage promotion → admin console → reporting

### What I'll need from you

The first admin email address to grant the admin role, and (optionally) your real Ghana market values — otherwise I'll seed realistic placeholders you can edit in the console.
