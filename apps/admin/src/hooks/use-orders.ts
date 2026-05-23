import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useOrdersQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "orders"],
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.v1.admin.orders.$get({
        query: { limit: "24", cursor: pageParam },
      });
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useOrderQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "orders", id],
    queryFn: async () => {
      const res = await apiClient.v1.admin.orders[":orderId"].$get({ param: { orderId: id } });
      return res.json();
    },
    enabled: !!id,
  });
}

export function useUpdateOrderStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiClient.v1.admin.orders[":orderId"].status.$patch({
        param: { orderId: id },
        json: { status },
      });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders", variables.id] });
    },
  });
}
