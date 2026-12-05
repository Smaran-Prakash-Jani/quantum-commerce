import Link from 'next/link';
import { CATEGORIES } from '@/server/catalog-data';

const PORTFOLIO = 'https://portfoliosmaran.vercel.app/#projects';
const SOURCE = 'https://github.com/Smaran-Prakash-Jani/quantum-commerce';

export function Footer() {
  return (
    <footer className="mt-32 border-t border-line-soft">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <p className="code-mark text-[2rem]">QUANTUM</p>
          <p className="mt-5 max-w-sm text-small text-ink-2">
            A made-up brand and a working store. Every product photo is a path-traced render generated from code, and every payment is simulated.
          </p>
        </div>
        <nav aria-label="Shop" className="text-small md:col-span-2">
          <p className="font-semibold">Shop</p>
          <ul className="mt-3 space-y-2 text-ink-2">
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Link href={`/shop/${c.slug}`} className="hover:text-ink">{c.label}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Under the hood" className="text-small md:col-span-2">
          <p className="font-semibold">Under the hood</p>
          <ul className="mt-3 space-y-2 text-ink-2">
            <li><Link href="/developers" className="hover:text-ink">Commerce API</Link></li>
            <li><Link href="/admin" className="hover:text-ink">Store admin</Link></li>
            <li><a href={SOURCE} className="hover:text-ink">Source code</a></li>
          </ul>
        </nav>
        <div className="text-small md:col-span-3">
          <p className="font-semibold">Good to know</p>
          <ul className="mt-3 space-y-2 text-ink-2">
            <li>Free shipping over $150</li>
            <li>30-day returns</li>
            <li>Two-year warranty</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-3 border-t border-line-soft px-5 py-6 text-caption text-ink-3 md:px-10">
        <span>Built by Smaran Prakash Jani with Next.js, Postgres and a GPU path tracer.</span>
        <a href={PORTFOLIO} className="hover:text-ink">Portfolio</a>
      </div>
    </footer>
  );
}
