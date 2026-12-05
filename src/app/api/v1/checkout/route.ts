import { revalidateTag } from 'next/cache';
import { placeOrder } from '@/server/commerce/checkout';
import { apiError, json, preflight, readJson, siteOrigin } from '@/server/api';

const STATUS = { invalid: 422, stock: 409, payment: 402, rate_limited: 429, error: 500 } as const;

export async function POST(req: Request) {
  const raw = await readJson(req);
  if (raw === undefined || typeof raw !== 'object') return apiError(400, 'invalid_request', 'Send a JSON body. See /developers for the shape.');
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const result = await placeOrder({ ...raw, source: 'api' }, ip);
  if (!result.ok) {
    const { code, message, fieldErrors, issues, paymentCode } = result;
    return apiError(STATUS[code], paymentCode ?? code, message, { fieldErrors, issues });
  }
  revalidateTag('catalog', 'max');
  const { number, token, totalCents } = result.order;
  return json(
    { data: { number, total: { amount: totalCents, currency: 'USD' }, status: 'paid', statusUrl: `${siteOrigin()}/orders/${token}`, token } },
    { status: 201 },
  );
}

export const OPTIONS = preflight;
