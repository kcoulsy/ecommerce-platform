import { db } from "@ecommerce-platform/db";
import { attributes, productTypeAttributes, productTypes } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import type { ProductTypeView } from "../types";

export async function listProductTypes(): Promise<ProductTypeView[]> {
  const rows = await db.select().from(productTypes).orderBy(asc(productTypes.sortOrder), asc(productTypes.name));

  return Promise.all(rows.map((productType) => hydrateProductType(productType)));
}

export async function getProductType(productTypeId: string): Promise<ProductTypeView | null> {
  const [productType] = await db
    .select()
    .from(productTypes)
    .where(eq(productTypes.id, productTypeId))
    .limit(1);

  return productType ? hydrateProductType(productType) : null;
}

async function hydrateProductType(productType: typeof productTypes.$inferSelect): Promise<ProductTypeView> {
  const rows = await db
    .select({ assignment: productTypeAttributes, attribute: attributes })
    .from(productTypeAttributes)
    .innerJoin(attributes, eq(attributes.id, productTypeAttributes.attributeId))
    .where(eq(productTypeAttributes.productTypeId, productType.id))
    .orderBy(asc(productTypeAttributes.sortOrder), asc(attributes.sortOrder), asc(attributes.name));

  return {
    ...productType,
    attributes: rows.map((row) => ({ ...row.assignment, attribute: row.attribute })),
  };
}
