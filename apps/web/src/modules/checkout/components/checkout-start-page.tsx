import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { useCartQuery } from "@/modules/cart/hooks";
import { EmptyState, ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useCreateCheckoutSession } from "../hooks";

export function CheckoutStartPage() {
  const navigate = useNavigate();
  const cartQuery = useCartQuery();
  const createCheckoutSession = useCreateCheckoutSession();
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);
  const isMounted = useRef(true);
  const isEmptyCart = cartQuery.data ? cartQuery.data.items.length === 0 : false;

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    async function startCheckout() {
      try {
        const payload = await createCheckoutSession.mutateAsync();

        if (!isMounted.current) return;

        await navigate({
          to: "/checkout/$checkoutSessionId",
          params: { checkoutSessionId: payload.data.id },
          replace: true,
        });
      } catch (caught) {
        if (isMounted.current) {
          setError(caught instanceof Error ? caught.message : "Could not start checkout.");
        }
      }
    }

    if (cartQuery.isSuccess && !isEmptyCart && !hasStarted.current) {
      hasStarted.current = true;
      void startCheckout();
    }
  }, [cartQuery.isSuccess, createCheckoutSession, isEmptyCart, navigate]);

  if (cartQuery.isPending) {
    return <PageLoadingState />;
  }

  if (cartQuery.isError) {
    return (
      <ErrorState
        title="Cart unavailable"
        message="We could not load your cart right now."
        action={<ContinueShoppingButton />}
      />
    );
  }

  if (isEmptyCart || error === "Cart must contain at least one item") {
    return (
      <EmptyState
        title="Your cart is empty"
        message="Add something to your cart before starting checkout."
        action={<ContinueShoppingButton />}
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Checkout could not start"
        message={error}
        action={<ContinueShoppingButton />}
      />
    );
  }

  return <PageLoadingState />;
}

function ContinueShoppingButton() {
  return (
    <Button asChild>
      <a href="/category/all">Continue shopping</a>
    </Button>
  );
}
