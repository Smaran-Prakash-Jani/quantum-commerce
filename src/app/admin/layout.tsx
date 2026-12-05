import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AdminUserBar } from '@/components/admin/AdminUserBar';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s | Quantum admin' }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <div className="min-h-dvh bg-sheet">
      <header className="border-b border-line-soft bg-paper">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-5 md:px-8">
          <Link href="/admin" className="flex items-baseline gap-2">
            <span className="code-mark text-[1.1rem]">QUANTUM</span>
            <span className="text-small text-ink-2">Admin</span>
          </Link>
          <nav aria-label="Admin" className="flex gap-5 text-small text-ink-2">
            <Link href="/admin" className="hover:text-ink">Overview</Link>
            <Link href="/admin/orders" className="hover:text-ink">Orders</Link>
            <Link href="/admin/inventory" className="hover:text-ink">Inventory</Link>
          </nav>
          <div className="ml-auto flex items-center gap-4 text-small">
            <Link href="/" className="text-ink-2 hover:text-ink max-sm:hidden">View store</Link>
            <Suspense fallback={null}><AdminUserBar /></Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-5 py-10 md:px-8">{children}</main>
    </div>
  );
}
