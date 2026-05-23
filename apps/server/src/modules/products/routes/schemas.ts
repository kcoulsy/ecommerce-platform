import { paginationQuerySchema } from "../../../lib/pagination";
import { inventoryPolicySchema } from "../../inventory/schemas";
import { z } from "@hono/zod-openapi";

export const productStatusSchema = z.enum(["draft", "active", "archived"]);
export const attributeValueTypeSchema = z.enum(["text", "number", "boolean", "option"]);

export const listProductsQuerySchema = paginationQuerySchema.extend({
  category: z.string().min(1).optional(),
  collection: z.string().min(1).optional(),
  status: productStatusSchema.optional(),
});

const mediaInputSchema = z.object({
  url: z.url(),
  alt: z.string().max(240).optional(),
  sortOrder: z.number().int().min(0).default(0),
});

const typedAttributeValueInputSchema = z.object({
  attributeId: z.string().min(1),
  textValue: z.string().max(10_000).optional(),
  numberValue: z.number().nonnegative().optional(),
  booleanValue: z.boolean().optional(),
  optionId: z.string().min(1).optional(),
});

export const createProductSchema = z.object({
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(180),
  description: z.string().max(10_000).optional(),
  status: productStatusSchema.default("draft"),
  seoTitle: z.string().max(180).optional(),
  seoDescription: z.string().max(320).optional(),
  media: z.array(mediaInputSchema).default([]),
  attributes: z.array(typedAttributeValueInputSchema).optional(),
  attributeIds: z.array(z.string().min(1)).default([]),
  categoryIds: z.array(z.string().min(1)).default([]),
  collectionIds: z.array(z.string().min(1)).default([]),
});

export const updateProductSchema = createProductSchema.partial().extend({
  media: z.array(mediaInputSchema).optional(),
  attributes: z.array(typedAttributeValueInputSchema).optional(),
  attributeIds: z.array(z.string().min(1)).optional(),
  categoryIds: z.array(z.string().min(1)).optional(),
  collectionIds: z.array(z.string().min(1)).optional(),
});

export const createVariantSchema = z.object({
  sku: z.string().min(1).max(120),
  price: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).optional(),
  currency: z.string().length(3).default("USD"),
  inventoryPolicy: inventoryPolicySchema.default("deny_when_out_of_stock"),
  weightGrams: z.number().int().min(0).optional(),
  dimensions: z
    .object({
      width: z.number().positive().optional(),
      height: z.number().positive().optional(),
      depth: z.number().positive().optional(),
      unit: z.string().min(1).max(16).optional(),
    })
    .optional(),
  mediaUrl: z.url().optional(),
  active: z.boolean().default(true),
  attributeOverrides: z.array(typedAttributeValueInputSchema).default([]),
  attributes: z
    .array(
      z.object({
        attributeId: z.string().min(1),
        optionId: z.string().min(1),
      }),
    )
    .min(1),
  inventory: z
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
    }),
});

export const updateVariantSchema = createVariantSchema.omit({ inventory: true }).partial().extend({
  attributes: createVariantSchema.shape.attributes.optional(),
});

export const upsertAttributeSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(140),
  valueType: attributeValueTypeSchema.default("text"),
  unit: z.string().min(1).max(32).optional(),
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
