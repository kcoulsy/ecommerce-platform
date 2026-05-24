import { OpenAPIHono } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { attributeRoutes } from "./attributes";
import { categoryRoutes } from "./categories";
import { collectionRoutes } from "./collections";
import { productRoutes as productCatalogRoutes } from "./products";
import { productTypeRoutes } from "./product-types";
import { variantRoutes } from "./variants";

export const productRoutes = new OpenAPIHono();

productRoutes.use("/admin/*", requireAdmin);

productRoutes.route("/", productCatalogRoutes);
productRoutes.route("/", productTypeRoutes);
productRoutes.route("/", variantRoutes);
productRoutes.route("/", attributeRoutes);
productRoutes.route("/", categoryRoutes);
productRoutes.route("/", collectionRoutes);
