import type { Address, Highlight, ProductOption } from '../db/schema';

export type Variant = {
  id: number;
  sku: string;
  title: string;
  optionValues: Record<string, string>;
  priceCents: number;
  stock: number;
  images: string[];
};

export type Product = {
  id: number;
  slug: string;
  code: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  priceCents: number;
  options: ProductOption[];
  specs: [string, string][];
  inTheBox: string[];
  highlights: Highlight[];
  variants: Variant[];
};

export type CartLineInput = { variantId: number; quantity: number };

export type QuotedLine = {
  variantId: number;
  productSlug: string;
  productName: string;
  code: string;
  variantTitle: string;
  sku: string;
  image: string;
  unitCents: number;
  quantity: number;
  available: number;
  lineCents: number;
};

export type LineIssue = { variantId: number; kind: 'unknown' | 'sold_out' | 'short'; available: number; message: string };

export type ShippingOption = { id: 'standard' | 'express'; label: string; detail: string; cents: number; eta: string };

export type Quote = {
  lines: QuotedLine[];
  issues: LineIssue[];
  subtotalCents: number;
  shipping: ShippingOption[];
  freeShippingThresholdCents: number;
  currency: 'USD';
};

export type CustomerInput = { email: string; name: string; phone?: string; address: Address };

export type { Address };
