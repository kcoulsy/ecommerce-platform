"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, Menu, ShoppingBag, User, X } from "lucide-react";

import { cn } from "../lib/utils";
import { Button } from "../primitives/button";
import { CartDrawer } from "./cart-drawer";
import { useCart } from "./cart-provider";
import { HeaderSearch, type SearchSuggestion } from "./header-search";

export interface HeaderNavigationLink {
  id: string;
  label: string;
  url: string | null;
}

export interface HeaderNavigationGroup {
  id: string;
  title: string;
  links: HeaderNavigationLink[];
}

export interface HeaderNavigationItem {
  id: string;
  label: string;
  url: string | null;
  groups: HeaderNavigationGroup[];
}

export interface HeaderProps {
  brand?: string;
  navigation?: HeaderNavigationItem[];
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  searchSuggestions?: SearchSuggestion[];
  onSearch?: (query: string) => void;
  onSuggestionSelect?: (suggestion: SearchSuggestion) => void;
  searchPlaceholder?: string;
  searchLoading?: boolean;
}

const defaultNavigation: HeaderNavigationItem[] = [
  { id: "shop", label: "Shop", url: "/category/all", groups: [] },
  { id: "furniture", label: "Furniture", url: "/category/furniture", groups: [] },
  { id: "lighting", label: "Lighting", url: "/category/lighting", groups: [] },
  { id: "textiles", label: "Textiles", url: "/category/textiles", groups: [] },
  { id: "decor", label: "Decor", url: "/category/decor", groups: [] },
];

const defaultSuggestions: SearchSuggestion[] = [
  { id: "s1", label: "Linen Sofa", type: "product" },
  { id: "s2", label: "Oak Dining Table", type: "product" },
  { id: "s3", label: "Pendant Lamp", type: "product" },
  { id: "s4", label: "Furniture", type: "category" },
  { id: "s5", label: "Lighting", type: "category" },
  { id: "s6", label: "Minimalist decor", type: "term" },
];

export function Header({
  brand = "MAISON",
  navigation = defaultNavigation,
  searchQuery: controlledQuery,
  onSearchQueryChange,
  searchSuggestions: controlledSuggestions,
  onSearch,
  onSuggestionSelect,
  searchPlaceholder,
  searchLoading,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<string | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { itemCount, setIsOpen } = useCart();

  const [internalQuery, setInternalQuery] = useState("");
  const query = controlledQuery ?? internalQuery;
  const onQueryChange = onSearchQueryChange ?? setInternalQuery;

  const autoSuggestions = useMemo(() => {
    if (controlledSuggestions) return controlledSuggestions;
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return defaultSuggestions.filter((s) => s.label.toLowerCase().includes(q));
  }, [controlledSuggestions, query]);

  const searchProps = {
    query,
    onQueryChange,
    onSearch,
    suggestions: autoSuggestions,
    onSuggestionSelect,
    placeholder: searchPlaceholder,
    loading: searchLoading,
  };

  const activeItemData = navigation.find((item) => item.id === activeItem);

  const scheduleClose = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setActiveItem(null);
    }, 200);
  };

  const cancelClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleItemEnter = (item: HeaderNavigationItem) => {
    cancelClose();
    if (item.groups.length > 0) {
      setActiveItem(item.id);
    } else {
      setActiveItem(null);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        {/* Top row */}
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="flex lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>

            <a href="/" className="flex-shrink-0">
              <span className="text-2xl tracking-tight">{brand}</span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden lg:block w-56">
              <HeaderSearch {...searchProps} />
            </div>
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
        </div>

        {/* Mobile search */}
        <div className="lg:hidden border-t border-border px-4 pb-3 pt-2">
          <HeaderSearch {...searchProps} />
        </div>

        {/* Second row – desktop category navigation with full-width megamenu */}
        <div className="hidden lg:block border-t border-border relative">
          <div className="mx-auto max-w-7xl px-4 lg:px-8 flex items-center justify-center gap-0">
            {navigation.map((item) => {
              const isActive = activeItem === item.id;
              return (
                <a
                  key={item.id}
                  href={item.url ?? "#"}
                  className={cn(
                    "inline-flex h-9 items-center px-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                  onMouseEnter={() => handleItemEnter(item)}
                  onMouseLeave={scheduleClose}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Full-width megamenu panel */}
          {activeItemData && activeItemData.groups.length > 0 && (
            <div
              className="absolute left-0 right-0 top-full z-50 bg-popover border-b shadow-sm"
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
            >
              <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
                <div className="grid grid-cols-4 gap-8">
                  {activeItemData.groups.map((group) => (
                    <div key={group.id}>
                      <h3 className="mb-3 text-sm font-semibold text-foreground">
                        {group.title}
                      </h3>
                      <ul className="space-y-1">
                        {group.links.map((link) => (
                          <li key={link.id}>
                            <a
                              href={link.url ?? "#"}
                              className="block p-0 text-sm text-muted-foreground hover:text-foreground"
                            >
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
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
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="mt-8">
              {navigation.map((item) => (
                <div key={item.id} className="border-b border-border">
                  {item.groups.length > 0 ? (
                    <details className="group">
                      <summary className="flex cursor-pointer items-center justify-between py-3 text-lg font-medium text-muted-foreground transition-colors hover:text-foreground list-none">
                        {item.label}
                        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="pb-4 pl-2 space-y-4">
                        {item.groups.map((group) => (
                          <div key={group.id}>
                            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              {group.title}
                            </h4>
                            <ul className="space-y-1">
                              {group.links.map((link) => (
                                <li key={link.id}>
                                  <a
                                    href={link.url ?? "#"}
                                    className="block py-1 text-sm text-muted-foreground hover:text-foreground"
                                    onClick={() => setMobileMenuOpen(false)}
                                  >
                                    {link.label}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </details>
                  ) : (
                    <a
                      href={item.url ?? "#"}
                      className="block py-3 text-lg font-medium text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.label}
                    </a>
                  )}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}
      <CartDrawer />
    </>
  );
}
