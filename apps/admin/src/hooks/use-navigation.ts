import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useNavigationMenusQuery() {
  return useQuery({
    queryKey: ["admin", "navigation"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.navigation.$get();
      return res.json();
    },
  });
}

export function useNavigationMenuQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "navigation", id],
    queryFn: async () => {
      const res = await apiClient.v1.admin.navigation[":menuId"].$get({ param: { menuId: id } });
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateNavigationMenuMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.navigation.$post({ json: data as never });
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
      const res = await apiClient.v1.admin.navigation[":menuId"].$patch({ param: { menuId: id }, json: data as never });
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
      const res = await apiClient.v1.admin.navigation[":menuId"].structure.$put({ param: { menuId: id }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "navigation", variables.id] });
    },
  });
}
