import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { formatMoney } from '@/lib/money';
import { listOrders } from '@/server/admin/queries';
import { requireAdmin } from '@/components/admin/guard';
import { GuestNote, STATUS_LABEL, StatusPill, when } from '@/components/admin/ui';

export const metadata: Metadata = { title: 'Orders' };

const FILTERS = ['paid', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function OrdersPage({ searchParams }: PageProps<'/admin/orders'>) {
  return (
    <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-[6px] bg-line-soft/50" aria-busy="true" aria-label="Loading" />}>
      {searchParams.then((sp) => <Orders status={typeof sp.status === 'string' && FILTERS.includes(sp.status) ? sp.status : undefined} />)}
    </Suspense>
  );
}

async function Orders({ status }: { status?: string }) {
  const me = await requireAdmin();
  const rows = await listOrders(status);
  return (
    <>
      <GuestNote role={me.role} />
      <h1 className="font-semiwide text-title font-semibold tracking-[-0.02em]">Orders</h1>
      <nav aria-label="Filter orders" className="mt-6 flex flex-wrap gap-2">
        {[undefined, ...FILTERS].map((f) => (
          <Link
            key={f ?? 'all'}
            href={f ? `/admin/orders?status=${f}` : '/admin/orders'}
            aria-current={f === status ? 'page' : undefined}
            className={`rounded-full border px-3.5 py-1 text-small ${f === status ? 'border-ink bg-ink text-paper' : 'border-line text-ink-2 hover:border-ink hover:text-ink'}`}
          >
            {f ? STATUS_LABEL[f] : 'All'}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="mt-10 text-body text-ink-2">{status ? 'No orders with this status.' : 'No orders yet. Place one in the store and it appears here.'}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-small">
            <thead className="text-ink-3">
              <tr className="border-b border-line">
                <th className="py-2 font-normal">Order</th><th className="py-2 font-normal">Placed (UTC)</th><th className="py-2 font-normal">Customer</th>
                <th className="py-2 font-normal">Country</th><th className="py-2 text-right font-normal">Items</th><th className="py-2 pl-6 font-normal">Status</th>
                <th className="py-2 font-normal">Via</th><th className="py-2 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={String(o.number)} className="border-b border-line-soft">
                  <td className="py-2.5"><Link href={`/admin/orders/${o.number}`} className="font-medium underline-offset-4 hover:underline">{String(o.number)}</Link></td>
                  <td className="py-2.5 text-ink-2">{when(o.created_at)}</td>
                  <td className="py-2.5"><span className="block">{me.show('name', String(o.name))}</span><span className="block text-ink-3">{me.show('email', String(o.email))}</span></td>
                  <td className="py-2.5 text-ink-2">{String(o.country)}</td>
                  <td className="tabular py-2.5 text-right">{String(o.items)}</td>
                  <td className="py-2.5 pl-6"><StatusPill status={String(o.status)} /></td>
                  <td className="py-2.5 text-ink-2">{o.source === 'api' ? 'API' : 'Store'}</td>
                  <td className="tabular py-2.5 text-right">{formatMoney(Number(o.total_cents))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-6 text-caption text-ink-3">Showing up to 200 orders. Demo orders are deleted after 30 days.</p>
    </>
  );
}
