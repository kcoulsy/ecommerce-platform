import { CartProvider } from "@ecommerce-platform/design-system/components/cart-provider";
import { Toaster } from "@ecommerce-platform/ui/components/sonner";
import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import { ThemeProvider } from "@/components/theme-provider";
import { StorefrontFooter } from "@/modules/navigation/components/storefront-footer";
import { StorefrontHeader } from "@/modules/navigation/components/storefront-header";
import { footerNavigationQueryOptions, headerNavigationQueryOptions } from "@/modules/navigation/queries";

import "../index.css";

export type RouterAppContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterAppContext>()({
  beforeLoad: async ({ context }) => {
    await Promise.allSettled([
      context.queryClient.ensureQueryData(headerNavigationQueryOptions),
      context.queryClient.ensureQueryData(footerNavigationQueryOptions),
    ]);
  },
  component: RootComponent,
  head: () => ({
    meta: [
      {
        title: "ecommerce-platform",
      },
      {
        name: "description",
        content: "ecommerce-platform is a web application",
      },
    ],
    links: [
      {
        rel: "icon",
        href: "/favicon.ico",
      },
    ],
  }),
});

function RootComponent() {
  return (
    <>
      <HeadContent />
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        disableTransitionOnChange
        storageKey="storefront-theme"
      >
        <CartProvider>
          <div className="grid min-h-svh grid-rows-[auto_1fr_auto]">
            <StorefrontHeader />
            <Outlet />
            <StorefrontFooter />
          </div>
        </CartProvider>
        <Toaster richColors />
      </ThemeProvider>
      <TanStackRouterDevtools position="bottom-left" />
    </>
  );
}
