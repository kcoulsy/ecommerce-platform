import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapCollection } from "../mappers";
import { createCollection } from "../mutations/create-collection";
import { updateCollection } from "../mutations/update-collection";
import { getCollectionByIdOrSlug } from "../queries/get-collection-by-id-or-slug";
import { listCollections } from "../queries/list-collections";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { upsertCollectionSchema } from "./schemas";

const idOrSlugParamsSchema = z.object({
  idOrSlug: z
    .string()
    .min(1)
    .openapi({
      param: { name: "idOrSlug", in: "path" },
      example: "summer",
    }),
});

const collectionIdParamsSchema = z.object({
  collectionId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "collectionId", in: "path" },
      example: "col_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });

export const collectionRoutes = new OpenAPIHono();

collectionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/collections",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List storefront collections",
      },
    },
  }),
  async (c) => {
    const collections = await listCollections({ storefrontOnly: true });

    return c.json({ data: collections.map(mapCollection) }, 200);
  },
);

collectionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/collections/{idOrSlug}",
    request: { params: idOrSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get a storefront collection",
      },
    },
  }),
  async (c) => {
    const collection = await getCollectionByIdOrSlug(c.req.valid("param").idOrSlug, {
      storefrontOnly: true,
    });

    return c.json({ data: mapCollection(collection) }, 200);
  },
);

collectionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/collections",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List collections",
      },
    },
  }),
  async (c) => {
    const collections = await listCollections();

    return c.json({ data: collections.map(mapCollection) }, 200);
  },
);

collectionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/collections/{idOrSlug}",
    request: { params: idOrSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get an admin collection",
      },
    },
  }),
  async (c) => {
    const collection = await getCollectionByIdOrSlug(c.req.valid("param").idOrSlug);

    return c.json({ data: mapCollection(collection) }, 200);
  },
);

collectionRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/collections",
    middleware: jsonValidator(upsertCollectionSchema),
    request: { body: jsonBody(upsertCollectionSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a collection",
      },
    },
  }),
  async (c) => {
    const collection = await createCollection(c.req.valid("json"));

    return c.json({ data: mapCollection(collection) }, 201);
  },
);

collectionRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/collections/{collectionId}",
    middleware: jsonValidator(upsertCollectionSchema),
    request: {
      params: collectionIdParamsSchema,
      body: jsonBody(upsertCollectionSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a collection",
      },
    },
  }),
  async (c) => {
    const collection = await updateCollection(
      c.req.valid("param").collectionId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCollection(collection) }, 200);
  },
);
