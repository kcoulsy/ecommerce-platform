import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAction,
} from "../primitives/card";
import { Button } from "../primitives/button";
import { Badge } from "../primitives/badge";

const meta = {
  title: "Primitives/Card",
  component: Card,
  args: {
    size: "default",
  },
  argTypes: {
    size: {
      control: "select",
      options: ["default", "sm"],
    },
  },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card description goes here.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Main card content area.</p>
      </CardContent>
      <CardFooter>
        <Button size="sm">Action</Button>
      </CardFooter>
    </Card>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <Card size="sm" className="w-72">
        <CardHeader>
          <CardTitle>Small Card</CardTitle>
          <CardDescription>Compact size for dense UIs.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Content</p>
        </CardContent>
      </Card>
      <Card size="default" className="w-72">
        <CardHeader>
          <CardTitle>Default Card</CardTitle>
          <CardDescription>Standard card size.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Content</p>
        </CardContent>
      </Card>
    </div>
  ),
};

export const WithAction: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <div>
          <CardTitle>Product Status</CardTitle>
          <CardDescription>Inventory and publication state.</CardDescription>
        </div>
        <CardAction>
          <Badge>Active</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p>This product is visible to customers.</p>
      </CardContent>
    </Card>
  ),
};

export const FooterOnly: Story = {
  render: () => (
    <Card className="w-80">
      <CardContent>
        <p>Card with content but no header.</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm">
          Cancel
        </Button>
        <Button size="sm">Save</Button>
      </CardFooter>
    </Card>
  ),
};
