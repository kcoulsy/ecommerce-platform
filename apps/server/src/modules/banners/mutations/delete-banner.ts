import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { getBannerById } from "../queries/get-banner";

export async function deleteBanner(bannerId: string) {
  await getBannerById(bannerId);
  await db.delete(banners).where(eq(banners.id, bannerId));

  return { id: bannerId };
}
