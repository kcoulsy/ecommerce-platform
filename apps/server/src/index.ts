import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { errorResponse } from "./lib/api-error";
import { auth, authRoutes, getAllowedOrigins } from "./modules/auth";
import { bannerRoutes } from "./modules/banners";
import { cartRoutes } from "./modules/cart";
import { checkoutRoutes } from "./modules/checkout";
import { customerRoutes } from "./modules/customers";
import { fulfillmentRoutes } from "./modules/fulfillments";
import { inventoryRoutes } from "./modules/inventory";
import { navigationRoutes } from "./modules/navigation";
import { orderRoutes } from "./modules/orders";
import { productRoutes } from "./modules/products/routes";
import { searchRoutes } from "./modules/search";
import { wishlistRoutes } from "./modules/wishlist";

const app = new OpenAPIHono();
const allowedOrigins = getAllowedOrigins();

app.use(logger());
app.use(
  "/*",
  cors({
    origin: allowedOrigins,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.onError((error, c) => errorResponse(c, error));

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.route("/v1", authRoutes);
app.route("/v1", productRoutes);
app.route("/v1", bannerRoutes);
app.route("/v1", inventoryRoutes);
app.route("/v1", customerRoutes);
app.route("/v1", cartRoutes);
app.route("/v1", checkoutRoutes);
app.route("/v1", orderRoutes);
app.route("/v1", fulfillmentRoutes);
app.route("/v1", searchRoutes);
app.route("/v1", wishlistRoutes);
app.route("/v1", navigationRoutes);

app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "Ecommerce Platform API",
  },
});

app.get("/", (c) => {
  return c.text("OK");
});

export type AppType = typeof app;
export default app;
