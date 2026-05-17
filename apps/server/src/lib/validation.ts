import { validationError } from "./api-error";
import type { z } from "zod";

export function validateInput<TSchema extends z.ZodType>(
  schema: TSchema,
  value: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw validationError("Invalid request", {
      issues: result.error.issues,
    });
  }

  return result.data;
}
