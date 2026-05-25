import type { Meta, StoryObj } from "@storybook/react-vite";

import { ProductCard, type ProductCardProduct } from "../components/product-card";

const baseProduct: ProductCardProduct = {
  id: "oak-dining-chair",
  name: "Oak dining chair",
  category: "Furniture",
  price: 320,
  images: ["https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=600&q=80"],
};

const meta = {
  title: "Components/Product Card",
  component: ProductCard,
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProductCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    product: baseProduct,
  },
};

export const WithSale: Story = {
  args: {
    product: {
      ...baseProduct,
      originalPrice: 420,
    },
  },
};

export const WithHoverImage: Story = {
  args: {
    product: {
      ...baseProduct,
      images: [
        "https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1611464908623-07f19927264d?auto=format&fit=crop&w=600&q=80",
      ],
    },
  },
};

export const NewArrival: Story = {
  args: {
    product: {
      ...baseProduct,
      new: true,
    },
  },
};

export const NoImage: Story = {
  args: {
    product: {
      ...baseProduct,
      images: [],
    },
  },
};

export const Grid: Story = {
  args: {
    product: baseProduct,
  },
  render: () => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <ProductCard
        product={{
          ...baseProduct,
          new: true,
        }}
      />
      <ProductCard
        product={{
          ...baseProduct,
          name: "Linen throw blanket",
          category: "Textiles",
          price: 85,
          originalPrice: 120,
          images: ["https://images.unsplash.com/photo-1580587771525-78b9dba3b91d?auto=format&fit=crop&w=600&q=80"],
        }}
      />
      <ProductCard
        product={{
          ...baseProduct,
          name: "Brass wall sconce",
          category: "Lighting",
          price: 195,
          images: ["https://images.unsplash.com/photo-1513506003013-d5347e0f95d1?auto=format&fit=crop&w=600&q=80"],
        }}
      />
    </div>
  ),
};
