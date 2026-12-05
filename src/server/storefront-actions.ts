'use server';

import { headers } from 'next/headers';
import { updateTag } from 'next/cache';
import { placeOrder, type CheckoutResult } from './commerce/checkout';
import { quoteCart } from './commerce/quote';
import type { CartLineInput, Quote } from './commerce/types';

export async function quoteAction(lines: CartLineInput[]): Promise<Quote> {
  return quoteCart(Array.isArray(lines) ? lines.slice(0, 20) : []);
}

export async function checkoutAction(input: unknown): Promise<CheckoutResult> {
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const result = await placeOrder({ ...(input as object), source: 'storefront' }, ip);
  if (result.ok) {
    // read-your-own-writes: stock shown on the product pages updates immediately
    updateTag('catalog');
  }
  return result;
}
