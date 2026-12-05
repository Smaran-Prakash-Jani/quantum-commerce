import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { inventory } from '@/server/admin/queries';
import { requireAdmin } from '@/components/admin/guard';
import { GuestNote, when } from '@/components/admin/ui';
import { RestockButton, StockCell } from '@/components/admin/forms';

export const metadata: Metadata = { title: 'Inventory' };

export default function InventoryPage() {
  return (
    <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-[6px] bg-line-soft/50" aria-busy="true" aria-label="Loading" />}>
      <Inventory />
    </Suspense>
  );
}

async function Inventory() {
  const me = await requireAdmin();
  const owner = me.role === 'owner';
  const { variants, movements } = await inventory();
  const units = variants.reduce((n, v) => n + Number(v.stock), 0);
  const out = variants.filter((v) => Number(v.stock) === 0).length;

  return (
    <>
      <GuestNote role={me.role} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-semiwide text-title font-semibold tracking-[-0.02em]">Inventory</h1>
          <p className="mt-2 text-small text-ink-2">
            <span className="tabular">{units}</span> units across <span className="tabular">{variants.length}</span> variants{out ? <>, <span className="text-bad">{out} sold out</span></> : null}.
          </p>
        </div>
        {owner && <RestockButton />}
      </div>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-small">
          <thead className="text-ink-3">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">Variant</th><th className="py-2 font-normal">SKU</th>
              <th className="py-2 text-right font-normal">Sold, 7 days</th><th className="py-2 text-right font-normal">Refills to</th><th className="py-2 text-right font-normal">In stock</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => (
              <tr key={String(v.id)} className="border-b border-line-soft">
                <td className="py-2">
                  <Link href={`/products/${v.slug}?v=${v.sku}`} className="flex items-center gap-3 hover:underline underline-offset-4">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-[4px] bg-studio"><Image src={String(v.image)} alt="" fill sizes="40px" className="object-cover" /></span>
                    <span><span className="font-wide font-bold">{String(v.code)}</span> {String(v.title)}</span>
                  </Link>
                </td>
                <td className="py-2 text-ink-2">{String(v.sku)}</td>
                <td className="tabular py-2 text-right">{Number(v.sold_7d)}</td>
                <td className="tabular py-2 text-right text-ink-2">{Number(v.restock_to)}</td>
                <td className="py-2 text-right"><StockCell key={`${v.id}-${v.stock}`} id={Number(v.id)} stock={Number(v.stock)} readOnly={!owner} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-caption text-ink-3">Variants under four units are refilled every night at 03:00 UTC, so the demo never runs dry.</p>

      <section aria-labelledby="moves" className="mt-14">
        <h2 id="moves" className="font-semibold">Stock movements</h2>
        {movements.length === 0 ? (
          <p className="mt-4 text-small text-ink-2">No movements yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line-soft border-y border-line-soft text-small">
            {movements.map((m, i) => {
              const d = Number(m.delta);
              return (
                <li key={i} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                  <span className={`tabular w-12 text-right font-medium ${d < 0 ? 'text-ink' : 'text-ok'}`}>{d > 0 ? `+${d}` : d}</span>
                  <span className="min-w-40 flex-1">{String(m.sku)}</span>
                  <span className="text-ink-2">
                    {String(m.reason)}
                    {m.number ? <> (<Link href={`/admin/orders/${m.number}`} className="tabular underline underline-offset-4">{String(m.number)}</Link>)</> : null}
                  </span>
                  <span className="text-ink-3">{when(m.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
