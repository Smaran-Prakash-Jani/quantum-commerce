import Link from 'next/link';

export const STATUS_STYLE: Record<string, string> = {
  paid: 'bg-signal/15 text-[#9a3412]',
  packed: 'bg-line-soft text-ink',
  shipped: 'bg-ink/10 text-ink',
  delivered: 'bg-ok/12 text-ok',
  cancelled: 'bg-bad/10 text-bad',
};
export const STATUS_LABEL: Record<string, string> = { paid: 'To pack', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };

export function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-caption font-medium ${STATUS_STYLE[status] ?? 'bg-line-soft'}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function GuestNote({ role }: { role: string }) {
  if (role !== 'guest') return null;
  return (
    <p className="mb-8 rounded-[6px] border border-line bg-paper px-4 py-3 text-small text-ink-2">
      You are looking around as a guest. Customer names and emails are shortened, addresses are hidden, and changes are switched off.{' '}
      <Link href="/admin/sign-in" className="text-ink underline underline-offset-4">Sign in as the owner</Link> to manage the store.
    </p>
  );
}

export const when = (d: unknown) =>
  new Date(String(d)).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
