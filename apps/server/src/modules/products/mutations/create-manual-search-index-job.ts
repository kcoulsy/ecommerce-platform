import type { createSearchIndexJobSchema } from "../routes/schemas";
import { createSearchJob } from "./helpers";
import type { z } from "zod";

type CreateSearchIndexJobInput = z.infer<typeof createSearchIndexJobSchema>;

export async function createManualSearchIndexJob(input: CreateSearchIndexJobInput) {
  return createSearchJob(input);
}
