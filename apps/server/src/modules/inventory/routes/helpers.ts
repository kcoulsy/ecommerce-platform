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

export const dataResponseSchema = <TSchema extends ZodType>(schema: TSchema) =>
  z.object({
    data: schema,
  });

export const paginatedDataResponseSchema = <TSchema extends ZodType>(schema: TSchema) =>
  z.object({
    data: z.array(schema),
    pageInfo: z.object({
      nextCursor: z.string().nullable(),
      hasNextPage: z.boolean(),
    }),
  });

export const jsonValidator = <TSchema extends ZodType>(schema: TSchema) =>
  zValidator("json", schema, validationHook);

export const queryValidator = <TSchema extends ZodType>(schema: TSchema) =>
  zValidator("query", schema, validationHook);

export { createRoute, z };
