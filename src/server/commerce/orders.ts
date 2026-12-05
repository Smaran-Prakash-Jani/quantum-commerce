import 'server-only';
import { sql } from '../db';
import type { Address, PaymentRecord } from '../db/schema';

export type OrderItem = { variantId: number | null; productSlug: string; productName: string; variantTitle: string; sku: string; image: string; unitCents: number; quantity: number };
export type OrderEvent = { type: string; note: string; createdAt: string };
export type Order = {
  id: string; number: string; token: string; email: string; name: string; phone: string | null; address: Address;
  shippingMethod: string; subtotalCents: number; shippingCents: number; taxCents: number; totalCents: number; currency: string;
  status: string; payment: PaymentRecord; source: string; createdAt: string; updatedAt: string;
  items: OrderItem[]; events: OrderEvent[];
};

export const ORDER_STATUSES = ['paid', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

type Row = Record<string, unknown>;
const toOrder = (o: Row, items: Row[], events: Row[]): Order => ({
  id: o.id as string, number: o.number as string, token: o.token as string, email: o.email as string, name: o.name as string,
  phone: (o.phone as string) ?? null, address: o.address as Address, shippingMethod: o.shipping_method as string,
  subtotalCents: o.subtotal_cents as number, shippingCents: o.shipping_cents as number, taxCents: o.tax_cents as number,
  totalCents: o.total_cents as number, currency: o.currency as string, status: o.status as string, payment: o.payment as PaymentRecord,
  source: o.source as string, createdAt: new Date(o.created_at as string).toISOString(), updatedAt: new Date(o.updated_at as string).toISOString(),
  items: items.map((i) => ({ variantId: (i.variant_id as number) ?? null, productSlug: i.product_slug as string, productName: i.product_name as string, variantTitle: i.variant_title as string, sku: i.sku as string, image: i.image as string, unitCents: i.unit_cents as number, quantity: i.quantity as number })),
  events: events.map((e) => ({ type: e.type as string, note: e.note as string, createdAt: new Date(e.created_at as string).toISOString() })),
});

async function hydrate(o: Row | undefined): Promise<Order | null> {
  if (!o) return null;
  const [items, events] = await Promise.all([
    sql`SELECT * FROM order_items WHERE order_id = ${o.id} ORDER BY id`,
    sql`SELECT * FROM order_events WHERE order_id = ${o.id} ORDER BY created_at, id`,
  ]);
  return toOrder(o, items as Row[], events as Row[]);
}

export async function getOrderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  const [o] = (await sql`SELECT * FROM orders WHERE token = ${token}`) as Row[];
  return hydrate(o);
}

export async function getOrderByNumber(number: string) {
  const [o] = (await sql`SELECT * FROM orders WHERE number = ${number}`) as Row[];
  return hydrate(o);
}
