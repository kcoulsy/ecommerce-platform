import type { Meta, StoryObj } from "@storybook/react-vite";

import { Input } from "../primitives/input";

const meta = {
  title: "Primitives/Input",
  component: Input,
  args: {
    placeholder: "Enter text...",
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <div className="grid w-full max-w-xs gap-4">
      <Input placeholder="Default input" />
      <Input placeholder="Disabled input" disabled />
      <Input placeholder="Invalid input" aria-invalid />
      <Input type="email" placeholder="Email input" />
      <Input type="password" placeholder="Password input" />
      <Input type="number" placeholder="Number input" />
    </div>
  ),
};

export const WithValue: Story = {
  render: () => (
    <div className="grid w-full max-w-xs gap-4">
      <Input defaultValue="Prefilled value" />
      <Input defaultValue="Disabled value" disabled />
    </div>
  ),
};
