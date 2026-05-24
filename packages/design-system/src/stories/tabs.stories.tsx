import type { Meta, StoryObj } from "@storybook/react-vite";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "../primitives/tabs";

const meta = {
  title: "Primitives/Tabs",
  component: Tabs,
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="overview" className="w-96">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="inventory">Inventory</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="mt-4 rounded-lg border p-4">
        Product overview content.
      </TabsContent>
      <TabsContent value="inventory" className="mt-4 rounded-lg border p-4">
        Inventory management content.
      </TabsContent>
      <TabsContent value="settings" className="mt-4 rounded-lg border p-4">
        Product settings content.
      </TabsContent>
    </Tabs>
  ),
};

export const Line: Story = {
  render: () => (
    <Tabs defaultValue="overview" className="w-96">
      <TabsList variant="line">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="inventory">Inventory</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="mt-4">
        Product overview content.
      </TabsContent>
      <TabsContent value="inventory" className="mt-4">
        Inventory management content.
      </TabsContent>
      <TabsContent value="settings" className="mt-4">
        Product settings content.
      </TabsContent>
    </Tabs>
  ),
};

export const Vertical: Story = {
  render: () => (
    <Tabs defaultValue="overview" orientation="vertical" className="flex w-96 gap-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="inventory">Inventory</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="rounded-lg border p-4">
        Product overview content.
      </TabsContent>
      <TabsContent value="inventory" className="rounded-lg border p-4">
        Inventory management content.
      </TabsContent>
      <TabsContent value="settings" className="rounded-lg border p-4">
        Product settings content.
      </TabsContent>
    </Tabs>
  ),
};
