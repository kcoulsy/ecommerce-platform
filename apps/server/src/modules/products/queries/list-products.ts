import { db } from "@ecommerce-platform/db";
import {
  categories,
  collections,
  productCategories,
  productCollections,
  products,
} from "@ecommerce-platform/db/schema";
import { and, desc, eq, inArray, lt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor, type Cursor } from "../../../lib/pagination";
import { hydrateProducts } from "./hydrate-product";

type ListProductsInput = {
  cursor?: string;
  limit: number;
  category?: string;
  collection?: string;
  status?: "draft" | "active" | "archived";
  storefrontOnly?: boolean;
};

function cursorWhere(cursor: Cursor | undefined) {
  if (!cursor) {
    return undefined;
  }

  return or(
    lt(products.createdAt, cursor.createdAt),
    and(eq(products.createdAt, cursor.createdAt), lt(products.id, cursor.id)),
  );
}

async function productIdsForCategory(value: string) {
  const rows = await db
    .select({ productId: productCategories.productId })
    .from(productCategories)
    .innerJoin(categories, eq(categories.id, productCategories.categoryId))
    .where(
      and(or(eq(categories.id, value), eq(categories.slug, value)), eq(categories.active, true)),
    );

  return rows.map((row) => row.productId);
}

async function productIdsForCollection(value: string) {
  const rows = await db
    .select({ productId: productCollections.productId })
    .from(productCollections)
    .innerJoin(collections, eq(collections.id, productCollections.collectionId))
    .where(
      and(or(eq(collections.id, value), eq(collections.slug, value)), eq(collections.active, true)),
    );

  return rows.map((row) => row.productId);
}

export async function listProducts(input: ListProductsInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];

  if (input.storefrontOnly) {
    conditions.push(eq(products.status, "active"));
  } else if (input.status) {
    conditions.push(eq(products.status, input.status));
  }

  const cursorCondition = cursorWhere(cursor);

  if (cursorCondition) {
    conditions.push(cursorCondition);
  }

  if (input.category) {
    const ids = await productIdsForCategory(input.category);

    if (ids.length === 0) {
      return {
        data: [],
        pageInfo: { nextCursor: null, hasNextPage: false },
      };
    }

    conditions.push(inArray(products.id, ids));
  }

  if (input.collection) {
    const ids = await productIdsForCollection(input.collection);

    if (ids.length === 0) {
      return {
        data: [],
        pageInfo: { nextCursor: null, hasNextPage: false },
      };
    }

    conditions.push(inArray(products.id, ids));
  }

  const rows = await db
    .select()
    .from(products)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(input.limit + 1);

  const page = pageInfoFor(rows, input.limit);

  return {
    data: await hydrateProducts(page.data, { includeInactiveVariants: true }),
    pageInfo: page.pageInfo,
  };
}
