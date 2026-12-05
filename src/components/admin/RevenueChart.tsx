'use client';

import { useState } from 'react';
import { formatMoney } from '@/lib/money';

type Day = { day: string; cents: number; orders: number };

function niceMax(v: number) {
  if (v <= 0) return 10000;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * exp >= v) return m * exp;
  return 10 * exp;
}

const short = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dayNum = (iso: string) => String(Number(iso.slice(8, 10)));
const axisMoney = (c: number) => (c >= 100000 ? `$${(c / 100000).toFixed(c % 100000 ? 1 : 0)}k` : `$${Math.round(c / 100)}`);

export function RevenueChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.cents)));
  const ticks = [0, max / 2, max];
  const empty = days.every((d) => d.cents === 0);

  return (
    <figure>
      <div className="relative ml-12 h-48" onMouseLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-line-soft" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="tabular absolute -left-12 -translate-y-1/2 text-caption text-ink-3">{axisMoney(t)}</span>
          </div>
        ))}
        {empty && <p className="absolute inset-0 grid place-items-center text-small text-ink-3">No sales in the last 14 days yet.</p>}
        <ol className="absolute inset-0 flex" aria-label="Revenue per day, last 14 days">
          {days.map((d, i) => {
            const h = (d.cents / max) * 100;
            const today = i === days.length - 1;
            const on = active === i;
            return (
              <li key={d.day} className="relative flex flex-1 justify-center">
                <button
                  type="button"
                  className="absolute inset-0 cursor-default outline-none"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`${today ? 'Today' : short(d.day)}: ${formatMoney(d.cents)} from ${d.orders} order${d.orders === 1 ? '' : 's'}`}
                />
                {d.cents > 0 && (
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute bottom-0 w-[min(24px,70%)] rounded-t-[4px] transition-colors ${on ? 'bg-ink' : active === null ? 'bg-ink/80' : 'bg-ink/35'}`}
                    style={{ height: `max(${h}%, 2px)` }}
                  />
                )}
                {on && (
                  <span role="presentation" className="pointer-events-none absolute z-10 w-max -translate-y-2 rounded-md bg-ink px-3 py-2 text-caption text-paper" style={{ bottom: `${Math.max(h, 0)}%` }}>
                    <span className="block font-medium">{today ? 'Today' : short(d.day)}</span>
                    <span className="tabular block">{formatMoney(d.cents)}, {d.orders} order{d.orders === 1 ? '' : 's'}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="ml-12 mt-2 flex text-caption text-ink-3" aria-hidden>
        {days.map((d, i) => (
          <span key={d.day} className={`flex-1 text-center tabular ${i === days.length - 1 ? 'font-medium text-ink' : ''}`}>
            {i === days.length - 1 ? 'Today' : i % 2 === 1 ? dayNum(d.day) : ''}
          </span>
        ))}
      </div>
      <details className="mt-4 text-small">
        <summary className="cursor-pointer text-ink-2 hover:text-ink">See the numbers</summary>
        <table className="mt-3 w-full max-w-md text-left">
          <thead className="text-ink-3"><tr><th className="py-1 font-normal">Day</th><th className="py-1 text-right font-normal">Orders</th><th className="py-1 text-right font-normal">Revenue</th></tr></thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day} className="border-t border-line-soft"><td className="py-1">{short(d.day)}</td><td className="tabular py-1 text-right">{d.orders}</td><td className="tabular py-1 text-right">{formatMoney(d.cents)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
