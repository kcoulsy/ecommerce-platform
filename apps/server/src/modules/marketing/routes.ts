import { OpenAPIHono, z } from "@hono/zod-openapi";
import { requireAdmin } from "../../middleware/admin";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
} from "../products/routes/helpers";
import { subscribeToNewsletter } from "./mutations";
import { getSubscriberContactById, listCrmContacts } from "./queries";
import { listCrmContactsQuerySchema, subscribeNewsletterSchema } from "./schemas";

const contactIdParamsSchema = z.object({
  contactId: z.string().min(1).openapi({
    param: { name: "contactId", in: "path" },
    example: "mkt_123",
  }),
});

export const marketingRoutes = new OpenAPIHono();

marketingRoutes.openapi(
  createRoute({
    method: "post",
    path: "/newsletter/subscribe",
    middleware: jsonValidator(subscribeNewsletterSchema),
    request: { body: jsonBody(subscribeNewsletterSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Subscribe an email address to the newsletter",
      },
    },
  }),
  async (c) => {
    await subscribeToNewsletter(c.req.valid("json"));

    return c.json({ data: { ok: true } }, 200);
  },
);

marketingRoutes.use("/admin/crm/*", requireAdmin);

marketingRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/crm/contacts",
    middleware: queryValidator(listCrmContactsQuerySchema),
    request: { query: listCrmContactsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List CRM contacts",
      },
    },
  }),
  async (c) => {
    const result = await listCrmContacts(c.req.valid("query"));

    return c.json(result, 200);
  },
);

marketingRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/crm/contacts/{contactId}",
    request: { params: contactIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get subscriber CRM contact",
      },
    },
  }),
  async (c) => {
    const contact = await getSubscriberContactById(c.req.valid("param").contactId);

    return c.json({ data: contact }, 200);
  },
);
