import { CartProvider } from "@ecommerce-platform/design-system/components/cart-provider";
import type { ReactNode } from "react";

import { useAddCartItem, useCartQuery, useRemoveCartItem, useUpdateCartItem } from "../hooks";

export function StorefrontCartProvider({ children }: { children: ReactNode }) {
  const cartQuery = useCartQuery();
  const addCartItem = useAddCartItem();
  const updateCartItem = useUpdateCartItem();
  const removeCartItem = useRemoveCartItem();

  return (
    <CartProvider
      cart={cartQuery.data ?? null}
      isLoading={cartQuery.isPending}
      isError={cartQuery.isError}
      isMutating={addCartItem.isPending || updateCartItem.isPending || removeCartItem.isPending}
      addItem={(input) => addCartItem.mutateAsync(input).then(() => undefined)}
      updateQuantity={(itemId, quantity) =>
        updateCartItem.mutateAsync({ itemId, quantity }).then(() => undefined)
      }
      removeItem={(itemId) => removeCartItem.mutateAsync(itemId).then(() => undefined)}
    >
      {children}
    </CartProvider>
  );
}
