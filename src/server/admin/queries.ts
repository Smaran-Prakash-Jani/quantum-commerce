import 'server-only';
import { sql } from '../db';

type Row = Record<string, unknown>;

export async function dashboard() {
  const [totals, byDay, recent, low, top] = await Promise.all([
    sql`SELECT
          coalesce(sum(total_cents) FILTER (WHERE created_at >= date_trunc('day', now())), 0)::int AS today_cents,
          count(*) FILTER (WHERE created_at >= date_trunc('day', now()))::int AS today_orders,
          coalesce(sum(total_cents) FILTER (WHERE created_at >= now() - interval '7 days'), 0)::int AS week_cents,
          count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS week_orders,
          count(*) FILTER (WHERE status = 'paid')::int AS to_pack
        FROM orders WHERE status <> 'cancelled'`,
    sql`SELECT to_char(d, 'YYYY-MM-DD') AS day, coalesce(sum(o.total_cents), 0)::int AS cents, count(o.id)::int AS orders
        FROM generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d
        LEFT JOIN orders o ON date_trunc('day', o.created_at) = d AND o.status <> 'cancelled'
        GROUP BY d ORDER BY d`,
    sql`SELECT number, name, email, total_cents, status, created_at, source,
          (SELECT sum(quantity)::int FROM order_items i WHERE i.order_id = o.id) AS items
        FROM orders o ORDER BY created_at DESC LIMIT 8`,
    sql`SELECT v.id, v.sku, v.title, v.stock, p.code, p.name FROM variants v JOIN products p ON p.id = v.product_id
        WHERE v.stock <= 3 ORDER BY v.stock, p.sort`,
    sql`SELECT p.code, p.name, sum(i.quantity)::int AS units, sum(i.quantity * i.unit_cents)::int AS cents
        FROM order_items i JOIN orders o ON o.id = i.order_id JOIN variants v ON v.id = i.variant_id JOIN products p ON p.id = v.product_id
        WHERE o.created_at >= now() - interval '30 days' AND o.status <> 'cancelled'
        GROUP BY p.code, p.name ORDER BY units DESC LIMIT 5`,
  ]);
  return { totals: (totals as Row[])[0], byDay: byDay as Row[], recent: recent as Row[], low: low as Row[], top: top as Row[] };
}

export async function listOrders(status?: string) {
  const rows = status
    ? await sql`SELECT number, name, email, total_cents, status, created_at, source, address->>'country' AS country,
          (SELECT sum(quantity)::int FROM order_items i WHERE i.order_id = o.id) AS items
        FROM orders o WHERE status = ${status} ORDER BY created_at DESC LIMIT 200`
    : await sql`SELECT number, name, email, total_cents, status, created_at, source, address->>'country' AS country,
          (SELECT sum(quantity)::int FROM order_items i WHERE i.order_id = o.id) AS items
        FROM orders o ORDER BY created_at DESC LIMIT 200`;
  return rows as Row[];
}

export async function inventory() {
  const [variants, movements] = await Promise.all([
    sql`SELECT v.id, v.sku, v.title, v.stock, v.restock_to, v.images->>0 AS image, p.code, p.name, p.slug,
          coalesce((SELECT -sum(delta) FROM stock_movements m WHERE m.variant_id = v.id AND m.reason = 'Sold' AND m.created_at > now() - interval '7 days'), 0)::int AS sold_7d
        FROM variants v JOIN products p ON p.id = v.product_id ORDER BY p.sort, v.sort`,
    sql`SELECT m.delta, m.reason, m.created_at, v.sku, p.code, o.number
        FROM stock_movements m JOIN variants v ON v.id = m.variant_id JOIN products p ON p.id = v.product_id
        LEFT JOIN orders o ON o.id = m.order_id ORDER BY m.created_at DESC, m.id DESC LIMIT 25`,
  ]);
  return { variants: variants as Row[], movements: movements as Row[] };
}

/** Shared with the daily cron. Returns how many variants were topped up. */
export async function restockBelow(threshold: number, reason: string) {
  const rows = await sql`
    WITH low AS (SELECT id, restock_to - stock AS delta FROM variants WHERE stock < ${threshold}),
    upd AS (UPDATE variants v SET stock = v.restock_to FROM low WHERE v.id = low.id RETURNING v.id)
    INSERT INTO stock_movements (variant_id, delta, reason) SELECT id, delta, ${reason} FROM low RETURNING id`;
  return rows.length;
}
