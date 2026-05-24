import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";

import { Button } from "../primitives/button";
import { CartProvider, useCart } from "../components/cart-provider";
import { CartDrawer } from "../components/cart-drawer";
import type { ProductCardProduct } from "../components/product-card";

const sampleProduct: ProductCardProduct = {
  id: "oak-dining-chair",
  name: "Oak dining chair",
  category: "Furniture",
  price: 320,
  images: ["https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=600&q=80"],
};

function CartDrawerDemo() {
  const { addItem, setIsOpen } = useCart();

  useEffect(() => {
    addItem(sampleProduct, 1);
    const timer = setTimeout(() => setIsOpen(true), 100);
    return () => clearTimeout(timer);
  }, [addItem, setIsOpen]);

  return (
    <div>
      <Button onClick={() => addItem(sampleProduct, 1)}>Add item to cart</Button>
      <CartDrawer />
    </div>
  );
}

const meta = {
  title: "Components/Cart Drawer",
  component: CartDrawerDemo,
  decorators: [
    (Story) => (
      <CartProvider>
        <Story />
      </CartProvider>
    ),
  ],
} satisfies Meta<typeof CartDrawerDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
