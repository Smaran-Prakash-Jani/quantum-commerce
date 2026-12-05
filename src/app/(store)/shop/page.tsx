import type { Metadata } from 'next';
import { ShopGrid } from '@/components/ShopGrid';
import { getProducts } from '@/server/commerce/catalog';

export const metadata: Metadata = { title: 'Shop all', description: 'Headphones, a speaker, a keyboard, a mouse, a lamp, a laptop stand, a hub and a power bank.' };

export default async function ShopAll() {
  const products = await getProducts();
  return <ShopGrid title="Everything" blurb="Eight objects, each in two or three finishes." products={products} active="all" />;
}
