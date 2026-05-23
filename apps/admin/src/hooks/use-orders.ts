import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export function useOrdersQuery(filters?: { status?: string; paymentStatus?: string; fulfillmentStatus?: string; search?: string }) {
  return useInfiniteQuery({
    queryKey: ["admin", "orders", filters],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/v1/admin/orders", baseURL);
      url.searchParams.set("limit", "24");
      if (pageParam) url.searchParams.set("cursor", pageParam);
      if (filters?.status) url.searchParams.set("status", filters.status);
      if (filters?.paymentStatus) url.searchParams.set("paymentStatus", filters.paymentStatus);
      if (filters?.fulfillmentStatus) url.searchParams.set("fulfillmentStatus", filters.fulfillmentStatus);
      if (filters?.search) url.searchParams.set("search", filters.search);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch orders: ${res.status}`);
      return res.json() as Promise<{ data: any[]; pageInfo: { nextCursor: string | null; hasNextPage: boolean } }>;
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useOrderQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "orders", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/orders/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch order: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!id,
  });
}

export function useUpdateOrderStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`${baseURL}/v1/admin/orders/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(`Failed to update order status: ${res.status}`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders", variables.id] });
    },
  });
}
