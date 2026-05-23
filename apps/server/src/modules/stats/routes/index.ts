import { OpenAPIHono, z } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { getAdminStats } from "../queries/get-stats";
import { createRoute, jsonContent } from "../../products/routes/helpers";

const statsResponseSchema = z.object({
  products: z.number().int(),
  orders: z.number().int(),
  customers: z.number().int(),
  lowStock: z.number().int(),
});

export const statsRoutes = new OpenAPIHono();

statsRoutes.use("/admin/*", requireAdmin);

statsRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/stats",
    responses: {
      200: {
        content: jsonContent(z.object({ data: statsResponseSchema }).openapi("StatsResponse")),
        description: "Get admin dashboard stats",
      },
    },
  }),
  async (c) => {
    const stats = await getAdminStats();
    return c.json({ data: stats }, 200);
  },
);
