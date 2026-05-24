import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectSeparator,
} from "../primitives/select";

const meta = {
  title: "Primitives/Select",
  component: Select,
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Select defaultValue="furniture">
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Select category" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="furniture">Furniture</SelectItem>
        <SelectItem value="lighting">Lighting</SelectItem>
        <SelectItem value="textiles">Textiles</SelectItem>
        <SelectItem value="decor">Decor</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Select defaultValue="sm">
        <SelectTrigger size="sm" className="w-56">
          <SelectValue placeholder="Small select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="sm">Small option</SelectItem>
        </SelectContent>
      </Select>
      <Select defaultValue="default">
        <SelectTrigger size="default" className="w-56">
          <SelectValue placeholder="Default select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">Default option</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};

export const WithGroups: Story = {
  render: () => (
    <Select defaultValue="sofas">
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Select product" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Furniture</SelectLabel>
          <SelectItem value="sofas">Sofas</SelectItem>
          <SelectItem value="chairs">Chairs</SelectItem>
          <SelectItem value="tables">Tables</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Lighting</SelectLabel>
          <SelectItem value="lamps">Lamps</SelectItem>
          <SelectItem value="sconces">Sconces</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Select disabled defaultValue="furniture">
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Select category" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="furniture">Furniture</SelectItem>
      </SelectContent>
    </Select>
  ),
};
