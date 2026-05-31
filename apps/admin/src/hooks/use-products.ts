import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

async function errorMessage(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return body.error?.message ?? fallback;
  } catch {
    return fallback;
  }
}

export function useProductsQuery(filters?: {
  status?: string;
  kind?: string;
  productType?: string;
  stock?: string;
  q?: string;
}) {
  return useInfiniteQuery({
    queryKey: ["admin", "products", filters],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/v1/admin/products", baseURL);
      url.searchParams.set("limit", "24");
      if (pageParam) url.searchParams.set("cursor", pageParam);
      if (filters?.status) url.searchParams.set("status", filters.status);
      if (filters?.kind) url.searchParams.set("kind", filters.kind);
      if (filters?.productType) url.searchParams.set("productType", filters.productType);
      if (filters?.stock) url.searchParams.set("stock", filters.stock);
      if (filters?.q) url.searchParams.set("q", filters.q);
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      return res.json() as Promise<{ data: any[]; pageInfo: { nextCursor: string | null; hasNextPage: boolean } }>;
    },
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}

export function useProductQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "products", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/products/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch product: ${res.status}`);
      return res.json() as Promise<{ data: any }>;
    },
    enabled: !!id,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/products`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to create product: ${res.status}`));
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
      const res = await fetch(`${baseURL}/v1/admin/products/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to update product: ${res.status}`));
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
      const res = await fetch(`${baseURL}/v1/admin/products/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to archive product: ${res.status}`));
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
      const res = await fetch(`${baseURL}/v1/products/${productId}/variants`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch variants: ${res.status}`);
      return res.json() as Promise<{ data: any[] }>;
    },
    enabled: !!productId,
  });
}

export function useCreateVariantMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: unknown) => {
      const res = await fetch(`${baseURL}/v1/admin/products/${productId}/variants`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to create variant: ${res.status}`));
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId, "variants"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
    },
  });
}

export function useUpdateVariantMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await fetch(`${baseURL}/v1/admin/variants/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to update variant: ${res.status}`));
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId, "variants"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory", variables.id] });
    },
  });
}

export function useSuggestSkuMutation() {
  return useMutation({
    mutationFn: async (input: { slug: string; exceptVariantId?: string }) => {
      const url = new URL("/v1/admin/products/suggest-sku", baseURL);
      url.searchParams.set("slug", input.slug);
      if (input.exceptVariantId) {
        url.searchParams.set("exceptVariantId", input.exceptVariantId);
      }
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to suggest SKU: ${res.status}`));
      return res.json() as Promise<{ data: { sku: string } }>;
    },
  });
}

export function useUploadProductMediaMutation() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      const res = await fetch(`${baseURL}/v1/admin/products/media/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to upload image: ${res.status}`));
      return res.json() as Promise<{ data: { url: string; storageKey: string } }>;
    },
  });
}

export function useUploadDigitalAssetMutation() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      const res = await fetch(`${baseURL}/v1/admin/products/digital/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to upload file: ${res.status}`));
      return res.json() as Promise<{ data: { url: string; storageKey: string; fileName: string } }>;
    },
  });
}

export function useDeactivateVariantMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${baseURL}/v1/admin/variants/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await errorMessage(res, `Failed to deactivate variant: ${res.status}`));
      return res.json();
    },
    onSuccess: (_, variantId) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products", productId, "variants"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory", variantId] });
    },
  });
}
