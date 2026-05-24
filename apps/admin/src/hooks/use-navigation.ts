import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

async function errorMessage(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return body.error?.message ?? fallback;
  } catch {
    return fallback;
  }
}

export function useNavigationMenusQuery() {
  return useQuery({
    queryKey: ["admin", "navigation"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/navigation`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch navigation menus: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useNavigationMenuQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "navigation", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/navigation/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch navigation menu: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!id,
  });
}

export function useCreateNavigationMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/navigation`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        throw new Error(await errorMessage(res, `Failed to create navigation menu: ${res.status}`));
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "navigation"] });
    },
  });
}

export function useUpdateNavigationMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/navigation/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        throw new Error(await errorMessage(res, `Failed to update navigation menu: ${res.status}`));
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "navigation"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "navigation", variables.id] });
    },
  });
}

export function useUpdateNavigationStructureMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/navigation/${id}/structure`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        throw new Error(await errorMessage(res, `Failed to update navigation structure: ${res.status}`));
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "navigation", variables.id] });
    },
  });
}
