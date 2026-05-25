import { beforeEach, describe, expect, test } from "bun:test";
import { attributeOptions, attributes, productAttributeValues, products, variantAttributeValues, variants } from "@ecommerce-platform/db/schema";
import { eq, like } from "drizzle-orm";
import { app, db, resetTestDatabase } from "../test/setup";
import { json } from "../test/http";
import { seedProductsAndMenu } from "./seed-products-and-menu";

beforeEach(resetTestDatabase);

describe("seedProductsAndMenu", () => {
  test("creates seeded products with meaningful attributes and multiple variants", async () => {
    const summary = await seedProductsAndMenu({ clearExisting: true });

    expect(summary.productsCreated).toBeGreaterThan(0);
    expect(summary.variantsCreated).toBeGreaterThan(summary.productsCreated);

    const color = await db.select().from(attributes).where(eq(attributes.slug, "color")).limit(1);
    const size = await db.select().from(attributes).where(eq(attributes.slug, "size")).limit(1);
    const material = await db.select().from(attributes).where(eq(attributes.slug, "material")).limit(1);
    expect(color).toHaveLength(1);
    expect(size).toHaveLength(1);
    expect(material).toHaveLength(1);

    const colorOptions = await db
      .select()
      .from(attributeOptions)
      .where(eq(attributeOptions.attributeId, color[0]!.id));
    expect(colorOptions.length).toBeGreaterThan(1);

    const firstProductVariants = await db
      .select()
      .from(variants)
      .where(like(variants.sku, "SEED-0-%"));
    expect(firstProductVariants.length).toBeGreaterThan(1);

    const variantOptions = await db
      .select()
      .from(variantAttributeValues)
      .where(eq(variantAttributeValues.variantId, firstProductVariants[0]!.id));
    expect(variantOptions.length).toBeGreaterThan(0);

    const firstProduct = await db
      .select()
      .from(products)
      .where(eq(products.id, firstProductVariants[0]!.productId))
      .limit(1);
    const specs = await db
      .select()
      .from(productAttributeValues)
      .where(eq(productAttributeValues.productId, firstProduct[0]!.id));
    expect(specs.length).toBeGreaterThan(0);
  }, 30_000);

  test("creates a shop dropdown with view all and view new links", async () => {
    await seedProductsAndMenu({ clearExisting: true });

    const response = await app.request("/v1/navigation/header");
    expect(response.status).toBe(200);
    const body = await json<{
      data: {
        links: Array<{
          label: string;
          url: string | null;
          groups: Array<{ title: string; links: Array<{ label: string; url: string | null }> }>;
        }>;
      };
    }>(response);

    expect(body.data.links[0]).toMatchObject({
      label: "Shop",
      url: "/category/all",
      groups: [
        {
          title: "Featured",
          links: [
            { label: "View All", url: "/category/all" },
            { label: "View New", url: "/category/new" },
          ],
        },
      ],
    });
    expect(body.data.links[1]?.label).toBe("Home & Living");
  }, 30_000);
});
