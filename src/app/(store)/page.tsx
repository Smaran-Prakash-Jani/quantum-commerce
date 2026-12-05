import Link from 'next/link';
import { DeskHero } from '@/components/DeskHero';
import { ProductCard } from '@/components/ProductCard';
import { getProducts } from '@/server/commerce/catalog';
import { CATEGORIES } from '@/server/catalog-data';

export default async function Home() {
  const products = await getProducts();
  return (
    <>
      <DeskHero products={products} />

      <section aria-labelledby="range" className="mx-auto mt-14 max-w-[1440px] px-5 md:mt-16 md:px-10">
        <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
          <h2 id="range" className="font-semiwide text-title font-semibold tracking-[-0.02em]">The range</h2>
          <p className="max-w-sm text-small text-ink-2 max-sm:hidden">Every object ships within a day from our studio, free over $150.</p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-8">
          {products.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 4} />
          ))}
        </div>
      </section>

      <section aria-labelledby="categories" className="mx-auto mt-28 max-w-[1440px] px-5 md:px-10">
        <h2 id="categories" className="sr-only">Shop by category</h2>
        <ul className="grid gap-px overflow-hidden rounded-[6px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c) => {
            const items = products.filter((p) => p.category === c.slug);
            return (
              <li key={c.slug} className="bg-paper">
                <Link href={`/shop/${c.slug}`} className="flex h-full flex-col gap-3 p-6 transition-colors hover:bg-sheet md:p-8">
                  <span className="font-semiwide text-lead font-semibold">{c.label}</span>
                  <span className="text-small text-ink-2">{c.blurb}</span>
                  <span className="mt-auto pt-6 text-small">
                    {items.map((p) => p.code).join(', ')}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="how" className="mx-auto mt-28 grid max-w-[1440px] gap-10 px-5 md:grid-cols-12 md:px-10">
        <h2 id="how" className="font-semiwide text-title font-semibold tracking-[-0.02em] md:col-span-4">How this store works</h2>
        <div className="grid gap-8 text-body text-ink-2 sm:grid-cols-3 md:col-span-8">
          <p><strong className="block font-semibold text-ink">Pages load from the edge.</strong> Products are prerendered and refreshed the moment stock changes, so browsing never waits on the database.</p>
          <p><strong className="block font-semibold text-ink">Checkout is one page.</strong> No account, no steps to click through. Stock is reserved in a single database transaction when you pay.</p>
          <p><strong className="block font-semibold text-ink">The store is headless.</strong> The same commerce API that powers these pages is public. <Link href="/developers" className="text-ink underline underline-offset-4">Read the docs</Link>.</p>
        </div>
      </section>
    </>
  );
}
