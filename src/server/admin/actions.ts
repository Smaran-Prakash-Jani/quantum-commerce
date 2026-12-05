'use server';

import { redirect } from 'next/navigation';
import { refresh, updateTag } from 'next/cache';
import { sql } from '../db';
import { ORDER_STATUSES, type OrderStatus } from '../commerce/orders';
import { restockBelow } from './queries';
import { checkOwnerPassword, clearAdminSession, getAdminSession, setAdminSession } from './session';

export type ActionState = { ok: boolean; message: string } | null;

async function requireOwner(): Promise<ActionState | null> {
  const s = await getAdminSession();
  if (!s) return { ok: false, message: 'Your session ended. Sign in again.' };
  if (s.role !== 'owner') return { ok: false, message: 'Guest access is read-only.' };
  return null;
}

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  const password = String(form.get('password') ?? '');
  if (!checkOwnerPassword(password)) return { ok: false, message: 'That password is not right.' };
  await setAdminSession('owner');
  redirect('/admin');
}

export async function enterAsGuest() {
  await setAdminSession('guest');
  redirect('/admin');
}

export async function signOut() {
  await clearAdminSession();
  redirect('/admin/sign-in');
}

const STATUS_NOTES: Record<OrderStatus, string> = {
  paid: 'Marked as paid',
  packed: 'Packed and ready to ship',
  shipped: 'Handed to the courier',
  delivered: 'Delivered',
  cancelled: 'Order cancelled, items returned to stock',
};

export async function setOrderStatus(_: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireOwner();
  if (denied) return denied;
  const number = String(form.get('number'));
  const status = String(form.get('status')) as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) return { ok: false, message: 'Unknown status.' };
  const [order] = (await sql`SELECT id, status FROM orders WHERE number = ${number}`) as { id: string; status: string }[];
  if (!order) return { ok: false, message: 'Order not found.' };
  if (order.status === status) return { ok: true, message: 'No change.' };
  if (order.status === 'cancelled') return { ok: false, message: 'Cancelled orders cannot be reopened.' };

  const queries = [
    sql`UPDATE orders SET status = ${status}, updated_at = now() WHERE id = ${order.id}`,
    sql`INSERT INTO order_events (order_id, type, note) VALUES (${order.id}, ${status}, ${STATUS_NOTES[status]})`,
  ];
  if (status === 'cancelled') {
    queries.push(
      sql`UPDATE variants v SET stock = v.stock + i.quantity FROM order_items i WHERE i.order_id = ${order.id} AND i.variant_id = v.id`,
      sql`INSERT INTO stock_movements (variant_id, delta, reason, order_id)
          SELECT variant_id, quantity, 'Cancelled order', order_id FROM order_items WHERE order_id = ${order.id} AND variant_id IS NOT NULL`,
    );
  }
  await sql.transaction(queries);
  if (status === 'cancelled') updateTag('catalog');
  refresh();
  return { ok: true, message: `${number}: ${STATUS_NOTES[status].toLowerCase()}.` };
}

export async function adjustStock(_: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireOwner();
  if (denied) return denied;
  const id = Number(form.get('variantId'));
  const target = Math.floor(Number(form.get('stock')));
  if (!Number.isInteger(id) || !(target >= 0 && target <= 999)) return { ok: false, message: 'Enter a stock level from 0 to 999.' };
  const [row] = (await sql`SELECT stock, sku FROM variants WHERE id = ${id}`) as { stock: number; sku: string }[];
  if (!row) return { ok: false, message: 'Variant not found.' };
  const delta = target - row.stock;
  if (delta === 0) return { ok: true, message: 'No change.' };
  await sql.transaction([
    sql`UPDATE variants SET stock = ${target} WHERE id = ${id}`,
    sql`INSERT INTO stock_movements (variant_id, delta, reason) VALUES (${id}, ${delta}, ${delta > 0 ? 'Restocked' : 'Adjusted'})`,
  ]);
  updateTag('catalog');
  refresh();
  return { ok: true, message: `${row.sku} set to ${target}.` };
}

export async function restockLow(): Promise<ActionState> {
  const denied = await requireOwner();
  if (denied) return denied;
  const n = await restockBelow(4, 'Restocked');
  updateTag('catalog');
  refresh();
  return { ok: true, message: n ? `Restocked ${n} variants.` : 'Nothing was low.' };
}
