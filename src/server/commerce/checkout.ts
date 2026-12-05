import 'server-only';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { sql } from '../db';
import { authorize } from './payments';
import { quoteCart } from './quote';
import type { LineIssue } from './types';

export const checkoutSchema = z.object({
  lines: z.array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(5) })).min(1).max(12),
  customer: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(120),
    name: z.string().trim().min(2, 'Enter your full name.').max(80),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    address: z.object({
      line1: z.string().trim().min(3, 'Enter a street address.').max(120),
      line2: z.string().trim().max(120).optional().or(z.literal('')),
      city: z.string().trim().min(2, 'Enter a city.').max(80),
      region: z.string().trim().max(80).optional().or(z.literal('')),
      postcode: z.string().trim().min(2, 'Enter a postcode.').max(16),
      country: z.string().trim().length(2, 'Choose a country.'),
    }),
  }),
  shippingMethod: z.enum(['standard', 'express']),
  paymentToken: z.string().min(8).max(80),
  source: z.enum(['storefront', 'api']).default('storefront'),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;

export type CheckoutResult =
  | { ok: true; order: { number: string; token: string; totalCents: number }; touchedProducts: string[] }
  | { ok: false; code: 'invalid' | 'stock' | 'payment' | 'rate_limited' | 'error'; message: string; fieldErrors?: Record<string, string>; issues?: LineIssue[]; paymentCode?: string };

const ORDERS_PER_IP_PER_10_MIN = 6;

export function hashIp(ip: string | null | undefined) {
  if (!ip) return null;
  return createHash('sha256').update(`${process.env.IP_HASH_SALT ?? 'quantum'}:${ip}`).digest('hex').slice(0, 32);
}

export async function placeOrder(raw: unknown, ip?: string | null): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] ??= issue.message;
    return { ok: false, code: 'invalid', message: 'Check the highlighted fields.', fieldErrors };
  }
  const input = parsed.data;
  const ipHash = hashIp(ip);

  if (ipHash) {
    const [{ n }] = (await sql`SELECT count(*)::int AS n FROM orders WHERE ip_hash = ${ipHash} AND created_at > now() - interval '10 minutes'`) as { n: number }[];
    if (n >= ORDERS_PER_IP_PER_10_MIN) {
      return { ok: false, code: 'rate_limited', message: 'That is a lot of orders in a few minutes. Wait a little and try again.' };
    }
  }

  const quote = await quoteCart(input.lines);
  if (quote.issues.length || !quote.lines.length) {
    return { ok: false, code: 'stock', message: quote.issues[0]?.message ?? 'Your bag is empty.', issues: quote.issues };
  }
  const shipping = quote.shipping.find((s) => s.id === input.shippingMethod)!;
  const totalCents = quote.subtotalCents + shipping.cents;

  const orderId = randomUUID();
  const auth = authorize(input.paymentToken, totalCents, orderId.slice(0, 8));
  if (!auth.ok) return { ok: false, code: 'payment', message: auth.message, paymentCode: auth.code };

  const token = randomBytes(18).toString('base64url');
  const c = input.customer;
  const address = { line1: c.address.line1, line2: c.address.line2 || undefined, city: c.address.city, region: c.address.region || undefined, postcode: c.address.postcode, country: c.address.country.toUpperCase() };
  const payment = { method: 'card', brand: auth.brand, last4: auth.last4, simulated: true, reference: auth.reference };
  const L = quote.lines;

  try {
    const results = await sql.transaction([
      // all-or-nothing: the CHECK (stock >= 0) constraint aborts the whole transaction if any line oversells
      sql`UPDATE variants v SET stock = v.stock - r.qty
          FROM unnest(${L.map((l) => l.variantId)}::int[], ${L.map((l) => l.quantity)}::int[]) AS r(id, qty)
          WHERE v.id = r.id`,
      sql`INSERT INTO orders (id, token, email, name, phone, address, shipping_method, subtotal_cents, shipping_cents, tax_cents, total_cents, status, payment, source, ip_hash)
          VALUES (${orderId}, ${token}, ${c.email}, ${c.name}, ${c.phone || null}, ${JSON.stringify(address)}, ${shipping.id},
                  ${quote.subtotalCents}, ${shipping.cents}, 0, ${totalCents}, 'paid', ${JSON.stringify(payment)}, ${input.source}, ${ipHash})
          RETURNING number`,
      sql`INSERT INTO order_items (order_id, variant_id, product_slug, product_name, variant_title, sku, image, unit_cents, quantity)
          SELECT ${orderId}::uuid, * FROM unnest(
            ${L.map((l) => l.variantId)}::int[], ${L.map((l) => l.productSlug)}::text[], ${L.map((l) => `${l.code} ${l.productName}`)}::text[],
            ${L.map((l) => l.variantTitle)}::text[], ${L.map((l) => l.sku)}::text[], ${L.map((l) => l.image)}::text[],
            ${L.map((l) => l.unitCents)}::int[], ${L.map((l) => l.quantity)}::int[])`,
      sql`INSERT INTO order_events (order_id, type, note) VALUES
          (${orderId}, 'placed', 'Order placed'),
          (${orderId}, 'paid', ${`Payment of $${(totalCents / 100).toFixed(2)} authorised on ${auth.brand} ending ${auth.last4} (simulated)`})`,
      sql`INSERT INTO stock_movements (variant_id, delta, reason, order_id)
          SELECT r.id, -r.qty, 'Sold', ${orderId}::uuid FROM unnest(${L.map((l) => l.variantId)}::int[], ${L.map((l) => l.quantity)}::int[]) AS r(id, qty)`,
    ]);
    const number = (results[1] as { number: string }[])[0].number;
    return { ok: true, order: { number, token, totalCents }, touchedProducts: [...new Set(L.map((l) => l.productSlug))] };
  } catch (e) {
    const err = e as { code?: string; constraint?: string };
    if (err.code === '23514') {
      const fresh = await quoteCart(input.lines);
      return { ok: false, code: 'stock', message: (fresh.issues[0]?.message ?? 'Something in your bag just sold out.') + ' Your card was not charged.', issues: fresh.issues };
    }
    console.error('checkout failed', e);
    return { ok: false, code: 'error', message: 'We could not place your order. Your card was not charged. Try again in a moment.' };
  }
}
