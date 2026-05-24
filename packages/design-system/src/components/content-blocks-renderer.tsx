import { ContentCarousel } from "./content-carousel";
import { ContentMedia, type ContentMediaAsset } from "./content-media";
import { ContentMediaGrid } from "./content-media-grid";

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
  mediaAssets?: ContentMediaAsset[];
};

export type ContentBlocksRendererProps = {
  blocks: ContentBlock[];
  className?: string;
};

export function ContentBlocksRenderer({ blocks, className }: ContentBlocksRendererProps) {
  return (
    <div className={["space-y-8", className].filter(Boolean).join(" ")}>
      {blocks.map((block) => (
        <ContentBlockRenderer key={block.id} block={block} />
      ))}
    </div>
  );
}

function ContentBlockRenderer({ block }: { block: ContentBlock }) {
  const link = { label: block.config.linkLabel, href: block.config.linkHref };

  if (block.type === "media") {
    const asset = block.mediaAssets?.find((item) => item.id === block.config.mediaAssetId) ?? block.mediaAssets?.[0];
    if (!asset) return null;
    return (
      <ContentMedia
        asset={asset}
        title={block.config.title}
        body={block.config.body}
        link={link}
        video={block.config.video}
      />
    );
  }

  if (block.type === "media_grid") {
    const orderedAssets = orderAssets(block.mediaAssets ?? [], block.config.mediaAssetIds ?? []);
    return (
      <ContentMediaGrid
        assets={orderedAssets}
        title={block.config.title}
        body={block.config.body}
        link={link}
      />
    );
  }

  const assetsById = new Map((block.mediaAssets ?? []).map((asset) => [asset.id, asset]));
  return (
    <ContentCarousel
      slides={(block.config.slides ?? [])
        .map((slide) => buildCarouselSlide(slide, assetsById))
        .filter(isCarouselSlide)}
    />
  );
}

function orderAssets(assets: ContentMediaAsset[], ids: string[]) {
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const ordered = ids
    .map((id) => assetsById.get(id))
    .filter((asset): asset is ContentMediaAsset => Boolean(asset));
  return ordered.length > 0 ? ordered : assets;
}

function isCarouselSlide(
  slide: ReturnType<typeof buildCarouselSlide>,
): slide is NonNullable<ReturnType<typeof buildCarouselSlide>> {
  return Boolean(slide);
}

function buildCarouselSlide(
  slide: NonNullable<ContentBlock["config"]["slides"]>[number],
  assetsById: Map<string, ContentMediaAsset>,
) {
  const asset = assetsById.get(slide.mediaAssetId);
  if (!asset) return null;
  return {
    asset,
    title: slide.title,
    body: slide.body,
    link: {
      label: slide.linkLabel,
      href: slide.linkHref,
    },
  };
}
