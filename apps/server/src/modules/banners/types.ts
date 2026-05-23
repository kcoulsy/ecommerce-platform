import type { banners } from "@ecommerce-platform/db/schema";

export type BannerRow = typeof banners.$inferSelect;
export type BannerBlockKey = "top_site";
