import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    CORS_ORIGIN: z.url().optional(),
    CORS_ORIGINS: z.string().optional(),
    INTERNAL_PAYMENT_SECRET: z.string().min(16),
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
    STRIPE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    ALGOLIA_APP_ID: z.string().min(1).optional(),
    ALGOLIA_ADMIN_API_KEY: z.string().min(1).optional(),
    ALGOLIA_PRODUCTS_INDEX: z.string().min(1).optional(),
    MEDIA_STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    MEDIA_LOCAL_DIR: z.string().min(1).optional(),
    MEDIA_PUBLIC_URL: z.string().min(1).optional(),
    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().min(1).default("auto"),
    S3_ACCESS_KEY_ID: z.string().min(1).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    S3_BUCKET: z.string().min(1).optional(),
    WORKER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(30_000),
    CART_ABANDON_AFTER_MINUTES: z.coerce.number().int().positive().default(60 * 24 * 14),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
