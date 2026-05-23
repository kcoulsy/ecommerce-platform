import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export function useFulfillmentsQuery(orderId?: string) {
  return useQuery({
    queryKey: ["admin", "fulfillments", orderId ?? "all"],
    queryFn: async () => {
      if (orderId) {
        const res = await fetch(`${baseURL}/v1/admin/orders/${orderId}/fulfillments`, { credentials: "include" });
        if (!res.ok) throw new Error(`Failed to fetch fulfillments: ${res.status}`);
        return res.json() as Promise<{ data: any[] }>;
      }
      return { data: [] };
    },
    enabled: true,
  });
}

export function useCreateFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, data }: { orderId: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/orders/${orderId}/fulfillments`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create fulfillment: ${res.status}`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments", variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders", variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useUpdateFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/fulfillments/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update fulfillment: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useCancelFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${baseURL}/v1/admin/fulfillments/${id}/cancel`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to cancel fulfillment: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}
