import Link from 'next/link';
import { CATEGORIES } from '@/server/catalog-data';
import type { Product } from '@/server/commerce/types';
import { ProductCard } from './ProductCard';

export function ShopGrid({ title, blurb, products, active }: { title: string; blurb: string; products: Product[]; active: string }) {
  const tabs = [{ slug: 'all', label: 'All', href: '/shop' }, ...CATEGORIES.map((c) => ({ slug: c.slug, label: c.label, href: `/shop/${c.slug}` }))];
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-12 md:px-10 md:pt-16">
      <h1 className="font-semiwide text-display font-semibold tracking-[-0.03em]">{title}</h1>
      <p className="mt-4 max-w-xl text-lead text-ink-2">{blurb}</p>
      <nav aria-label="Filter by category" className="mt-10 flex flex-wrap gap-2 border-b border-line pb-5">
        {tabs.map((t) => (
          <Link
            key={t.slug}
            href={t.href}
            aria-current={t.slug === active ? 'page' : undefined}
            className={`rounded-full border px-4 py-1.5 text-small ${t.slug === active ? 'border-ink bg-ink text-paper' : 'border-line text-ink-2 hover:border-ink hover:text-ink'}`}
          >
            {t.label}
          </Link>
        ))}
        <span className="tabular ml-auto self-center text-small text-ink-3">{products.length} {products.length === 1 ? 'product' : 'products'}</span>
      </nav>
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-3 lg:gap-x-8 xl:grid-cols-4">
        {products.map((p, i) => <ProductCard key={p.slug} product={p} priority={i < 4} />)}
      </div>
    </div>
  );
}
