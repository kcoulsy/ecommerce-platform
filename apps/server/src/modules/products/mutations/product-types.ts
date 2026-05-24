import { db } from "@ecommerce-platform/db";
import { productTypeAttributes, productTypes } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertProductTypeSchema } from "../routes/schemas";
import { getProductType } from "../queries/list-product-types";
import { assertAttributeExists, createId, ensureProductTypeSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertProductTypeInput = z.infer<typeof upsertProductTypeSchema>;

export async function createProductType(input: UpsertProductTypeInput) {
  await ensureProductTypeSlugAvailable(input.slug);
  await assertAttributesExist(input.attributes);

  const productTypeId = createId("ptype");

  await db.transaction(async (tx) => {
    await tx.insert(productTypes).values({
      id: productTypeId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      kind: input.kind,
      active: input.active,
      sortOrder: input.sortOrder,
    });

    await replaceProductTypeAttributes(tx, productTypeId, input.attributes);
  });

  return getProductType(productTypeId);
}

export async function updateProductType(productTypeId: string, input: UpsertProductTypeInput) {
  await ensureProductTypeSlugAvailable(input.slug, productTypeId);
  await assertAttributesExist(input.attributes);

  await db.transaction(async (tx) => {
    const [productType] = await tx
      .update(productTypes)
      .set({
        name: input.name,
        slug: input.slug,
        description: input.description,
        kind: input.kind,
        active: input.active,
        sortOrder: input.sortOrder,
      })
      .where(eq(productTypes.id, productTypeId))
      .returning();

    if (!productType) {
      throw notFound("PRODUCT_TYPE_NOT_FOUND", "Product type not found");
    }

    await replaceProductTypeAttributes(tx, productTypeId, input.attributes);
  });

  return getProductType(productTypeId);
}

async function assertAttributesExist(assignments: UpsertProductTypeInput["attributes"]) {
  for (const assignment of assignments) {
    await assertAttributeExists(assignment.attributeId);
  }
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function replaceProductTypeAttributes(
  tx: Transaction,
  productTypeId: string,
  assignments: UpsertProductTypeInput["attributes"],
) {
  await tx.delete(productTypeAttributes).where(eq(productTypeAttributes.productTypeId, productTypeId));

  if (assignments.length === 0) {
    return;
  }

  await tx.insert(productTypeAttributes).values(
    assignments.map((assignment, index) => ({
      productTypeId,
      attributeId: assignment.attributeId,
      required: assignment.required,
      sortOrder: assignment.sortOrder ?? index,
    })),
  );
}
