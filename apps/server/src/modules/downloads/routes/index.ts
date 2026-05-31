import { OpenAPIHono, z } from "@hono/zod-openapi";
import { unauthorized } from "../../../lib/api-error";
import { getSessionUser } from "../../auth";
import { mapDownloadEntitlement } from "../mappers";
import { redeemDownload } from "../mutations/redeem-download";
import { listMyDownloads } from "../queries/list-my-downloads";
import {
  createRoute,
  dataResponseSchema,
  jsonContent,
  queryValidator,
} from "../../orders/routes/helpers";

const listDownloadsQuerySchema = z.object({
  orderId: z.string().min(1).optional(),
});

const accessTokenParamsSchema = z.object({
  accessToken: z
    .string()
    .min(1)
    .openapi({
      param: { name: "accessToken", in: "path" },
      example: "abc123",
    }),
});

const downloadEntitlementSchema = z.object({
  id: z.string(),
  accessToken: z.string(),
  orderId: z.string(),
  orderNumber: z.string(),
  orderItemId: z.string(),
  productId: z.string(),
  productName: z.string(),
  productSlug: z.string(),
  variantSku: z.string(),
  assetId: z.string(),
  assetName: z.string(),
  deliveryType: z.string(),
  downloadCount: z.number(),
  maxDownloads: z.number().nullable(),
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
});

export const downloadRoutes = new OpenAPIHono();

downloadRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me/downloads",
    middleware: queryValidator(listDownloadsQuerySchema),
    request: { query: listDownloadsQuerySchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.array(downloadEntitlementSchema))),
        description: "List current customer download entitlements",
      },
    },
  }),
  async (c) => {
    const sessionUser = await getSessionUser(c.req.raw.headers);

    if (!sessionUser?.id) {
      throw unauthorized("Authentication required");
    }

    const query = c.req.valid("query");
    const rows = await listMyDownloads({
      userId: sessionUser.id,
      orderId: query.orderId,
    });

    return c.json({ data: rows.map(mapDownloadEntitlement) }, 200);
  },
);

downloadRoutes.openapi(
  createRoute({
    method: "get",
    path: "/downloads/{accessToken}",
    request: { params: accessTokenParamsSchema },
    responses: {
      302: {
        description: "Redirect to the digital asset download URL",
      },
    },
  }),
  async (c) => {
    const sessionUser = await getSessionUser(c.req.raw.headers);
    const { accessToken } = c.req.valid("param");
    const result = await redeemDownload({
      accessToken,
      userId: sessionUser?.id ?? null,
    });

    return c.redirect(result.url, 302);
  },
);
