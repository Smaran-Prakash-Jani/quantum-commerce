import { revalidateTag } from 'next/cache';
import { handleSchedule } from '@vercel/schedules';
import { sql } from '@/server/db';
import { restockBelow } from '@/server/admin/queries';

// Nightly job (vercel.json "schedules"). The schedule/v1beta trigger makes this function private:
// only Vercel's scheduler can invoke it. Safe to run twice: both steps only act on what is still due.
export const POST = handleSchedule(async (meta) => {
  const restocked = await restockBelow(4, 'Nightly restock');
  const purged = await sql`DELETE FROM orders WHERE created_at < now() - interval '30 days' RETURNING id`;
  await sql`DELETE FROM stock_movements WHERE created_at < now() - interval '30 days'`;
  revalidateTag('catalog', 'max');
  console.log(`${meta.name} ${meta.executionId}: restocked ${restocked} variants, purged ${purged.length} orders`);
});
