import { getProducts } from '@/server/commerce/catalog';
import { json, preflight, publicProduct, siteOrigin } from '@/server/api';

export async function GET() {
  const products = await getProducts();
  const origin = siteOrigin();
  return json({ data: products.map((p) => publicProduct(p, origin)) });
}

export const OPTIONS = preflight;
