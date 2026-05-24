import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapProductType } from "../mappers";
import { createProductType, updateProductType } from "../mutations/product-types";
import { listProductTypes } from "../queries/list-product-types";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { upsertProductTypeSchema } from "./schemas";

const productTypeIdParamsSchema = z.object({
  productTypeId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "productTypeId", in: "path" },
      example: "ptype_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });

export const productTypeRoutes = new OpenAPIHono();

productTypeRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/product-types",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List product types",
      },
    },
  }),
  async (c) => {
    const productTypes = await listProductTypes();

    return c.json({ data: productTypes.map(mapProductType) }, 200);
  },
);

productTypeRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/product-types",
    middleware: jsonValidator(upsertProductTypeSchema),
    request: { body: jsonBody(upsertProductTypeSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a product type",
      },
    },
  }),
  async (c) => {
    const productType = await createProductType(c.req.valid("json"));

    return c.json({ data: mapProductType(productType!) }, 201);
  },
);

productTypeRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/product-types/{productTypeId}",
    middleware: jsonValidator(upsertProductTypeSchema),
    request: {
      params: productTypeIdParamsSchema,
      body: jsonBody(upsertProductTypeSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a product type",
      },
    },
  }),
  async (c) => {
    const productType = await updateProductType(
      c.req.valid("param").productTypeId,
      c.req.valid("json"),
    );

    return c.json({ data: mapProductType(productType!) }, 200);
  },
);
