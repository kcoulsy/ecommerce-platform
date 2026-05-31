import { db } from "@ecommerce-platform/db";
import { digitalAssets, orderEntitlements, orderItems, products, variants } from "@ecommerce-platform/db/schema";
import { eq, inArray } from "drizzle-orm";

function createEntitlementId() {
  return `ent_${crypto.randomUUID().replaceAll("-", "")}`;
}

function createAccessToken() {
  return crypto.randomUUID().replaceAll("-", "");
}

export async function grantDigitalEntitlementsForOrder(
  orderId: string,
  userId: string | null,
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
) {
  const items = await tx
    .select({
      orderItem: orderItems,
      variant: variants,
      product: products,
    })
    .from(orderItems)
    .innerJoin(variants, eq(variants.id, orderItems.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .where(eq(orderItems.orderId, orderId));

  const digitalProductIds = items
    .filter((row) => row.product.kind === "digital" || row.product.kind === "service")
    .map((row) => row.product.id);

  if (digitalProductIds.length === 0) {
    return;
  }

  const assets = await tx
    .select()
    .from(digitalAssets)
    .where(inArray(digitalAssets.productId, digitalProductIds));

  const assetsByProductId = new Map<string, typeof assets>();

  for (const asset of assets) {
    const list = assetsByProductId.get(asset.productId) ?? [];
    list.push(asset);
    assetsByProductId.set(asset.productId, list);
  }

  const entitlementRows: (typeof orderEntitlements.$inferInsert)[] = [];

  for (const row of items) {
    if (row.product.kind !== "digital" && row.product.kind !== "service") {
      continue;
    }

    const productAssets = assetsByProductId.get(row.product.id) ?? [];

    for (const asset of productAssets) {
      entitlementRows.push({
        id: createEntitlementId(),
        orderId,
        orderItemId: row.orderItem.id,
        userId,
        digitalAssetId: asset.id,
        accessToken: createAccessToken(),
        downloadCount: 0,
        maxDownloads: asset.maxDownloads,
        expiresAt: null,
      });
    }
  }

  if (entitlementRows.length > 0) {
    await tx.insert(orderEntitlements).values(entitlementRows);
  }
}

export async function replaceDigitalAssets(
  productId: string,
  assets: {
    name: string;
    url: string;
    deliveryType?: string;
    sortOrder?: number;
    maxDownloads?: number | null;
  }[],
) {
  await db.transaction(async (tx) => {
    await tx.delete(digitalAssets).where(eq(digitalAssets.productId, productId));

    if (assets.length === 0) {
      return;
    }

    await tx.insert(digitalAssets).values(
      assets.map((asset, index) => ({
        id: `dasset_${crypto.randomUUID().replaceAll("-", "")}`,
        productId,
        name: asset.name,
        url: asset.url,
        deliveryType: asset.deliveryType ?? "download",
        sortOrder: asset.sortOrder ?? index,
        maxDownloads: asset.maxDownloads ?? null,
      })),
    );
  });
}
