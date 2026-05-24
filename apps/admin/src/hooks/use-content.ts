import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";

const baseURL = env.VITE_SERVER_URL;

export type MediaAssetFile = {
  id: string;
  role: "desktop" | "mobile";
  kind: "image" | "video";
  url: string;
  storageKey: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type MediaAsset = {
  id: string;
  title: string;
  alt: string | null;
  status: "active" | "archived";
  files: MediaAssetFile[];
  createdAt: string;
  updatedAt: string;
};

export type ContentBlockType = "carousel" | "media_grid" | "media";

export type ContentBlockConfig = {
  title?: string | null;
  body?: string | null;
  linkLabel?: string | null;
  linkHref?: string | null;
  mediaAssetId?: string | null;
  mediaAssetIds?: string[];
  slides?: Array<{
    mediaAssetId: string;
    title?: string | null;
    body?: string | null;
    linkLabel?: string | null;
    linkHref?: string | null;
  }>;
  video?: {
    autoplay?: boolean;
    controls?: boolean;
    loop?: boolean;
    muted?: boolean;
  };
};

export type ContentBlockInput = {
  type: ContentBlockType;
  sortOrder?: number;
  config: ContentBlockConfig;
};

export type ContentPage = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "archived";
  seoTitle: string | null;
  seoDescription: string | null;
  blocks: Array<ContentBlockInput & { id: string; mediaAssets?: MediaAsset[] }>;
  createdAt: string;
  updatedAt: string;
};

export type ContentPagePayload = {
  title: string;
  slug: string;
  status: ContentPage["status"];
  seoTitle: string | null;
  seoDescription: string | null;
  blocks: ContentBlockInput[];
};

export function useMediaAssetsQuery(query = "") {
  return useQuery({
    queryKey: ["admin", "media-assets", query],
    queryFn: async () => {
      const params = new URLSearchParams({ status: "active" });
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`${baseURL}/v1/admin/media-assets?${params.toString()}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to fetch media assets: ${res.status}`);
      return res.json() as Promise<{ data: MediaAsset[] }>;
    },
  });
}

export function useMediaAssetQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "media-assets", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/media-assets/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch media asset: ${res.status}`);
      return res.json() as Promise<{ data: MediaAsset }>;
    },
    enabled: !!id,
  });
}

export function useUploadMediaAssetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(`${baseURL}/v1/admin/media-assets/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error(`Failed to upload media asset: ${res.status}`);
      return res.json() as Promise<{ data: MediaAsset }>;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "media-assets"] });
    },
  });
}

export function useUpdateMediaAssetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Pick<MediaAsset, "title" | "alt" | "status">> }) => {
      const res = await fetch(`${baseURL}/v1/admin/media-assets/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update media asset: ${res.status}`);
      return res.json() as Promise<{ data: MediaAsset }>;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "media-assets"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "media-assets", variables.id] });
    },
  });
}

export function useDeleteMediaAssetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${baseURL}/v1/admin/media-assets/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to delete media asset: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "media-assets"] });
    },
  });
}

export function useContentPagesQuery() {
  return useQuery({
    queryKey: ["admin", "content-pages"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/content/pages`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch content pages: ${res.status}`);
      return res.json() as Promise<{ data: ContentPage[] }>;
    },
  });
}

export function useContentPageQuery(id: string) {
  return useQuery({
    queryKey: ["admin", "content-pages", id],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/content/pages/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch content page: ${res.status}`);
      return res.json() as Promise<{ data: ContentPage }>;
    },
    enabled: !!id,
  });
}

export function useCreateContentPageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ContentPagePayload) => {
      const res = await fetch(`${baseURL}/v1/admin/content/pages`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to create content page: ${res.status}`);
      return res.json() as Promise<{ data: ContentPage }>;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "content-pages"] });
    },
  });
}

export function useUpdateContentPageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ContentPagePayload }) => {
      const res = await fetch(`${baseURL}/v1/admin/content/pages/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Failed to update content page: ${res.status}`);
      return res.json() as Promise<{ data: ContentPage }>;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "content-pages"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "content-pages", variables.id] });
    },
  });
}

export function useDeleteContentPageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${baseURL}/v1/admin/content/pages/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to delete content page: ${res.status}`);
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "content-pages"] });
    },
  });
}

export function desktopFile(asset: MediaAsset) {
  return asset.files.find((file) => file.role === "desktop") ?? asset.files[0] ?? null;
}
