// A stand-in payment gateway. The browser turns one of the published test card numbers into a
// token (the card number never leaves the browser); this module "authorises" that token.
// Real card numbers are refused before they are ever sent.

import { TEST_CARDS } from '@/lib/test-cards';

export type PaymentToken = `tok_${string}`;

export type Authorization =
  | { ok: true; brand: string; last4: string; reference: string }
  | { ok: false; code: 'card_declined' | 'insufficient_funds' | 'authentication_required' | 'invalid_token'; message: string };

const MESSAGES = {
  card_declined: 'Your card was declined. Try another card.',
  insufficient_funds: 'Your card has insufficient funds. Try another card.',
  authentication_required: 'Your bank needs you to verify this payment.',
  invalid_token: 'We could not read those card details. Enter them again.',
} as const;

/** tok_<outcome>_<brand>_<last4>[_verified] */
export function authorize(token: string, amountCents: number, reference: string): Authorization {
  const m = /^tok_(success|declined|insufficient_funds|authentication)_(visa|mastercard|amex)_(\d{4})(_verified)?$/.exec(token);
  if (!m || amountCents <= 0) return { ok: false, code: 'invalid_token', message: MESSAGES.invalid_token };
  const [, outcome, brand, last4, verified] = m;
  const card = TEST_CARDS.find((c) => c.number.endsWith(last4) && c.brand.toLowerCase() === brand && c.outcome === outcome);
  if (!card) return { ok: false, code: 'invalid_token', message: MESSAGES.invalid_token };
  if (outcome === 'declined') return { ok: false, code: 'card_declined', message: MESSAGES.card_declined };
  if (outcome === 'insufficient_funds') return { ok: false, code: 'insufficient_funds', message: MESSAGES.insufficient_funds };
  if (outcome === 'authentication' && !verified) return { ok: false, code: 'authentication_required', message: MESSAGES.authentication_required };
  return { ok: true, brand: card.brand, last4, reference: `sim_${reference}` };
}
