import { createDb, db } from "@ecommerce-platform/db";
import { user } from "@ecommerce-platform/db/schema";
import * as authSchema from "@ecommerce-platform/db/schema/auth";
import { env } from "@ecommerce-platform/env/server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { forbidden, unauthorized } from "../../lib/api-error";
import { linkMarketingContactToUser } from "../marketing/mutations";

type SessionUser = {
  id?: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export function getAllowedOrigins() {
  const origins = (env.CORS_ORIGINS ?? env.CORS_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error("CORS_ORIGINS or CORS_ORIGIN must be configured");
  }

  return origins;
}

export function createAuth() {
  const authDb = createDb();

  return betterAuth({
    database: drizzleAdapter(authDb, {
      provider: "sqlite",
      schema: authSchema,
    }),
    trustedOrigins: getAllowedOrigins(),
    emailAndPassword: {
      enabled: true,
    },
    databaseHooks: {
      user: {
        create: {
          async after(createdUser) {
            if (createdUser.id && createdUser.email) {
              await linkMarketingContactToUser(createdUser);
            }
          },
        },
      },
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },
    plugins: [],
  });
}

export const auth = createAuth();

export const authRoutes = new OpenAPIHono();

authRoutes.get("/auth/me", async (c) => {
  const currentUser = await getCurrentUser(c.req.raw.headers);

  return c.json({ data: currentUser }, 200);
});

authRoutes.get("/auth/admin-session", async (c) => {
  const currentUser = await requireAdminUser(c.req.raw.headers);

  return c.json({ data: currentUser }, 200);
});

export async function getSessionUser(headers: Headers) {
  if (env.NODE_ENV === "test") {
    const testUserId = headers.get("x-test-user-id");

    if (testUserId) {
      return { id: testUserId };
    }
  }

  const session = await auth.api.getSession({ headers });

  return session?.user as SessionUser | undefined;
}

export async function requireSessionUserId(headers: Headers) {
  const sessionUser = await getSessionUser(headers);

  if (!sessionUser?.id) {
    throw unauthorized("Authentication required");
  }

  return sessionUser.id;
}

export async function getCurrentUser(headers: Headers): Promise<AuthUser> {
  const userId = await requireSessionUserId(headers);
  const [currentUser] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!currentUser) {
    throw unauthorized("Authentication required");
  }

  return currentUser;
}

export async function requireAdminUser(headers: Headers) {
  const currentUser = await getCurrentUser(headers);

  if (currentUser.role !== "admin") {
    throw forbidden("Admin access required");
  }

  return currentUser;
}
