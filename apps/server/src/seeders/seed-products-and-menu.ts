import { db } from "@ecommerce-platform/db";
import {
  attributeOptions,
  attributes,
  categories,
  navigationGroups,
  navigationLinks,
  navigationMenus,
  productAttributes,
  productAttributeValues,
  productCategories,
  productMedia,
  products,
  variantAttributeValues,
  variants,
  variantInventory,
} from "@ecommerce-platform/db/schema";
import { and, eq, like, or } from "drizzle-orm";
import { createId, signatureFor } from "../modules/products/mutations/helpers";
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

type SeedAttributeDefinition = {
  name: string;
  slug: string;
  scope: "product" | "variant" | "both";
  valueType: "text" | "number" | "boolean" | "option";
  filterable?: boolean;
  searchable?: boolean;
  multiValue?: boolean;
  options?: string[];
};

type SeedAttributeCatalog = {
  attributeIdBySlug: Map<string, string>;
  optionIdByAttributeSlugAndOptionSlug: Map<string, string>;
};

type SeedSpecValue = {
  attributeSlug: string;
  textValue?: string;
  numberValue?: number;
  booleanValue?: boolean;
  optionName?: string;
};

type SeedVariantPlan = {
  options: Record<string, string>;
  skuSuffix: string;
  priceDelta: number;
  quantityOnHand: number;
  lowStockThreshold: number;
  isDefault: boolean;
};

type SeedProductPlan = {
  specs: SeedSpecValue[];
  variants: SeedVariantPlan[];
};

type SeedTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const SEED_ATTRIBUTE_DEFINITIONS: SeedAttributeDefinition[] = [
  {
    name: "Color",
    slug: "color",
    scope: "variant",
    valueType: "option",
    filterable: true,
    options: [
      "Black",
      "White",
      "Navy",
      "Blue",
      "Red",
      "Grey",
      "Green",
      "Brown",
      "Silver",
      "Gold",
      "Rose Gold",
      "Natural",
      "Cream",
    ],
  },
  {
    name: "Size",
    slug: "size",
    scope: "variant",
    valueType: "option",
    filterable: true,
    options: ["XS", "S", "M", "L", "XL", "One Size"],
  },
  {
    name: "Shoe Size",
    slug: "shoe-size",
    scope: "variant",
    valueType: "option",
    filterable: true,
    options: ["6", "7", "8", "9", "10", "11", "12"],
  },
  {
    name: "Capacity",
    slug: "capacity",
    scope: "variant",
    valueType: "option",
    filterable: true,
    options: ["128GB", "256GB", "512GB", "1TB", "2TB", "4TB"],
  },
  {
    name: "Storage",
    slug: "storage",
    scope: "variant",
    valueType: "option",
    filterable: true,
    options: ["128GB", "256GB", "512GB", "1TB", "2TB", "4TB"],
  },
  {
    name: "Material",
    slug: "material",
    scope: "product",
    valueType: "text",
    filterable: true,
    searchable: true,
  },
  { name: "Care", slug: "care", scope: "product", valueType: "text", searchable: true },
  { name: "Fit", slug: "fit", scope: "product", valueType: "text", filterable: true },
  { name: "Dimensions", slug: "dimensions", scope: "product", valueType: "text" },
  { name: "Screen Size", slug: "screen-size", scope: "product", valueType: "text", filterable: true },
  { name: "Connectivity", slug: "connectivity", scope: "product", valueType: "text", filterable: true },
  { name: "Skin Type", slug: "skin-type", scope: "product", valueType: "text", filterable: true },
  { name: "Fragrance Family", slug: "fragrance-family", scope: "product", valueType: "text", filterable: true },
  { name: "Metal", slug: "metal", scope: "product", valueType: "text", filterable: true },
  { name: "Movement", slug: "movement", scope: "product", valueType: "text", filterable: true },
];

function optionSlug(value: string) {
  return slugify(value);
}

function compactSkuPart(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}

async function ensureSeedAttributeCatalog(tx: SeedTransaction) {
  const catalog: SeedAttributeCatalog = {
    attributeIdBySlug: new Map(),
    optionIdByAttributeSlugAndOptionSlug: new Map(),
  };

  for (const definition of SEED_ATTRIBUTE_DEFINITIONS) {
    let [attribute] = await tx
      .select()
      .from(attributes)
      .where(eq(attributes.slug, definition.slug))
      .limit(1);

    if (!attribute) {
      [attribute] = await tx
        .insert(attributes)
        .values({
          id: createId("attr"),
          name: definition.name,
          slug: definition.slug,
          scope: definition.scope,
          valueType: definition.valueType,
          filterable: definition.filterable ?? false,
          searchable: definition.searchable ?? false,
          multiValue: definition.multiValue ?? false,
          sortOrder: SEED_ATTRIBUTE_DEFINITIONS.indexOf(definition),
        })
        .returning();
    }

    catalog.attributeIdBySlug.set(definition.slug, attribute!.id);

    for (const optionName of definition.options ?? []) {
      const slug = optionSlug(optionName);
      let [option] = await tx
        .select()
        .from(attributeOptions)
        .where(
          and(eq(attributeOptions.attributeId, attribute!.id), eq(attributeOptions.slug, slug)),
        )
        .limit(1);

      if (!option) {
        [option] = await tx
          .insert(attributeOptions)
          .values({
            id: createId("opt"),
            attributeId: attribute!.id,
            name: optionName,
            slug,
            sortOrder: definition.options!.indexOf(optionName),
          })
          .returning();
      }

      catalog.optionIdByAttributeSlugAndOptionSlug.set(`${definition.slug}:${slug}`, option!.id);
    }
  }

  return catalog;
}

function optionId(catalog: SeedAttributeCatalog, attributeSlug: string, optionName: string) {
  return catalog.optionIdByAttributeSlugAndOptionSlug.get(`${attributeSlug}:${optionSlug(optionName)}`);
}

function attributeId(catalog: SeedAttributeCatalog, attributeSlug: string) {
  return catalog.attributeIdBySlug.get(attributeSlug);
}

function colorsForProduct(name: string, fallback: string[]) {
  const lower = name.toLowerCase();
  const colorNeedles: Array<[string, string]> = [
    ["black", "Black"],
    ["white", "White"],
    ["navy", "Navy"],
    ["blue", "Blue"],
    ["red", "Red"],
    ["grey", "Grey"],
    ["gray", "Grey"],
    ["green", "Green"],
    ["brown", "Brown"],
    ["silver", "Silver"],
    ["gold", "Gold"],
    ["rose gold", "Rose Gold"],
  ];
  const matched = colorNeedles
    .filter(([needle]) => lower.includes(needle))
    .map(([, color]) => color);

  return [...new Set([...matched, ...fallback])].slice(0, 2);
}

function materialForProduct(name: string, category: string) {
  const lower = name.toLowerCase();
  if (lower.includes("leather")) return "Leather";
  if (lower.includes("cotton") || lower.includes("tee") || lower.includes("shirt")) return "Cotton";
  if (lower.includes("hoodie") || lower.includes("sweat")) return "Cotton fleece";
  if (lower.includes("nylon")) return "Nylon";
  if (lower.includes("gold")) return "Gold plated metal";
  if (lower.includes("silver")) return "Sterling silver";
  if (lower.includes("steel") || lower.includes("watch")) return "Stainless steel";
  if (category === "Furniture") return "Engineered wood";
  if (category === "Kitchen & Dining") return "Ceramic";
  if (category === "Home Decor") return "Mixed materials";
  if (category === "Footwear") return "Synthetic upper";
  if (category === "Vehicles") return "Automotive-grade steel";
  return "Mixed materials";
}

function capacityForName(name: string) {
  const match = name.match(/\b(128GB|256GB|512GB|1TB|2TB|4TB)\b/i);
  return match?.[1]?.toUpperCase();
}

function screenSizeForName(name: string) {
  const match = name.match(/\b(\d{2}(?:\.\d)?)\s*[- ]?inch/i);
  return match ? `${match[1]} in` : undefined;
}

function productPlan(
  sourceProduct: { name: string; leafCategory: string; price: number },
  index: number,
): SeedProductPlan {
  const category = sourceProduct.leafCategory;
  const name = sourceProduct.name;
  const lower = name.toLowerCase();
  const specs: SeedSpecValue[] = [
    { attributeSlug: "material", textValue: materialForProduct(name, category) },
  ];
  let variants: SeedVariantPlan[] = [];

  if (category === "Men's Clothing" || category === "Women's Clothing") {
    const colors = colorsForProduct(
      name,
      category === "Women's Clothing" ? ["Black", "Cream"] : ["Black", "Navy"],
    );
    const sizes = category === "Women's Clothing" ? ["XS", "S", "M", "L"] : ["S", "M", "L", "XL"];
    specs.push(
      { attributeSlug: "fit", textValue: lower.includes("slim") ? "Slim fit" : "Regular fit" },
      { attributeSlug: "care", textValue: "Machine wash cold" },
    );
    variants = variantMatrix({ color: colors, size: sizes.slice(0, 3) }, index);
  } else if (category === "Footwear") {
    specs.push({ attributeSlug: "care", textValue: "Spot clean only" });
    variants = variantMatrix(
      { color: colorsForProduct(name, ["Black", "White"]), "shoe-size": ["7", "8", "9", "10"] },
      index,
    );
  } else if (category === "Accessories") {
    const colors = colorsForProduct(name, ["Black", "Navy"]);
    specs.push({
      attributeSlug: "dimensions",
      textValue:
        lower.includes("bag") || lower.includes("backpack")
          ? "Everyday carry size"
          : "Adjustable one size",
    });
    variants = variantMatrix({ color: colors, size: ["One Size"] }, index);
  } else if (category === "Storage & Components") {
    const primary = capacityForName(name) ?? "1TB";
    const capacities = [...new Set([primary, primary === "4TB" ? "2TB" : "2TB"])].slice(0, 2);
    specs.push({ attributeSlug: "connectivity", textValue: lower.includes("usb") ? "USB 3.0" : "SATA III" });
    variants = variantMatrix({ capacity: capacities }, index);
  } else if (
    category === "Phones & Tablets" ||
    category === "Computers & Laptops" ||
    category === "Gaming"
  ) {
    specs.push({ attributeSlug: "connectivity", textValue: "Wi-Fi and Bluetooth" });
    variants = variantMatrix(
      { color: colorsForProduct(name, ["Black", "Silver"]), storage: ["128GB", "256GB"] },
      index,
    );
  } else if (category === "TV & Monitors") {
    specs.push(
      { attributeSlug: "screen-size", textValue: screenSizeForName(name) ?? "Full HD display" },
      { attributeSlug: "connectivity", textValue: "HDMI" },
    );
  } else if (category === "Fragrances") {
    specs.push({ attributeSlug: "fragrance-family", textValue: lower.includes("oud") ? "Woody" : "Fresh" });
  } else if (category === "Skincare & Beauty") {
    specs.push({ attributeSlug: "skin-type", textValue: "All skin types" });
  } else if (category === "Jewelry") {
    specs.push({ attributeSlug: "metal", textValue: materialForProduct(name, category) });
    variants = lower.includes("ring")
      ? variantMatrix({ size: ["S", "M", "L"] }, index)
      : variantMatrix({ color: colorsForProduct(name, ["Gold", "Silver"]).slice(0, 1) }, index);
  } else if (category === "Watches") {
    specs.push(
      { attributeSlug: "metal", textValue: materialForProduct(name, category) },
      { attributeSlug: "movement", textValue: lower.includes("automatic") ? "Automatic" : "Quartz" },
    );
  } else if (category === "Furniture") {
    specs.push(
      { attributeSlug: "dimensions", textValue: "Ships flat packed" },
      { attributeSlug: "care", textValue: "Wipe clean with a soft cloth" },
    );
  } else if (category === "Kitchen & Dining") {
    specs.push({ attributeSlug: "care", textValue: "Dishwasher safe" });
  } else if (category === "Vehicles") {
    specs.push({ attributeSlug: "connectivity", textValue: "Bluetooth, USB, and driver assistance package" });
  }

  if (variants.length === 0) {
    variants = [
      {
        options: {},
        skuSuffix: "DEFAULT",
        priceDelta: 0,
        quantityOnHand: 100,
        lowStockThreshold: 5,
        isDefault: true,
      },
    ];
  }

  return { specs: uniqueSpecs(specs), variants };
}

function uniqueSpecs(specs: SeedSpecValue[]) {
  const seen = new Set<string>();
  return specs.filter((spec) => {
    if (seen.has(spec.attributeSlug)) return false;
    seen.add(spec.attributeSlug);
    return true;
  });
}

function variantMatrix(options: Record<string, string[]>, index: number): SeedVariantPlan[] {
  const entries = Object.entries(options).filter(([, values]) => values.length > 0);
  const combinations = entries.reduce<Record<string, string>[]>(
    (rows, [attributeSlug, values]) =>
      rows.flatMap((row) => values.map((value) => ({ ...row, [attributeSlug]: value }))),
    [{}],
  );

  return combinations.slice(0, 6).map((combo, comboIndex) => ({
    options: combo,
    skuSuffix: Object.values(combo).map(compactSkuPart).join("-") || "DEFAULT",
    priceDelta: comboIndex * Math.max(100, Math.round((index % 5) * 75)),
    quantityOnHand: 24 + ((index + comboIndex) % 9) * 6,
    lowStockThreshold: 4,
    isDefault: comboIndex === 0,
  }));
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
    const attributeCatalog = await ensureSeedAttributeCatalog(tx);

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
      const sourceProduct = SEED_PRODUCTS[i]!;
      const slug = `${slugify(sourceProduct.name)}-seed-${i}`;
      const skuPrefix = `SEED-${i}`;
      const price = priceToCents(sourceProduct.price);
      const categoryId = categoryIdByName.get(sourceProduct.leafCategory);
      const plan = productPlan(sourceProduct, i);
      const createdAt = new Date(now.getTime() - i * 60 * 60 * 1000);

      if (!categoryId) {
        console.warn(`Leaf category not found: ${sourceProduct.leafCategory} for product ${sourceProduct.name}`);
        continue;
      }

      // Skip if this seed product was already inserted in a previous run.
      const [existingVariant] = await tx
        .select()
        .from(variants)
        .where(or(eq(variants.sku, skuPrefix), like(variants.sku, `${skuPrefix}-%`)))
        .limit(1);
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
          createdAt,
          updatedAt: createdAt,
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

      const productSpecValues = plan.specs
        .map((spec, sortOrder) => {
          const specAttributeId = attributeId(attributeCatalog, spec.attributeSlug);
          const specOptionId = spec.optionName
            ? optionId(attributeCatalog, spec.attributeSlug, spec.optionName)
            : undefined;

          if (!specAttributeId) return null;

          return {
            id: createId("pav"),
            productId: product!.id,
            attributeId: specAttributeId,
            textValue: spec.textValue,
            numberValue: spec.numberValue,
            booleanValue: spec.booleanValue,
            optionId: specOptionId,
            sortOrder,
          };
        })
        .filter((value): value is NonNullable<typeof value> => value !== null);

      if (productSpecValues.length > 0) {
        await tx.insert(productAttributes).values(
          productSpecValues.map((value) => ({
            productId: product!.id,
            attributeId: value.attributeId,
          })),
        );
        await tx.insert(productAttributeValues).values(productSpecValues);
      }

      for (const variantPlan of plan.variants) {
        const variantOptionValues = Object.entries(variantPlan.options)
          .map(([variantAttributeSlug, variantOptionName]) => {
            const variantAttributeId = attributeId(attributeCatalog, variantAttributeSlug);
            const variantOptionId = optionId(attributeCatalog, variantAttributeSlug, variantOptionName);

            if (!variantAttributeId || !variantOptionId) return null;

            return {
              attributeId: variantAttributeId,
              optionId: variantOptionId,
            };
          })
          .filter((value): value is NonNullable<typeof value> => value !== null);

        const [variant] = await tx
          .insert(variants)
          .values({
            id: createId("var"),
            productId: product!.id,
            sku: `${skuPrefix}-${variantPlan.skuSuffix}`.slice(0, 120),
            price: price + variantPlan.priceDelta,
            compareAtPrice: null,
            currency: "USD",
            inventoryPolicy: "deny_when_out_of_stock",
            mediaUrl: sourceProduct.images[0] ?? null,
            active: true,
            isDefault: variantPlan.isDefault,
            attributeSignature: signatureFor(variantOptionValues),
          })
          .returning();

        summary.variantsCreated += 1;

        await tx.insert(variantInventory).values({
          variantId: variant!.id,
          quantityOnHand: variantPlan.quantityOnHand,
          quantityReserved: 0,
          inventoryPolicy: "deny_when_out_of_stock",
          lowStockThreshold: variantPlan.lowStockThreshold,
        });

        if (variantOptionValues.length > 0) {
          await tx.insert(variantAttributeValues).values(
            variantOptionValues.map((value) => ({
              variantId: variant!.id,
              attributeId: value.attributeId,
              optionId: value.optionId,
            })),
          );
        }
      }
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

    const shopLinkId = createId("navlink");
    await tx.insert(navigationLinks).values({
      id: shopLinkId,
      menuId,
      groupId: null,
      label: "Shop",
      url: "/category/all",
      targetType: "url",
      targetId: null,
      sortOrder: 0,
      active: true,
    });

    const featuredGroupId = createId("navgrp");
    await tx.insert(navigationGroups).values({
      id: featuredGroupId,
      menuId,
      parentLinkId: shopLinkId,
      title: "Featured",
      sortOrder: 0,
      active: true,
    });

    await tx.insert(navigationLinks).values([
      {
        id: createId("navlink"),
        menuId,
        groupId: featuredGroupId,
        label: "View All",
        url: "/category/all",
        targetType: "url",
        targetId: null,
        sortOrder: 0,
        active: true,
      },
      {
        id: createId("navlink"),
        menuId,
        groupId: featuredGroupId,
        label: "View New",
        url: "/category/new",
        targetType: "url",
        targetId: null,
        sortOrder: 1,
        active: true,
      },
    ]);

    // Build header links with groups
    for (let rootIndex = 0; rootIndex < CATEGORY_HIERARCHY.length; rootIndex++) {
      const root = CATEGORY_HIERARCHY[rootIndex]!;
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
        sortOrder: rootIndex + 1,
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
