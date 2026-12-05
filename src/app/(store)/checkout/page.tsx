import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout/Checkout';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 pt-10 md:px-10 md:pt-14">
      <h1 className="font-semiwide text-display font-semibold tracking-[-0.03em]">Checkout</h1>
      <Checkout />
    </div>
  );
}
