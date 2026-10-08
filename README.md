# MTech Elevated

i need a website for mtech electronics. like a really good website. it should obey ui ux laws but it should also be minimalistic and premium using my brand colors from mtech electronics. use the requisite skills to make the website. also, make it highly unique without any ai slop. Shop scope - both, Content hub - should it pull in live TikTok/Instagram content? yes, Who's it for - do a page mainly for customers but with a side on the navbar for investors. the uploaded file contains the hex codes. primary colors lead and the secondary colours are for accents. as premium as the brand is, don't forget to make it playful enough to maintain that human and unique brand touch. also, remember to use fixed position logic as well. in fact, always do when building frontends from now on. change the font to either helvetica neue or sf pro display. some headings here look too generic. add scroll-triggered animations or micro-interactions. They can include things like parallax effects, where the background moves at a different speed than the foreground, or elements that fade, slide, or spin into view as you scroll past them. These are fantastic for making a site feel more engaging and modern.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/be4a975f-6a09-4501-a02f-c2681491b6f8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Needs Node.js 20+ and npm.

```sh
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Checks to run before every deploy:

```sh
npx tsc --noEmit && npm run lint && npm test && npm run build
```

## Configuration

See `.env.example`. The server needs `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY` and
`LOVABLE_API_KEY`; `SITE_URL` is optional (it sets the Paystack return address).

## Product finder

`/finder` ("Help me choose") reads the shopper's budget, condition and category, shortlists what is in stock,
and asks the Lovable AI to pick the best three. If the AI is unavailable (no key, out of credit, error) it
falls back to a plain-rules ranking, so shoppers always get an answer. Logic lives in `src/lib/finder-match.ts`
(rules, tested) and `src/lib/finder.server.ts` (database + AI).

## Payments (Paystack)

- Set the webhook URL in the Paystack dashboard to `https://<your-domain>/api/public/paystack-webhook`.
  It confirms payments even if the customer closes the tab before returning to the site.
- Delivery is a flat fee set by `DELIVERY_FEE_GHS` in `src/lib/catalog-types.ts`; it is shown in the
  bag and charged at checkout.

## Database

Migrations live in `supabase/migrations`. Apply new ones to your Supabase project before deploying
code that depends on them.

## Open work

See `CHECKLIST.md`.
