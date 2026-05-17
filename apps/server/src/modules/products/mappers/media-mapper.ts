import type { ProductMediaRow } from "../types";

export function mapMedia(media: ProductMediaRow) {
  return {
    id: media.id,
    productId: media.productId,
    url: media.url,
    alt: media.alt,
    sortOrder: media.sortOrder,
    createdAt: media.createdAt.toISOString(),
  };
}
