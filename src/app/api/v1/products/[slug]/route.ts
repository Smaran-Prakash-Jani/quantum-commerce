import { getProduct, getProducts } from '@/server/commerce/catalog';
import { apiError, json, preflight, publicProduct, siteOrigin } from '@/server/api';

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function GET(_req: Request, ctx: RouteContext<'/api/v1/products/[slug]'>) {
  const { slug } = await ctx.params;
  const product = await getProduct(slug);
  if (!product) return apiError(404, 'not_found', `No product with slug "${slug}".`);
  return json({ data: publicProduct(product, siteOrigin()) });
}

export const OPTIONS = preflight;
