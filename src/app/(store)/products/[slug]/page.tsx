import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { ProductView } from '@/components/product/ProductView';
import { getProduct, getProducts } from '@/server/commerce/catalog';
import { CATEGORIES } from '@/server/catalog-data';

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return {
    title: `${p.code} ${p.name}`,
    description: p.tagline,
    openGraph: { images: [{ url: p.variants[0].images[0], width: 1400, height: 1400 }] },
  };
}

export default function ProductPage({ params }: PageProps<'/products/[slug]'>) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-6 md:px-10 md:pt-8" aria-busy="true" aria-label="Loading product">
      <div className="h-5 w-40 rounded bg-line-soft" />
      <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="aspect-square rounded-[6px] bg-studio lg:col-span-7" />
        <div className="space-y-5 lg:col-span-5">
          <div className="h-24 w-48 rounded bg-line-soft" />
          <div className="h-8 w-64 rounded bg-line-soft" />
          <div className="h-6 w-80 max-w-full rounded bg-line-soft/70" />
          <div className="mt-10 h-12 rounded-full bg-line-soft" />
        </div>
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<'/products/[slug]'>['params'] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const category = CATEGORIES.find((c) => c.slug === product.category);
  const all = await getProducts();
  const related = [...all.filter((p) => p.category === product.category && p.slug !== product.slug), ...all.filter((p) => p.category !== product.category)].slice(0, 4);
  const inStock = product.variants.some((v) => v.stock > 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `Quantum ${product.code} ${product.name}`,
    description: product.description,
    sku: product.variants[0].sku,
    brand: { '@type': 'Brand', name: 'Quantum' },
    image: product.variants.map((v) => v.images[0]),
    offers: { '@type': 'Offer', price: (product.priceCents / 100).toFixed(2), priceCurrency: 'USD', availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut' },
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-6 md:px-10 md:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Breadcrumb" className="text-small text-ink-3">
        <ol className="flex gap-2">
          <li><Link href="/shop" className="hover:text-ink">Shop</Link></li>
          <li aria-hidden>/</li>
          {category && <><li><Link href={`/shop/${category.slug}`} className="hover:text-ink">{category.label}</Link></li><li aria-hidden>/</li></>}
          <li aria-current="page" className="text-ink-2">{product.code}</li>
        </ol>
      </nav>

      <ProductView product={product} />

      <section aria-labelledby="why" className="mt-24 border-t border-line pt-12 md:mt-32">
        <h2 id="why" className="sr-only">Highlights</h2>
        <div className="grid gap-10 md:grid-cols-3">
          {product.highlights.map((h) => (
            <div key={h.title}>
              <h3 className="font-semiwide text-lead font-semibold">{h.title}</h3>
              <p className="mt-3 max-w-[34ch] text-body text-ink-2">{h.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="specs" className="mt-24 grid gap-10 md:grid-cols-12">
        <h2 id="specs" className="font-semiwide text-title font-semibold tracking-[-0.02em] md:col-span-4">Specifications</h2>
        <div className="md:col-span-8">
          <dl className="divide-y divide-line border-y border-line">
            {product.specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(8rem,1fr)_2fr] gap-6 py-3.5 text-body">
                <dt className="text-ink-2">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[minmax(8rem,1fr)_2fr] gap-6 py-3.5 text-body">
              <dt className="text-ink-2">In the box</dt>
              <dd>
                <ul>{product.inTheBox.map((i) => <li key={i}>{i}</li>)}</ul>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="more" className="mt-28">
        <h2 id="more" className="border-b border-line pb-5 font-semiwide text-title font-semibold tracking-[-0.02em]">Goes well with</h2>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-8">
          {related.map((p) => <ProductCard key={p.slug} product={p} />)}
        </div>
      </section>
    </div>
  );
}
