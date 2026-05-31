import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link, useRouterState } from "@tanstack/react-router";
import { Download, Heart, Package, Settings, User } from "lucide-react";
import type { ReactNode } from "react";

const accountLinks = [
  { label: "Profile", to: "/account", icon: User },
  { label: "Orders", to: "/account/orders", icon: Package },
  { label: "Downloads", to: "/account/downloads", icon: Download },
  { label: "Wishlist", to: "/account/wishlist", icon: Heart },
  { label: "Settings", to: "/account/settings", icon: Settings },
] as const;

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <p className="text-sm uppercase tracking-wide text-muted-foreground">Account</p>
        <h1 className="mt-2 text-3xl font-medium lg:text-4xl">My Account</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
        <aside>
          <nav className="grid gap-1">
            {accountLinks.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.to || (item.to !== "/account" && pathname.startsWith(item.to));

              return (
                <Button
                  key={item.to}
                  variant={active ? "secondary" : "ghost"}
                  className="h-10 justify-start gap-3"
                  asChild
                >
                  <Link to={item.to}>
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0">{children}</section>
      </div>
    </main>
  );
}
