# Jasmine Crochet — handmade crochet storefront (PWA + Stripe Checkout)

Next.js (App Router, TypeScript) + Tailwind CSS v4 storefront for handmade crochet clothing and
accessories. Installable as an app (PWA) and paid through Stripe-hosted Checkout.

## Quick start

```bash
nvm use            # Node 22 (see .nvmrc)
npm install        # stripe, @supabase/supabase-js, next, react, tailwindcss, sharp, …
cp .env.example .env.local   # then fill in your Stripe test keys
npm run dev
```

To set up a fresh project from scratch, these are the equivalent installs:

```bash
npm install next react react-dom stripe @supabase/supabase-js server-only
npm install -D typescript @types/node @types/react @types/react-dom tailwindcss @tailwindcss/postcss sharp
```

> `@stripe/stripe-js` isn't needed. The server creates the Checkout Session and returns
> `session.url`, and the browser redirects to it (Stripe has removed `redirectToCheckout`). Add
> `@stripe/stripe-js` / `@stripe/react-stripe-js` only if you switch to embedded Checkout or Elements.

### Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` (only needed for embedded Checkout or Elements) |
| `STRIPE_SECRET_KEY` | `sk_test_…`, server only |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from `stripe listen` or the Dashboard endpoint |
| `NEXT_PUBLIC_SITE_URL` | Base URL for success/cancel redirects, e.g. `https://shop.example.com` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Production store for orders, products and photos (run every file in `supabase/migrations/` in order) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional order-confirmation emails |
| `ORDER_NOTIFY_EMAIL` | Where "New order" emails go (needs Resend set up); comma-separate several |

Without Supabase, orders, products and photos are written to `.data/`. That only works for local development.

## Project layout

```
src/
  app/
    api/checkout/route.ts          # Re-prices the cart server-side and creates the Checkout Session
    api/webhooks/stripe/route.ts   # Raw body + signature check, event.id idempotency, records orders
    manifest.ts                    # Web app manifest (/manifest.webmanifest)
    admin/                         # The studio
    [lang]/                        # Shop pages, once per language (see Languages)
      layout.tsx, page.tsx, help/page.tsx, products/[slug]/page.tsx, orders/[token]/page.tsx
      checkout/success/page.tsx    # Display only: fulfilment happens in the webhook
      checkout/cancel/page.tsx
      offline/page.tsx             # Service-worker offline fallback
    globals.css
  messages/en.json, el.json        # All shop texts
  proxy.ts                         # Picks the language
  components/                      # CartProvider (localStorage), CartDrawer, InstallPrompt, ProductDetail, …
  lib/
    catalog.ts                     # Loads and saves products: the single source of truth for prices and stock
    seed-products.ts               # Starting products; studio edits override them by id
    products.ts, product-draft.ts  # Product types and helpers; studio form validation
    stripe.ts, orders.ts, order-store-*.ts, email.ts, format.ts
public/sw.js                       # Service worker (network-first pages, cache-first static assets)
public/icons/                      # 192, 512, maskable 512, apple-touch-icon (npm run icons)
supabase/migrations/               # Run in order: orders, order tracking, products, stock, server access, staff
```

## Languages

English is at `/`, Greek at `/el`. All shop texts are in two files with the same keys:

- `src/messages/en.json`
- `src/messages/el.json`

They also hold the texts of the starting products, the customer emails and the Stripe checkout. Keep
`{placeholders}` as they are. A missing key fails the build. Products edited or added in the studio
keep their texts there instead, in the English and Greek boxes of the product form; a Greek box left
empty shows the English text.

`src/proxy.ts` picks the language: a first visit follows the browser, and the switcher's choice is
remembered in a cookie. The switcher is hidden for now: set `SHOW_LANGUAGE_SWITCHER` in
`src/lib/i18n.ts` to `true` to show it again. The studio and the shop owner's "new order" email are in English.

## Order tracker & studio

Every paid order gets a private page at `/orders/<token>`, linked from the thank-you page and the
confirmation email. It shows each step (Order received → On the hook → Finishing & packing → Shipped
→ Delivered), the expected ship date, notes from the maker and the carrier tracking link.
Ready-to-ship orders skip "On the hook".

Update orders in the studio at `/admin`:

1. Set `ADMIN_PASSWORD` (long and random) and `ORDER_LINK_SECRET` (`openssl rand -base64 32`).
   Set `ORDER_LINK_SECRET` once and don't change it, because changing it breaks links already emailed.
2. In production, run every file in `supabase/migrations/` in order.
3. Open `/admin/setup` once, enter `ADMIN_PASSWORD` and create the owner account with your own email and
   password. From then on, everyone signs in at `/admin`. After that, `ADMIN_PASSWORD` can't be used to sign in, but keep it set: the studio needs it, and
   changing it signs everyone out.
4. Sign in, pick an order, choose its stage and optionally add a note or tracking link.
   With "Email the customer" ticked (and Resend configured), they get an update email.

### Team and roles

The owner adds people at `/admin/team`. Each person gets a temporary password, shown once, and has to replace
it when they first sign in. They can change it later under **My account**.

| Role | Can open |
| --- | --- |
| Owner | Orders, products and the team |
| Manager | Orders and products |
| Orders | Orders only |
| Products | Products only |

Role changes, password resets and removals apply straight away. Roles are defined in `src/lib/roles.ts`.
If the only owner forgets their password, delete their row from the `staff` table in Supabase (or from
`.data/staff.json` locally) and open `/admin/setup` to create the owner account again.

### Products

Add and edit products at `/admin/products`. Changes show in the shop straight away.

- In production, run every file in `supabase/migrations/` in order first. They create
  the `products` table, the public `product-images` bucket and the stock counter. Until then the shop
  keeps showing the starting products.
- The starting products live in `src/lib/seed-products.ts`. Editing one in the studio saves a copy that
  replaces it.
- Products are hidden rather than deleted, because past orders still refer to them.
- Stock goes down once when an order is paid (for made-to-order pieces, it counts how many you can take
  on). Unpaid checkouts don't reserve stock, so two people can buy the last piece at the same moment; the
  "New order" email warns you if that happens. Refunds don't add stock back.

### Many visitors and orders

- Home and product pages are built once and shared by every visitor. They're rebuilt when a product is saved
  or sold, or after 5 minutes, so more visitors doesn't mean more database queries.
- Checkout and order tracking only read the products in that basket or order.
- The orders list is sorted, counted and searched by the database with indexes, one page at a time
  (`supabase/migrations/0007_orders_at_scale.sql`).

### Google and visitor statistics

- `/sitemap.xml` and `/robots.txt` are made from the products and need `NEXT_PUBLIC_SITE_URL` to be the real
  address. Page titles and descriptions are in `meta` in `src/messages/`.
- Optional: set `GOOGLE_SITE_VERIFICATION` to the code from Google Search Console.
- `src/components/Stats.tsx` uses Vercel Web Analytics and Speed Insights, without cookies, on Vercel only. Enable
  both in the Vercel project. It hides private order links and payment ids. "Add to basket" and "Start
  checkout" are sent as custom events, which need a paid Vercel plan.
- `public/brand/share.jpg` is the picture for shared links. Products with photos use their own.

### Sign-in limit

After 5 wrong passwords for an account, or 20 in total, a visitor waits 15 minutes. It's counted per
visitor, so nobody can lock the owner out. Run `supabase/migrations/0008_login_attempts.sql` to share the count between
servers; until then each server counts on its own.

## Testing webhooks locally

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe   # or: npm run stripe:listen
```

Copy the `whsec_…` secret it prints into `STRIPE_WEBHOOK_SECRET` and restart `npm run dev`. Then
check out with test card `4242 4242 4242 4242` (any future expiry, any CVC). You should see
`checkout.session.completed` arrive with a 200 response, and an order written to `.data/orders.json`
(or Supabase). You can also run `stripe trigger checkout.session.completed` to exercise signature
verification and idempotency, but that sends a synthetic session with none of your line items.

## Deploying (HTTPS is required to install)

Browsers only register a service worker and offer "Install app" on HTTPS (or `localhost`).

1. Deploy to any HTTPS host, such as Vercel (`vercel --prod`) or Netlify, and use Node 22.
2. Set all the env vars above, with `NEXT_PUBLIC_SITE_URL` set to your production URL.
3. In the Stripe Dashboard, go to **Developers → Webhooks → Add endpoint** and enter
   `https://YOUR_DOMAIN/api/webhooks/stripe`. Select `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` and `checkout.session.async_payment_failed`, then use
   that endpoint's signing secret as `STRIPE_WEBHOOK_SECRET`.
4. Configure Supabase. Serverless filesystems are ephemeral, so the JSON file store loses orders there.
5. Verify the PWA in Chrome DevTools under **Application → Manifest / Service workers**. On Android
   and desktop Chrome the install banner appears. On iOS Safari the banner shows the
   **Share → Add to Home Screen** steps instead.

To test the install on a phone before deploying, run `npm run build && npm start` and expose it over
HTTPS with a tunnel such as `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`.
The service worker is disabled in `next dev` unless `NEXT_PUBLIC_ENABLE_SW_IN_DEV=true`.
