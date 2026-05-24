import type { Meta, StoryObj } from "@storybook/react-vite";

import { ProductGallery } from "../components/product-gallery";

const sampleImages = [
  "https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80",
];

const manyImages = [
  ...sampleImages,
  "https://images.unsplash.com/photo-1519947486511-46149fa0a254?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1493663284041-a2d00cc366e3?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=900&q=80",
];

const meta = {
  title: "Components/Product Gallery",
  component: ProductGallery,
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProductGallery>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    images: sampleImages,
    name: "Oak dining chair",
    isNew: true,
    isOnSale: true,
  },
};

export const WithoutBadges: Story = {
  args: {
    images: sampleImages,
    name: "Oak dining chair",
    isNew: false,
    isOnSale: false,
  },
};

export const SingleImage: Story = {
  args: {
    images: [sampleImages[0]!],
    name: "Oak dining chair",
    isNew: true,
    isOnSale: false,
  },
};

export const ManyImages: Story = {
  args: {
    images: manyImages,
    name: "Oak dining chair",
    isNew: false,
    isOnSale: true,
  },
};
