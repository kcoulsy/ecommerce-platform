import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapProduct, mapProductSummary } from "../mappers";
import { archiveProduct } from "../mutations/archive-product";
import { createProduct } from "../mutations/create-product";
import { uploadDigitalAsset } from "../mutations/upload-digital-asset";
import { uploadProductMedia } from "../mutations/upload-product-media";
import { updateProduct } from "../mutations/update-product";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import { listProducts } from "../queries/list-products";
import { suggestSku } from "../queries/suggest-sku";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
} from "./helpers";
import { createProductSchema, listProductsQuerySchema, updateProductSchema } from "./schemas";

const idOrSlugParamsSchema = z.object({
  idOrSlug: z
    .string()
    .min(1)
    .openapi({
      param: { name: "idOrSlug", in: "path" },
      example: "classic-tee",
    }),
});

const idParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({
      param: { name: "id", in: "path" },
      example: "prod_123",
    }),
});

const suggestSkuQuerySchema = z.object({
  slug: z.string().min(1).max(180),
  exceptVariantId: z.string().min(1).optional(),
});

const uploadMediaResponseSchema = z.object({
  url: z.url(),
  storageKey: z.string().min(1),
});

const uploadDigitalResponseSchema = uploadMediaResponseSchema.extend({
  fileName: z.string().min(1),
});

export const productRoutes = new OpenAPIHono();

productRoutes.openapi(
  createRoute({
    method: "get",
    path: "/products",
    middleware: queryValidator(listProductsQuerySchema),
    request: { query: listProductsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List storefront products",
      },
    },
  }),
  async (c) => {
    const query = c.req.valid("query");
    const result = await listProducts({ ...query, storefrontOnly: true });

    return c.json(
      {
        data: result.data.map(mapProductSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

productRoutes.openapi(
  createRoute({
    method: "get",
    path: "/products/{idOrSlug}",
    request: { params: idOrSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get a storefront product",
      },
    },
  }),
  async (c) => {
    const product = await getProductByIdOrSlug(c.req.valid("param").idOrSlug, {
      storefrontOnly: true,
    });

    return c.json({ data: mapProduct(product, { redactDigitalAssetUrls: true }) }, 200);
  },
);

productRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/products",
    middleware: queryValidator(listProductsQuerySchema),
    request: { query: listProductsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List admin products",
      },
    },
  }),
  async (c) => {
    const result = await listProducts(c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapProductSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

productRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/products/suggest-sku",
    middleware: queryValidator(suggestSkuQuerySchema),
    request: { query: suggestSkuQuerySchema },
    responses: {
      200: {
        content: jsonContent(z.object({ data: z.object({ sku: z.string() }) })),
        description: "Suggest a unique SKU",
      },
    },
  }),
  async (c) => {
    const query = c.req.valid("query");
    const sku = await suggestSku(query.slug, query.exceptVariantId);

    return c.json({ data: { sku } }, 200);
  },
);

productRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/products/digital/upload",
    responses: {
      201: {
        content: jsonContent(z.object({ data: uploadDigitalResponseSchema })),
        description: "Upload a digital product file",
      },
    },
  }),
  async (c) => {
    const media = await uploadDigitalAsset(c.req.raw);

    return c.json({ data: media }, 201);
  },
);

productRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/products/media/upload",
    responses: {
      201: {
        content: jsonContent(z.object({ data: uploadMediaResponseSchema })),
        description: "Upload a product image",
      },
    },
  }),
  async (c) => {
    const media = await uploadProductMedia(c.req.raw);

    return c.json({ data: media }, 201);
  },
);

productRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/products",
    middleware: jsonValidator(createProductSchema),
    request: { body: jsonBody(createProductSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a product",
      },
    },
  }),
  async (c) => {
    const product = await createProduct(c.req.valid("json"));

    return c.json({ data: mapProduct(product) }, 201);
  },
);

productRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/products/{id}",
    request: { params: idParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get an admin product",
      },
    },
  }),
  async (c) => {
    const product = await getProductByIdOrSlug(c.req.valid("param").id);

    return c.json({ data: mapProduct(product) }, 200);
  },
);

productRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/products/{id}",
    middleware: jsonValidator(updateProductSchema),
    request: {
      params: idParamsSchema,
      body: jsonBody(updateProductSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a product",
      },
    },
  }),
  async (c) => {
    const product = await updateProduct(c.req.valid("param").id, c.req.valid("json"));

    return c.json({ data: mapProduct(product) }, 200);
  },
);

productRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/products/{id}",
    request: { params: idParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Archive a product",
      },
    },
  }),
  async (c) => {
    const product = await archiveProduct(c.req.valid("param").id);

    return c.json({ data: mapProduct(product) }, 200);
  },
);
