import type { Meta, StoryObj } from "@storybook/react-vite";

import { Banner } from "../primitives/banner";

const meta = {
  title: "Primitives/Banner",
  component: Banner,
} satisfies Meta<typeof Banner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Free Shipping",
    message: "Free shipping on all orders over $50.",
  },
};

export const WithCTA: Story = {
  args: {
    title: "Sale",
    message: "Up to 40% off selected items.",
    ctaLabel: "Shop now",
    ctaHref: "/sale",
  },
};

export const Dismissible: Story = {
  args: {
    message: "This banner can be dismissed.",
    onDismiss: () => {},
  },
};

export const Countdown: Story = {
  args: {
    title: "Flash Sale",
    message: "Ends in {{countdown}} — don't miss out!",
    ctaLabel: "Shop now",
    ctaHref: "/flash-sale",
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 3 + 1000 * 60 * 5 + 1000 * 30).toISOString(),
  },
};

export const Secondary: Story = {
  args: {
    variant: "secondary",
    message: "New collection dropping soon.",
  },
};

export const Muted: Story = {
  args: {
    variant: "muted",
    message: "Maintenance scheduled for tonight.",
  },
};

export const NoTitle: Story = {
  args: {
    message: "Free returns within 30 days.",
  },
};
