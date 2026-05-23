import { db } from "@ecommerce-platform/db";
import { products, searchIndexJobs, variants } from "@ecommerce-platform/db/schema";
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { deleteSearchRecords, saveSearchRecords, type SearchRecord } from "./algolia";
import { recordJobRun } from "./helpers";

const MAX_ATTEMPTS = 3;

export async function runSearchIndexJobsJob() {
  return recordJobRun("process-search-index-jobs", async () => {
    const jobs = await db
      .select()
      .from(searchIndexJobs)
      .where(
        and(
          inArray(searchIndexJobs.status, ["pending", "failed"]),
          lte(searchIndexJobs.attemptCount, MAX_ATTEMPTS - 1),
        ),
      )
      .orderBy(asc(searchIndexJobs.createdAt), asc(searchIndexJobs.id))
      .limit(25);
    let processedCount = 0;
    let failedCount = 0;

    for (const job of jobs) {
      await db
        .update(searchIndexJobs)
        .set({
          status: "processing",
          attemptCount: sql`${searchIndexJobs.attemptCount} + 1`,
          errorMessage: null,
        })
        .where(eq(searchIndexJobs.id, job.id));

      try {
        if (job.jobType === "remove_variant" && job.relatedVariantId) {
          await deleteSearchRecords([job.relatedVariantId]);
        } else if (job.jobType === "remove_product" && job.relatedProductId) {
          const records = await recordsForProduct(job.relatedProductId);
          await deleteSearchRecords(records.map((record) => record.objectID));
        } else if (job.jobType === "variant_reindex" && job.relatedVariantId) {
          await saveSearchRecords(await recordsForVariant(job.relatedVariantId));
        } else if (job.jobType === "product_reindex" && job.relatedProductId) {
          await saveSearchRecords(await recordsForProduct(job.relatedProductId));
        } else if (job.jobType === "full_reindex") {
          await saveSearchRecords(await allSearchRecords());
        }

        await db
          .update(searchIndexJobs)
          .set({ status: "completed", errorMessage: null })
          .where(eq(searchIndexJobs.id, job.id));
        processedCount += 1;
      } catch (error) {
        await db
          .update(searchIndexJobs)
          .set({
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Search indexing failed",
          })
          .where(eq(searchIndexJobs.id, job.id));
        failedCount += 1;
      }
    }

    return { jobName: "process-search-index-jobs", processedCount, failedCount };
  });
}

async function allSearchRecords() {
  const rows = await db
    .select({ product: products, variant: variants })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId));

  return rows.map(({ product, variant }) => recordFor(product, variant));
}

async function recordsForProduct(productId: string) {
  const rows = await db
    .select({ product: products, variant: variants })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(eq(products.id, productId));

  return rows.map(({ product, variant }) => recordFor(product, variant));
}

async function recordsForVariant(variantId: string) {
  const rows = await db
    .select({ product: products, variant: variants })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(eq(variants.id, variantId));

  return rows.map(({ product, variant }) => recordFor(product, variant));
}

function recordFor(
  product: typeof products.$inferSelect,
  variant: typeof variants.$inferSelect,
): SearchRecord {
  return {
    objectID: variant.id,
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    slug: product.slug,
    sku: variant.sku,
    price: variant.price,
    currency: variant.currency,
    active: product.status === "active" && variant.active,
  };
}
