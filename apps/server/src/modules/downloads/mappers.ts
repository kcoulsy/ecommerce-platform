import type { listMyDownloads } from "./queries/list-my-downloads";

type DownloadRow = Awaited<ReturnType<typeof listMyDownloads>>[number];

export function mapDownloadEntitlement(row: DownloadRow) {
  return {
    id: row.entitlement.id,
    accessToken: row.entitlement.accessToken,
    orderId: row.order.id,
    orderNumber: row.order.orderNumber,
    orderItemId: row.orderItem.id,
    productId: row.product.id,
    productName: row.product.name,
    productSlug: row.product.slug,
    variantSku: row.variant.sku,
    assetId: row.asset.id,
    assetName: row.asset.name,
    deliveryType: row.asset.deliveryType,
    downloadCount: row.entitlement.downloadCount,
    maxDownloads: row.entitlement.maxDownloads,
    expiresAt: row.entitlement.expiresAt?.toISOString() ?? null,
    createdAt: row.entitlement.createdAt.toISOString(),
  };
}
