import { OpenAPIHono, z } from "@hono/zod-openapi";
import { mapAttribute, mapAttributeOption } from "../mappers";
import { createAttributeOption } from "../mutations/create-attribute-option";
import { createAttribute } from "../mutations/create-attribute";
import { updateAttributeOption } from "../mutations/update-attribute-option";
import { updateAttribute } from "../mutations/update-attribute";
import { listAttributeOptions } from "../queries/list-attribute-options";
import { listAttributes } from "../queries/list-attributes";
import { createRoute, dataResponseSchema, jsonBody, jsonContent, jsonValidator } from "./helpers";
import { upsertAttributeOptionSchema, upsertAttributeSchema } from "./schemas";

const attributeIdParamsSchema = z.object({
  attributeId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "attributeId", in: "path" },
      example: "attr_123",
    }),
});

const optionIdParamsSchema = z.object({
  optionId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "optionId", in: "path" },
      example: "opt_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });

export const attributeRoutes = new OpenAPIHono();

attributeRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/attributes",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List attributes",
      },
    },
  }),
  async (c) => {
    const attributes = await listAttributes();

    return c.json({ data: attributes.map(mapAttribute) }, 200);
  },
);

attributeRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/attributes",
    middleware: jsonValidator(upsertAttributeSchema),
    request: { body: jsonBody(upsertAttributeSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create an attribute",
      },
    },
  }),
  async (c) => {
    const attribute = await createAttribute(c.req.valid("json"));

    return c.json({ data: mapAttribute(attribute) }, 201);
  },
);

attributeRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/attributes/{attributeId}",
    middleware: jsonValidator(upsertAttributeSchema),
    request: {
      params: attributeIdParamsSchema,
      body: jsonBody(upsertAttributeSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update an attribute",
      },
    },
  }),
  async (c) => {
    const attribute = await updateAttribute(c.req.valid("param").attributeId, c.req.valid("json"));

    return c.json({ data: mapAttribute(attribute) }, 200);
  },
);

attributeRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/attributes/{attributeId}/options",
    request: { params: attributeIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List attribute options",
      },
    },
  }),
  async (c) => {
    const options = await listAttributeOptions(c.req.valid("param").attributeId);

    return c.json({ data: options.map(mapAttributeOption) }, 200);
  },
);

attributeRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/attributes/{attributeId}/options",
    middleware: jsonValidator(upsertAttributeOptionSchema),
    request: {
      params: attributeIdParamsSchema,
      body: jsonBody(upsertAttributeOptionSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create an attribute option",
      },
    },
  }),
  async (c) => {
    const option = await createAttributeOption(
      c.req.valid("param").attributeId,
      c.req.valid("json"),
    );

    return c.json({ data: mapAttributeOption(option) }, 201);
  },
);

attributeRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/attribute-options/{optionId}",
    middleware: jsonValidator(upsertAttributeOptionSchema),
    request: {
      params: optionIdParamsSchema,
      body: jsonBody(upsertAttributeOptionSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update an attribute option",
      },
    },
  }),
  async (c) => {
    const option = await updateAttributeOption(c.req.valid("param").optionId, c.req.valid("json"));

    return c.json({ data: mapAttributeOption(option) }, 200);
  },
);
