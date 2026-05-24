import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapCategory } from "../mappers";
import { createCategory } from "../mutations/create-category";
import { updateCategory } from "../mutations/update-category";
import { getCategoryByIdOrSlug } from "../queries/get-category-by-id-or-slug";
import { listCategories } from "../queries/list-categories";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { upsertCategorySchema } from "./schemas";

const idOrSlugParamsSchema = z.object({
  idOrSlug: z
    .string()
    .min(1)
    .openapi({
      param: { name: "idOrSlug", in: "path" },
      example: "shirts",
    }),
});

const categoryIdParamsSchema = z.object({
  categoryId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "categoryId", in: "path" },
      example: "cat_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });

export const categoryRoutes = new OpenAPIHono();

categoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/categories",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List storefront categories",
      },
    },
  }),
  async (c) => {
    const categories = await listCategories({ storefrontOnly: true });

    return c.json({ data: categories.map(mapCategory) }, 200);
  },
);

categoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/categories/{idOrSlug}",
    request: { params: idOrSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get a storefront category",
      },
    },
  }),
  async (c) => {
    const category = await getCategoryByIdOrSlug(c.req.valid("param").idOrSlug, {
      storefrontOnly: true,
    });

    return c.json({ data: mapCategory(category) }, 200);
  },
);

categoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/categories",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List categories",
      },
    },
  }),
  async (c) => {
    const categories = await listCategories();

    return c.json({ data: categories.map(mapCategory) }, 200);
  },
);

categoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/categories/{idOrSlug}",
    request: { params: idOrSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get an admin category",
      },
    },
  }),
  async (c) => {
    const category = await getCategoryByIdOrSlug(c.req.valid("param").idOrSlug);

    return c.json({ data: mapCategory(category) }, 200);
  },
);

categoryRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/categories",
    middleware: jsonValidator(upsertCategorySchema),
    request: { body: jsonBody(upsertCategorySchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a category",
      },
    },
  }),
  async (c) => {
    const category = await createCategory(c.req.valid("json"));

    return c.json({ data: mapCategory(category) }, 201);
  },
);

categoryRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/categories/{categoryId}",
    middleware: jsonValidator(upsertCategorySchema),
    request: {
      params: categoryIdParamsSchema,
      body: jsonBody(upsertCategorySchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a category",
      },
    },
  }),
  async (c) => {
    const category = await updateCategory(c.req.valid("param").categoryId, c.req.valid("json"));

    return c.json({ data: mapCategory(category) }, 200);
  },
);
