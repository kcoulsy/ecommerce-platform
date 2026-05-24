import type { Meta, StoryObj } from "@storybook/react-vite";

import { Label } from "../primitives/label";
import { Input } from "../primitives/input";
import { Checkbox } from "../primitives/checkbox";

const meta = {
  title: "Primitives/Label",
  component: Label,
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="grid gap-2">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" placeholder="you@example.com" />
    </div>
  ),
};

export const WithCheckbox: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Checkbox id="terms" />
      <Label htmlFor="terms">I agree to the terms and conditions</Label>
    </div>
  ),
};

export const Required: Story = {
  render: () => (
    <div className="grid gap-2">
      <Label htmlFor="name">
        Product name <span className="text-destructive">*</span>
      </Label>
      <Input id="name" placeholder="Oak dining chair" />
    </div>
  ),
};
