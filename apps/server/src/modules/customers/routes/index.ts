import { auth } from "@ecommerce-platform/auth";
import { OpenAPIHono, z } from "@hono/zod-openapi";
import { unauthorized } from "../../../lib/api-error";
import { requireAdmin } from "../../../middleware/admin";
import { mapCustomer, mapCustomerAddress, mapCustomerSummary } from "../mappers";
import { createCustomer, getOrCreateCustomerForUser } from "../mutations/create-customer";
import { updateCustomer, updateSelfCustomer } from "../mutations/update-customer";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  listCustomerAddresses,
  updateCustomerAddress,
} from "../mutations/addresses";
import { getCustomerById } from "../queries/get-customer";
import { listCustomers } from "../queries/list-customers";
import {
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerAddressSchema,
  updateCustomerSchema,
  updateSelfCustomerSchema,
  upsertCustomerAddressSchema,
} from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
} from "./helpers";

const customerIdParamsSchema = z.object({
  customerId: z.string().min(1).openapi({
    param: { name: "customerId", in: "path" },
    example: "cus_123",
  }),
});

const addressIdParamsSchema = z.object({
  addressId: z.string().min(1).openapi({
    param: { name: "addressId", in: "path" },
    example: "addr_123",
  }),
});

const customerAddressParamsSchema = customerIdParamsSchema.extend({
  addressId: addressIdParamsSchema.shape.addressId,
});

export const customerRoutes = new OpenAPIHono();

customerRoutes.use("/admin/*", requireAdmin);

customerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me",
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get current customer profile",
      },
    },
  }),
  async (c) => {
    const customer = await getCurrentCustomer(c.req.raw.headers);

    return c.json({ data: mapCustomer(customer) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/me",
    middleware: jsonValidator(updateSelfCustomerSchema),
    request: { body: jsonBody(updateSelfCustomerSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update current customer profile",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentCustomer(c.req.raw.headers);
    const customer = await updateSelfCustomer(current.customer.id, c.req.valid("json"));

    return c.json({ data: mapCustomer(customer) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me/addresses",
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "List current customer addresses",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentCustomer(c.req.raw.headers);
    const addresses = await listCustomerAddresses(current.customer.id);

    return c.json({ data: addresses.map(mapCustomerAddress) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "post",
    path: "/me/addresses",
    middleware: jsonValidator(upsertCustomerAddressSchema),
    request: { body: jsonBody(upsertCustomerAddressSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create current customer address",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentCustomer(c.req.raw.headers);
    const address = await createCustomerAddress(current.customer.id, c.req.valid("json"));

    return c.json({ data: mapCustomerAddress(address) }, 201);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/me/addresses/{addressId}",
    middleware: jsonValidator(updateCustomerAddressSchema),
    request: {
      params: addressIdParamsSchema,
      body: jsonBody(updateCustomerAddressSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update current customer address",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentCustomer(c.req.raw.headers);
    const address = await updateCustomerAddress(
      current.customer.id,
      c.req.valid("param").addressId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCustomerAddress(address) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/me/addresses/{addressId}",
    request: { params: addressIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Delete current customer address",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentCustomer(c.req.raw.headers);
    const address = await deleteCustomerAddress(current.customer.id, c.req.valid("param").addressId);

    return c.json({ data: mapCustomerAddress(address) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/customers",
    middleware: queryValidator(listCustomersQuerySchema),
    request: { query: listCustomersQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List admin customers",
      },
    },
  }),
  async (c) => {
    const result = await listCustomers(c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapCustomerSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

customerRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/customers",
    middleware: jsonValidator(createCustomerSchema),
    request: { body: jsonBody(createCustomerSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create customer profile",
      },
    },
  }),
  async (c) => {
    const customer = await createCustomer(c.req.valid("json"));

    return c.json({ data: mapCustomer(customer) }, 201);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/customers/{customerId}",
    request: { params: customerIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get admin customer",
      },
    },
  }),
  async (c) => {
    const customer = await getCustomerById(c.req.valid("param").customerId);

    return c.json({ data: mapCustomer(customer) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/customers/{customerId}",
    middleware: jsonValidator(updateCustomerSchema),
    request: {
      params: customerIdParamsSchema,
      body: jsonBody(updateCustomerSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update admin customer",
      },
    },
  }),
  async (c) => {
    const customer = await updateCustomer(
      c.req.valid("param").customerId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCustomer(customer) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/customers/{customerId}/addresses",
    request: { params: customerIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "List admin customer addresses",
      },
    },
  }),
  async (c) => {
    const customer = await getCustomerById(c.req.valid("param").customerId);

    return c.json({ data: customer.addresses.map(mapCustomerAddress) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/customers/{customerId}/addresses",
    middleware: jsonValidator(upsertCustomerAddressSchema),
    request: {
      params: customerIdParamsSchema,
      body: jsonBody(upsertCustomerAddressSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create admin customer address",
      },
    },
  }),
  async (c) => {
    const address = await createCustomerAddress(
      c.req.valid("param").customerId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCustomerAddress(address) }, 201);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/customers/{customerId}/addresses/{addressId}",
    middleware: jsonValidator(updateCustomerAddressSchema),
    request: {
      params: customerAddressParamsSchema,
      body: jsonBody(updateCustomerAddressSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update admin customer address",
      },
    },
  }),
  async (c) => {
    const params = c.req.valid("param");
    const address = await updateCustomerAddress(
      params.customerId,
      params.addressId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCustomerAddress(address) }, 200);
  },
);

customerRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/customers/{customerId}/addresses/{addressId}",
    request: { params: customerAddressParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Delete admin customer address",
      },
    },
  }),
  async (c) => {
    const params = c.req.valid("param");
    const address = await deleteCustomerAddress(params.customerId, params.addressId);

    return c.json({ data: mapCustomerAddress(address) }, 200);
  },
);

async function getCurrentCustomer(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  const sessionUser = session?.user as { id?: string } | undefined;

  if (!sessionUser?.id) {
    throw unauthorized("Authentication required");
  }

  return getOrCreateCustomerForUser(sessionUser.id);
}
