import { db } from "@ecommerce-platform/db";
import {
  categories,
  productCategories,
  productAttributes,
  productCollections,
  productMedia,
  products,
  searchIndexJobs,
  variantInventory,
  variantAttributeValues,
  variants,
  wishlistItems,
} from "@ecommerce-platform/db/schema";
import { eq, like } from "drizzle-orm";
import { z } from "zod";
import { createId } from "../mutations/helpers";

export const DEFAULT_FAKESTORE_PRODUCTS_URL = "https://fakestoreapi.com/products";

const fakeStoreProductSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  price: z.number().nonnegative(),
  description: z.string().optional(),
  category: z.string().min(1),
  image: z.url(),
  rating: z
    .object({
      rate: z.number(),
      count: z.number().int().nonnegative(),
    })
    .optional(),
});

const fakeStoreProductsResponseSchema = z
  .union([
    z.array(fakeStoreProductSchema).transform((value) => ({ value, Count: undefined })),
    z.object({
      value: z.array(fakeStoreProductSchema),
      Count: z.number().int().nonnegative().optional(),
    }),
  ])
  .transform((payload) => ({
    products: payload.value,
    total: payload.Count,
  }));

export type FakeStoreProduct = z.infer<typeof fakeStoreProductSchema>;

type Fetcher = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export type FakeStoreImportSummary = {
  fetched: number;
  productsCreated: number;
  productsUpdated: number;
  categoriesTouched: number;
  variantsTouched: number;
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function productSlug(product: FakeStoreProduct) {
  return `${slugify(product.title) || "product"}-${product.id}`;
}

function categorySlug(category: string) {
  return slugify(category) || "uncategorized";
}

function priceToCents(price: number) {
  return Math.round(price * 100);
}

function sourceSku(productId: number) {
  return `FAKESTORE-${productId}`;
}

async function fetchFakeStoreProductPage(url: string, fetcher: Fetcher) {
  const response = await fetcher(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch Fake Store products: ${response.status} ${response.statusText}`);
  }

  return fakeStoreProductsResponseSchema.parse(await response.json());
}

function paginatedUrl(url: string, page: number, pageSize: number) {
  const nextUrl = new URL(url);
  nextUrl.searchParams.set("page", String(page));
  nextUrl.searchParams.set("limit", String(pageSize));
  return nextUrl.toString();
}

export async function fetchFakeStoreProducts(
  url: string,
  options: { pageSize?: number; fetcher?: Fetcher; maxPages?: number } = {},
) {
  const pageSize = options.pageSize ?? 50;
  const maxPages = options.maxPages ?? 100;
  const fetcher = options.fetcher ?? fetch;
  const productsBySourceId = new Map<number, FakeStoreProduct>();
  let total: number | undefined;

  for (let page = 1; page <= maxPages; page += 1) {
    const pageResult = await fetchFakeStoreProductPage(paginatedUrl(url, page, pageSize), fetcher);
    total = pageResult.total ?? total;

    let newProducts = 0;
    for (const product of pageResult.products) {
      if (!productsBySourceId.has(product.id)) {
        newProducts += 1;
      }
      productsBySourceId.set(product.id, product);
    }

    if (total !== undefined && productsBySourceId.size >= total) {
      break;
    }

    if (pageResult.products.length < pageSize || newProducts === 0) {
      break;
    }
  }

  return [...productsBySourceId.values()].sort((a, b) => a.id - b.id);
}

export async function deleteLegacyBeeceptorProducts() {
  const legacyVariants = await db
    .select({ id: variants.id, productId: variants.productId })
    .from(variants)
    .where(like(variants.sku, "BEECEPTOR-%"));

  const legacyProductIds = [...new Set(legacyVariants.map((variant) => variant.productId))];
  const legacyVariantIds = legacyVariants.map((variant) => variant.id);

  await db.transaction(async (tx) => {
    for (const variantId of legacyVariantIds) {
      await tx.delete(variantInventory).where(eq(variantInventory.variantId, variantId));
      await tx.delete(variants).where(eq(variants.id, variantId));
    }

    for (const productId of legacyProductIds) {
      await tx.delete(products).where(eq(products.id, productId));
    }
  });

  return legacyProductIds.length;
}

async function deleteProductsById(productIds: string[]) {
  await db.transaction(async (tx) => {
    for (const productId of productIds) {
      const productVariants = await tx
        .select({ id: variants.id })
        .from(variants)
        .where(eq(variants.productId, productId));

      for (const variant of productVariants) {
        await tx.delete(variantAttributeValues).where(eq(variantAttributeValues.variantId, variant.id));
        await tx.delete(variantInventory).where(eq(variantInventory.variantId, variant.id));
        await tx.delete(variants).where(eq(variants.id, variant.id));
      }

      await tx
        .update(searchIndexJobs)
        .set({ relatedProductId: null, relatedVariantId: null })
        .where(eq(searchIndexJobs.relatedProductId, productId));
      await tx.delete(wishlistItems).where(eq(wishlistItems.productId, productId));
      await tx.delete(productMedia).where(eq(productMedia.productId, productId));
      await tx.delete(productAttributes).where(eq(productAttributes.productId, productId));
      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      await tx.delete(productCollections).where(eq(productCollections.productId, productId));
      await tx.delete(products).where(eq(products.id, productId));
    }
  });
}

export async function deleteNonFakeStoreProducts() {
  const allProducts = await db.select({ id: products.id }).from(products);
  const fakeStoreVariants = await db
    .select({ productId: variants.productId })
    .from(variants)
    .where(like(variants.sku, "FAKESTORE-%"));
  const fakeStoreProductIds = new Set(fakeStoreVariants.map((variant) => variant.productId));
  const nonFakeStoreProductIds = allProducts
    .map((product) => product.id)
    .filter((productId) => !fakeStoreProductIds.has(productId));

  await deleteProductsById(nonFakeStoreProductIds);

  return nonFakeStoreProductIds.length;
}

export async function importFakeStoreProducts(sourceProducts: FakeStoreProduct[]) {
  const summary: FakeStoreImportSummary = {
    fetched: sourceProducts.length,
    productsCreated: 0,
    productsUpdated: 0,
    categoriesTouched: 0,
    variantsTouched: 0,
  };
  const touchedCategoryIds = new Set<string>();

  await db.transaction(async (tx) => {
    for (const sourceProduct of sourceProducts) {
      const now = new Date();
      const slug = productSlug(sourceProduct);
      const sku = sourceSku(sourceProduct.id);
      const categorySlugValue = categorySlug(sourceProduct.category);
      const price = priceToCents(sourceProduct.price);

      let [category] = await tx
        .select()
        .from(categories)
        .where(eq(categories.slug, categorySlugValue))
        .limit(1);

      if (!category) {
        [category] = await tx
          .insert(categories)
          .values({
            id: createId("cat"),
            name: sourceProduct.category,
            slug: categorySlugValue,
            active: true,
          })
          .returning();
      } else {
        await tx
          .update(categories)
          .set({
            name: sourceProduct.category,
            active: true,
            updatedAt: now,
          })
          .where(eq(categories.id, category.id));
      }

      touchedCategoryIds.add(category!.id);

      let [variant] = await tx.select().from(variants).where(eq(variants.sku, sku)).limit(1);
      let [product] = variant
        ? await tx.select().from(products).where(eq(products.id, variant.productId)).limit(1)
        : await tx.select().from(products).where(eq(products.slug, slug)).limit(1);

      if (!product) {
        [product] = await tx
          .insert(products)
          .values({
            id: createId("prod"),
            name: sourceProduct.title,
            slug,
            description: sourceProduct.description,
            status: "active",
            seoTitle: sourceProduct.title,
            seoDescription: sourceProduct.description,
          })
          .returning();
        summary.productsCreated += 1;
      } else {
        await tx
          .update(products)
          .set({
            name: sourceProduct.title,
            slug,
            description: sourceProduct.description,
            status: "active",
            seoTitle: sourceProduct.title,
            seoDescription: sourceProduct.description,
            updatedAt: now,
          })
          .where(eq(products.id, product.id));
        summary.productsUpdated += 1;
      }

      const productId = product!.id;

      await tx.delete(productMedia).where(eq(productMedia.productId, productId));
      await tx.insert(productMedia).values({
        id: createId("media"),
        productId,
        url: sourceProduct.image,
        alt: sourceProduct.title,
        sortOrder: 0,
      });

      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      await tx.insert(productCategories).values({
        productId,
        categoryId: category!.id,
        sortOrder: 0,
      });

      if (!variant) {
        [variant] = await tx
          .insert(variants)
          .values({
            id: createId("var"),
            productId,
            sku,
            price,
            compareAtPrice: null,
            currency: "USD",
            inventoryPolicy: "deny_when_out_of_stock",
            mediaUrl: sourceProduct.image,
            active: true,
            attributeSignature: "default",
          })
          .returning();
      } else {
        await tx
          .update(variants)
          .set({
            productId,
            price,
            compareAtPrice: null,
            currency: "USD",
            inventoryPolicy: "deny_when_out_of_stock",
            mediaUrl: sourceProduct.image,
            active: true,
            attributeSignature: "default",
            updatedAt: now,
          })
          .where(eq(variants.id, variant.id));
      }

      const [inventory] = await tx
        .select()
        .from(variantInventory)
        .where(eq(variantInventory.variantId, variant!.id))
        .limit(1);

      if (!inventory) {
        await tx.insert(variantInventory).values({
          variantId: variant!.id,
          quantityOnHand: 100,
          quantityReserved: 0,
          inventoryPolicy: "deny_when_out_of_stock",
          lowStockThreshold: 0,
        });
      } else {
        await tx
          .update(variantInventory)
          .set({
            quantityOnHand: 100,
            quantityReserved: 0,
            inventoryPolicy: "deny_when_out_of_stock",
            lowStockThreshold: 0,
            updatedAt: now,
          })
          .where(eq(variantInventory.variantId, variant!.id));
      }

      summary.variantsTouched += 1;
    }
  });

  summary.categoriesTouched = touchedCategoryIds.size;

  return summary;
}

export async function importFakeStoreProductsFromUrl(
  url = process.env.FAKESTORE_PRODUCTS_URL ?? DEFAULT_FAKESTORE_PRODUCTS_URL,
) {
  const pageSize = process.env.FAKESTORE_PRODUCTS_PAGE_SIZE
    ? Number(process.env.FAKESTORE_PRODUCTS_PAGE_SIZE)
    : undefined;

  return importFakeStoreProducts(await fetchFakeStoreProducts(url, { pageSize }));
}
