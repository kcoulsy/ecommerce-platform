import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapSearchIndexJob } from "../mappers";
import { createManualSearchIndexJob } from "../mutations/create-manual-search-index-job";
import { getSearchIndexJob } from "../queries/get-search-index-job";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { createSearchIndexJobSchema } from "./schemas";

const idParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({
      param: { name: "id", in: "path" },
      example: "job_123",
    }),
});

export const searchIndexJobRoutes = new OpenAPIHono();

searchIndexJobRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/search-index-jobs",
    middleware: jsonValidator(createSearchIndexJobSchema),
    request: { body: jsonBody(createSearchIndexJobSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a manual search index job",
      },
    },
  }),
  async (c) => {
    const job = await createManualSearchIndexJob(c.req.valid("json"));

    return c.json({ data: mapSearchIndexJob(job) }, 201);
  },
);

searchIndexJobRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/search-index-jobs/{id}",
    request: { params: idParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get a search index job",
      },
    },
  }),
  async (c) => {
    const job = await getSearchIndexJob(c.req.valid("param").id);

    return c.json({ data: mapSearchIndexJob(job) }, 200);
  },
);
