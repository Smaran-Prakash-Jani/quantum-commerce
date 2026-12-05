import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <p className="bg-ink px-5 py-2 text-center text-caption text-paper">
        Demo store. Orders are real database writes, but nothing ships and no card is ever charged.
      </p>
      <Header />
      <main>{children}</main>
      <Footer />
      <CartDrawer />
    </>
  );
}
