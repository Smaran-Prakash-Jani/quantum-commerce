import { getAdminSession } from '@/server/admin/session';
import { signOut } from '@/server/admin/actions';

export async function AdminUserBar() {
  const s = await getAdminSession();
  if (!s) return null;
  return (
    <form action={signOut} className="flex items-center gap-3">
      <span className={`rounded-full px-2.5 py-0.5 text-caption font-medium ${s.role === 'owner' ? 'bg-ink text-paper' : 'bg-line-soft text-ink-2'}`}>
        {s.role === 'owner' ? 'Owner' : 'Guest, read-only'}
      </span>
      <button className="text-ink-2 hover:text-ink">Sign out</button>
    </form>
  );
}
