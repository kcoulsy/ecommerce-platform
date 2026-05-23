import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export function useCustomersQuery(filters?: { status?: string; search?: string }) {
  return useInfiniteQuery({
    queryKey: ["admin", "customers", filters],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/v1/admin/customers", baseURL);
      url.searchParams.set("limit", "24");
      if (pageParam) url.searchParams.set("cursor", pageParam);
      if (filters?.status) url.searchParams.set("status", filters.status);
      if (filters?.search) url.searchParams.set("search", filters.search);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch customers: ${res.status}`);
      return res.json() as Promise<{ data: any[]; pageInfo: { nextCursor: string | null; hasNextPage: boolean } }>;
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useCustomerQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "customers", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/customers/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch customer: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!id,
  });
}

export function useCreateCustomerMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/customers`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create customer: ${res.status}`);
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
      const res = await fetch(`${baseURL}/v1/admin/customers/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update customer: ${res.status}`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "customers"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "customers", variables.id] });
    },
  });
}
