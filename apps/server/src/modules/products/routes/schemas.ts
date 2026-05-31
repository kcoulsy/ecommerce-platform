import { paginationQuerySchema } from "../../../lib/pagination";
import { inventoryPolicySchema } from "../../inventory/schemas";
import { z } from "@hono/zod-openapi";

export const productStatusSchema = z.enum(["draft", "active", "archived"]);
export const productKindSchema = z.enum(["physical", "digital", "service", "bundle"]);
export const attributeValueTypeSchema = z.enum(["text", "number", "boolean", "option"]);
export const attributeScopeSchema = z.enum(["product", "variant", "both"]);

export const listProductsQuerySchema = paginationQuerySchema.extend({
  category: z.string().min(1).optional(),
  collection: z.string().min(1).optional(),
  status: productStatusSchema.optional(),
  kind: productKindSchema.optional(),
  productType: z.string().min(1).optional(),
  q: z.string().min(1).max(120).optional(),
  stock: z.enum(["in_stock", "out_of_stock", "low_stock", "untracked"]).optional(),
});

const mediaInputSchema = z.object({
  url: z.url(),
  alt: z.string().max(240).optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const typedAttributeValueInputSchema = z.object({
  attributeId: z.string().min(1),
  textValue: z.string().max(10_000).optional(),
  numberValue: z.number().optional(),
  booleanValue: z.boolean().optional(),
  optionId: z.string().min(1).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const variantInventoryInputSchema = z
  .object({
    quantityOnHand: z.number().int().min(0).default(0),
    quantityReserved: z.number().int().min(0).default(0),
    inventoryPolicy: inventoryPolicySchema.default("deny_when_out_of_stock"),
    lowStockThreshold: z.number().int().min(0).default(0),
  })
  .default({
    quantityOnHand: 0,
    quantityReserved: 0,
    inventoryPolicy: "deny_when_out_of_stock",
    lowStockThreshold: 0,
  });

const variantOptionInputSchema = z.object({
  attributeId: z.string().min(1),
  optionId: z.string().min(1),
});

const dimensionsInputSchema = z
  .object({
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    depth: z.number().positive().optional(),
    unit: z.string().min(1).max(16).optional(),
  })
  .optional();

const bundleComponentInputSchema = z.object({
  componentVariantId: z.string().min(1),
  quantity: z.number().int().min(1),
  sortOrder: z.number().int().min(0).optional(),
});

const variantPriceRuleInputSchema = z.object({
  currency: z.string().length(3),
  countryCode: z.string().length(2).optional(),
  minQuantity: z.number().int().min(1).default(1),
  price: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).optional(),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  priority: z.number().int().min(0).default(0),
});

const digitalAssetInputSchema = z.object({
  name: z.string().min(1).max(160),
  url: z.url(),
  deliveryType: z.enum(["download", "url", "license"]).default("download"),
  sortOrder: z.number().int().min(0).default(0),
  maxDownloads: z.number().int().min(1).nullable().optional(),
});

const variantInputSchema = z.object({
  id: z.string().min(1).optional(),
  sku: z.string().min(1).max(120),
  price: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).optional(),
  currency: z.string().length(3).default("USD"),
  inventoryPolicy: inventoryPolicySchema.default("deny_when_out_of_stock"),
  weightGrams: z.number().int().min(0).optional(),
  dimensions: dimensionsInputSchema,
  mediaUrl: z.url().optional(),
  active: z.boolean().default(true),
  isDefault: z.boolean().default(false),
  attributeOverrides: z.array(typedAttributeValueInputSchema).default([]),
  attributes: z.array(variantOptionInputSchema).default([]),
  inventory: variantInventoryInputSchema,
  bundleComponents: z.array(bundleComponentInputSchema).optional(),
  prices: z.array(variantPriceRuleInputSchema).optional(),
});

export const createProductSchema = z.object({
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(180),
  description: z.string().max(10_000).optional(),
  productTypeId: z.string().min(1).nullable().optional(),
  kind: productKindSchema.default("physical"),
  requiresShipping: z.boolean().default(true),
  trackInventory: z.boolean().default(true),
  status: productStatusSchema.default("draft"),
  seoTitle: z.string().max(180).optional(),
  seoDescription: z.string().max(320).optional(),
  media: z.array(mediaInputSchema).default([]),
  attributes: z.array(typedAttributeValueInputSchema).optional(),
  variants: z.array(variantInputSchema).optional(),
  categoryIds: z.array(z.string().min(1)).default([]),
  collectionIds: z.array(z.string().min(1)).default([]),
  digitalAssets: z.array(digitalAssetInputSchema).default([]),
});

export const updateProductSchema = createProductSchema.partial().extend({
  media: z.array(mediaInputSchema).optional(),
  attributes: z.array(typedAttributeValueInputSchema).optional(),
  variants: z.array(variantInputSchema).optional(),
  categoryIds: z.array(z.string().min(1)).optional(),
  collectionIds: z.array(z.string().min(1)).optional(),
  digitalAssets: z.array(digitalAssetInputSchema).optional(),
});

export const createVariantSchema = variantInputSchema;

export const updateVariantSchema = z.object({
  id: z.string().min(1).optional(),
  sku: z.string().min(1).max(120).optional(),
  price: z.number().int().min(0).optional(),
  compareAtPrice: z.number().int().min(0).optional(),
  currency: z.string().length(3).optional(),
  inventoryPolicy: inventoryPolicySchema.optional(),
  weightGrams: z.number().int().min(0).optional(),
  dimensions: dimensionsInputSchema,
  mediaUrl: z.url().optional(),
  active: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  attributeOverrides: z.array(typedAttributeValueInputSchema).optional(),
  attributes: z.array(variantOptionInputSchema).optional(),
  bundleComponents: z.array(bundleComponentInputSchema).optional(),
  prices: z.array(variantPriceRuleInputSchema).optional(),
});

export const upsertAttributeSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(140),
  scope: attributeScopeSchema.default("product"),
  valueType: attributeValueTypeSchema.default("text"),
  unit: z.string().min(1).max(32).optional(),
  required: z.boolean().default(false),
  filterable: z.boolean().default(false),
  searchable: z.boolean().default(false),
  multiValue: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const upsertProductTypeSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(140),
  description: z.string().max(1000).optional(),
  kind: productKindSchema.default("physical"),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  attributes: z
    .array(
      z.object({
        attributeId: z.string().min(1),
        required: z.boolean().default(false),
        sortOrder: z.number().int().min(0).default(0),
      }),
    )
    .default([]),
});

export const upsertAttributeOptionSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(140),
  sortOrder: z.number().int().min(0).default(0),
});

export const upsertCategorySchema = z.object({
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(180),
  parentId: z.string().min(1).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  seoTitle: z.string().max(180).optional(),
  seoDescription: z.string().max(320).optional(),
  active: z.boolean().default(true),
});

export const upsertCollectionSchema = z.object({
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(180),
  description: z.string().max(10_000).optional(),
  sortOrder: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
  productIds: z.array(z.string().min(1)).default([]),
});
