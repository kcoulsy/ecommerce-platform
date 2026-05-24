import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "../primitives/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../primitives/dialog";

const meta = {
  title: "Primitives/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archive Product</DialogTitle>
          <DialogDescription>
            This action can be reviewed before saving. Are you sure you want to proceed?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter showCloseButton>
          <Button variant="destructive">Archive</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const WithoutCloseButton: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open Dialog</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>No Close Button</DialogTitle>
          <DialogDescription>
            This dialog does not show the default close button in the corner.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogTrigger render={<Button variant="outline" />}>Close</DialogTrigger>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const FormLike: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button />}>Edit Product</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>Make changes to your product here.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-1">
            <label className="text-xs font-medium">Name</label>
            <input
              className="h-8 rounded-none border border-input bg-transparent px-2.5 text-xs outline-none"
              defaultValue="Oak dining chair"
            />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-medium">Price</label>
            <input
              className="h-8 rounded-none border border-input bg-transparent px-2.5 text-xs outline-none"
              defaultValue="320"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};
