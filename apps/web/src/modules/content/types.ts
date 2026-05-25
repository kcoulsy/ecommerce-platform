export type MediaAsset = {
  id: string;
  title: string;
  alt: string | null;
  files: Array<{
    id: string;
    role: "desktop" | "mobile";
    kind: "image" | "video";
    url: string;
  }>;
};

export type ContentBlock = {
  id: string;
  type: "carousel" | "media_grid" | "media";
  config: {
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
  mediaAssets?: MediaAsset[];
};

export type ContentPage = {
  id: string;
  title: string;
  slug: string;
  seoTitle: string | null;
  seoDescription: string | null;
  blocks: ContentBlock[];
};

export type ContentPagePayload = {
  data: ContentPage;
};
