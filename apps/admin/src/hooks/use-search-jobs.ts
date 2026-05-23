import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export function useSearchJobsQuery() {
  return useInfiniteQuery({
    queryKey: ["admin", "search-index-jobs"],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/v1/admin/search-index-jobs", baseURL);
      url.searchParams.set("limit", "24");
      if (pageParam) url.searchParams.set("cursor", pageParam);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch search jobs: ${res.status}`);
      return res.json() as Promise<{ data: any[]; pageInfo: { nextCursor: string | null; hasNextPage: boolean } }>;
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useCreateSearchJobMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/search-index-jobs`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create search job: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/search-index-jobs/full-reindex`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to trigger reindex: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "search-index-jobs"] });
    },
  });
}
