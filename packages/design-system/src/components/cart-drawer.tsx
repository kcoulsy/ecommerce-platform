"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";

import { Button } from "../primitives/button";
import { useCart } from "./cart-provider";

const CART_DRAWER_ANIMATION_MS = 200;

export function CartDrawer() {
  const {
    currency,
    isError,
    isLoading,
    isMutating,
    items,
    removeItem,
    subtotal,
    updateQuantity,
    isOpen,
    setIsOpen,
  } = useCart();
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isAnimatingOpen, setIsAnimatingOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      return;
    }

    setIsAnimatingOpen(false);
    const timeout = window.setTimeout(() => setShouldRender(false), CART_DRAWER_ANIMATION_MS);

    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  useEffect(() => {
    if (!shouldRender || !isOpen) return;

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setIsAnimatingOpen(true));
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className={`fixed inset-0 bg-foreground/20 backdrop-blur-sm transition-opacity duration-200 ease-out ${
          isAnimatingOpen ? "opacity-100" : "opacity-0"
        }`}
        aria-label="Close cart"
        onClick={() => setIsOpen(false)}
      />
      <div
        className={`fixed inset-y-0 right-0 flex w-full max-w-md flex-col bg-background shadow-xl transition-transform duration-200 ease-out ${
          isAnimatingOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-medium">Shopping Cart</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} aria-label="Close cart">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center px-6 py-12">
            <p className="text-center text-muted-foreground">Loading cart...</p>
          </div>
        ) : isError ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
            <p className="mb-4 text-center text-muted-foreground">We could not load your cart.</p>
            <Button onClick={() => setIsOpen(false)}>Continue Shopping</Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
            <p className="mb-4 text-center text-muted-foreground">Your cart is empty</p>
            <Button onClick={() => setIsOpen(false)} asChild>
              <a href="/category/all">Continue Shopping</a>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="space-y-6">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-4">
                    <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <a
                        href={`/product/${item.productSlug}`}
                        className="line-clamp-1 font-medium hover:underline"
                        onClick={() => setIsOpen(false)}
                      >
                        {item.productName}
                      </a>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {formatMoney(item.unitPrice, item.currency)}
                      </p>
                      {item.variantTitle ? (
                        <p className="mt-0.5 text-sm text-muted-foreground">{item.variantTitle}</p>
                      ) : null}
                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={isMutating}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={isMutating}
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="ml-auto h-7 w-7"
                          onClick={() => removeItem(item.id)}
                          disabled={isMutating}
                          aria-label="Remove item"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 border-t border-border px-6 py-4">
              <div className="flex items-center justify-between text-lg">
                <span>Subtotal</span>
                <span className="font-medium">{formatMoney(subtotal, currency)}</span>
              </div>
              <p className="text-sm text-muted-foreground">Shipping and taxes calculated at checkout.</p>
              <Button className="w-full" size="lg" asChild>
                <a href="/checkout" onClick={() => setIsOpen(false)}>
                  Checkout
                </a>
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setIsOpen(false)} asChild>
                <a href="/category/all">Continue Shopping</a>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}
