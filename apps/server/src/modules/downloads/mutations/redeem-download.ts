import { db } from "@ecommerce-platform/db";
import { digitalAssets, orderEntitlements } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { forbidden, notFound } from "../../../lib/api-error";

type RedeemDownloadInput = {
  accessToken: string;
  userId?: string | null;
};

export async function redeemDownload(input: RedeemDownloadInput) {
  const [row] = await db
    .select({
      entitlement: orderEntitlements,
      asset: digitalAssets,
    })
    .from(orderEntitlements)
    .innerJoin(digitalAssets, eq(digitalAssets.id, orderEntitlements.digitalAssetId))
    .where(eq(orderEntitlements.accessToken, input.accessToken))
    .limit(1);

  if (!row) {
    throw notFound("DOWNLOAD_NOT_FOUND", "Download not found");
  }

  const { entitlement, asset } = row;

  if (entitlement.userId && input.userId && entitlement.userId !== input.userId) {
    throw forbidden("Download access denied");
  }

  if (entitlement.expiresAt && entitlement.expiresAt.getTime() <= Date.now()) {
    throw forbidden("Download link has expired");
  }

  if (
    entitlement.maxDownloads != null &&
    entitlement.downloadCount >= entitlement.maxDownloads
  ) {
    throw forbidden("Download limit reached");
  }

  await db
    .update(orderEntitlements)
    .set({ downloadCount: entitlement.downloadCount + 1 })
    .where(eq(orderEntitlements.id, entitlement.id));

  return {
    url: asset.url,
    fileName: asset.name,
    deliveryType: asset.deliveryType,
  };
}
