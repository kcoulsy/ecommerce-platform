import { db } from "@ecommerce-platform/db";
import { bundleComponents, products, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { conflict, notFound, validationError } from "../../lib/api-error";

export type BundleComponentInput = {
  componentVariantId: string;
  quantity: number;
  sortOrder?: number;
};

export async function listBundleComponents(bundleVariantId: string) {
  return db
    .select()
    .from(bundleComponents)
    .where(eq(bundleComponents.bundleVariantId, bundleVariantId))
    .orderBy(asc(bundleComponents.sortOrder), asc(bundleComponents.createdAt));
}

export async function replaceBundleComponents(
  bundleVariantId: string,
  components: BundleComponentInput[],
) {
  if (components.length === 0) {
    throw validationError("Bundle variants must include at least one component", {
      bundleVariantId,
    });
  }

  const [bundleVariant] = await db
    .select({ id: variants.id, productId: variants.productId })
    .from(variants)
    .where(eq(variants.id, bundleVariantId))
    .limit(1);

  if (!bundleVariant) {
    throw notFound("VARIANT_NOT_FOUND", "Bundle variant not found");
  }

  const [product] = await db
    .select({ kind: products.kind })
    .from(products)
    .where(eq(products.id, bundleVariant.productId))
    .limit(1);

  if (product?.kind !== "bundle") {
    throw validationError("Bundle components can only be assigned to bundle products", {
      productId: bundleVariant.productId,
    });
  }

  const componentIds = components.map((c) => c.componentVariantId);

  if (componentIds.includes(bundleVariantId)) {
    throw validationError("Bundle cannot include itself as a component", { bundleVariantId });
  }

  const existingComponents = await db
    .select({ id: variants.id })
    .from(variants)
    .where(inArray(variants.id, componentIds));

  if (existingComponents.length !== componentIds.length) {
    throw validationError("One or more bundle component variants were not found");
  }

  await db.transaction(async (tx) => {
    await tx.delete(bundleComponents).where(eq(bundleComponents.bundleVariantId, bundleVariantId));

    await tx.insert(bundleComponents).values(
      components.map((component, index) => ({
        id: `bcomp_${crypto.randomUUID().replaceAll("-", "")}`,
        bundleVariantId,
        componentVariantId: component.componentVariantId,
        quantity: component.quantity,
        sortOrder: component.sortOrder ?? index,
      })),
    );
  });
}

export async function assertBundleQuantityAvailable(bundleVariantId: string, quantity: number) {
  const components = await listBundleComponents(bundleVariantId);

  if (components.length === 0) {
    throw conflict("BUNDLE_EMPTY_CONFLICT", "Bundle has no components configured");
  }

  for (const component of components) {
    const required = component.quantity * quantity;

    const [row] = await db
      .select({
        inventory: variantInventory,
        product: products,
      })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .leftJoin(variantInventory, eq(variantInventory.variantId, variants.id))
      .where(eq(variants.id, component.componentVariantId))
      .limit(1);

    if (!row?.inventory) {
      if (row?.product.trackInventory) {
        throw conflict("INSUFFICIENT_INVENTORY_CONFLICT", "Bundle component is out of stock");
      }
      continue;
    }

    if (!row.product.trackInventory) {
      continue;
    }

    if (row.inventory.inventoryPolicy === "deny_when_out_of_stock") {
      const available = row.inventory.quantityOnHand - row.inventory.quantityReserved;

      if (available < required) {
        throw conflict("INSUFFICIENT_INVENTORY_CONFLICT", "Insufficient bundle component inventory");
      }
    }
  }
}

export async function commitBundleComponentInventory(
  bundleVariantId: string,
  bundleQuantity: number,
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
) {
  const components = await tx
    .select()
    .from(bundleComponents)
    .where(eq(bundleComponents.bundleVariantId, bundleVariantId));

  for (const component of components) {
    const delta = component.quantity * bundleQuantity;

    const [row] = await tx
      .select({ trackInventory: products.trackInventory })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(eq(variants.id, component.componentVariantId))
      .limit(1);

    if (!row?.trackInventory) {
      continue;
    }

    await tx
      .update(variantInventory)
      .set({
        quantityOnHand: sql`${variantInventory.quantityOnHand} - ${delta}`,
      })
      .where(eq(variantInventory.variantId, component.componentVariantId));
  }
}
