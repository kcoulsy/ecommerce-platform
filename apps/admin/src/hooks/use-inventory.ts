import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useInventoryQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "inventory"],
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.v1.admin.inventory.$get({
        query: { limit: "24", cursor: pageParam },
      });
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useInventoryItemQuery(variantId: string) {
  return useQuery({
    queryKey: ["admin", "inventory", variantId],
    queryFn: async () => {
      const res = await apiClient.v1.admin.inventory[":variantId"].$get({ param: { variantId } });
      return res.json();
    },
    enabled: !!variantId,
  });
}

export function useAdjustInventoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ variantId, data }: { variantId: string; data: unknown }) => {
      const res = await apiClient.v1.admin.inventory[":variantId"].adjustments.$post({ param: { variantId }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory", variables.variantId] });
    },
  });
}
