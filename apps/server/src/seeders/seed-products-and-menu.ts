import { db } from "@ecommerce-platform/db";
import {
  categories,
  navigationGroups,
  navigationLinks,
  navigationMenus,
  productCategories,
  productMedia,
  products,
  variants,
  variantInventory,
} from "@ecommerce-platform/db/schema";
import { eq, like } from "drizzle-orm";
import { createId } from "../modules/products/mutations/helpers";
import { CATEGORY_HIERARCHY, SEED_PRODUCTS } from "./data/seed-products";

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function priceToCents(price: number) {
  return Math.round(price * 100);
}

async function clearExistingSeedProducts() {
  const seedVariants = await db
    .select({ id: variants.id, productId: variants.productId })
    .from(variants)
    .where(like(variants.sku, "SEED-%"));

  const productIds = [...new Set(seedVariants.map((v) => v.productId))];
  const variantIds = seedVariants.map((v) => v.id);

  await db.transaction(async (tx) => {
    for (const variantId of variantIds) {
      await tx.delete(variantInventory).where(eq(variantInventory.variantId, variantId));
      await tx.delete(variants).where(eq(variants.id, variantId));
    }

    for (const productId of productIds) {
      await tx.delete(productMedia).where(eq(productMedia.productId, productId));
      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      await tx.delete(products).where(eq(products.id, productId));
    }
  });

  return productIds.length;
}

async function clearExistingSeedCategories() {
  const allCategories = await db.select({ id: categories.id }).from(categories);
  // We only clear categories that were created by this seeder if they have no
  // non-seed products. For simplicity in a seeder context, we just delete all
  // categories and their product-category links.
  await db.transaction(async (tx) => {
    await tx.delete(productCategories);
    await tx.delete(categories);
  });
  return allCategories.length;
}

async function clearExistingSeedMenu() {
  const existingMenus = await db
    .select({ id: navigationMenus.id })
    .from(navigationMenus)
    .where(eq(navigationMenus.handle, "main-menu"));

  for (const menu of existingMenus) {
    await db.transaction(async (tx) => {
      await tx.delete(navigationLinks).where(eq(navigationLinks.menuId, menu.id));
      await tx.delete(navigationGroups).where(eq(navigationGroups.menuId, menu.id));
      await tx.delete(navigationMenus).where(eq(navigationMenus.id, menu.id));
    });
  }

  return existingMenus.length;
}

async function removeOldHeaderMenu() {
  // Remove the legacy "Main Nav" menu that predates this seeder.
  const oldMenus = await db
    .select({ id: navigationMenus.id })
    .from(navigationMenus)
    .where(eq(navigationMenus.handle, "Main Nav"));

  let removed = 0;
  for (const menu of oldMenus) {
    await db.transaction(async (tx) => {
      await tx.delete(navigationLinks).where(eq(navigationLinks.menuId, menu.id));
      await tx.delete(navigationGroups).where(eq(navigationGroups.menuId, menu.id));
      await tx.delete(navigationMenus).where(eq(navigationMenus.id, menu.id));
    });
    removed++;
  }

  return removed;
}

export interface SeedSummary {
  productsCreated: number;
  categoriesCreated: number;
  variantsCreated: number;
  mediaCreated: number;
  menuCreated: boolean;
  existingCleared: {
    products: number;
    categories: number;
    menus: number;
  };
}

export async function seedProductsAndMenu(options: { clearExisting?: boolean } = {}): Promise<SeedSummary> {
  const summary: SeedSummary = {
    productsCreated: 0,
    categoriesCreated: 0,
    variantsCreated: 0,
    mediaCreated: 0,
    menuCreated: false,
    existingCleared: {
      products: 0,
      categories: 0,
      menus: 0,
    },
  };

  if (options.clearExisting) {
    summary.existingCleared.products = await clearExistingSeedProducts();
    summary.existingCleared.categories = await clearExistingSeedCategories();
    summary.existingCleared.menus = await clearExistingSeedMenu();
  }

  // Always remove the old legacy header menu so our new one is unambiguous.
  const oldMenusRemoved = await removeOldHeaderMenu();
  if (oldMenusRemoved > 0) {
    console.log(`Removed ${oldMenusRemoved} old header menu(s).`);
  }

  await db.transaction(async (tx) => {
    const now = new Date();

    // ── Insert Categories ────────────────────────────────────────────────
    const categoryIdBySlug = new Map<string, string>();
    const categoryIdByName = new Map<string, string>();

    for (const root of CATEGORY_HIERARCHY) {
      const rootSlug = root.slug;
      let [rootCat] = await tx.select().from(categories).where(eq(categories.slug, rootSlug)).limit(1);

      if (!rootCat) {
        const rootId = createId("cat");
        [rootCat] = await tx
          .insert(categories)
          .values({
            id: rootId,
            name: root.name,
            slug: rootSlug,
            parentId: null,
            active: true,
          })
          .returning();
        summary.categoriesCreated += 1;
      }

      categoryIdBySlug.set(rootSlug, rootCat!.id);
      categoryIdByName.set(root.name, rootCat!.id);

      for (const child of root.children ?? []) {
        const childSlug = child.slug;
        let [childCat] = await tx.select().from(categories).where(eq(categories.slug, childSlug)).limit(1);

        if (!childCat) {
          const childId = createId("cat");
          [childCat] = await tx
            .insert(categories)
            .values({
              id: childId,
              name: child.name,
              slug: childSlug,
              parentId: rootCat!.id,
              active: true,
            })
            .returning();
          summary.categoriesCreated += 1;
        } else {
          await tx
            .update(categories)
            .set({ parentId: rootCat!.id, active: true, updatedAt: now })
            .where(eq(categories.id, childCat.id));
        }

        categoryIdBySlug.set(childSlug, childCat!.id);
        categoryIdByName.set(child.name, childCat!.id);
      }
    }

    // ── Insert Products ──────────────────────────────────────────────────
    for (let i = 0; i < SEED_PRODUCTS.length; i++) {
      const sourceProduct = SEED_PRODUCTS[i];
      const slug = `${slugify(sourceProduct.name)}-seed-${i}`;
      const sku = `SEED-${i}`;
      const price = priceToCents(sourceProduct.price);
      const categoryId = categoryIdByName.get(sourceProduct.leafCategory);

      if (!categoryId) {
        console.warn(`Leaf category not found: ${sourceProduct.leafCategory} for product ${sourceProduct.name}`);
        continue;
      }

      // Skip if this seed product was already inserted in a previous run.
      const [existingVariant] = await tx.select().from(variants).where(eq(variants.sku, sku)).limit(1);
      if (existingVariant) {
        continue;
      }

      const [product] = await tx
        .insert(products)
        .values({
          id: createId("prod"),
          name: sourceProduct.name,
          slug,
          description: sourceProduct.description,
          status: "active",
          seoTitle: sourceProduct.name,
          seoDescription: sourceProduct.description,
        })
        .returning();

      summary.productsCreated += 1;

      // Media
      if (sourceProduct.images.length > 0) {
        await tx.insert(productMedia).values(
          sourceProduct.images.map((url, idx) => ({
            id: createId("media"),
            productId: product!.id,
            url,
            alt: sourceProduct.name,
            sortOrder: idx,
          })),
        );
        summary.mediaCreated += sourceProduct.images.length;
      }

      // Category link
      await tx.insert(productCategories).values({
        productId: product!.id,
        categoryId,
        sortOrder: 0,
      });

      // Variant
      const [variant] = await tx
        .insert(variants)
        .values({
          id: createId("var"),
          productId: product!.id,
          sku,
          price,
          compareAtPrice: null,
          currency: "USD",
          inventoryPolicy: "deny_when_out_of_stock",
          mediaUrl: sourceProduct.images[0] ?? null,
          active: true,
          attributeSignature: "default",
        })
        .returning();

      summary.variantsCreated += 1;

      // Inventory
      await tx.insert(variantInventory).values({
        variantId: variant!.id,
        quantityOnHand: 100,
        quantityReserved: 0,
        inventoryPolicy: "deny_when_out_of_stock",
        lowStockThreshold: 0,
      });
    }

    // ── Create Navigation Menu ───────────────────────────────────────────
    let [menu] = await tx.select().from(navigationMenus).where(eq(navigationMenus.handle, "main-menu")).limit(1);

    if (!menu) {
      [menu] = await tx
        .insert(navigationMenus)
        .values({
          id: createId("nav"),
          handle: "main-menu",
          location: "header",
          title: "Main Menu",
          active: true,
        })
        .returning();
      summary.menuCreated = true;
    }

    const menuId = menu!.id;

    // Clear existing structure for this menu
    await tx.delete(navigationLinks).where(eq(navigationLinks.menuId, menuId));
    await tx.delete(navigationGroups).where(eq(navigationGroups.menuId, menuId));

    // Build header links with groups
    for (let rootIndex = 0; rootIndex < CATEGORY_HIERARCHY.length; rootIndex++) {
      const root = CATEGORY_HIERARCHY[rootIndex];
      const rootCatId = categoryIdBySlug.get(root.slug);
      if (!rootCatId) continue;

      const linkId = createId("navlink");
      await tx.insert(navigationLinks).values({
        id: linkId,
        menuId,
        groupId: null,
        label: root.name,
        url: null,
        targetType: "category",
        targetId: rootCatId,
        sortOrder: rootIndex,
        active: true,
      });

      // Create one group per root with all leaf categories
      const groupId = createId("navgrp");
      await tx.insert(navigationGroups).values({
        id: groupId,
        menuId,
        parentLinkId: linkId,
        title: "Browse",
        sortOrder: 0,
        active: true,
      });

      const leafLinks = (root.children ?? []).map((child, childIdx) => {
        const childCatId = categoryIdBySlug.get(child.slug);
        return {
          id: createId("navlink"),
          menuId,
          groupId,
          label: child.name,
          url: null,
          targetType: "category" as const,
          targetId: childCatId ?? "",
          sortOrder: childIdx,
          active: true,
        };
      });

      if (leafLinks.length > 0) {
        await tx.insert(navigationLinks).values(leafLinks);
      }
    }
  });

  return summary;
}

// ── Direct execution ─────────────────────────────────────────────────────
if (import.meta.main) {
  const clearExisting = process.env.SEED_CLEAR_EXISTING === "true";

  console.log(`Seeding products and menu... (clearExisting=${clearExisting})`);
  const summary = await seedProductsAndMenu({ clearExisting });

  console.log(
    [
      `Existing cleared:`,
      `  Products: ${summary.existingCleared.products}`,
      `  Categories: ${summary.existingCleared.categories}`,
      `  Menus: ${summary.existingCleared.menus}`,
      ``,
      `Created:`,
      `  Products: ${summary.productsCreated}`,
      `  Categories: ${summary.categoriesCreated}`,
      `  Variants: ${summary.variantsCreated}`,
      `  Media items: ${summary.mediaCreated}`,
      `  Menu created: ${summary.menuCreated}`,
    ].join("\n"),
  );
}
