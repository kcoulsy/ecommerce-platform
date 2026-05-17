import { auth } from "@ecommerce-platform/auth";
import { db } from "@ecommerce-platform/db";
import { user } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { forbidden, unauthorized } from "../lib/api-error";

type SessionUser = {
  id?: string;
};

export const requireAdmin = createMiddleware(async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  const sessionUser = session?.user as SessionUser | undefined;

  if (!sessionUser?.id) {
    throw unauthorized("Authentication required");
  }

  const [actor] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.id, sessionUser.id))
    .limit(1);

  if (!actor) {
    throw unauthorized("Authentication required");
  }

  if (actor.role !== "admin") {
    throw forbidden("Admin access required");
  }

  await next();
});
