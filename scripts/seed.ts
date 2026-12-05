// Seeds (or re-seeds) the catalogue. Orders are kept unless --reset is passed.
//   node --experimental-strip-types scripts/seed.ts [--reset]
import { neon } from '@neondatabase/serverless';
import { CATALOG } from '../src/server/catalog-data.ts';

try { process.loadEnvFile('.env.local'); } catch {}
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const sql = neon(url);
const reset = process.argv.includes('--reset');

if (reset) {
  await sql`TRUNCATE order_events, order_items, stock_movements, orders RESTART IDENTITY CASCADE`;
  await sql`ALTER SEQUENCE order_number_seq RESTART WITH 10001`;
}

let sort = 0;
for (const p of CATALOG) {
  const [row] = await sql`
    INSERT INTO products (slug, code, name, category, tagline, description, price_cents, options, specs, in_the_box, highlights, sort)
    VALUES (${p.slug}, ${p.code}, ${p.name}, ${p.category}, ${p.tagline}, ${p.description}, ${p.priceCents},
            ${JSON.stringify(p.options)}, ${JSON.stringify(p.specs)}, ${JSON.stringify(p.inTheBox)}, ${JSON.stringify(p.highlights)}, ${sort++})
    ON CONFLICT (slug) DO UPDATE SET code = EXCLUDED.code, name = EXCLUDED.name, category = EXCLUDED.category,
      tagline = EXCLUDED.tagline, description = EXCLUDED.description, price_cents = EXCLUDED.price_cents,
      options = EXCLUDED.options, specs = EXCLUDED.specs, in_the_box = EXCLUDED.in_the_box,
      highlights = EXCLUDED.highlights, sort = EXCLUDED.sort
    RETURNING id`;
  let vsort = 0;
  for (const v of p.variants) {
    const labels = p.options.map((o) => o.values.find((x) => x.value === v.options[o.key])!.label);
    const sku = ['QC', p.code, ...p.options.map((o) => v.options[o.key].slice(0, 3).toUpperCase())].join('-');
    const finishKey = v.options.finish;
    const images = p.views[finishKey].map((view) => `/products/${p.render}-${finishKey}-${view}.webp`);
    await sql`
      INSERT INTO variants (product_id, sku, title, option_values, price_cents, stock, restock_to, images, sort)
      VALUES (${row.id}, ${sku}, ${labels.join(' / ')}, ${JSON.stringify(v.options)}, ${p.priceCents}, ${v.stock}, ${Math.max(12, v.stock)}, ${JSON.stringify(images)}, ${vsort++})
      ON CONFLICT (sku) DO UPDATE SET title = EXCLUDED.title, option_values = EXCLUDED.option_values,
        price_cents = EXCLUDED.price_cents, images = EXCLUDED.images, sort = EXCLUDED.sort,
        restock_to = EXCLUDED.restock_to ${reset ? sql`, stock = EXCLUDED.stock` : sql``}`;
  }
}
const [{ n }] = await sql`SELECT count(*)::int AS n FROM variants`;
console.log(`Seeded ${CATALOG.length} products, ${n} variants${reset ? ' (orders reset)' : ''}.`);
