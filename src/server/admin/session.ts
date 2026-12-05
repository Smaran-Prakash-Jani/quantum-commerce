import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { io } from 'next/cache';

export type AdminRole = 'owner' | 'guest';
export type AdminSession = { role: AdminRole };

const COOKIE = 'qc_admin';
const DAY = 86400;

function secret() {
  const s = process.env.ADMIN_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== 'production') return 'dev-only-admin-secret-change-me-0000000000';
  throw new Error('ADMIN_SECRET must be set (32+ characters)');
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

export function encodeSession(role: AdminRole, ttl = role === 'owner' ? 7 * DAY : DAY) {
  const payload = `${role}.${Math.floor(Date.now() / 1000) + ttl}`;
  return { value: `${payload}.${sign(payload)}`, maxAge: ttl };
}

export function decodeSession(value: string | undefined): AdminSession | null {
  if (!value) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [role, exp, mac] = parts;
  if (role !== 'owner' && role !== 'guest') return null;
  const expected = Buffer.from(sign(`${role}.${exp}`));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return { role };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  await io(); // the expiry check reads the clock
  return decodeSession(value);
}

export async function setAdminSession(role: AdminRole) {
  const { value, maxAge } = encodeSession(role);
  (await cookies()).set(COOKIE, value, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge });
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

export function checkOwnerPassword(input: string) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  const a = createHmac('sha256', 'cmp').update(input).digest();
  const b = createHmac('sha256', 'cmp').update(real).digest();
  return timingSafeEqual(a, b);
}

/** Guests see the shape of the data, never who placed an order. */
export const mask = {
  email(e: string) {
    const [user, domain = ''] = e.split('@');
    const [host, ...tld] = domain.split('.');
    return `${user.slice(0, 1)}•••@${host.slice(0, 1)}•••.${tld.join('.') || '•••'}`;
  },
  name(n: string) {
    const [first, ...rest] = n.trim().split(/\s+/);
    return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
  },
};
