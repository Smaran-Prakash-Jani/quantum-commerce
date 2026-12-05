import Image from 'next/image';
import Link from 'next/link';
import { formatMoney } from '@/lib/money';
import type { Product } from '@/server/commerce/types';

export function stockNote(p: Product) {
  const total = p.variants.reduce((n, v) => n + v.stock, 0);
  if (total === 0) return 'Sold out';
  if (p.variants.some((v) => v.stock === 0)) return 'Some finishes sold out';
  if (total <= 6) return 'Low stock';
  return null;
}

export function ProductCard({ product, priority = false, sizes = '(min-width: 1024px) 25vw, 50vw' }: { product: Product; priority?: boolean; sizes?: string }) {
  const first = product.variants[0];
  const alt = first?.images[1];
  const finish = product.options.find((o) => o.key === 'finish');
  const note = stockNote(product);
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-[6px] bg-studio">
        <Image
          src={first.images[0]}
          alt={`${product.code} ${product.name} in ${first.title}`}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover transition-opacity duration-500 ease-out-quart group-hover:opacity-0"
        />
        {alt && (
          <Image src={alt} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-500 ease-out-quart group-hover:opacity-100" />
        )}
        {note && <span className="absolute left-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 text-caption font-medium">{note}</span>}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="code-mark text-[1.75rem]">{product.code}</p>
          <p className="mt-1.5 text-small text-ink-2">{product.name}</p>
        </div>
        <p className="tabular pt-0.5 text-body">{formatMoney(product.priceCents)}</p>
      </div>
      {finish && (
        <ul className="mt-3 flex gap-1.5" aria-label={`${finish.values.length} finishes`}>
          {finish.values.map((v) => (
            <li key={v.value} title={v.label} className="size-3 rounded-full ring-1 ring-ink/15 ring-inset" style={{ background: v.swatch }} />
          ))}
        </ul>
      )}
    </Link>
  );
}
