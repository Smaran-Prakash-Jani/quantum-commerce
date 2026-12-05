export const FREE_SHIPPING_CENTS = 15000;
export const MAX_QTY_PER_LINE = 5;
export const MAX_LINES = 12;

export function formatMoney(cents: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}
