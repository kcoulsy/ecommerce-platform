import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { db, resetTestDatabase, schema } from "../../../test/setup";
import type { FakeStoreProduct } from "./fakestore";

const {
  deleteLegacyBeeceptorProducts,
  deleteNonFakeStoreProducts,
  fetchFakeStoreProducts,
  importFakeStoreProducts,
} =
  await import("./fakestore");

beforeEach(resetTestDatabase);

describe("Fake Store product importer", () => {
  test("fetches paginated Fake Store products until the reported count is reached", async () => {
    const calls: string[] = [];
    const pages = new Map([
      [
        "1",
        {
          value: [
            {
              id: 2,
              title: "Second Product",
              price: 20,
              image: "https://fakestoreapi.com/img/second.png",
              category: "Test",
            },
            {
              id: 1,
              title: "First Product",
              price: 10,
              image: "https://fakestoreapi.com/img/first.png",
              category: "Test",
            },
          ],
          Count: 3,
        },
      ],
      [
        "2",
        {
          value: [
            {
              id: 3,
              title: "Third Product",
              price: 30,
              image: "https://fakestoreapi.com/img/third.png",
              category: "Test",
            },
          ],
          Count: 3,
        },
      ],
    ]);
    const fetcher = async (url: string | URL | Request) => {
      const requestUrl = new URL(String(url));
      calls.push(requestUrl.toString());
      return Response.json(pages.get(requestUrl.searchParams.get("page") ?? "1"));
    };

    const products = await fetchFakeStoreProducts("https://example.test/products", {
      pageSize: 2,
      fetcher,
    });

    expect(calls).toEqual([
      "https://example.test/products?page=1&limit=2",
      "https://example.test/products?page=2&limit=2",
    ]);
    expect(products.map((product) => product.id)).toEqual([1, 2, 3]);
  });

  test("imports product media, category, default variant, and inventory idempotently", async () => {
    const sourceProducts: FakeStoreProduct[] = [
      {
        id: 101,
        title: "Test Backpack",
        description: "A test backpack",
        price: 109.95,
        image: "https://fakestoreapi.com/img/test-backpack.png",
        category: "men's clothing",
        rating: { rate: 3.9, count: 120 },
      },
      {
        id: 102,
        title: "Test Bracelet",
        description: "A test bracelet",
        price: 249.49,
        image: "https://fakestoreapi.com/img/test-bracelet.png",
        category: "jewelery",
      },
    ];

    const firstSummary = await importFakeStoreProducts(sourceProducts);

    expect(firstSummary).toEqual({
      fetched: 2,
      productsCreated: 2,
      productsUpdated: 0,
      categoriesTouched: 2,
      variantsTouched: 2,
    });

    expect(await db.select().from(schema.products)).toHaveLength(2);
    expect(await db.select().from(schema.productMedia)).toHaveLength(2);
    expect(await db.select().from(schema.variants)).toHaveLength(2);
    expect(await db.select().from(schema.variantInventory)).toHaveLength(2);
    expect(await db.select().from(schema.categories)).toHaveLength(2);
    expect(await db.select().from(schema.productCategories)).toHaveLength(2);

    const [backpack] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.slug, "test-backpack-101"))
      .limit(1);
    expect(backpack).toMatchObject({
      name: "Test Backpack",
      status: "active",
      seoTitle: "Test Backpack",
      seoDescription: "A test backpack",
    });

    const [backpackMedia] = await db
      .select()
      .from(schema.productMedia)
      .where(eq(schema.productMedia.productId, backpack!.id))
      .limit(1);
    expect(backpackMedia).toMatchObject({
      url: "https://fakestoreapi.com/img/test-backpack.png",
      alt: "Test Backpack",
      sortOrder: 0,
    });

    const [backpackVariant] = await db
      .select()
      .from(schema.variants)
      .where(eq(schema.variants.sku, "FAKESTORE-101"))
      .limit(1);
    expect(backpackVariant).toMatchObject({
      productId: backpack!.id,
      price: 10995,
      compareAtPrice: null,
      mediaUrl: "https://fakestoreapi.com/img/test-backpack.png",
      active: true,
      attributeSignature: "default",
    });

    const [backpackInventory] = await db
      .select()
      .from(schema.variantInventory)
      .where(eq(schema.variantInventory.variantId, backpackVariant!.id))
      .limit(1);
    expect(backpackInventory).toMatchObject({
      quantityOnHand: 100,
      quantityReserved: 0,
      inventoryPolicy: "deny_when_out_of_stock",
    });

    const secondSummary = await importFakeStoreProducts([
      {
        ...sourceProducts[0]!,
        title: "Test Backpack Updated",
        description: "Updated description",
        image: "https://fakestoreapi.com/img/test-backpack-updated.png",
      },
      sourceProducts[1]!,
    ]);

    expect(secondSummary).toEqual({
      fetched: 2,
      productsCreated: 0,
      productsUpdated: 2,
      categoriesTouched: 2,
      variantsTouched: 2,
    });

    expect(await db.select().from(schema.products)).toHaveLength(2);
    expect(await db.select().from(schema.productMedia)).toHaveLength(2);
    expect(await db.select().from(schema.variants)).toHaveLength(2);
    expect(await db.select().from(schema.variantInventory)).toHaveLength(2);
    expect(await db.select().from(schema.categories)).toHaveLength(2);
    expect(await db.select().from(schema.productCategories)).toHaveLength(2);

    const [oldSlugBackpack] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.slug, "test-backpack-101"))
      .limit(1);
    expect(oldSlugBackpack).toBeUndefined();

    const [stableBackpack] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.slug, "test-backpack-updated-101"))
      .limit(1);
    expect(stableBackpack).toMatchObject({
      name: "Test Backpack Updated",
      description: "Updated description",
    });

    const [updatedMedia] = await db
      .select()
      .from(schema.productMedia)
      .where(eq(schema.productMedia.productId, stableBackpack!.id))
      .limit(1);
    expect(updatedMedia).toMatchObject({
      url: "https://fakestoreapi.com/img/test-backpack-updated.png",
      alt: "Test Backpack Updated",
    });
  });

  test("deletes legacy Beeceptor products by their imported SKU prefix", async () => {
    await importFakeStoreProducts([
      {
        id: 1,
        title: "Kept Product",
        price: 10,
        image: "https://fakestoreapi.com/img/kept.png",
        category: "Test",
      },
    ]);

    const [legacyProduct] = await db
      .insert(schema.products)
      .values({
        id: "prod_legacy",
        name: "Legacy Product",
        slug: "legacy-product-1",
        status: "active",
      })
      .returning();
    await db.insert(schema.variants).values({
      id: "var_legacy",
      productId: legacyProduct!.id,
      sku: "BEECEPTOR-1",
      price: 1000,
      currency: "USD",
      inventoryPolicy: "deny_when_out_of_stock",
      active: true,
      attributeSignature: "default",
    });

    expect(await deleteLegacyBeeceptorProducts()).toBe(1);
    expect(await db.select().from(schema.products)).toHaveLength(1);
    expect(await db.select().from(schema.variants)).toHaveLength(1);
  });

  test("deletes non-Fake-Store products while keeping Fake Store imports", async () => {
    await importFakeStoreProducts([
      {
        id: 1,
        title: "Kept Product",
        price: 10,
        image: "https://fakestoreapi.com/img/kept.png",
        category: "Test",
      },
    ]);

    const [oldProduct] = await db
      .insert(schema.products)
      .values({
        id: "prod_old",
        name: "Old Product",
        slug: "old-product",
        status: "active",
      })
      .returning();
    await db.insert(schema.productMedia).values({
      id: "media_old",
      productId: oldProduct!.id,
      url: "https://example.com/old.png",
    });
    await db.insert(schema.variants).values({
      id: "var_old",
      productId: oldProduct!.id,
      sku: "OLD-1",
      price: 1000,
      currency: "USD",
      inventoryPolicy: "deny_when_out_of_stock",
      active: true,
      attributeSignature: "default",
    });
    await db.insert(schema.variantInventory).values({
      variantId: "var_old",
      quantityOnHand: 10,
      quantityReserved: 0,
      inventoryPolicy: "deny_when_out_of_stock",
      lowStockThreshold: 0,
    });

    expect(await deleteNonFakeStoreProducts()).toBe(1);
    expect(await db.select().from(schema.products)).toHaveLength(1);
    expect(await db.select().from(schema.productMedia)).toHaveLength(1);
    expect(await db.select().from(schema.variants)).toHaveLength(1);
    expect(await db.select().from(schema.variantInventory)).toHaveLength(1);
  });
});
