import { sql } from 'drizzle-orm';
import {
  boolean, check, index, integer, jsonb, pgSequence, pgTable, serial, text, timestamp, uuid,
} from 'drizzle-orm/pg-core';

export type OptionValue = { value: string; label: string; swatch?: string };
export type ProductOption = { key: string; label: string; values: OptionValue[] };
export type Highlight = { title: string; body: string };
export type Address = { line1: string; line2?: string; city: string; region?: string; postcode: string; country: string };
export type PaymentRecord = { method: 'card'; brand: string; last4: string; simulated: true; reference: string };

export const orderNumberSeq = pgSequence('order_number_seq', { startWith: 10001 });

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  priceCents: integer('price_cents').notNull(),
  options: jsonb('options').$type<ProductOption[]>().notNull(),
  specs: jsonb('specs').$type<[string, string][]>().notNull(),
  inTheBox: jsonb('in_the_box').$type<string[]>().notNull(),
  highlights: jsonb('highlights').$type<Highlight[]>().notNull(),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const variants = pgTable(
  'variants',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull().unique(),
    title: text('title').notNull(),
    optionValues: jsonb('option_values').$type<Record<string, string>>().notNull(),
    priceCents: integer('price_cents').notNull(),
    stock: integer('stock').notNull().default(0),
    restockTo: integer('restock_to').notNull().default(20),
    images: jsonb('images').$type<string[]>().notNull(),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [check('stock_not_negative', sql`${t.stock} >= 0`), index('variants_product_idx').on(t.productId)],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    number: text('number').notNull().unique().default(sql`'QC-' || nextval('order_number_seq')`),
    token: text('token').notNull().unique(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    phone: text('phone'),
    address: jsonb('address').$type<Address>().notNull(),
    shippingMethod: text('shipping_method').notNull(),
    subtotalCents: integer('subtotal_cents').notNull(),
    shippingCents: integer('shipping_cents').notNull(),
    taxCents: integer('tax_cents').notNull(),
    totalCents: integer('total_cents').notNull(),
    currency: text('currency').notNull().default('USD'),
    status: text('status').notNull().default('paid'),
    payment: jsonb('payment').$type<PaymentRecord>().notNull(),
    source: text('source').notNull().default('storefront'),
    ipHash: text('ip_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('orders_created_idx').on(t.createdAt), index('orders_ip_idx').on(t.ipHash, t.createdAt)],
);

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  variantId: integer('variant_id').references(() => variants.id, { onDelete: 'set null' }),
  productSlug: text('product_slug').notNull(),
  productName: text('product_name').notNull(),
  variantTitle: text('variant_title').notNull(),
  sku: text('sku').notNull(),
  image: text('image').notNull(),
  unitCents: integer('unit_cents').notNull(),
  quantity: integer('quantity').notNull(),
});

export const orderEvents = pgTable('order_events', {
  id: serial('id').primaryKey(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  variantId: integer('variant_id').notNull().references(() => variants.id, { onDelete: 'cascade' }),
  delta: integer('delta').notNull(),
  reason: text('reason').notNull(),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
