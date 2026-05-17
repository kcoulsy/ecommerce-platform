import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapInventory, mapProduct, mapVariant } from "../mappers";
import { createVariant } from "../mutations/create-variant";
import { deactivateVariant } from "../mutations/deactivate-variant";
import { updateVariantInventory } from "../mutations/update-variant-inventory";
import { updateVariant } from "../mutations/update-variant";
import { listProductVariants } from "../queries/list-product-variants";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { createVariantSchema, updateVariantInventorySchema, updateVariantSchema } from "./schemas";

const productIdParamsSchema = z.object({
  productId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "productId", in: "path" },
      example: "prod_123",
    }),
});

const variantIdParamsSchema = z.object({
  variantId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "variantId", in: "path" },
      example: "var_123",
    }),
});

const listVariantsResponseSchema = z.object({ data: z.array(z.unknown()) });

export const variantRoutes = new OpenAPIHono();

variantRoutes.openapi(
  createRoute({
    method: "get",
    path: "/products/{productId}/variants",
    request: { params: productIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(listVariantsResponseSchema),
        description: "List storefront product variants",
      },
    },
  }),
  async (c) => {
    const variants = await listProductVariants(c.req.valid("param").productId, {
      storefrontOnly: true,
    });

    return c.json({ data: variants.map(mapVariant) }, 200);
  },
);

variantRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/products/{productId}/variants",
    middleware: jsonValidator(createVariantSchema),
    request: {
      params: productIdParamsSchema,
      body: jsonBody(createVariantSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a product variant",
      },
    },
  }),
  async (c) => {
    const product = await createVariant(c.req.valid("param").productId, c.req.valid("json"));

    return c.json({ data: mapProduct(product) }, 201);
  },
);

variantRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/variants/{variantId}",
    middleware: jsonValidator(updateVariantSchema),
    request: {
      params: variantIdParamsSchema,
      body: jsonBody(updateVariantSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a variant",
      },
    },
  }),
  async (c) => {
    const product = await updateVariant(c.req.valid("param").variantId, c.req.valid("json"));

    return c.json({ data: mapProduct(product) }, 200);
  },
);

variantRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/variants/{variantId}",
    request: { params: variantIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Deactivate a variant",
      },
    },
  }),
  async (c) => {
    const product = await deactivateVariant(c.req.valid("param").variantId);

    return c.json({ data: mapProduct(product) }, 200);
  },
);

variantRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/variants/{variantId}/inventory",
    middleware: jsonValidator(updateVariantInventorySchema),
    request: {
      params: variantIdParamsSchema,
      body: jsonBody(updateVariantInventorySchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update variant inventory",
      },
    },
  }),
  async (c) => {
    const inventory = await updateVariantInventory(
      c.req.valid("param").variantId,
      c.req.valid("json"),
    );

    return c.json({ data: mapInventory(inventory) }, 200);
  },
);
