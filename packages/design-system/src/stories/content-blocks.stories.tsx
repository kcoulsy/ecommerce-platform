import type { Meta, StoryObj } from "@storybook/react-vite";
import { ContentBlocksRenderer, type ContentBlock } from "../components/content-blocks-renderer";

const image = {
  id: "media_hero",
  title: "Editorial room",
  alt: "A styled living room",
  files: [
    {
      role: "desktop" as const,
      kind: "image" as const,
      url: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1600&q=80",
      mimeType: "image/jpeg",
    },
    {
      role: "mobile" as const,
      kind: "image" as const,
      url: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=800&q=80",
      mimeType: "image/jpeg",
    },
  ],
};

const dining = {
  id: "media_dining",
  title: "Dining detail",
  alt: "Dining table detail",
  files: [
    {
      role: "desktop" as const,
      kind: "image" as const,
      url: "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80",
      mimeType: "image/jpeg",
    },
  ],
};

const chair = {
  id: "media_chair",
  title: "Oak chair",
  alt: "Oak chair",
  files: [
    {
      role: "desktop" as const,
      kind: "image" as const,
      url: "https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=1200&q=80",
      mimeType: "image/jpeg",
    },
  ],
};

const blocks: ContentBlock[] = [
  {
    id: "block_media",
    type: "media",
    config: {
      mediaAssetId: image.id,
      title: "Spring rooms",
      body: "Layered materials, calm shapes, and pieces designed for daily use.",
      linkLabel: "Shop the edit",
      linkHref: "/collections/spring",
    },
    mediaAssets: [image],
  },
  {
    id: "block_grid",
    type: "media_grid",
    config: {
      title: "Materials in focus",
      mediaAssetIds: [dining.id, chair.id],
    },
    mediaAssets: [dining, chair],
  },
  {
    id: "block_carousel",
    type: "carousel",
    config: {
      slides: [
        { mediaAssetId: image.id, title: "Full width carousel" },
        { mediaAssetId: dining.id, title: "Reusable media" },
      ],
    },
    mediaAssets: [image, dining],
  },
];

function ContentBlocksDemo() {
  return (
    <div className="-m-6 bg-background p-6">
      <ContentBlocksRenderer blocks={blocks} />
    </div>
  );
}

const meta = {
  title: "Components/Content Blocks",
  component: ContentBlocksDemo,
} satisfies Meta<typeof ContentBlocksDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
