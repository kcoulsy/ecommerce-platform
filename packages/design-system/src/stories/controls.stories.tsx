import type { Meta, StoryObj } from "@storybook/react-vite";

import { Checkbox } from "../primitives/checkbox";
import { Input } from "../primitives/input";
import { Label } from "../primitives/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../primitives/select";
import { Textarea } from "../primitives/textarea";

function ControlsDemo() {
  return (
    <div className="grid max-w-xl gap-5">
      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" placeholder="Oak dining chair" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" placeholder="Add product details" />
      </div>
      <div className="grid gap-2">
        <Label>Category</Label>
        <Select defaultValue="furniture">
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="furniture">Furniture</SelectItem>
            <SelectItem value="lighting">Lighting</SelectItem>
            <SelectItem value="textiles">Textiles</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox defaultChecked />
        Featured product
      </label>
    </div>
  );
}

const meta = {
  title: "Primitives/Controls",
  component: ControlsDemo,
} satisfies Meta<typeof ControlsDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
