import {
  deleteLegacyBeeceptorProducts,
  deleteNonFakeStoreProducts,
  importFakeStoreProductsFromUrl,
} from "../modules/products/importers/fakestore";

const legacyProductsDeleted = await deleteLegacyBeeceptorProducts();
const oldProductsDeleted = await deleteNonFakeStoreProducts();
const summary = await importFakeStoreProductsFromUrl();

console.log(
  [
    `Legacy Beeceptor products deleted: ${legacyProductsDeleted}`,
    `Non-Fake-Store products deleted: ${oldProductsDeleted}`,
    `Fake Store products fetched: ${summary.fetched}`,
    `Products created: ${summary.productsCreated}`,
    `Products updated: ${summary.productsUpdated}`,
    `Categories touched: ${summary.categoriesTouched}`,
    `Variants touched: ${summary.variantsTouched}`,
  ].join("\n"),
);
