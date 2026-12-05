// Test cards for the simulated gateway. Shared by the checkout form (to make tokens) and the
// server (to authorise them). Only these numbers are accepted; real card numbers are refused.
export type TestCard = { number: string; brand: 'Visa' | 'Mastercard' | 'Amex'; outcome: 'success' | 'declined' | 'insufficient_funds' | 'authentication'; label: string };

export const TEST_CARDS: TestCard[] = [
  { number: '4242424242424242', brand: 'Visa', outcome: 'success', label: 'Payment succeeds' },
  { number: '5555555555554444', brand: 'Mastercard', outcome: 'success', label: 'Payment succeeds' },
  { number: '4000002760003184', brand: 'Visa', outcome: 'authentication', label: 'Asks for bank verification' },
  { number: '4000000000000002', brand: 'Visa', outcome: 'declined', label: 'Card is declined' },
  { number: '4000000000009995', brand: 'Visa', outcome: 'insufficient_funds', label: 'Insufficient funds' },
];


export function digits(s: string) {
  return s.replace(/\D/g, '');
}

export function luhn(num: string) {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return num.length >= 12 && sum % 10 === 0;
}

/** Turns a test card into the token the server understands. Returns null for anything else. */
export function tokenize(number: string): { token: string; card: TestCard } | null {
  const n = digits(number);
  const card = TEST_CARDS.find((c) => c.number === n);
  if (!card) return null;
  return { token: `tok_${card.outcome}_${card.brand.toLowerCase()}_${n.slice(-4)}`, card };
}

export function formatCardNumber(s: string) {
  return digits(s).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
}
