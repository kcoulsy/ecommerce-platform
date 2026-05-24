import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export type BannerConflictDetails = {
  conflictingBanner?: {
    id: string;
    title: string;
    startsAt: string | null;
    endsAt: string | null;
  };
};

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function errorMessage(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as {
      error?: { code?: string; message?: string; details?: unknown };
    };
    return new ApiRequestError(body.error?.message ?? fallback, body.error?.code, body.error?.details);
  } catch {
    return new ApiRequestError(fallback);
  }
}

export function useBannersQuery() {
  return useQuery({
    queryKey: ["admin", "banners"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/banners`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch banners: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useBannerQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "banners", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/banners/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch banner: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!id,
  });
}

export function useCreateBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/banners`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw await errorMessage(res, `Failed to create banner: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
    },
  });
}

export function useUpdateBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/banners/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw await errorMessage(res, `Failed to update banner: ${res.status}`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "banners", variables.id] });
    },
  });
}

export function useDeleteBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${baseURL}/v1/admin/banners/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to delete banner: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
    },
  });
}
