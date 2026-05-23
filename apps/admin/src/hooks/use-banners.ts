import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useBannersQuery() {
  return useQuery({
    queryKey: ["admin", "banners"],
    queryFn: async () => {
      const res = await apiClient.v1.admin.banners.$get();
      return res.json();
    },
  });
}

export function useBannerQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "banners", id],
    queryFn: async () => {
      const res = await apiClient.v1.admin.banners[":bannerId"].$get({ param: { bannerId: id } });
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin.banners.$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
    },
  });
}

export function useUpdateBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.banners[":bannerId"].$patch({ param: { bannerId: id }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "banners", variables.id] });
    },
  });
}

export function useDeleteBannerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.v1.admin.banners[":bannerId"].$delete({ param: { bannerId: id } });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "banners"] });
    },
  });
}
