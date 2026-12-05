import { z } from 'zod';
import { quoteCart } from '@/server/commerce/quote';
import { apiError, json, preflight, readJson } from '@/server/api';

const body = z.object({ lines: z.array(z.object({ variantId: z.number().int(), quantity: z.number().int() })).max(20) });

export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, 'invalid_request', 'Send JSON like {"lines":[{"variantId":1,"quantity":1}]}.');
  return json({ data: await quoteCart(parsed.data.lines) });
}

export const OPTIONS = preflight;
