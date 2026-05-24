import type { Meta, StoryObj } from "@storybook/react-vite";

import { Header } from "../components/header";
import { CartProvider } from "../components/cart-provider";

const meta = {
  title: "Components/Header",
  component: Header,
  decorators: [
    (Story) => (
      <CartProvider>
        <Story />
      </CartProvider>
    ),
  ],
} satisfies Meta<typeof Header>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomBrand: Story = {
  args: {
    brand: "ATELIER",
  },
};

export const CustomNavigation: Story = {
  args: {
    navigation: [
      { name: "Collections", href: "/collections" },
      { name: "New Arrivals", href: "/new" },
      { name: "Sale", href: "/sale" },
    ],
  },
};
