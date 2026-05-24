import type { Meta, StoryObj } from "@storybook/react-vite";

import { ProductGrid } from "../components/product-grid";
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
    new: true,
    images: ["https://images.unsplash.com/photo-1581783342308-f792ca438919?auto=format&fit=crop&w=600&q=80"],
  },
  {
    id: "walnut-coffee-table",
    name: "Walnut coffee table",
    category: "Furniture",
    price: 890,
    images: ["https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=600&q=80"],
  },
  {
    id: "wool-area-rug",
    name: "Wool area rug",
    category: "Textiles",
    price: 450,
    originalPrice: 600,
    images: ["https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=600&q=80"],
  },
];

const meta = {
  title: "Components/Product Grid",
  component: ProductGrid,
} satisfies Meta<typeof ProductGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    products: sampleProducts,
  },
};

export const Empty: Story = {
  args: {
    products: [],
    emptyMessage: "No products match your filters.",
  },
};

export const TwoColumns: Story = {
  args: {
    products: sampleProducts.slice(0, 4),
    columns: { default: 1, sm: 2 },
  },
};

export const FiveColumns: Story = {
  args: {
    products: sampleProducts,
    columns: { default: 2, sm: 3, md: 4, lg: 5 },
  },
};
