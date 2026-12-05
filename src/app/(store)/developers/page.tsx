import type { Metadata } from 'next';
import { TEST_CARDS, formatCardNumber } from '@/lib/test-cards';

export const metadata: Metadata = { title: 'Commerce API', description: 'The public, headless API behind the Quantum store: products, cart quotes, checkout and order status.' };

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://quantum-commerce.vercel.app';

const ENDPOINTS = [
  {
    method: 'GET', path: '/api/v1/products', title: 'List products',
    body: 'Every product with its options, specs and variants. Each variant carries its price in cents and how many are available. Served from cache and refreshed whenever stock changes.',
    example: `curl ${BASE}/api/v1/products`,
  },
  {
    method: 'GET', path: '/api/v1/products/{slug}', title: 'Get one product',
    body: 'The same shape as the list, for a single product. Returns 404 with an error object if the slug does not exist.',
    example: `curl ${BASE}/api/v1/products/k75-keyboard`,
  },
  {
    method: 'POST', path: '/api/v1/cart/quote', title: 'Price a cart',
    body: 'Send variant IDs and quantities. You get back server-side prices, live stock, any problems with the cart (sold out, not enough left) and the shipping options with delivery dates.',
    example: `curl -X POST ${BASE}/api/v1/cart/quote \\
  -H 'content-type: application/json' \\
  -d '{"lines":[{"variantId":1,"quantity":1}]}'`,
  },
  {
    method: 'POST', path: '/api/v1/checkout', title: 'Place an order',
    body: 'Validates the customer, re-prices the cart, authorises the payment token and reserves stock in one transaction. Responds 201 with the order number and a private status URL, or 409 if something sold out, 402 if the card was declined and 422 for invalid fields.',
    example: `curl -X POST ${BASE}/api/v1/checkout \\
  -H 'content-type: application/json' \\
  -d '{
    "lines": [{ "variantId": 1, "quantity": 1 }],
    "customer": {
      "email": "alex@example.com",
      "name": "Alex Morgan",
      "address": { "line1": "221 Market Street", "city": "San Francisco",
                   "postcode": "94105", "country": "US" }
    },
    "shippingMethod": "standard",
    "paymentToken": "tok_success_visa_4242"
  }'`,
  },
  {
    method: 'GET', path: '/api/v1/orders/{token}', title: 'Check an order',
    body: 'Status, items, totals and the event history for an order. The token comes back from checkout and works like a private link: anyone with it can see the order, nobody without it can.',
    example: `curl ${BASE}/api/v1/orders/<token>`,
  },
];

export default function Developers() {
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-12 md:px-10 md:pt-16">
      <h1 className="font-semiwide text-display font-semibold tracking-[-0.03em]">Commerce API</h1>
      <p className="mt-5 max-w-2xl text-lead text-ink-2">
        This storefront is one client of a headless commerce core. The same functions that render these pages and run the checkout are exposed here as a public JSON API, so you could build a different store, an app or a kiosk on top of it.
      </p>
      <dl className="mt-10 grid gap-6 border-y border-line py-6 text-small sm:grid-cols-3">
        <div><dt className="text-ink-2">Base URL</dt><dd className="mt-1 break-all font-medium">{BASE}</dd></div>
        <div><dt className="text-ink-2">Format</dt><dd className="mt-1">JSON in and out. Money is in cents. CORS is open.</dd></div>
        <div><dt className="text-ink-2">Limits</dt><dd className="mt-1">Six orders per IP address every ten minutes. Demo orders are deleted after 30 days.</dd></div>
      </dl>

      <div className="mt-6 space-y-16 pt-10">
        {ENDPOINTS.map((e) => (
          <section key={e.path + e.method} aria-labelledby={e.path + e.method} className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 id={e.path + e.method} className="font-semiwide text-lead font-semibold">{e.title}</h2>
              <p className="mt-2 text-small">
                <span className={`mr-2 rounded px-1.5 py-0.5 font-semibold ${e.method === 'GET' ? 'bg-line-soft' : 'bg-ink text-paper'}`}>{e.method}</span>
                <code className="break-all">{e.path}</code>
              </p>
              <p className="mt-4 text-body text-ink-2">{e.body}</p>
            </div>
            <pre className="overflow-x-auto rounded-[6px] bg-ink p-5 text-small leading-relaxed text-paper md:col-span-7"><code>{e.example}</code></pre>
          </section>
        ))}
      </div>

      <section aria-labelledby="tokens" className="mt-24 grid gap-6 border-t border-line pt-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <h2 id="tokens" className="font-semiwide text-lead font-semibold">Payment tokens</h2>
          <p className="mt-4 text-body text-ink-2">
            Payments go through a simulated gateway. Card numbers never reach the server: the browser turns a test card into a token, and the API only accepts tokens made from these cards.
          </p>
        </div>
        <div className="overflow-x-auto md:col-span-7">
          <table className="w-full text-left text-small">
            <thead className="text-ink-2"><tr className="border-b border-line"><th className="py-2 pr-4 font-normal">Card</th><th className="py-2 pr-4 font-normal">Token</th><th className="py-2 font-normal">Result</th></tr></thead>
            <tbody>
              {TEST_CARDS.map((c) => (
                <tr key={c.number} className="border-b border-line-soft">
                  <td className="tabular py-2.5 pr-4 whitespace-nowrap">{formatCardNumber(c.number)}</td>
                  <td className="py-2.5 pr-4"><code>{`tok_${c.outcome}_${c.brand.toLowerCase()}_${c.number.slice(-4)}`}</code></td>
                  <td className="py-2.5 text-ink-2">{c.label}{c.outcome === 'authentication' ? '. Add _verified to the token to approve.' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
