import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { errorResponse } from "./lib/api-error";
import { auth, authRoutes, getAllowedOrigins } from "./modules/auth";
import { bannerRoutes } from "./modules/banners";
import { cartRoutes } from "./modules/cart";
import { checkoutRoutes } from "./modules/checkout";
import { contentRoutes } from "./modules/content";
import { localStorageResponse } from "./modules/content/storage";
import { customerRoutes } from "./modules/customers";
import { fulfillmentRoutes } from "./modules/fulfillments";
import { inventoryRoutes } from "./modules/inventory";
import { marketingRoutes } from "./modules/marketing/routes";
import { navigationRoutes } from "./modules/navigation";
import { orderRoutes } from "./modules/orders";
import { paymentRoutes } from "./modules/payments";
import { productRoutes } from "./modules/products/routes";
import { promotionRoutes } from "./modules/promotions";
import { searchRoutes } from "./modules/search";
import { statsRoutes } from "./modules/stats";
import { wishlistRoutes } from "./modules/wishlist";
import { downloadRoutes } from "./modules/downloads/routes";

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

const routes = app
  .route("/v1", authRoutes)
  .route("/v1", productRoutes)
  .route("/v1", promotionRoutes)
  .route("/v1", bannerRoutes)
  .route("/v1", inventoryRoutes)
  .route("/v1", marketingRoutes)
  .route("/v1", customerRoutes)
  .route("/v1", cartRoutes)
  .route("/v1", checkoutRoutes)
  .route("/v1", contentRoutes)
  .route("/v1", orderRoutes)
  .route("/v1", paymentRoutes)
  .route("/v1", fulfillmentRoutes)
  .route("/v1", searchRoutes)
  .route("/v1", statsRoutes)
  .route("/v1", wishlistRoutes)
  .route("/v1", navigationRoutes)
  .route("/v1", downloadRoutes);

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

app.get("/storage/*", async (c) => {
  const file = await localStorageResponse(new URL(c.req.url).pathname);
  if (!file) return c.notFound();

  return new Response(file, {
    status: 200,
    headers: file.type ? { "Content-Type": file.type } : undefined,
  });
});

export type AppType = typeof routes;
export default app;
