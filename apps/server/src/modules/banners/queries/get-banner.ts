import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";

export async function getBannerById(bannerId: string) {
  const [banner] = await db.select().from(banners).where(eq(banners.id, bannerId)).limit(1);

  if (!banner) {
    throw notFound("BANNER_NOT_FOUND", "Banner not found");
  }

  return banner;
}
