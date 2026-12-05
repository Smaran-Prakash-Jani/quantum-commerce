'use client';

import { useActionState } from 'react';
import { enterAsGuest, signIn } from '@/server/admin/actions';

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <div className="mt-8 space-y-8">
      <form action={enterAsGuest} className="rounded-[6px] border border-line bg-paper p-6">
        <h2 className="font-semibold">Look around</h2>
        <p className="mt-1 text-small text-ink-2">See the real dashboard, orders and stock. Customer details are hidden and nothing can be changed.</p>
        <button className="mt-4 h-11 w-full rounded-full bg-ink font-medium text-paper hover:bg-black">Continue as guest</button>
      </form>
      <form action={action} className="rounded-[6px] border border-line bg-paper p-6">
        <h2 className="font-semibold">Owner sign-in</h2>
        <label htmlFor="password" className="mt-4 block text-small text-ink-2">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="mt-1.5 h-11 w-full rounded-[6px] border border-line bg-sheet px-3.5 outline-none focus:border-ink" aria-describedby={state && !state.ok ? 'pw-error' : undefined} />
        {state && !state.ok && <p id="pw-error" role="alert" className="mt-2 text-small text-bad">{state.message}</p>}
        <button disabled={pending} className="mt-4 h-11 w-full rounded-full border border-ink font-medium hover:bg-ink hover:text-paper disabled:opacity-60">
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
