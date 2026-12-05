import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { formatMoney } from '@/lib/money';
import { getOrderByToken } from '@/server/commerce/orders';
import { COUNTRIES } from '@/lib/countries';

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false } };

const STEPS = ['paid', 'packed', 'shipped', 'delivered'] as const;
const STEP_LABEL: Record<string, string> = { paid: 'Paid', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' };

export default function OrderPage({ params }: PageProps<'/orders/[token]'>) {
  return (
    <div className="mx-auto max-w-[1100px] px-5 pt-10 md:px-10 md:pt-14">
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[6px] bg-line-soft/60" aria-busy="true" aria-label="Loading your order" />}>
        {params.then(({ token }) => <OrderDetails token={token} />)}
      </Suspense>
    </div>
  );
}

async function OrderDetails({ token }: { token: string }) {
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const first = order.name.split(' ')[0];
  const cancelled = order.status === 'cancelled';
  const reached = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const placed = new Date(order.createdAt);
  const country = COUNTRIES.find(([c]) => c === order.address.country)?.[1] ?? order.address.country;
  const eventTime = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';

  return (
    <>
      <p className="text-small text-ink-2">Order <span className="font-medium text-ink">{order.number}</span></p>
      <h1 className="mt-3 max-w-3xl font-semiwide text-display font-semibold tracking-[-0.03em]">
        {cancelled ? 'This order was cancelled.' : `Thanks, ${first}. Your order is in.`}
      </h1>
      <p className="mt-5 max-w-2xl text-lead text-ink-2">
        {cancelled
          ? 'Nothing will ship, and the items have gone back into stock.'
          : <>A receipt would normally go to {order.email}. This is a demo, so no email is sent and nothing ships. Keep this page: its link is how you check on the order.</>}
      </p>

      {!cancelled && (
        <ol className="mt-12 grid grid-cols-4 gap-2" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === reached ? 'step' : undefined}>
              <div className={`h-1 rounded-full ${i <= reached ? 'bg-ink' : 'bg-line'}`} />
              <p className={`mt-3 text-small ${i <= reached ? 'font-medium' : 'text-ink-3'}`}>{STEP_LABEL[s]}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-14 grid gap-12 md:grid-cols-12">
        <section aria-labelledby="items" className="md:col-span-7">
          <h2 id="items" className="border-b border-line pb-4 font-semiwide text-lead font-semibold">What you ordered</h2>
          <ul className="divide-y divide-line-soft">
            {order.items.map((i) => (
              <li key={i.sku} className="flex gap-4 py-5">
                <Link href={`/products/${i.productSlug}`} className="relative size-20 shrink-0 overflow-hidden rounded-[4px] bg-studio">
                  <Image src={i.image} alt="" fill sizes="80px" className="object-cover" />
                </Link>
                <div className="flex flex-1 justify-between gap-4">
                  <div>
                    <p className="font-semibold">{i.productName}</p>
                    <p className="text-small text-ink-2">{i.variantTitle}</p>
                    <p className="tabular text-small text-ink-3">Qty {i.quantity}</p>
                  </div>
                  <p className="tabular">{formatMoney(i.unitCents * i.quantity)}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line pt-4 text-small">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular">{formatMoney(order.subtotalCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Shipping ({order.shippingMethod})</dt><dd className="tabular">{order.shippingCents ? formatMoney(order.shippingCents) : 'Free'}</dd></div>
            <div className="flex justify-between pt-2 text-body font-semibold"><dt>Total paid</dt><dd className="tabular">{formatMoney(order.totalCents)}</dd></div>
          </dl>
        </section>

        <aside className="space-y-10 md:col-span-5">
          <section aria-labelledby="ship-to">
            <h2 id="ship-to" className="font-semiwide text-lead font-semibold">Shipping to</h2>
            <address className="mt-3 text-body not-italic text-ink-2">
              {order.name}<br />{order.address.line1}{order.address.line2 ? <>, {order.address.line2}</> : null}<br />
              {order.address.city}{order.address.region ? `, ${order.address.region}` : ''} {order.address.postcode}<br />{country}
            </address>
          </section>
          <section aria-labelledby="paid-with">
            <h2 id="paid-with" className="font-semiwide text-lead font-semibold">Paid with</h2>
            <p className="mt-3 text-body text-ink-2">{order.payment.brand} ending {order.payment.last4} (simulated)</p>
          </section>
          <section aria-labelledby="history">
            <h2 id="history" className="font-semiwide text-lead font-semibold">History</h2>
            <ol className="mt-3 space-y-3 border-l border-line pl-5 text-small">
              {[...order.events].reverse().map((e, i) => (
                <li key={i}>
                  <p>{e.note}</p>
                  <p className="text-ink-3">{eventTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
      <p className="mt-16 text-small text-ink-3">Placed {placed.toUTCString()}</p>
      <Link href="/shop" className="mt-8 inline-flex rounded-full border border-ink px-6 py-3 font-medium hover:bg-ink hover:text-paper">Keep browsing</Link>
    </>
  );
}
