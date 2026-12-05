'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { formatMoney } from '@/lib/money';
import { TEST_CARDS, digits, formatCardNumber, luhn, tokenize } from '@/lib/test-cards';
import { checkoutAction, quoteAction } from '@/server/storefront-actions';
import type { Quote } from '@/server/commerce/types';
import { bag, useBag, MAX_LINE_QTY } from '../cart/store';
import { QtyStepper } from '../cart/QtyStepper';
import { COUNTRIES } from '@/lib/countries';
import { Field, Select } from './fields';

type Customer = { email: string; name: string; phone: string; line1: string; line2: string; city: string; region: string; postcode: string; country: string };
const EMPTY: Customer = { email: '', name: '', phone: '', line1: '', line2: '', city: '', region: '', postcode: '', country: 'US' };
const SAMPLE: Customer = { email: 'alex.morgan@example.com', name: 'Alex Morgan', phone: '+1 415 555 0142', line1: '221 Market Street', line2: 'Floor 4', city: 'San Francisco', region: 'CA', postcode: '94105', country: 'US' };
const SAVED_KEY = 'qc.customer.v1';

type Errors = Partial<Record<string, string>>;

function readSaved(): Customer | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY) ?? 'null');
    return saved?.email ? { ...EMPTY, ...saved } : null;
  } catch {
    return null;
  }
}

function validate(c: Customer, card: { number: string; expiry: string; cvc: string }): Errors {
  const e: Errors = {};
  if (!/^\S+@\S+\.\S+$/.test(c.email)) e.email = 'Enter a valid email address.';
  if (c.name.trim().length < 2) e.name = 'Enter your full name.';
  if (c.line1.trim().length < 3) e.line1 = 'Enter a street address.';
  if (c.city.trim().length < 2) e.city = 'Enter a city.';
  if (c.postcode.trim().length < 2) e.postcode = 'Enter a postcode.';
  const n = digits(card.number);
  if (!n) e.cardNumber = 'Enter a card number.';
  else if (!luhn(n)) e.cardNumber = 'That card number is not valid.';
  else if (!tokenize(n)) e.cardNumber = 'This demo only accepts the test cards below. Real card numbers are never sent.';
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(card.expiry);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.expiry = 'Use MM / YY.';
  else {
    const exp = new Date(2000 + Number(m[2]), Number(m[1]), 1);
    if (exp < new Date()) e.expiry = 'This card has expired.';
  }
  if (!/^\d{3,4}$/.test(card.cvc)) e.cvc = 'Enter the 3 digits on the back.';
  return e;
}

const fieldMap: Record<string, string> = {
  'customer.email': 'email', 'customer.name': 'name', 'customer.address.line1': 'line1', 'customer.address.city': 'city',
  'customer.address.postcode': 'postcode', 'customer.address.country': 'country',
};

export function Checkout() {
  const router = useRouter();
  const { lines, hydrated } = useBag();
  const [quote, setQuote] = useState<Quote | null>(null);
  // returning visitors: details saved on this device fill the form (the form only renders on the client)
  const [customer, setCustomer] = useState<Customer>(() => readSaved() ?? EMPTY);
  const [usedSaved, setUsedSaved] = useState(() => readSaved() !== null);
  const [remember, setRemember] = useState(true);
  const [shipping, setShipping] = useState<'standard' | 'express'>('standard');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showCards, setShowCards] = useState(false);
  const [verify, setVerify] = useState<((ok: boolean) => void) | null>(null);
  const [pending, startTransition] = useTransition();
  const [placed, setPlaced] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // price the bag on the server whenever it changes
  const key = useMemo(() => lines.map((l) => `${l.variantId}x${l.quantity}`).join(','), [lines]);
  useEffect(() => {
    if (!hydrated || placed || !lines.length) return;
    let live = true;
    const t = setTimeout(() => {
      quoteAction(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }))).then((q) => { if (live) setQuote(q); });
    }, 120);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hydrated, placed]);

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setCustomer((c) => ({ ...c, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const ship = quote?.shipping.find((s) => s.id === shipping);
  const total = quote ? quote.subtotalCents + (ship?.cents ?? 0) : null;
  const issues = quote?.issues ?? [];

  function fixIssues() {
    for (const i of issues) bag.setQuantity(i.variantId, i.available);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs = validate(customer, card);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError('Check the highlighted fields.');
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (issues.length) { setFormError(issues[0].message); return; }
    const tk = tokenize(card.number)!;
    // the bank sheet has to open outside the transition: React holds a transition's updates until it settles
    if (tk.card.outcome === 'authentication') {
      setVerify(() => (ok: boolean) => {
        setVerify(null);
        if (ok) place(`${tk.token}_verified`);
        else setFormError('Your bank could not verify the payment. Try again or use another card.');
      });
      return;
    }
    place(tk.token);
  }

  function place(token: string) {
    startTransition(async () => {
      const res = await checkoutAction({
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        customer: {
          email: customer.email, name: customer.name, phone: customer.phone,
          address: { line1: customer.line1, line2: customer.line2, city: customer.city, region: customer.region, postcode: customer.postcode, country: customer.country },
        },
        shippingMethod: shipping,
        paymentToken: token,
      });
      if (res.ok) {
        setPlaced(true);
        try {
          if (remember) localStorage.setItem(SAVED_KEY, JSON.stringify(customer));
          else localStorage.removeItem(SAVED_KEY);
        } catch {}
        bag.clear();
        router.push(`/orders/${res.order.token}`);
        return;
      }
      if (res.fieldErrors) {
        const mapped: Errors = {};
        for (const [k, v] of Object.entries(res.fieldErrors)) if (fieldMap[k]) mapped[fieldMap[k]] = v;
        setErrors(mapped);
      }
      if (res.code === 'payment') setErrors((x) => ({ ...x, cardNumber: res.message }));
      if (res.code === 'stock') {
        quoteAction(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }))).then(setQuote);
      }
      setFormError(res.message);
      requestAnimationFrame(() => errorRef.current?.focus());
    });
  }

  if (!hydrated) return <div className="mt-10 h-96 animate-pulse rounded-[6px] bg-line-soft/60" aria-busy="true" aria-label="Loading your bag" />;

  if (!lines.length && !placed) {
    return (
      <div className="mt-10 max-w-lg">
        <p className="text-lead">Your bag is empty, so there is nothing to check out yet.</p>
        <Link href="/shop" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 font-medium text-paper">Browse the range</Link>
      </div>
    );
  }

  const step = 'flex items-baseline gap-3 font-semiwide text-lead font-semibold';
  const num = 'tabular grid size-7 shrink-0 place-items-center rounded-full border border-ink text-small font-semibold';

  return (
    <form onSubmit={submit} noValidate className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="space-y-12 lg:col-span-7">
        <section aria-labelledby="s-contact">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="s-contact" className={step}><span className={num}>1</span>Contact</h2>
            {usedSaved ? (
              <button type="button" className="text-small text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => { setCustomer(EMPTY); setUsedSaved(false); localStorage.removeItem(SAVED_KEY); }}>
                Not you? Clear saved details
              </button>
            ) : (
              <button type="button" className="text-small text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => { setCustomer(SAMPLE); setErrors({}); }}>
                Fill with sample details
              </button>
            )}
          </div>
          {usedSaved && <p className="mt-3 text-small text-ink-2">We filled in the details you saved on this device last time.</p>}
          <Field className="mt-5" label="Email" name="email" type="email" autoComplete="email" inputMode="email" value={customer.email} onChange={set('email')} error={errors.email} hint="For your receipt. We never send marketing." />
        </section>

        <section aria-labelledby="s-delivery">
          <h2 id="s-delivery" className={step}><span className={num}>2</span>Delivery</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2" label="Full name" name="name" autoComplete="shipping name" value={customer.name} onChange={set('name')} error={errors.name} />
            <Field className="sm:col-span-2" label="Street address" name="line1" autoComplete="shipping address-line1" value={customer.line1} onChange={set('line1')} error={errors.line1} />
            <Field className="sm:col-span-2" label="Apartment, floor or suite (optional)" name="line2" autoComplete="shipping address-line2" value={customer.line2} onChange={set('line2')} />
            <Field label="City" name="city" autoComplete="shipping address-level2" value={customer.city} onChange={set('city')} error={errors.city} />
            <Field label="State or region (optional)" name="region" autoComplete="shipping address-level1" value={customer.region} onChange={set('region')} />
            <Field label="Postcode" name="postcode" autoComplete="shipping postal-code" value={customer.postcode} onChange={set('postcode')} error={errors.postcode} />
            <Select label="Country" name="country" autoComplete="shipping country" value={customer.country} onChange={set('country')} error={errors.country}>
              {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </Select>
            <Field className="sm:col-span-2" label="Phone (optional)" name="phone" type="tel" autoComplete="tel" value={customer.phone} onChange={set('phone')} hint="Only used by the courier if they cannot find you." />
          </div>

          <fieldset className="mt-8">
            <legend className="text-small text-ink-2">Shipping speed</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(quote?.shipping ?? []).map((s) => (
                <label key={s.id} className={`flex cursor-pointer items-start justify-between gap-4 rounded-[6px] border p-4 transition-colors ${shipping === s.id ? 'border-ink bg-sheet' : 'border-line hover:border-ink-3'}`}>
                  <span className="flex gap-3">
                    <input type="radio" name="shipping" value={s.id} checked={shipping === s.id} onChange={() => setShipping(s.id)} className="mt-1 accent-ink" />
                    <span>
                      <span className="block font-medium">{s.label}</span>
                      <span className="block text-small text-ink-2">Arrives {s.eta}</span>
                    </span>
                  </span>
                  <span className="tabular font-medium">{s.cents ? formatMoney(s.cents) : 'Free'}</span>
                </label>
              ))}
              {!quote && <div className="h-[78px] animate-pulse rounded-[6px] bg-line-soft/60 sm:col-span-2" />}
            </div>
          </fieldset>
        </section>

        <section aria-labelledby="s-payment">
          <h2 id="s-payment" className={step}><span className={num}>3</span>Payment</h2>
          <p className="mt-3 text-small text-ink-2">
            Payments are simulated. Use one of the{' '}
            <button type="button" className="text-ink underline underline-offset-4" aria-expanded={showCards} onClick={() => setShowCards((v) => !v)}>test cards</button>
            ; any other number is refused before it leaves your browser.
          </p>
          {showCards && (
            <ul className="mt-4 divide-y divide-line-soft rounded-[6px] border border-line bg-sheet">
              {TEST_CARDS.map((c) => (
                <li key={c.number} className="flex items-center justify-between gap-4 px-4 py-3 text-small">
                  <span className="tabular">{formatCardNumber(c.number)}</span>
                  <span className="flex-1 text-ink-2 max-sm:hidden">{c.label}</span>
                  <button type="button" className="rounded-full border border-line px-3 py-1 hover:border-ink" onClick={() => { setCard({ number: formatCardNumber(c.number), expiry: '12 / 30', cvc: '123' }); setErrors((x) => ({ ...x, cardNumber: undefined, expiry: undefined, cvc: undefined })); }}>
                    Use
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 grid grid-cols-2 gap-4">
            <Field className="col-span-2" label="Card number" name="cardNumber" autoComplete="cc-number" inputMode="numeric" placeholder="4242 4242 4242 4242" value={card.number} onChange={(e) => { setCard((c) => ({ ...c, number: formatCardNumber(e.target.value) })); setErrors((x) => ({ ...x, cardNumber: undefined })); }} error={errors.cardNumber} />
            <Field label="Expiry" name="expiry" autoComplete="cc-exp" inputMode="numeric" placeholder="MM / YY" value={card.expiry} onChange={(e) => {
              const d = digits(e.target.value).slice(0, 4);
              setCard((c) => ({ ...c, expiry: d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d }));
              setErrors((x) => ({ ...x, expiry: undefined }));
            }} error={errors.expiry} />
            <Field label="Security code" name="cvc" autoComplete="cc-csc" inputMode="numeric" placeholder="123" value={card.cvc} onChange={(e) => { setCard((c) => ({ ...c, cvc: digits(e.target.value).slice(0, 4) })); setErrors((x) => ({ ...x, cvc: undefined })); }} error={errors.cvc} />
          </div>
          <label className="mt-5 flex items-center gap-3 text-small text-ink-2">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-ink" />
            Save my contact and delivery details on this device for next time (never the card)
          </label>
        </section>
      </div>

      <aside className="lg:col-span-5" aria-labelledby="s-summary">
        <div className="rounded-[6px] border border-line bg-sheet p-6 lg:sticky lg:top-24">
          <h2 id="s-summary" className="font-semiwide text-lead font-semibold">Your order</h2>
          <ul className="mt-4 divide-y divide-line-soft">
            {lines.map((l) => {
              const q = quote?.lines.find((x) => x.variantId === l.variantId);
              const issue = issues.find((i) => i.variantId === l.variantId);
              return (
                <li key={l.variantId} className="flex gap-4 py-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-[4px] bg-studio">
                    <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3 text-small">
                      <p className="font-semibold"><span className="font-wide">{l.code}</span> {l.name}</p>
                      <p className="tabular">{formatMoney((q?.unitCents ?? l.unitCents) * l.quantity)}</p>
                    </div>
                    <p className="text-small text-ink-2">{l.variantTitle}</p>
                    <div className="mt-2"><QtyStepper value={l.quantity} min={0} max={Math.min(MAX_LINE_QTY, Math.max(1, q?.available ?? MAX_LINE_QTY))} onChange={(n) => bag.setQuantity(l.variantId, n)} label={`${l.code} ${l.name}`} /></div>
                    {issue && <p className="mt-2 text-small text-warn">{issue.message}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          {issues.length > 0 && (
            <button type="button" onClick={fixIssues} className="mt-2 w-full rounded-full border border-ink py-2 text-small font-medium hover:bg-ink hover:text-paper">
              Update my bag to what is in stock
            </button>
          )}
          <dl className="mt-4 space-y-2 border-t border-line-soft pt-4 text-small">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular">{quote ? formatMoney(quote.subtotalCents) : '…'}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular">{ship ? (ship.cents ? formatMoney(ship.cents) : 'Free') : '…'}</dd></div>
            <div className="flex justify-between border-t border-line-soft pt-3 text-body font-semibold"><dt>Total</dt><dd className="tabular">{total != null ? formatMoney(total) : '…'}</dd></div>
          </dl>
          <p className="mt-1 text-caption text-ink-3">Taxes included.</p>
          {formError && <p ref={errorRef} tabIndex={-1} role="alert" className="mt-5 rounded-[6px] bg-bad/8 px-4 py-3 text-small text-bad outline-none">{formError}</p>}
          <button type="submit" disabled={pending || !quote} className="mt-5 h-13 w-full rounded-full bg-ink text-body font-medium text-paper hover:bg-black disabled:opacity-60">
            {pending ? 'Placing your order…' : total != null ? `Pay ${formatMoney(total)}` : 'Pay'}
          </button>
          <p className="mt-3 text-center text-caption text-ink-3">Simulated payment. No card is charged.</p>
        </div>
      </aside>

      {verify && <BankCheck amount={total ?? 0} onDone={verify} />}
    </form>
  );
}

/** Stands in for a 3-D Secure screen from the card issuer. */
function BankCheck({ amount, onDone }: { amount: number; onDone: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onDone(false); }} aria-labelledby="bank-title" className="m-auto w-[min(92vw,420px)] rounded-[8px] bg-sheet p-0 text-ink backdrop:bg-ink/40">
      <div className="border-b border-line-soft px-6 py-4 text-small text-ink-2">Example Bank verification</div>
      <div className="px-6 py-6">
        <h2 id="bank-title" className="text-lead font-semibold">Approve this payment?</h2>
        <p className="mt-2 text-body text-ink-2">Quantum is asking to charge <span className="tabular text-ink">{formatMoney(amount)}</span> to your Visa ending 3184. In a real store, your bank would show this screen.</p>
        <div className="mt-6 flex gap-3">
          <button type="button" autoFocus onClick={() => onDone(true)} className="h-11 flex-1 rounded-full bg-ink font-medium text-paper">Approve</button>
          <button type="button" onClick={() => onDone(false)} className="h-11 flex-1 rounded-full border border-line font-medium hover:border-ink">Decline</button>
        </div>
      </div>
    </dialog>
  );
}
