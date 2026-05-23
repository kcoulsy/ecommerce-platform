import { env } from "@ecommerce-platform/env/server";

export type SearchRecord = {
  objectID: string;
  productId: string;
  variantId: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  currency: string;
  active: boolean;
};

export async function saveSearchRecords(records: SearchRecord[]) {
  if (records.length === 0 || env.NODE_ENV === "test" || !env.ALGOLIA_APP_ID) {
    return;
  }

  const response = await fetch(
    `https://${env.ALGOLIA_APP_ID}-dsn.algolia.net/1/indexes/${env.ALGOLIA_PRODUCTS_INDEX}/batch`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-algolia-api-key": env.ALGOLIA_ADMIN_API_KEY ?? "",
        "x-algolia-application-id": env.ALGOLIA_APP_ID,
      },
      body: JSON.stringify({
        requests: records.map((record) => ({
          action: "addObject",
          body: record,
        })),
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Algolia indexing failed with status ${response.status}`);
  }
}

export async function deleteSearchRecords(objectIds: string[]) {
  if (objectIds.length === 0 || env.NODE_ENV === "test" || !env.ALGOLIA_APP_ID) {
    return;
  }

  const response = await fetch(
    `https://${env.ALGOLIA_APP_ID}-dsn.algolia.net/1/indexes/${env.ALGOLIA_PRODUCTS_INDEX}/batch`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-algolia-api-key": env.ALGOLIA_ADMIN_API_KEY ?? "",
        "x-algolia-application-id": env.ALGOLIA_APP_ID,
      },
      body: JSON.stringify({
        requests: objectIds.map((objectID) => ({
          action: "deleteObject",
          body: { objectID },
        })),
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Algolia delete failed with status ${response.status}`);
  }
}
