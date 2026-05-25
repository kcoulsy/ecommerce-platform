import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";

import { Button } from "../primitives/button";
import { CartProvider, useCart } from "../components/cart-provider";
import { CartDrawer } from "../components/cart-drawer";

const sampleCart = {
  id: "cart_story",
  currency: "USD",
  subtotal: 32000,
  discountTotal: 0,
  shippingTotal: 0,
  taxTotal: 0,
  total: 32000,
  items: [
    {
      id: "citem_story",
      variantId: "var_story",
      quantity: 1,
      unitPrice: 32000,
      currency: "USD",
      productName: "Oak dining chair",
      productSlug: "oak-dining-chair",
      variantSku: "CHAIR-OAK",
      variantTitle: "Finish: Oak",
      imageUrl:
        "https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=600&q=80",
      lineTotal: 32000,
    },
  ],
};

function CartDrawerDemo() {
  const { setIsOpen } = useCart();

  useEffect(() => {
    const timer = setTimeout(() => setIsOpen(true), 100);
    return () => clearTimeout(timer);
  }, [setIsOpen]);

  return (
    <div>
      <Button onClick={() => setIsOpen(true)}>Open cart</Button>
      <CartDrawer />
    </div>
  );
}

const meta = {
  title: "Components/Cart Drawer",
  component: CartDrawerDemo,
  decorators: [
    (Story) => (
      <CartProvider cart={sampleCart}>
        <Story />
      </CartProvider>
    ),
  ],
} satisfies Meta<typeof CartDrawerDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
