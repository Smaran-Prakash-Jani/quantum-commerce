'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { FREE_SHIPPING_CENTS, formatMoney } from '@/lib/money';
import { bag, bagCount, bagSubtotal, useBag, MAX_LINE_QTY } from './store';
import { QtyStepper } from './QtyStepper';

export function CartDrawer() {
  const { lines, open } = useBag();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const subtotal = bagSubtotal(lines);
  const toFree = Math.max(0, FREE_SHIPPING_CENTS - subtotal);
  const count = bagCount(lines);

  return (
    <dialog
      ref={ref}
      onClose={() => bag.close()}
      onClick={(e) => { if (e.target === ref.current) bag.close(); }}
      aria-label="Your bag"
      className="bag-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[440px] bg-sheet p-0 text-ink backdrop:bg-ink/30"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line-soft px-6 py-5">
          <h2 className="text-lead font-semibold">Bag {count ? <span className="tabular text-ink-3">({count})</span> : null}</h2>
          <button type="button" onClick={() => bag.close()} className="rounded-full px-3 py-1 text-small text-ink-2 hover:bg-line-soft hover:text-ink">
            Close
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6">
            <p className="text-lead">Your bag is empty.</p>
            <p className="text-small text-ink-2">Everything ships free over {formatMoney(FREE_SHIPPING_CENTS)}.</p>
            <Link href="/shop" onClick={() => bag.close()} className="rounded-full bg-ink px-5 py-2.5 text-small font-medium text-paper hover:bg-black">
              Browse the range
            </Link>
          </div>
        ) : (
          <>
            <div className="px-6 pt-4">
              <p className="text-small text-ink-2" aria-live="polite">
                {toFree > 0 ? <>Add {formatMoney(toFree)} more for free shipping.</> : <>Your order ships free.</>}
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-line-soft">
                <div className="h-full rounded-full bg-ink transition-[width] duration-500 ease-out-quart" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_CENTS) * 100)}%` }} />
              </div>
            </div>
            <ul className="flex-1 divide-y divide-line-soft overflow-y-auto px-6">
              {lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-5">
                  <Link href={`/products/${l.slug}`} onClick={() => bag.close()} className="shrink-0 overflow-hidden rounded-md bg-studio">
                    <Image src={l.image} alt="" width={88} height={88} className="block size-22" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold"><span className="font-wide">{l.code}</span> {l.name}</p>
                      <p className="tabular">{formatMoney(l.unitCents * l.quantity)}</p>
                    </div>
                    <p className="text-small text-ink-2">{l.variantTitle}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QtyStepper value={l.quantity} min={0} max={MAX_LINE_QTY} onChange={(q) => bag.setQuantity(l.variantId, q)} label={`${l.code} ${l.name}`} />
                      <button type="button" onClick={() => bag.remove(l.variantId)} className="text-small text-ink-2 underline-offset-4 hover:text-ink hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line-soft px-6 py-5">
              <div className="flex justify-between text-body">
                <span>Subtotal</span>
                <span className="tabular font-semibold">{formatMoney(subtotal)}</span>
              </div>
              <p className="mt-1 text-caption text-ink-3">Taxes included. Shipping is worked out at checkout.</p>
              <Link
                href="/checkout"
                onClick={() => bag.close()}
                className="mt-4 flex h-12 items-center justify-center rounded-full bg-ink font-medium text-paper hover:bg-black"
              >
                Check out
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
