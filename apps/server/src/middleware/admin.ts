import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { unauthorized } from "../lib/api-error";
import { type AuthUser, requireAdminUser } from "../modules/auth";

export type AdminActor = Pick<AuthUser, "id" | "role"> & { role: "admin" };

const ADMIN_ACTOR_CONTEXT_KEY = "adminActor";

export const requireAdmin = createMiddleware(async (c, next) => {
  const actor = await requireAdminUser(c.req.raw.headers);

  c.set(ADMIN_ACTOR_CONTEXT_KEY, { id: actor.id, role: "admin" } satisfies AdminActor);

  await next();
});

export function getAdminActor(c: Context): AdminActor {
  const actor = c.get(ADMIN_ACTOR_CONTEXT_KEY) as AdminActor | undefined;

  if (!actor) {
    throw unauthorized("Authentication required");
  }

  return actor;
}
