import type { Meta, StoryObj } from "@storybook/react-vite";

import { Recommendations } from "../components/recommendations";
import type { ProductCardProduct } from "../components/product-card";

const sampleProducts: ProductCardProduct[] = [
  {
    id: "oak-dining-chair",
    name: "Oak dining chair",
    category: "Furniture",
    price: 320,
    new: true,
    images: ["https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=600&q=80"],
  },
  {
    id: "linen-throw-blanket",
    name: "Linen throw blanket",
    category: "Textiles",
    price: 85,
    originalPrice: 120,
    images: ["https://images.unsplash.com/photo-1580587771525-78b9dba3b91d?auto=format&fit=crop&w=600&q=80"],
  },
  {
    id: "brass-wall-sconce",
    name: "Brass wall sconce",
    category: "Lighting",
    price: 195,
    images: ["https://images.unsplash.com/photo-1513506003013-d5347e0f95d1?auto=format&fit=crop&w=600&q=80"],
  },
  {
    id: "ceramic-vase-set",
    name: "Ceramic vase set",
    category: "Decor",
    price: 145,
    images: ["https://images.unsplash.com/photo-1581783342308-f792ca438919?auto=format&fit=crop&w=600&q=80"],
  },
];

const meta = {
  title: "Components/Recommendations",
  component: Recommendations,
} satisfies Meta<typeof Recommendations>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    products: sampleProducts,
  },
};

export const CustomTitle: Story = {
  args: {
    title: "Complete the look",
    products: sampleProducts,
  },
};

export const ScrollLayout: Story = {
  args: {
    title: "Recently viewed",
    products: sampleProducts,
    layout: "scroll",
  },
};

export const FewItems: Story = {
  args: {
    products: sampleProducts.slice(0, 2),
  },
};
