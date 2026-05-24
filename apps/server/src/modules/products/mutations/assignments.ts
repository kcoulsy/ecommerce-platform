import {
  productAttributeValues,
  productAttributes,
  productCategories,
  productCollections,
  productTypeAttributes,
} from "@ecommerce-platform/db/schema";
import { db as database, type db } from "@ecommerce-platform/db";
import { and, eq } from "drizzle-orm";
import { validationError } from "../../../lib/api-error";
import type { TypedAttributeValueInput, ValidatedAttributeValue } from "./attribute-values";
import { validateAttributeValues } from "./attribute-values";
import { createId } from "./helpers";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function replaceProductAssignments(
  tx: Transaction,
  productId: string,
  input: {
    attributes?: TypedAttributeValueInput[];
    productTypeId?: string | null;
    categoryIds?: string[];
    collectionIds?: string[];
  },
) {
  if (input.productTypeId) {
    await validateRequiredProductTypeAttributes(input.productTypeId, input.attributes ?? []);
  }

  if (input.attributes) {
    const values = (await validateAttributeValues(input.attributes, { sparse: false })).filter(
      (value): value is ValidatedAttributeValue => value !== null,
    );
    const attributeIds = Array.from(new Set(values.map((value) => value.attributeId)));

    await tx.delete(productAttributeValues).where(eq(productAttributeValues.productId, productId));
    await tx.delete(productAttributes).where(eq(productAttributes.productId, productId));

    if (attributeIds.length > 0) {
      await tx.insert(productAttributes).values(
        attributeIds.map((attributeId) => ({
          productId,
          attributeId,
        })),
      );
      await tx.insert(productAttributeValues).values(
        values.map((value, sortOrder) => ({
          id: createId("pav"),
          productId,
          attributeId: value.attributeId,
          textValue: value.textValue,
          numberValue: value.numberValue,
          booleanValue: value.booleanValue,
          optionId: value.optionId,
          sortOrder: value.sortOrder ?? sortOrder,
        })),
      );
    }
  }

  if (input.categoryIds) {
    await tx.delete(productCategories).where(eq(productCategories.productId, productId));

    if (input.categoryIds.length > 0) {
      await tx.insert(productCategories).values(
        input.categoryIds.map((categoryId, sortOrder) => ({
          productId,
          categoryId,
          sortOrder,
        })),
      );
    }
  }

  if (input.collectionIds) {
    await tx.delete(productCollections).where(eq(productCollections.productId, productId));

    if (input.collectionIds.length > 0) {
      await tx.insert(productCollections).values(
        input.collectionIds.map((collectionId, sortOrder) => ({
          productId,
          collectionId,
          sortOrder,
        })),
      );
    }
  }
}

async function validateRequiredProductTypeAttributes(
  productTypeId: string,
  values: TypedAttributeValueInput[],
) {
  const requiredRows = await database
    .select({ attributeId: productTypeAttributes.attributeId })
    .from(productTypeAttributes)
    .where(
      and(
        eq(productTypeAttributes.productTypeId, productTypeId),
        eq(productTypeAttributes.required, true),
      ),
    );
  const supplied = new Set(values.map((value) => value.attributeId));
  const missing = requiredRows
    .map((row) => row.attributeId)
    .filter((attributeId) => !supplied.has(attributeId));

  if (missing.length > 0) {
    throw validationError("Missing required product type attributes", { attributeIds: missing });
  }
}

export async function replaceCollectionProducts(
  tx: Transaction,
  collectionId: string,
  productIds: string[],
) {
  await tx.delete(productCollections).where(eq(productCollections.collectionId, collectionId));

  if (productIds.length > 0) {
    await tx.insert(productCollections).values(
      productIds.map((productId, sortOrder) => ({
        productId,
        collectionId,
        sortOrder,
      })),
    );
  }
}
