import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '../db';
import type { Product, Variant } from './types';

const { products, variants } = schema;

function shape(rows: (typeof products.$inferSelect)[], vrows: (typeof variants.$inferSelect)[]): Product[] {
  const byProduct = new Map<number, Variant[]>();
  for (const v of vrows) {
    const list = byProduct.get(v.productId) ?? [];
    list.push({ id: v.id, sku: v.sku, title: v.title, optionValues: v.optionValues, priceCents: v.priceCents, stock: v.stock, images: v.images });
    byProduct.set(v.productId, list);
  }
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    code: p.code,
    name: p.name,
    category: p.category,
    tagline: p.tagline,
    description: p.description,
    priceCents: p.priceCents,
    options: p.options,
    specs: p.specs,
    inTheBox: p.inTheBox,
    highlights: p.highlights,
    variants: byProduct.get(p.id) ?? [],
  }));
}

/** Uncached read of the whole range, for the API and admin. */
export async function loadProducts(): Promise<Product[]> {
  const rows = await db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sort));
  if (!rows.length) return [];
  const vrows = await db.select().from(variants).where(inArray(variants.productId, rows.map((r) => r.id))).orderBy(asc(variants.sort));
  return shape(rows, vrows);
}

/** The range for storefront pages: part of the static shell, refreshed by tag after orders and restocks. */
export async function getProducts(): Promise<Product[]> {
  'use cache';
  cacheLife('hours');
  cacheTag('catalog');
  return loadProducts();
}

export async function getProduct(slug: string): Promise<Product | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('catalog', `product:${slug}`);
  const all = await loadProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export function totalStock(p: Product) {
  return p.variants.reduce((n, v) => n + v.stock, 0);
}
