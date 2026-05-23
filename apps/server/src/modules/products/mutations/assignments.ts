import {
  productAttributeValues,
  productAttributes,
  productCategories,
  productCollections,
} from "@ecommerce-platform/db/schema";
import type { db } from "@ecommerce-platform/db";
import { eq } from "drizzle-orm";
import type { TypedAttributeValueInput, ValidatedAttributeValue } from "./attribute-values";
import { validateAttributeValues } from "./attribute-values";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function replaceProductAssignments(
  tx: Transaction,
  productId: string,
  input: {
    attributes?: TypedAttributeValueInput[];
    attributeIds?: string[];
    categoryIds?: string[];
    collectionIds?: string[];
  },
) {
  if (input.attributes) {
    const values = (await validateAttributeValues(input.attributes, { sparse: false })).filter(
      (value): value is ValidatedAttributeValue => value !== null,
    );
    const attributeIds = values.map((value) => value.attributeId);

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
        values.map((value) => ({
          productId,
          attributeId: value.attributeId,
          textValue: value.textValue,
          numberValue: value.numberValue,
          booleanValue: value.booleanValue,
          optionId: value.optionId,
        })),
      );
    }
  } else if (input.attributeIds) {
    await tx.delete(productAttributeValues).where(eq(productAttributeValues.productId, productId));
    await tx.delete(productAttributes).where(eq(productAttributes.productId, productId));

    if (input.attributeIds.length > 0) {
      await tx.insert(productAttributes).values(
        input.attributeIds.map((attributeId) => ({
          productId,
          attributeId,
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
