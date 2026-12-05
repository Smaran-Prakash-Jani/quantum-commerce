import 'server-only';
import { inArray, eq } from 'drizzle-orm';
import { db, schema } from '../db';
import { FREE_SHIPPING_CENTS, MAX_LINES, MAX_QTY_PER_LINE } from './money';
import { shippingOptions } from './shipping';
import type { CartLineInput, LineIssue, Quote, QuotedLine } from './types';

const { products, variants } = schema;

/** Merge duplicate lines and clamp quantities to what one order may contain. */
export function normalizeLines(lines: CartLineInput[]): CartLineInput[] {
  const merged = new Map<number, number>();
  for (const l of lines) {
    if (!Number.isInteger(l.variantId) || l.variantId <= 0) continue;
    const q = Math.floor(Number(l.quantity));
    if (!(q > 0)) continue;
    merged.set(l.variantId, Math.min(MAX_QTY_PER_LINE, (merged.get(l.variantId) ?? 0) + q));
  }
  return [...merged].slice(0, MAX_LINES).map(([variantId, quantity]) => ({ variantId, quantity }));
}

/** Prices a cart against live stock. Never trusts client prices. */
export async function quoteCart(input: CartLineInput[]): Promise<Quote> {
  const lines = normalizeLines(input);
  const ids = lines.map((l) => l.variantId);
  const rows = ids.length
    ? await db
        .select({
          id: variants.id, sku: variants.sku, title: variants.title, price: variants.priceCents, stock: variants.stock, images: variants.images,
          slug: products.slug, name: products.name, code: products.code, active: products.active,
        })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(inArray(variants.id, ids))
    : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const quoted: QuotedLine[] = [];
  const issues: LineIssue[] = [];
  for (const l of lines) {
    const r = byId.get(l.variantId);
    if (!r || !r.active) {
      issues.push({ variantId: l.variantId, kind: 'unknown', available: 0, message: 'This item is no longer available.' });
      continue;
    }
    if (r.stock <= 0) {
      issues.push({ variantId: l.variantId, kind: 'sold_out', available: 0, message: `${r.code} ${r.name} in ${r.title} just sold out.` });
    } else if (r.stock < l.quantity) {
      issues.push({ variantId: l.variantId, kind: 'short', available: r.stock, message: `Only ${r.stock} left of ${r.code} ${r.name} in ${r.title}.` });
    }
    quoted.push({
      variantId: r.id, productSlug: r.slug, productName: r.name, code: r.code, variantTitle: r.title, sku: r.sku,
      image: r.images[0], unitCents: r.price, quantity: l.quantity, available: r.stock, lineCents: r.price * l.quantity,
    });
  }
  const subtotalCents = quoted.reduce((n, l) => n + l.lineCents, 0);
  return { lines: quoted, issues, subtotalCents, shipping: shippingOptions(subtotalCents), freeShippingThresholdCents: FREE_SHIPPING_CENTS, currency: 'USD' };
}
