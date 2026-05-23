import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useCustomersQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "customers"],
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.v1.admin.customers.$get({
        query: { limit: "24", cursor: pageParam },
      });
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useCustomerQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "customers", id],
    queryFn: async () => {
      const res = await apiClient.v1.admin.customers[":customerId"].$get({ param: { customerId: id } });
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateCustomerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.customers.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "customers"] });
    },
  });
}

export function useUpdateCustomerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.customers[":customerId"].$patch({ param: { customerId: id }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "customers"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "customers", variables.id] });
    },
  });
}
