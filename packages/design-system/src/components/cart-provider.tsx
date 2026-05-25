"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartLineItem {
  id: string;
  variantId: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  productName: string;
  productSlug: string;
  variantSku: string;
  variantTitle: string;
  imageUrl: string | null;
  lineTotal: number;
}

export interface CartSnapshot {
  id: string;
  currency: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  total: number;
  items: CartLineItem[];
}

export interface AddCartItemInput {
  variantId: string;
  quantity: number;
}

interface CartContextType {
  cart: CartSnapshot | null;
  items: CartLineItem[];
  addItem: (input: AddCartItemInput) => Promise<void> | void;
  removeItem: (itemId: string) => Promise<void> | void;
  updateQuantity: (itemId: string, quantity: number) => Promise<void> | void;
  itemCount: number;
  subtotal: number;
  total: number;
  currency: string;
  isLoading: boolean;
  isError: boolean;
  isMutating: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export interface CartProviderProps {
  children: ReactNode;
  cart?: CartSnapshot | null;
  isLoading?: boolean;
  isError?: boolean;
  isMutating?: boolean;
  addItem?: (input: AddCartItemInput) => Promise<void> | void;
  removeItem?: (itemId: string) => Promise<void> | void;
  updateQuantity?: (itemId: string, quantity: number) => Promise<void> | void;
}

export function CartProvider({
  children,
  cart = null,
  isLoading = false,
  isError = false,
  isMutating = false,
  addItem = noop,
  removeItem = noop,
  updateQuantity = noop,
}: CartProviderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo<CartContextType>(() => {
    const items = cart?.items ?? [];
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
      cart,
      items,
      addItem,
      removeItem,
      updateQuantity,
      itemCount,
      subtotal: cart?.subtotal ?? 0,
      total: cart?.total ?? 0,
      currency: cart?.currency ?? "USD",
      isLoading,
      isError,
      isMutating,
      isOpen,
      setIsOpen,
    };
  }, [addItem, cart, isError, isLoading, isMutating, isOpen, removeItem, updateQuantity]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

function noop() {}
