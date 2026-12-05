# Quantum Commerce

A headless storefront for **Quantum**, a made-up brand of desk objects: headphones, a speaker, a keyboard, a mouse, a lamp, a laptop stand, a hub and a power bank.

It is a working store, not a mockup. Products, stock and orders live in Postgres; stock goes down when you buy and the database refuses to oversell; there is a store admin for orders and inventory, and the same commerce core is exposed as a public JSON API. Payments are simulated, so nothing is ever charged.

**Live:** https://quantum-commerce.vercel.app

## What to try

- Point at anything on the homepage desk, pick a finish, add it to the bag, and check out on one page.
- Pay with `4242 4242 4242 4242` (any future expiry, any CVC). Other test cards decline, run out of funds or ask for bank verification; the list is on the checkout page and in the [API docs](https://quantum-commerce.vercel.app/developers). Real card numbers are refused in the browser and never sent.
- Open [the admin](https://quantum-commerce.vercel.app/admin) as a guest to see the live dashboard, orders and stock (customer details are masked and changes are off).
- Call the API: `curl https://quantum-commerce.vercel.app/api/v1/products`

## How it works

**Pages.** Next.js 16 App Router with Cache Components. Catalogue reads are cached with `'use cache'` and tagged per product; a purchase, cancellation or stock change expires the tag, so pages are static until the stock they show actually changes. Product and category pages are prerendered for every slug.

**Checkout.** One page, no account. The bag lives in `localStorage`; the server re-prices it on every change (`quoteCart`), so the browser never decides a price. Placing an order runs as one Postgres transaction: decrement stock, insert the order, items, events and stock movements. A `CHECK (stock >= 0)` constraint aborts the whole transaction if two people race for the last unit, and the customer gets a clear "not charged" message. Orders are rate-limited per hashed IP.

**Payments.** A simulated gateway. The browser turns one of the published test cards into a token like `tok_success_visa_4242`; the server only accepts those tokens. The 3-D Secure card opens a stand-in bank screen and appends `_verified` when approved.

**Admin.** Owner sign-in with a password, or read-only guest access. Sessions are HMAC-signed cookies. Owners can move orders through packed, shipped and delivered, cancel orders (stock is returned), and adjust stock. A nightly [Vercel Schedule](https://vercel.com/docs/schedules) tops up anything below four units and deletes demo orders older than 30 days, so the demo never runs dry.

**API.** `GET /api/v1/products`, `GET /api/v1/products/{slug}`, `POST /api/v1/cart/quote`, `POST /api/v1/checkout`, `GET /api/v1/orders/{token}`. CORS is open and money is in cents. Docs with curl examples are at `/developers`.

**Product images.** There are no stock photos. Every product is modelled in code with three.js (`render/src/products`) and rendered with a GPU path tracer (`three-gpu-pathtracer` on WebGPU) in headless Chromium, under a procedural studio light rig. `render/render.mjs` renders a batch of shots and `scripts/process-renders.mjs` turns them into WebP.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM with Neon Postgres (HTTP driver), zod, Vercel (Functions, Schedules), three.js r187 and three-gpu-pathtracer for the renders.

## Run it locally

```sh
npm install
cp .env.example .env.local      # then fill it in
npm run db:migrate
npm run db:seed                 # add -- --reset to wipe orders and restart order numbers
npm run dev
```

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Pooled Postgres connection string (Neon) |
| `DATABASE_URL_UNPOOLED` | Direct connection, used by migrations |
| `ADMIN_PASSWORD` | Owner password for `/admin` |
| `ADMIN_SECRET` | 32+ random characters for signing admin sessions |
| `IP_HASH_SALT` | Random salt for hashing IPs in the rate limiter |
| `NEXT_PUBLIC_SITE_URL` | Public origin, used in API responses and metadata |

To re-render the product shots you need a GPU with WebGPU support:

```sh
cd render && npm install
node render.mjs --jobs shots.json --spp 512 --size 1400 --out out
cd .. && npm run renders
```

## Layout

```
src/app/(store)      storefront pages: home, shop, product, checkout, order, API docs
src/app/admin        admin: overview, orders, inventory, sign-in
src/app/api          public JSON API and the nightly job
src/server/commerce  catalogue, pricing, shipping, payments, checkout, orders
src/server/admin     sessions, queries and server actions for the admin
src/server/db        Drizzle schema and client
render/              procedural product models and the path-traced render pipeline
```

Built by [Smaran Prakash Jani](https://portfoliosmaran.vercel.app/#projects).
