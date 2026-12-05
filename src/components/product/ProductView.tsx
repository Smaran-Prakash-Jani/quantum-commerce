'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { formatMoney, FREE_SHIPPING_CENTS } from '@/lib/money';
import type { Product, Variant } from '@/server/commerce/types';
import { bag, MAX_LINE_QTY } from '../cart/store';
import { QtyStepper } from '../cart/QtyStepper';

function matches(v: Variant, sel: Record<string, string>) {
  return Object.entries(sel).every(([k, val]) => v.optionValues[k] === val);
}

function shipDate() {
  const d = new Date();
  // orders before 3pm ship today; delivery 3 business days later
  let days = d.getHours() < 15 ? 3 : 4;
  while (days > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days--;
  }
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

const noop = () => () => {};
const urlSku = () => new URLSearchParams(location.search).get('v');

export function ProductView({ product }: { product: Product }) {
  const router = useRouter();
  const initial = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  // deep links: /products/k75-keyboard?v=QC-K75-SIL-TAC (read after hydration, the page itself is prerendered)
  const sku = useSyncExternalStore(noop, urlSku, () => null);
  const eta = useSyncExternalStore(noop, shipDate, () => null);
  const [picked, setPicked] = useState<Record<string, string> | null>(null);
  const selection = picked ?? product.variants.find((x) => x.sku === sku)?.optionValues ?? initial.optionValues;
  const [imageIndex, setImageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = useMemo(() => product.variants.find((v) => matches(v, selection)) ?? product.variants[0], [product.variants, selection]);
  const images = variant.images;
  const image = images[Math.min(imageIndex, images.length - 1)];
  const maxQty = Math.max(1, Math.min(MAX_LINE_QTY, variant.stock));

  function choose(key: string, value: string) {
    const next = { ...selection, [key]: value };
    // keep the other choices if that combination exists, otherwise fall back to the first variant with this value
    const exact = product.variants.find((v) => matches(v, next));
    const fallback = product.variants.find((v) => v.optionValues[key] === value);
    const v = exact ?? fallback;
    if (!v) return;
    if (key === 'finish' && v.images[0] !== variant.images[0]) setImageIndex(0);
    setPicked(v.optionValues);
    setQty(1);
    history.replaceState(null, '', `?v=${v.sku}`);
  }

  function line() {
    return { variantId: variant.id, slug: product.slug, code: product.code, name: product.name, variantTitle: variant.title, image: variant.images[0], unitCents: variant.priceCents };
  }

  const soldOut = variant.stock <= 0;

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-7">
        <div className="relative aspect-square overflow-hidden rounded-[6px] bg-studio">
          <Image key={image} src={image} alt={`${product.code} ${product.name} in ${variant.title}`} fill preload sizes="(min-width: 1024px) 58vw, 100vw" quality={85} className="animate-[fade-in_0.35s_ease-out] object-cover" />
        </div>
        {images.length > 1 && (
          <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5" aria-label="More views">
            {images.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  onClick={() => setImageIndex(i)}
                  aria-label={`View ${i + 1} of ${images.length}`}
                  aria-pressed={i === imageIndex}
                  className={`relative block aspect-square w-full overflow-hidden rounded-[4px] bg-studio ring-offset-2 ring-offset-paper ${i === imageIndex ? 'ring-2 ring-ink' : 'opacity-80 hover:opacity-100'}`}
                >
                  <Image src={src} alt="" fill sizes="120px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-24">
          <h1>
            <span className="code-mark block text-[clamp(4.5rem,9vw,7.5rem)]">{product.code}</span>
            <span className="mt-4 block font-semiwide text-title font-semibold tracking-[-0.02em]">{product.name}</span>
          </h1>
          <p className="mt-3 text-lead text-ink-2">{product.tagline}</p>
          <p className="tabular mt-6 text-title font-medium">{formatMoney(variant.priceCents)}</p>

          {product.options.map((opt) => {
            const current = opt.values.find((v) => v.value === selection[opt.key]);
            return (
              <fieldset key={opt.key} className="mt-8">
                <legend className="text-small">
                  <span className="text-ink-2">{opt.label}</span> <span className="font-medium">{current?.label}</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {opt.values.map((val) => {
                    const candidates = product.variants.filter((v) => v.optionValues[opt.key] === val.value && Object.entries(selection).every(([k, s]) => k === opt.key || v.optionValues[k] === s));
                    const out = candidates.length > 0 && candidates.every((v) => v.stock <= 0);
                    const on = selection[opt.key] === val.value;
                    return val.swatch ? (
                      <button
                        key={val.value}
                        type="button"
                        onClick={() => choose(opt.key, val.value)}
                        aria-pressed={on}
                        aria-label={`${val.label}${out ? ', sold out' : ''}`}
                        title={val.label}
                        className={`relative size-10 rounded-full ring-offset-2 ring-offset-paper transition-shadow ${on ? 'ring-2 ring-ink' : 'ring-1 ring-line hover:ring-ink-3'}`}
                      >
                        <span className="absolute inset-1 rounded-full shadow-[inset_0_-6px_10px_rgba(0,0,0,0.18),inset_0_4px_6px_rgba(255,255,255,0.35)]" style={{ background: val.swatch }} />
                        {out && <span className="absolute left-1/2 top-1/2 h-px w-11 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-ink" aria-hidden />}
                      </button>
                    ) : (
                      <button
                        key={val.value}
                        type="button"
                        onClick={() => choose(opt.key, val.value)}
                        aria-pressed={on}
                        className={`rounded-full border px-5 py-2 text-small ${on ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'} ${out ? 'line-through decoration-ink-3' : ''}`}
                      >
                        {val.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <p className="mt-8 flex items-center gap-2.5 text-small" aria-live="polite">
            <span className={`size-2 rounded-full ${soldOut ? 'bg-bad' : variant.stock <= 5 ? 'bg-signal' : 'bg-ok'}`} aria-hidden />
            {soldOut ? `Sold out in ${variant.title}. We restock daily.` : variant.stock <= 5 ? `Only ${variant.stock} left in ${variant.title}.` : 'In stock and ready to ship.'}
          </p>

          <div className="mt-5 flex gap-3">
            <QtyStepper value={qty} min={1} max={maxQty} onChange={setQty} label={`${product.code} ${product.name}`} />
            <button
              type="button"
              disabled={soldOut}
              onClick={() => { bag.add(line(), qty); setAdded(true); setTimeout(() => setAdded(false), 1600); }}
              className="h-12 flex-1 rounded-full bg-ink font-medium text-paper transition-colors hover:bg-black disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-3"
            >
              {soldOut ? 'Sold out' : added ? 'Added to bag' : 'Add to bag'}
            </button>
          </div>
          <button
            type="button"
            disabled={soldOut}
            onClick={() => { bag.add(line(), qty, false); router.push('/checkout'); }}
            className="mt-3 h-12 w-full rounded-full border border-ink font-medium hover:bg-ink hover:text-paper disabled:hidden"
          >
            Buy now
          </button>

          <p className="mt-6 text-small text-ink-2">
            {eta ? <>Order now for delivery by <span className="text-ink">{eta}</span>. </> : null}
            Free shipping over {formatMoney(FREE_SHIPPING_CENTS)}, 30-day returns.
          </p>
          <p className="mt-8 max-w-[52ch] border-t border-line pt-6 text-body text-ink-2">{product.description}</p>
        </div>
      </div>
    </div>
  );
}
