import {z} from 'zod';
import {safeUrl, currencies} from './schema';

export const catalogSlug = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const stripeProductId = z.string().regex(/^prod_[a-zA-Z0-9]+$/);
const itemId = z.union([stripeProductId,z.string().regex(/^group_[a-z0-9]+(?:-[a-z0-9]+)*$/)]);
export const stripePriceId = z.string().regex(/^price_[a-zA-Z0-9]+$/);
export const shopConfigSchema = z.object({
  currency: z.enum(currencies).default('EUR'),
  draft: z.boolean().default(false),
  automaticTax: z.boolean().default(false),
  allowPromotionCodes: z.boolean().default(false),
  shippingCountries: z.array(z.string().regex(/^[A-Z]{2}$/)).max(80).default([]),
  shippingRates: z.array(z.string().regex(/^shr_[a-zA-Z0-9]+$/)).max(5).default([]),
}).refine(shop => !shop.shippingRates.length || shop.shippingCountries.length, 'Set shipping countries to use Stripe shipping rates.');

export const variantDimensions = ['size','color','material','pattern'] as const;
const variantSchema = z.object({
  id:stripePriceId,
  title:z.string().min(1).max(250),
  amount:z.string().regex(/^\d+(?:\.\d{1,3})?$/),
  sku:z.string().max(250).optional(),
  options:z.partialRecord(z.enum(variantDimensions),z.string().min(1).max(250)).default({}),
});
const catalogProductSchema = z.object({
  id:itemId,
  slug:catalogSlug,
  title:z.string().min(1).max(250),
  description:z.string().max(10000),
  images:z.array(safeUrl).max(8),
  variants:z.array(variantSchema).min(1),
});
const collectionSchema = z.object({
  slug:catalogSlug,
  title:z.string().min(1).max(250),
  products:z.array(itemId),
});

export const catalogSchema = z.object({
  provider:z.literal('stripe'),
  currency:z.enum(currencies),
  live:z.boolean(),
  products:z.array(catalogProductSchema),
  collections:z.array(collectionSchema),
  addresses:z.record(itemId,catalogSlug).default({}),
}).superRefine((catalog,ctx) => {
  const products = new Set(catalog.products.map(product => product.id));
  const slugs = new Set(catalog.products.map(product => product.slug));
  const prices = catalog.products.flatMap(product => product.variants.map(variant => variant.id));
  if (products.size !== catalog.products.length || slugs.size !== catalog.products.length
    || new Set(prices).size !== prices.length) {
    ctx.addIssue({code:'custom',message:'The shop catalog contains duplicate product, page or price identifiers.'});
  }
  const collections = new Set(catalog.collections.map(collection => collection.slug));
  if (collections.size !== catalog.collections.length || catalog.collections.some(collection =>
    new Set(collection.products).size !== collection.products.length || collection.products.some(id => !products.has(id)))) {
    ctx.addIssue({code:'custom',message:'Each collection must have a unique address and reference products in the catalog.'});
  }
});

export type ShopConfig = z.infer<typeof shopConfigSchema>;
export type Catalog = z.infer<typeof catalogSchema>;
export type CatalogProduct = z.infer<typeof catalogProductSchema>;
export type CatalogVariant = z.infer<typeof variantSchema>;
