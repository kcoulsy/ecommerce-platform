import type { CollectionRow } from "../types";

export function mapCollection(collection: CollectionRow) {
  return {
    id: collection.id,
    name: collection.name,
    slug: collection.slug,
    description: collection.description,
    sortOrder: collection.sortOrder,
    active: collection.active,
    createdAt: collection.createdAt.toISOString(),
    updatedAt: collection.updatedAt.toISOString(),
  };
}
