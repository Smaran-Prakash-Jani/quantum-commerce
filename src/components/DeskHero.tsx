import Image from 'next/image';
import Link from 'next/link';
import { formatMoney } from '@/lib/money';
import type { Product } from '@/server/commerce/types';

// Where each product sits in the full 2400x1120 render, projected from the render camera (percent of width, height).
const SPOTS: Record<string, [number, number]> = {
  'q1-headphones': [17.5, 52],
  's2-speaker': [36.9, 50.2],
  'l4-desk-lamp': [75, 34.8],
  'h8-usb-c-hub': [61.1, 62.8],
  'k75-keyboard': [58.6, 70.3],
  'm3-mouse': [80.8, 72.4],
  'p20-power-bank': [87.6, 63.8],
};

export function DeskHero({ products }: { products: Product[] }) {
  const spots = products.filter((p) => SPOTS[p.slug]);
  return (
    // The section sits on the render's own backdrop colour (studio), so headline and photo read as one space.
    <section aria-labelledby="hero-title" className="bg-[linear-gradient(to_bottom,var(--color-studio)_55%,var(--color-paper))]">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-5 pt-10 md:grid-cols-12 md:items-end md:gap-10 md:px-10 md:pt-16">
        <h1 id="hero-title" className="font-semiwide text-display font-semibold tracking-[-0.03em] md:col-span-7">
          Tools for a calmer desk.
        </h1>
        <div className="md:col-span-5 md:pb-2">
          <p className="max-w-[28rem] text-lead text-ink-2">
            Eight objects in aluminium, steel and knit, designed to sit together. <span className="max-md:hidden">Point at anything on the desk to see it.</span>
          </p>
          <Link href="/shop" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 font-medium text-paper hover:bg-black">Shop the range</Link>
        </div>
      </div>

      <div className="desk-fade relative mx-auto mt-2 max-w-[1920px]">
        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[2400/1120]">
          <Image
            src="/hero/desk.webp"
            alt="The Quantum range arranged on a desk: headphones, speaker, lamp, keyboard, hub, mouse and power bank."
            fill
            preload
            sizes="100vw"
            quality={85}
            className="object-cover object-[60%_50%] sm:object-center"
          />
          <ul className="absolute inset-0 hidden md:block">
            {spots.map((p) => {
              const [x, y] = SPOTS[p.slug];
              return (
                <li key={p.slug} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
                  <Link href={`/products/${p.slug}`} className="group relative -ml-3 -mt-3 flex size-6 items-center justify-center rounded-full" aria-label={`${p.code} ${p.name}, ${formatMoney(p.priceCents)}`}>
                    <span className="absolute inset-0 rounded-full bg-sheet/70 ring-1 ring-ink/10 backdrop-blur-sm transition-transform duration-300 ease-out-quart group-hover:scale-125 group-focus-visible:scale-125" />
                    <span className="relative size-2 rounded-full bg-signal" />
                    <span className="pointer-events-none absolute left-1/2 top-8 z-10 w-max -translate-x-1/2 translate-y-1 rounded-md bg-ink px-3 py-2 text-small text-paper opacity-0 transition duration-200 ease-out-quart group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      <span className="font-wide font-bold">{p.code}</span> {p.name}
                      <span className="tabular ml-3 text-paper/70">{formatMoney(p.priceCents)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
