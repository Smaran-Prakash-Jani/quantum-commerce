import { getOrderByToken } from '@/server/commerce/orders';
import { apiError, json, preflight } from '@/server/api';

export async function GET(_req: Request, ctx: RouteContext<'/api/v1/orders/[token]'>) {
  const { token } = await ctx.params;
  const o = await getOrderByToken(token);
  if (!o) return apiError(404, 'not_found', 'No order matches that token.');
  return json({
    data: {
      number: o.number, status: o.status, createdAt: o.createdAt,
      items: o.items.map((i) => ({ sku: i.sku, name: i.productName, variant: i.variantTitle, quantity: i.quantity, unit: { amount: i.unitCents, currency: 'USD' } })),
      shipping: { method: o.shippingMethod, amount: o.shippingCents, currency: 'USD' },
      total: { amount: o.totalCents, currency: 'USD' },
      events: o.events,
    },
  });
}

export const OPTIONS = preflight;
