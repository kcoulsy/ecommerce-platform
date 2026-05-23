import { OpenAPIHono } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { mapPromotion } from "../mappers";
import { createPromotionCoupon, deletePromotionCoupon } from "../mutations/coupons";
import { createPromotion } from "../mutations/create-promotion";
import { updatePromotion } from "../mutations/update-promotion";
import { getPromotionById } from "../queries/get-promotion";
import { listPromotions } from "../queries/list-promotions";
import {
  createCouponSchema,
  createPromotionSchema,
  listPromotionsQuerySchema,
  updatePromotionSchema,
} from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
  z,
} from "./helpers";

const promotionIdParamsSchema = z.object({
  promotionId: z.string().min(1).openapi({
    param: { name: "promotionId", in: "path" },
    example: "promo_123",
  }),
});

const couponParamsSchema = promotionIdParamsSchema.extend({
  couponId: z.string().min(1).openapi({
    param: { name: "couponId", in: "path" },
    example: "pcpn_123",
  }),
});

export const promotionRoutes = new OpenAPIHono();

promotionRoutes.use("/admin/*", requireAdmin);

promotionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/promotions",
    middleware: queryValidator(listPromotionsQuerySchema),
    request: { query: listPromotionsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List promotions",
      },
    },
  }),
  async (c) => {
    const result = await listPromotions(c.req.valid("query"));

    return c.json(
      { data: result.data.map(mapPromotion), pageInfo: result.pageInfo },
      200,
    );
  },
);

promotionRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/promotions",
    middleware: jsonValidator(createPromotionSchema),
    request: { body: jsonBody(createPromotionSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create a promotion",
      },
    },
  }),
  async (c) => {
    const promotion = await createPromotion(c.req.valid("json"));
    return c.json({ data: mapPromotion(promotion) }, 201);
  },
);

promotionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/promotions/{promotionId}",
    request: { params: promotionIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get a promotion",
      },
    },
  }),
  async (c) => {
    const promotion = await getPromotionById(c.req.valid("param").promotionId);
    return c.json({ data: mapPromotion(promotion) }, 200);
  },
);

promotionRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/promotions/{promotionId}",
    middleware: jsonValidator(updatePromotionSchema),
    request: {
      params: promotionIdParamsSchema,
      body: jsonBody(updatePromotionSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update a promotion",
      },
    },
  }),
  async (c) => {
    const promotion = await updatePromotion(c.req.valid("param").promotionId, c.req.valid("json"));
    return c.json({ data: mapPromotion(promotion) }, 200);
  },
);

promotionRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/promotions/{promotionId}/coupons",
    middleware: jsonValidator(createCouponSchema),
    request: {
      params: promotionIdParamsSchema,
      body: jsonBody(createCouponSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Create a promotion coupon",
      },
    },
  }),
  async (c) => {
    const promotion = await createPromotionCoupon(
      c.req.valid("param").promotionId,
      c.req.valid("json"),
    );
    return c.json({ data: mapPromotion(promotion) }, 200);
  },
);

promotionRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/promotions/{promotionId}/coupons/{couponId}",
    request: { params: couponParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Delete a promotion coupon",
      },
    },
  }),
  async (c) => {
    const promotion = await deletePromotionCoupon(
      c.req.valid("param").promotionId,
      c.req.valid("param").couponId,
    );
    return c.json({ data: mapPromotion(promotion) }, 200);
  },
);
