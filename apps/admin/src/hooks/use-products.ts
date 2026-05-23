import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useProductsQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "products"],
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.v1.admin.products.$get({
        query: { limit: "24", cursor: pageParam },
      });
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useProductQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "products", id],
    queryFn: async () => {
      const res = await apiClient.v1.admin.products[":id"].$get({ param: { id } });
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.products.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.products[":id"].$patch({ param: { id }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", variables.id] });
    },
  });
}

export function useArchiveProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.v1.admin.products[":id"].$delete({ param: { id } });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useProductVariantsQuery(productId: string) {
  return useQuery({
    queryKey: ["admin", "products", productId, "variants"],
    queryFn: async () => {
      const res = await apiClient.v1.products[":productId"].variants.$get({ param: { productId } });
      return res.json();
    },
    enabled: !!productId,
  });
}
