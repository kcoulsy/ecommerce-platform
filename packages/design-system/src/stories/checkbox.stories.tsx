import type { Meta, StoryObj } from "@storybook/react-vite";

import { Checkbox } from "../primitives/checkbox";

const meta = {
  title: "Primitives/Checkbox",
  component: Checkbox,
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: {
    defaultChecked: false,
  },
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2 text-sm">
        <Checkbox defaultChecked />
        Checked
      </label>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox />
        Unchecked
      </label>
      <label className="flex items-center gap-2 text-sm opacity-50">
        <Checkbox disabled />
        Disabled
      </label>
      <label className="flex items-center gap-2 text-sm opacity-50">
        <Checkbox disabled defaultChecked />
        Disabled Checked
      </label>
    </div>
  ),
};
