"use client";

import { useState } from "react";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";

import { Button } from "../primitives/button";
import { CartDrawer } from "./cart-drawer";
import { useCart } from "./cart-provider";

export interface HeaderNavigationItem {
  name: string;
  href: string;
}

export interface HeaderProps {
  brand?: string;
  navigation?: HeaderNavigationItem[];
}

const defaultNavigation = [
  { name: "Shop", href: "/category/all" },
  { name: "Furniture", href: "/category/furniture" },
  { name: "Lighting", href: "/category/lighting" },
  { name: "Textiles", href: "/category/textiles" },
  { name: "Decor", href: "/category/decor" },
];

export function Header({ brand = "MAISON", navigation = defaultNavigation }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { itemCount, setIsOpen } = useCart();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex lg:hidden">
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </div>

          <div className="hidden lg:flex lg:gap-x-8">
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.name}
              </a>
            ))}
          </div>

          <a href="/" className="flex-shrink-0">
            <span className="text-2xl tracking-tight">{brand}</span>
          </a>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" aria-label="Search">
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Account" asChild>
              <a href="/account">
                <User className="h-5 w-5" />
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setIsOpen(true)}
              aria-label="Shopping cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {itemCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  {itemCount}
                </span>
              ) : null}
            </Button>
          </div>
        </nav>

        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="fixed inset-0 bg-foreground/20 backdrop-blur-sm"
              aria-label="Close menu"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-background px-6 py-6 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-2xl tracking-tight">{brand}</span>
                <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="mt-8 flow-root">
                <div className="space-y-1">
                  {navigation.map((item) => (
                    <a
                      key={item.name}
                      href={item.href}
                      className="block py-3 text-lg font-medium text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.name}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </header>
      <CartDrawer />
    </>
  );
}
