import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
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

export function useInventoryQuery(filters?: { lowStock?: boolean }) {
  return useInfiniteQuery({
    queryKey: ["admin", "inventory", filters],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/v1/admin/inventory", baseURL);
      url.searchParams.set("limit", "24");
      if (pageParam) url.searchParams.set("cursor", pageParam);
      if (filters?.lowStock) url.searchParams.set("lowStock", "true");
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch inventory: ${res.status}`);
      return res.json() as Promise<{ data: any[]; pageInfo: { nextCursor: string | null; hasNextPage: boolean } }>;
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useInventoryItemQuery(variantId: string) {
  return useQuery({
    queryKey: ["admin", "inventory", variantId],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/inventory/${variantId}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch inventory item: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!variantId,
  });
}

export function useAdjustInventoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ variantId, data }: { variantId: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/inventory/${variantId}/adjustments`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to adjust inventory: ${res.status}`));
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory", variables.variantId] });
    },
  });
}

export function useUpdateInventoryMutation(productId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ variantId, data }: { variantId: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/variants/${variantId}/inventory`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to update inventory: ${res.status}`));
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory", variables.variantId] });
      if (productId) {
        queryClient.invalidateQueries({ queryKey: ["admin", "products", productId] });
      }
    },
  });
}
