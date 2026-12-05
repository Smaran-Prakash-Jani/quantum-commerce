import 'server-only';
import type { Product } from './commerce/types';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

export const json = (data: unknown, init: ResponseInit = {}) =>
  Response.json(data, { ...init, headers: { ...CORS, ...(init.headers ?? {}) } });

export const apiError = (status: number, code: string, message: string, extra: object = {}) =>
  json({ error: { code, message, ...extra } }, { status });

export const preflight = () => new Response(null, { status: 204, headers: CORS });

export async function readJson(req: Request): Promise<unknown | undefined> {
  if (!req.headers.get('content-type')?.includes('application/json')) return undefined;
  const text = await req.text();
  if (text.length > 20_000) return undefined;
  try { return JSON.parse(text); } catch { return undefined; }
}

/** The public shape of a product: absolute image URLs, stock as availability. */
export function publicProduct(p: Product, origin: string) {
  return {
    slug: p.slug,
    code: p.code,
    name: p.name,
    category: p.category,
    tagline: p.tagline,
    description: p.description,
    price: { amount: p.priceCents, currency: 'USD' },
    options: p.options,
    specs: Object.fromEntries(p.specs),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      title: v.title,
      options: v.optionValues,
      price: { amount: v.priceCents, currency: 'USD' },
      available: v.stock,
      images: v.images.map((i) => origin + i),
    })),
    url: `${origin}/products/${p.slug}`,
  };
}

export const siteOrigin = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'https://quantum-commerce.vercel.app';
