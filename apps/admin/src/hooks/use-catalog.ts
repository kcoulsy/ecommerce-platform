import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/categories`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch categories: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/categories`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create category: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/categories/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update category: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/collections`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch collections: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useCreateCollectionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/collections`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create collection: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/collections/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update collection: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/attributes`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch attributes: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useProductTypesQuery() {
  return useQuery({
    queryKey: ["admin", "product-types"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/product-types`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch product types: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
  });
}

export function useCreateAttributeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/attributes`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create attribute: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/attributes/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update attribute: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/attributes/${attributeId}/options`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch options: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
    enabled: !!attributeId,
  });
}
