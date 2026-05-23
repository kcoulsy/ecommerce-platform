import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useSearchJobsQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "search-index-jobs"],
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.v1.admin["search-index-jobs"].$get({
        query: { limit: "24", cursor: pageParam },
      });
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useCreateSearchJobMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await apiClient.v1.admin["search-index-jobs"].$post({ json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "search-index-jobs"] });
    },
  });
}

export function useFullReindexMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.v1.admin["search-index-jobs"]["full-reindex"].$post();
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "search-index-jobs"] });
    },
  });
}
