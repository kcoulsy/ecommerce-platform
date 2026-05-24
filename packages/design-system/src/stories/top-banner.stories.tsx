import type { Meta, StoryObj } from "@storybook/react-vite";

import { TopBanner } from "../components/top-banner";

const meta = {
  title: "Components/Top Banner",
  component: TopBanner,
  decorators: [
    (Story) => (
      <div className="-m-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "The TopBanner renders a full-width banner at the top of the page. When `{{countdown}}` is present in the message and `endsAt` is provided, it displays a live countdown.",
      },
    },
  },
} satisfies Meta<typeof TopBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    id: "top-banner-default",
    title: "Free Shipping",
    message: "Free shipping on all orders over $50.",
  },
};

export const WithCTA: Story = {
  args: {
    id: "top-banner-cta",
    title: "Sale",
    message: "Up to 40% off selected items.",
    ctaLabel: "Shop now",
    ctaHref: "/sale",
  },
};

export const WithCountdown: Story = {
  args: {
    id: "top-banner-countdown",
    title: "Flash Sale",
    message: "Ends in {{countdown}} — don't miss out!",
    ctaLabel: "Shop now",
    ctaHref: "/flash-sale",
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 3 + 1000 * 60 * 5 + 1000 * 30).toISOString(),
  },
};

export const ShortCountdown: Story = {
  args: {
    id: "top-banner-short",
    message: "Hurry — only {{countdown}} left!",
    endsAt: new Date(Date.now() + 1000 * 60 * 5 + 1000 * 30).toISOString(),
  },
};

export const LongCountdown: Story = {
  args: {
    id: "top-banner-long",
    message: "Offer ends in {{countdown}}.",
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5 + 1000 * 60 * 60 * 3 + 1000 * 60 * 5 + 1000 * 30).toISOString(),
  },
};
