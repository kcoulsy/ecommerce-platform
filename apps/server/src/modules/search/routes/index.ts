import { OpenAPIHono } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { mapSearchIndexJob } from "../mappers";
import { createFullReindexJob } from "../mutations/create-full-reindex-job";
import { createSearchIndexJob } from "../mutations/create-search-index-job";
import { retrySearchIndexJob } from "../mutations/retry-search-index-job";
import { getSearchIndexJob } from "../queries/get-search-index-job";
import { listSearchIndexJobs } from "../queries/list-search-index-jobs";
import { createSearchIndexJobSchema, listSearchIndexJobsQuerySchema } from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
  z,
} from "./helpers";

const idParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({
      param: { name: "id", in: "path" },
      example: "sij_123",
    }),
});

export const searchRoutes = new OpenAPIHono();

searchRoutes.use("/admin/*", requireAdmin);

searchRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/search-index-jobs",
    middleware: queryValidator(listSearchIndexJobsQuerySchema),
    request: { query: listSearchIndexJobsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List search index jobs",
      },
    },
  }),
  async (c) => {
    const result = await listSearchIndexJobs(c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapSearchIndexJob),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

searchRoutes.openapi(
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
    const job = await createSearchIndexJob(c.req.valid("json"));

    return c.json({ data: mapSearchIndexJob(job) }, 201);
  },
);

searchRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/search-index-jobs/full-reindex",
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a full search reindex job",
      },
    },
  }),
  async (c) => {
    const job = await createFullReindexJob();

    return c.json({ data: mapSearchIndexJob(job) }, 201);
  },
);

searchRoutes.openapi(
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

searchRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/search-index-jobs/{id}/retry",
    request: { params: idParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Retry a search index job",
      },
    },
  }),
  async (c) => {
    const job = await retrySearchIndexJob(c.req.valid("param").id);

    return c.json({ data: mapSearchIndexJob(job) }, 200);
  },
);
