import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { formatMoney } from '@/lib/money';
import { getOrderByNumber } from '@/server/commerce/orders';
import { requireAdmin } from '@/components/admin/guard';
import { GuestNote, StatusPill, when } from '@/components/admin/ui';
import { StatusControls } from '@/components/admin/forms';

export default function AdminOrderPage({ params }: PageProps<'/admin/orders/[number]'>) {
  return (
    <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-[6px] bg-line-soft/50" aria-busy="true" aria-label="Loading" />}>
      {params.then(({ number }) => <AdminOrder number={decodeURIComponent(number)} />)}
    </Suspense>
  );
}

async function AdminOrder({ number }: { number: string }) {
  const me = await requireAdmin();
  const order = await getOrderByNumber(number);
  if (!order) notFound();
  const owner = me.role === 'owner';
  const a = order.address;

  return (
    <>
      <GuestNote role={me.role} />
      <Link href="/admin/orders" className="text-small text-ink-2 hover:text-ink">Back to orders</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <h1 className="font-semiwide text-title font-semibold tracking-[-0.02em]">{order.number}</h1>
        <StatusPill status={order.status} />
      </div>
      <p className="mt-2 text-small text-ink-2">Placed {when(order.createdAt)} UTC through the {order.source === 'api' ? 'API' : 'storefront'}</p>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <section aria-labelledby="next">
            <h2 id="next" className="sr-only">Update status</h2>
            <StatusControls number={order.number} status={order.status} readOnly={!owner} />
          </section>

          <section aria-labelledby="items" className="mt-10">
            <h2 id="items" className="border-b border-line pb-3 font-semibold">Items</h2>
            <ul className="divide-y divide-line-soft">
              {order.items.map((i) => (
                <li key={i.sku} className="flex gap-4 py-4">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-[4px] bg-studio"><Image src={i.image} alt="" fill sizes="56px" className="object-cover" /></div>
                  <div className="flex flex-1 justify-between gap-4 text-small">
                    <div><p className="font-medium">{i.productName}</p><p className="text-ink-2">{i.variantTitle}</p><p className="text-ink-3">{i.sku}</p></div>
                    <div className="text-right"><p className="tabular">{formatMoney(i.unitCents * i.quantity)}</p><p className="tabular text-ink-3">{i.quantity} × {formatMoney(i.unitCents)}</p></div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line pt-3 text-small">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular">{formatMoney(order.subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-2">Shipping, {order.shippingMethod}</dt><dd className="tabular">{order.shippingCents ? formatMoney(order.shippingCents) : 'Free'}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular">{formatMoney(order.totalCents)}</dd></div>
            </dl>
          </section>
        </div>

        <aside className="space-y-10 text-small lg:col-span-5">
          <section aria-labelledby="customer">
            <h2 id="customer" className="font-semibold">Customer</h2>
            <p className="mt-2">{me.show('name', order.name)}</p>
            <p className="text-ink-2">{me.show('email', order.email)}</p>
            {owner && order.phone && <p className="text-ink-2">{order.phone}</p>}
          </section>
          <section aria-labelledby="ship">
            <h2 id="ship" className="font-semibold">Ship to</h2>
            {owner ? (
              <address className="mt-2 not-italic text-ink-2">{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}{a.region ? `, ${a.region}` : ''} {a.postcode}<br />{a.country}</address>
            ) : (
              <p className="mt-2 text-ink-2">{a.city ? `${a.city.slice(0, 1)}•••, ` : ''}{a.country}</p>
            )}
          </section>
          <section aria-labelledby="pay">
            <h2 id="pay" className="font-semibold">Payment</h2>
            <p className="mt-2 text-ink-2">{order.payment.brand} ending {order.payment.last4}, simulated</p>
            <p className="text-ink-3">Reference {order.payment.reference}</p>
          </section>
          <section aria-labelledby="hist">
            <h2 id="hist" className="font-semibold">History</h2>
            <ol className="mt-3 space-y-3 border-l border-line pl-4">
              {[...order.events].reverse().map((e, i) => (
                <li key={i}><p>{e.note}</p><p className="text-ink-3">{when(e.createdAt)} UTC</p></li>
              ))}
            </ol>
          </section>
          {owner && <p><Link href={`/orders/${order.token}`} className="text-ink-2 underline underline-offset-4 hover:text-ink">Open the customer&apos;s order page</Link></p>}
        </aside>
      </div>
    </>
  );
}
