import { OpenAPIHono } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { mapAdminBanner, mapStorefrontBanner } from "../mappers";
import { createBanner } from "../mutations/create-banner";
import { deleteBanner } from "../mutations/delete-banner";
import { updateBanner } from "../mutations/update-banner";
import { getBannerById } from "../queries/get-banner";
import { listAdminBanners, listStorefrontBanners } from "../queries/list-banners";
import { createBannerSchema, listBannersQuerySchema, updateBannerSchema } from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  queryValidator,
  z,
} from "./helpers";

const bannerIdParamsSchema = z.object({
  bannerId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "bannerId", in: "path" },
      example: "ban_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });
const dateTimeSchema = z.string().datetime();
const adminBannerResponseSchema = z.object({
  id: z.string(),
  blockKey: z.string(),
  title: z.string(),
  message: z.string(),
  ctaLabel: z.string().nullable(),
  ctaHref: z.string().nullable(),
  active: z.boolean(),
  startsAt: dateTimeSchema.nullable(),
  endsAt: dateTimeSchema.nullable(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
const deleteBannerResponseSchema = z.object({ id: z.string() });

export const bannerRoutes = new OpenAPIHono();

bannerRoutes.use("/admin/*", requireAdmin);

bannerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/banners",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List active storefront banners",
      },
    },
  }),
  async (c) => {
    const banners = await listStorefrontBanners();

    return c.json({ data: banners.map(mapStorefrontBanner) }, 200);
  },
);

bannerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/banners",
    middleware: queryValidator(listBannersQuerySchema),
    request: { query: listBannersQuerySchema },
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List admin banners",
      },
    },
  }),
  async (c) => {
    const banners = await listAdminBanners(c.req.valid("query"));

    return c.json({ data: banners.map(mapAdminBanner) }, 200);
  },
);

bannerRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/banners",
    middleware: jsonValidator(createBannerSchema),
    request: { body: jsonBody(createBannerSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(adminBannerResponseSchema)),
        description: "Create a banner",
      },
    },
  }),
  async (c) => {
    const banner = await createBanner(c.req.valid("json"));

    return c.json({ data: mapAdminBanner(banner) }, 201);
  },
);

bannerRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/banners/{bannerId}",
    request: { params: bannerIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(adminBannerResponseSchema)),
        description: "Get an admin banner",
      },
    },
  }),
  async (c) => {
    const banner = await getBannerById(c.req.valid("param").bannerId);

    return c.json({ data: mapAdminBanner(banner) }, 200);
  },
);

bannerRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/banners/{bannerId}",
    middleware: jsonValidator(updateBannerSchema),
    request: {
      params: bannerIdParamsSchema,
      body: jsonBody(updateBannerSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(adminBannerResponseSchema)),
        description: "Update a banner",
      },
    },
  }),
  async (c) => {
    const banner = await updateBanner(c.req.valid("param").bannerId, c.req.valid("json"));

    return c.json({ data: mapAdminBanner(banner) }, 200);
  },
);

bannerRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/banners/{bannerId}",
    request: { params: bannerIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(deleteBannerResponseSchema)),
        description: "Delete a banner",
      },
    },
  }),
  async (c) => {
    const result = await deleteBanner(c.req.valid("param").bannerId);

    return c.json({ data: result }, 200);
  },
);
