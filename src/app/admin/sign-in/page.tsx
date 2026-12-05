import type { Metadata } from 'next';
import { SignInForm } from '@/components/admin/SignInForm';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignIn() {
  return (
    <div className="mx-auto max-w-md pt-10">
      <h1 className="font-semiwide text-title font-semibold tracking-[-0.02em]">Store admin</h1>
      <p className="mt-3 text-body text-ink-2">Orders, stock and sales for the Quantum demo store.</p>
      <SignInForm />
    </div>
  );
}
