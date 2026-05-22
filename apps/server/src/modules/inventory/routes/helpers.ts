import { createRoute, z } from "@hono/zod-openapi";
import { zValidator } from "@hono/zod-validator";
import { validationError } from "../../../lib/api-error";
import type { ZodType } from "zod";

const validationHook = (result: { success: boolean; error?: { issues: unknown } }) => {
  if (!result.success) {
    throw validationError("Invalid request", {
      issues: result.error?.issues,
    });
  }
};

export const jsonContent = <TSchema extends ZodType>(schema: TSchema) => ({
  "application/json": {
    schema,
  },
});

export const jsonBody = <TSchema extends ZodType>(schema: TSchema) => ({
  content: jsonContent(schema),
});

export const dataResponseSchema = z
  .object({
    data: z.unknown(),
  })
  .openapi("InventoryDataResponse");

export const paginatedDataResponseSchema = z
  .object({
    data: z.array(z.unknown()),
    pageInfo: z.unknown(),
  })
  .openapi("InventoryPaginatedDataResponse");

export const jsonValidator = <TSchema extends ZodType>(schema: TSchema) =>
  zValidator("json", schema, validationHook);

export const queryValidator = <TSchema extends ZodType>(schema: TSchema) =>
  zValidator("query", schema, validationHook);

export { createRoute, z };
