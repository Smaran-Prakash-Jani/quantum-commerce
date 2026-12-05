import Link from 'next/link';
import { Suspense } from 'react';
import { formatMoney } from '@/lib/money';
import { dashboard } from '@/server/admin/queries';
import { requireAdmin } from '@/components/admin/guard';
import { GuestNote, StatusPill, when } from '@/components/admin/ui';
import { RevenueChart } from '@/components/admin/RevenueChart';
import { RestockButton } from '@/components/admin/forms';

export default function AdminHome() {
  return (
    <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-[6px] bg-line-soft/50" aria-busy="true" aria-label="Loading" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const me = await requireAdmin();
  const { totals, byDay, recent, low, top } = await dashboard();
  const t = totals as Record<string, number>;
  const stats = [
    { label: 'Sales today', value: formatMoney(t.today_cents), note: `${t.today_orders} order${t.today_orders === 1 ? '' : 's'}` },
    { label: 'Last 7 days', value: formatMoney(t.week_cents), note: `${t.week_orders} order${t.week_orders === 1 ? '' : 's'}` },
    { label: 'Waiting to be packed', value: String(t.to_pack), note: t.to_pack ? <Link href="/admin/orders?status=paid" className="underline underline-offset-4">Open the queue</Link> : 'All caught up' },
  ];

  return (
    <>
      <GuestNote role={me.role} />
      <h1 className="font-semiwide text-title font-semibold tracking-[-0.02em]">Overview</h1>

      <dl className="mt-8 grid gap-px overflow-hidden rounded-[6px] border border-line bg-line sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-sheet p-5">
            <dt className="text-small text-ink-2">{s.label}</dt>
            <dd className="tabular mt-2 font-semiwide text-[2rem] font-semibold leading-none tracking-[-0.02em]">{s.value}</dd>
            <dd className="mt-2 text-small text-ink-3">{s.note}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="sales" className="mt-12">
        <h2 id="sales" className="font-semibold">Revenue, last 14 days</h2>
        <div className="mt-6"><RevenueChart days={byDay as { day: string; cents: number; orders: number }[]} /></div>
      </section>

      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <section aria-labelledby="recent" className="lg:col-span-7">
          <div className="flex items-baseline justify-between">
            <h2 id="recent" className="font-semibold">Latest orders</h2>
            <Link href="/admin/orders" className="text-small text-ink-2 hover:text-ink">All orders</Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-small text-ink-2">No orders yet. Place one in the store and it shows up here straight away.</p>
          ) : (
            <table className="mt-4 w-full text-left text-small">
              <thead className="text-ink-3"><tr className="border-b border-line"><th className="py-2 font-normal">Order</th><th className="py-2 font-normal">Customer</th><th className="py-2 font-normal max-sm:hidden">Placed (UTC)</th><th className="py-2 font-normal">Status</th><th className="py-2 text-right font-normal">Total</th></tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={String(o.number)} className="border-b border-line-soft">
                    <td className="py-2.5"><Link href={`/admin/orders/${o.number}`} className="font-medium underline-offset-4 hover:underline">{String(o.number)}</Link></td>
                    <td className="py-2.5">{me.show('name', String(o.name))}</td>
                    <td className="py-2.5 text-ink-2 max-sm:hidden">{when(o.created_at)}</td>
                    <td className="py-2.5"><StatusPill status={String(o.status)} /></td>
                    <td className="tabular py-2.5 text-right">{formatMoney(Number(o.total_cents))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="space-y-12 lg:col-span-5">
          <section aria-labelledby="low">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="low" className="font-semibold">Running low</h2>
              {low.length > 0 && me.role === 'owner' && <RestockButton />}
            </div>
            {low.length === 0 ? (
              <p className="mt-4 text-small text-ink-2">Every variant has more than three in stock.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line-soft border-y border-line-soft text-small">
                {low.map((v) => (
                  <li key={String(v.id)} className="flex justify-between gap-4 py-2.5">
                    <span><span className="font-wide font-bold">{String(v.code)}</span> {String(v.title)}</span>
                    <span className={`tabular ${Number(v.stock) === 0 ? 'font-medium text-bad' : 'text-ink-2'}`}>{Number(v.stock) === 0 ? 'Sold out' : `${v.stock} left`}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-caption text-ink-3">Anything under four is topped back up every night at 03:00 UTC.</p>
          </section>

          <section aria-labelledby="top">
            <h2 id="top" className="font-semibold">Best sellers, last 30 days</h2>
            {top.length === 0 ? (
              <p className="mt-4 text-small text-ink-2">Nothing sold yet.</p>
            ) : (
              <ol className="mt-4 space-y-2.5 text-small">
                {top.map((p) => {
                  const share = Number(p.units) / Number(top[0].units);
                  return (
                    <li key={String(p.code)}>
                      <div className="flex justify-between gap-4"><span><span className="font-wide font-bold">{String(p.code)}</span> {String(p.name)}</span><span className="tabular text-ink-2">{String(p.units)} sold</span></div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-line-soft"><div className="h-full rounded-full bg-ink/80" style={{ width: `${share * 100}%` }} /></div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
