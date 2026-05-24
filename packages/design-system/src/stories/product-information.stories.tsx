import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { ProductInformation, type ProductInformationProps } from "../components/product-information";

const baseProduct: ProductInformationProps["product"] = {
  id: "oak-dining-chair",
  name: "Oak dining chair",
  category: "Furniture",
  price: 320,
  originalPrice: 420,
  new: true,
  images: [
    "https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=80",
    "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80",
  ],
  description:
    "Handcrafted from solid white oak, this dining chair features a sculpted seat and tapered legs for a timeless silhouette. The natural finish highlights the wood grain, making each piece unique. Designed for comfort and durability, it pairs effortlessly with both modern and traditional dining tables.",
  specs: [
    { label: "Material", value: "Solid white oak" },
    { label: "Dimensions", value: "45 × 52 × 82 cm" },
    { label: "Weight", value: "6.5 kg" },
    { label: "Seat height", value: "45 cm" },
    { label: "Assembly", value: "Minimal" },
  ],
  colors: ["Natural", "Walnut", "Black"],
  sizes: ["Standard"],
  stock: 12,
  shipping: "Free shipping on orders over $300",
};

function ProductInformationDemo(
  args: Omit<ProductInformationProps, "onAddToCart">
) {
  const [lastAction, setLastAction] = useState<string>("");

  return (
    <div>
      <ProductInformation
        {...args}
        onAddToCart={(product, quantity, color, size) => {
          setLastAction(
            `Added ${quantity} × ${product.name}${color ? ` (${color})` : ""}${size ? ` [${size}]` : ""} to cart`
          );
        }}
      />
      {lastAction ? (
        <div className="mx-auto max-w-7xl px-4 pb-8 text-sm text-muted-foreground">
          {lastAction}
        </div>
      ) : null}
    </div>
  );
}

const meta = {
  title: "Components/Product Information",
  component: ProductInformationDemo,
} satisfies Meta<typeof ProductInformationDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    product: baseProduct,
  },
};

export const WithoutSale: Story = {
  args: {
    product: {
      ...baseProduct,
      originalPrice: undefined,
    },
  },
};

export const WithOptions: Story = {
  args: {
    product: {
      ...baseProduct,
      sizes: ["Small", "Medium", "Large"],
      colors: ["Natural", "Walnut", "Black", "Ash"],
    },
  },
};

export const LowStock: Story = {
  args: {
    product: {
      ...baseProduct,
      stock: 2,
    },
  },
};

export const SingleImage: Story = {
  args: {
    product: {
      ...baseProduct,
      images: [baseProduct.images[0]!],
    },
  },
};
