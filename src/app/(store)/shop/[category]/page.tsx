import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ShopGrid } from '@/components/ShopGrid';
import { getProducts } from '@/server/commerce/catalog';
import { CATEGORIES } from '@/server/catalog-data';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/shop/[category]'>): Promise<Metadata> {
  const { category } = await params;
  const c = CATEGORIES.find((x) => x.slug === category);
  return c ? { title: c.label, description: c.blurb } : {};
}

export default function ShopCategory({ params }: PageProps<'/shop/[category]'>) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <Category params={params} />
    </Suspense>
  );
}

function GridSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-12 md:px-10 md:pt-16" aria-busy="true" aria-label="Loading products">
      <div className="h-16 w-64 rounded bg-line-soft" />
      <div className="mt-24 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-3 lg:gap-x-8 xl:grid-cols-4">
        {[0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-[6px] bg-studio" />)}
      </div>
    </div>
  );
}

async function Category({ params }: { params: PageProps<'/shop/[category]'>['params'] }) {
  const { category } = await params;
  const c = CATEGORIES.find((x) => x.slug === category);
  if (!c) notFound();
  const products = (await getProducts()).filter((p) => p.category === c.slug);
  return <ShopGrid title={c.label} blurb={c.blurb} products={products} active={c.slug} />;
}
