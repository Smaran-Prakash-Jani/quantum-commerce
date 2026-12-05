import { FREE_SHIPPING_CENTS } from './money';
import type { ShippingOption } from './types';

function addBusinessDays(from: Date, days: number) {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) added++;
  }
  return d;
}

const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export function shippingOptions(subtotalCents: number, now = new Date()): ShippingOption[] {
  const free = subtotalCents >= FREE_SHIPPING_CENTS;
  return [
    {
      id: 'standard',
      label: 'Standard',
      detail: '3 to 5 business days',
      cents: free ? 0 : 900,
      eta: `${fmt(addBusinessDays(now, 3))} to ${fmt(addBusinessDays(now, 5))}`,
    },
    {
      id: 'express',
      label: 'Express',
      detail: '1 to 2 business days',
      cents: 1900,
      eta: `${fmt(addBusinessDays(now, 1))} to ${fmt(addBusinessDays(now, 2))}`,
    },
  ];
}
