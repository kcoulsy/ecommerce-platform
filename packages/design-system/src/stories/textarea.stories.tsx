import type { Meta, StoryObj } from "@storybook/react-vite";

import { Textarea } from "../primitives/textarea";

const meta = {
  title: "Primitives/Textarea",
  component: Textarea,
  args: {
    placeholder: "Enter description...",
  },
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="grid w-full max-w-xs gap-4">
      <Textarea placeholder="Default textarea" />
      <Textarea placeholder="Disabled textarea" disabled />
      <Textarea placeholder="Invalid textarea" aria-invalid />
    </div>
  ),
};

export const WithValue: Story = {
  render: () => (
    <div className="grid w-full max-w-xs gap-4">
      <Textarea defaultValue="Prefilled content goes here." />
      <Textarea defaultValue="Disabled content." disabled />
    </div>
  ),
};
