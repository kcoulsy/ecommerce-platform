import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from "../primitives/sidebar";
import { Input } from "../primitives/input";

const meta = {
  title: "Primitives/Sidebar",
  component: Sidebar,
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

function SidebarDemo() {
  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-80 w-full">
        <Sidebar>
          <SidebarHeader>
            <span className="px-2 text-sm font-medium">MAISON</span>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Platform</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive>Dashboard</SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>Products</SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>Orders</SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <Input placeholder="Search..." />
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="p-6">
          <h1 className="text-sm font-medium">Main Content</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            The sidebar is collapsible and adapts to mobile.
          </p>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export const Default: Story = {
  render: () => <SidebarDemo />,
};

export const Collapsed: Story = {
  render: () => (
    <SidebarProvider defaultOpen={false}>
      <div className="flex min-h-80 w-full">
        <Sidebar>
          <SidebarHeader>
            <span className="px-2 text-sm font-medium">MAISON</span>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Dashboard" isActive>
                      D
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Products">P</SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Orders">O</SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="p-6">
          <h1 className="text-sm font-medium">Collapsed Sidebar</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            Icons are shown with tooltips when collapsed.
          </p>
        </SidebarInset>
      </div>
    </SidebarProvider>
  ),
};
