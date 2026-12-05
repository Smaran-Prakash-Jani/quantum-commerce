'use client';

import { useActionState, useState } from 'react';
import { adjustStock, restockLow, setOrderStatus, type ActionState } from '@/server/admin/actions';

function Notice({ state }: { state: ActionState }) {
  if (!state) return null;
  return <p role="status" className={`text-small ${state.ok ? 'text-ok' : 'text-bad'}`}>{state.message}</p>;
}

export function RestockButton() {
  const [state, action, pending] = useActionState(restockLow, null);
  return (
    <form action={action} className="flex items-center gap-3">
      <Notice state={state} />
      <button disabled={pending} className="rounded-full border border-ink px-3 py-1 text-small font-medium hover:bg-ink hover:text-paper disabled:opacity-60">
        {pending ? 'Restocking…' : 'Restock now'}
      </button>
    </form>
  );
}

const NEXT: Record<string, { status: string; label: string }[]> = {
  paid: [{ status: 'packed', label: 'Mark as packed' }],
  packed: [{ status: 'shipped', label: 'Mark as shipped' }],
  shipped: [{ status: 'delivered', label: 'Mark as delivered' }],
  delivered: [],
  cancelled: [],
};

export function StatusControls({ number, status, readOnly }: { number: string; status: string; readOnly: boolean }) {
  const [state, action, pending] = useActionState(setOrderStatus, null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const next = NEXT[status] ?? [];
  const canCancel = status === 'paid' || status === 'packed';
  if (readOnly) return <p className="text-small text-ink-3">Guests cannot change orders.</p>;
  if (!next.length && !canCancel) return <p className="text-small text-ink-3">This order is closed.</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="number" value={number} />
      <div className="flex flex-wrap gap-2">
        {next.map((n) => (
          <button key={n.status} name="status" value={n.status} disabled={pending} className="rounded-full bg-ink px-4 py-2 text-small font-medium text-paper hover:bg-black disabled:opacity-60">
            {n.label}
          </button>
        ))}
        {canCancel && !confirmCancel && (
          <button type="button" onClick={() => setConfirmCancel(true)} className="rounded-full border border-line px-4 py-2 text-small hover:border-bad hover:text-bad">
            Cancel order
          </button>
        )}
        {canCancel && confirmCancel && (
          <>
            <button name="status" value="cancelled" disabled={pending} className="rounded-full bg-bad px-4 py-2 text-small font-medium text-white disabled:opacity-60">
              Yes, cancel and return stock
            </button>
            <button type="button" onClick={() => setConfirmCancel(false)} className="rounded-full px-3 py-2 text-small text-ink-2 hover:text-ink">Keep it</button>
          </>
        )}
      </div>
      <Notice state={state} />
    </form>
  );
}

export function StockCell({ id, stock, readOnly }: { id: number; stock: number; readOnly: boolean }) {
  const [state, action, pending] = useActionState(adjustStock, null);
  const [value, setValue] = useState(String(stock));
  if (readOnly) return <span className={`tabular ${stock === 0 ? 'font-medium text-bad' : ''}`}>{stock}</span>;
  const dirty = value !== String(stock);
  return (
    <form action={action} className="flex items-center justify-end gap-2">
      <input type="hidden" name="variantId" value={id} />
      <label className="sr-only" htmlFor={`stock-${id}`}>Stock</label>
      <input
        id={`stock-${id}`}
        name="stock"
        type="number"
        min={0}
        max={999}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={`tabular h-8 w-16 rounded-[4px] border bg-sheet px-2 text-right text-small outline-none focus:border-ink ${stock === 0 ? 'border-bad/60 text-bad' : 'border-line'}`}
      />
      <button disabled={!dirty || pending} className="h-8 rounded-full border border-ink px-3 text-caption font-medium hover:bg-ink hover:text-paper disabled:invisible">
        {pending ? 'Saving' : 'Save'}
      </button>
      {state && !state.ok && <span role="alert" className="text-caption text-bad">{state.message}</span>}
    </form>
  );
}
