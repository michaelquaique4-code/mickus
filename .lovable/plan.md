## M.tech Electronics — website plan

No Shopify. Catalog + cart live in the app; payment is handled by your Paystack embed at checkout.

### Brand system (from your guideline sheet)
- Lead colours: Supernova `#ffcf0d` and Woodsmoke `#101116`, on Rice Cake `#fffaef` as the paper tone.
- Accents (sparing, one per surface): Magenta `#cb6ca6`, Vivid Blue `#2d6efd`, Vivid Turquoise `#63f1de`, Salmon `#f7511f`.
- Type: SF Pro Display / Helvetica Neue system stack (`-apple-system, "SF Pro Display", "Helvetica Neue"`), tight negative tracking on display sizes, generous weight contrast so headings read editorial rather than generic.
- Tokens go into `src/styles.css` as oklch semantic variables — no hardcoded colour classes in components.
- Playful layer: the `m` submark and shopping-bag icon used as oversized graphic punctuation, sticker-style tags, cursor-follow hover on product cards.

### Pages
```text
/               Home — hero, category rail, featured drops, social hub, trust strip
/shop           All products, filter by New / UK Used, category, price
/shop/$slug     Product detail — gallery, condition badge, specs, add to cart
/cart           Cart + delivery details, then Paystack embed for payment
/social         Content hub: official TikTok + Instagram embeds
/investors      Separate nav item: traction, market, model, contact
/about, /contact
```
Each route gets its own `head()` with unique title/description/OG.

### Shop behaviour
- Product data as typed local catalog (easy to hand-edit); condition field `new` | `uk-used` drives badges and filtering.
- Cart in React context + localStorage, slide-over cart drawer with quantity controls.
- Delivery-only messaging (no physical store): delivery info block, coverage note, no pickup option anywhere.
- Checkout page collects name/phone/address, shows an order summary, then renders your Paystack embed. You paste the Paystack embed/link once and I wire it in.

### Content hub
Official TikTok and Instagram embed scripts, loaded client-side only, arranged in a staggered brand-framed grid so the embeds sit inside on-brand cards. Post URLs live in one editable list.

### Fixed-position + motion (applied as standing practice going forward)
- Fixed translucent header that condenses on scroll; fixed cart button; fixed side progress/section indicator; sticky product summary on detail pages.
- Scroll-triggered reveals (fade/slide/mask-up) via IntersectionObserver, parallax on hero and section backgrounds, marquee brand strip, magnetic buttons, spring hover on cards, count-up stats on the investor page. All respect `prefers-reduced-motion`.

### UX laws honoured
Fitts (large tap targets, fixed CTAs), Hick (max 6 nav items), Jakob (familiar cart/checkout patterns), Von Restorff (single accent per section), Doherty (skeletons under 400ms), plus visible focus states, AA contrast, keyboard-navigable drawer/menu.

### Technical notes
- TanStack Start file routes, Tailwind v4 tokens in `src/styles.css`, shadcn primitives restyled to brand.
- Logo/submark rendered as inline SVG recreations from the guideline sheet (the sheet itself is reference only, never embedded).
- No backend needed for v1; if you later want orders stored or a stock admin, that's a Lovable Cloud add-on.

### Open items I'll need from you
1. The Paystack embed snippet or payment link.
2. TikTok/Instagram post URLs (or handles) to feature.
3. Real product list, or I start with placeholder devices you can swap.
