import { env } from "@ecommerce-platform/env/web";

export type ServerAuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type DataResponse<T> = {
  data: T;
};

export async function getAdminSession() {
  const response = await fetch(`${env.VITE_SERVER_URL}/v1/auth/admin-session`, {
    credentials: "include",
  });

  if (response.status === 401 || response.status === 403) {
    return { status: response.status, user: null };
  }

  if (!response.ok) {
    throw new Error("Unable to verify admin session");
  }

  const body = (await response.json()) as DataResponse<ServerAuthUser>;

  return { status: response.status, user: body.data };
}
