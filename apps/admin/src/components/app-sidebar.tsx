import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboardIcon,
  PackageIcon,
  TagIcon,
  LayersIcon,
  SlidersHorizontalIcon,
  ShoppingCartIcon,
  TruckIcon,
  UsersIcon,
  WarehouseIcon,
  MegaphoneIcon,
  MapIcon,
  SearchIcon,
  FileTextIcon,
  ImageIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navGroups = [
  {
    title: "Overview",
    items: [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon }],
  },
  {
    title: "Catalog",
    items: [
      { to: "/products", label: "Products", icon: PackageIcon },
      { to: "/categories", label: "Categories", icon: TagIcon },
      { to: "/collections", label: "Collections", icon: LayersIcon },
      { to: "/attributes", label: "Attributes", icon: SlidersHorizontalIcon },
    ],
  },
  {
    title: "Orders",
    items: [
      { to: "/orders", label: "Orders", icon: ShoppingCartIcon },
      { to: "/fulfillments", label: "Fulfillments", icon: TruckIcon },
    ],
  },
  {
    title: "People",
    items: [{ to: "/customers", label: "CRM Contacts", icon: UsersIcon }],
  },
  {
    title: "Inventory",
    items: [{ to: "/inventory", label: "Inventory", icon: WarehouseIcon }],
  },
  {
    title: "Marketing",
    items: [
      { to: "/banners", label: "Banners", icon: MegaphoneIcon },
      { to: "/navigation", label: "Navigation", icon: MapIcon },
    ],
  },
  {
    title: "Content",
    items: [
      { to: "/pages", label: "Pages", icon: FileTextIcon },
      { to: "/media", label: "Media", icon: ImageIcon },
    ],
  },
  {
    title: "System",
    items: [{ to: "/search-index-jobs", label: "Search Jobs", icon: SearchIcon }],
  },
];

function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
            <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={
                <Link to="/dashboard">
                  <div className="flex aspect-square size-8 items-center justify-center">
                    <PackageIcon className="size-4" />
                  </div>
                  <span className="font-semibold">Admin</span>
                </Link>
              }
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const isActive = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      render={
                        <Link to={item.to}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      }
                      tooltip={state === "collapsed" ? item.label : undefined}
                      isActive={isActive}
                    />
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter />
      <SidebarRail />
    </Sidebar>
  );
}

export { AppSidebar };
