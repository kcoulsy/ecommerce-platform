import type { Meta, StoryObj } from "@storybook/react-vite";

import { Footer, type FooterLinkGroup } from "../components/footer";

const meta = {
  title: "Components/Footer",
  component: Footer,
} satisfies Meta<typeof Footer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomBrand: Story = {
  args: {
    brand: "ATELIER",
  },
};

export const CustomLinks: Story = {
  args: {
    brand: "STUDIO",
    description: "Minimalist furniture and home accessories.",
    linkGroups: [
      {
        title: "Shop",
        links: [
          { name: "All", href: "/all" },
          { name: "Seating", href: "/seating" },
          { name: "Tables", href: "/tables" },
        ],
      },
      {
        title: "About",
        links: [
          { name: "Story", href: "/story" },
          { name: "Contact", href: "/contact" },
        ],
      },
    ] as FooterLinkGroup[],
  },
};
