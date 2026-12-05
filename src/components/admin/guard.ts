import 'server-only';
import { redirect } from 'next/navigation';
import { getAdminSession, mask, type AdminSession } from '@/server/admin/session';

export async function requireAdmin(): Promise<AdminSession & { show: (kind: 'email' | 'name', v: string) => string }> {
  const s = await getAdminSession();
  if (!s) redirect('/admin/sign-in');
  return { ...s, show: (kind, v) => (s.role === 'owner' ? v : mask[kind](v)) };
}
