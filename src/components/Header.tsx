import Link from 'next/link';
import { CATEGORIES } from '@/server/catalog-data';
import { BagButton } from './cart/BagButton';

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line-soft bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-5 md:px-10">
        <Link href="/" className="code-mark text-[1.35rem] tracking-[-0.02em]" aria-label="Quantum home">
          QUANTUM
        </Link>
        <nav aria-label="Categories" className="ml-4 hidden items-center gap-6 text-small text-ink-2 md:flex">
          <Link href="/shop" className="hover:text-ink">All</Link>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/shop/${c.slug}`} className="hover:text-ink">{c.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-5 text-small">
          <Link href="/developers" className="hidden text-ink-2 hover:text-ink sm:inline">API</Link>
          <BagButton />
        </div>
      </div>
      <nav aria-label="Categories" className="flex gap-5 overflow-x-auto px-5 pb-3 text-small text-ink-2 md:hidden">
        <Link href="/shop" className="shrink-0 hover:text-ink">All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/shop/${c.slug}`} className="shrink-0 hover:text-ink">{c.label}</Link>
        ))}
      </nav>
    </header>
  );
}
