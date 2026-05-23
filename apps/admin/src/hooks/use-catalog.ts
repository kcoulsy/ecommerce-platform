import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.categories.$get();
      return res.json();
    },
  });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.categories.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.categories[":categoryId"].$patch({ param: { categoryId: id }, json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useCollectionsQuery() {
  return useQuery({
    queryKey: ["admin", "collections"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.collections.$get();
      return res.json();
    },
  });
}

export function useCreateCollectionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.collections.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "collections"] });
    },
  });
}

export function useUpdateCollectionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.collections[":collectionId"].$patch({ param: { collectionId: id }, json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "collections"] });
    },
  });
}

export function useAttributesQuery() {
  return useQuery({
    queryKey: ["admin", "attributes"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.attributes.$get();
      return res.json();
    },
  });
}

export function useCreateAttributeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.attributes.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "attributes"] });
    },
  });
}

export function useUpdateAttributeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.attributes[":attributeId"].$patch({ param: { attributeId: id }, json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "attributes"] });
    },
  });
}

export function useAttributeOptionsQuery(attributeId: string) {
  return useQuery({
    queryKey: ["admin", "attributes", attributeId, "options"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.attributes[":attributeId"].options.$get({ param: { attributeId } });
      return res.json();
    },
    enabled: !!attributeId,
  });
}
