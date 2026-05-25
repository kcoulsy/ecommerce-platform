import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useCheckoutOrderResult } from "../hooks";
import { formatMoney } from "./money";

export function CheckoutCompletePage({ checkoutSessionId }: { checkoutSessionId: string }) {
  const orderResultQuery = useCheckoutOrderResult(checkoutSessionId);
  const result = orderResultQuery.data;
  const [hasTimedOut, setHasTimedOut] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setHasTimedOut(true), 60_000);

    return () => window.clearTimeout(timeout);
  }, []);

  if (orderResultQuery.isPending || result?.status === "pending") {
    if (hasTimedOut) {
      return (
        <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
          <h1 className="text-2xl font-medium">Still confirming your order</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Payment confirmation is taking longer than expected. Refresh this page in a moment to
            check the latest order status.
          </p>
          <Button className="mt-6" onClick={() => orderResultQuery.refetch()}>
            Check again
          </Button>
        </main>
      );
    }

    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
        <PageLoadingState />
        <h1 className="mt-6 text-2xl font-medium">Confirming your payment</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          This usually only takes a moment. We will show your order details as soon as payment is
          confirmed.
        </p>
      </main>
    );
  }

  if (orderResultQuery.isError || !result || result.status === "failed") {
    return (
      <ErrorState
        title="Payment was not completed"
        message="Your checkout could not be completed. You can return to the store and try again."
        action={<HomeButton />}
      />
    );
  }

  if (result.status === "expired") {
    return (
      <ErrorState
        title="Checkout expired"
        message="Your reserved checkout window has closed. Start a fresh checkout from your cart."
        action={<HomeButton />}
      />
    );
  }

  if (!result.order) {
    return (
      <ErrorState
        title="Order unavailable"
        message="We could not load the order for this checkout."
        action={<HomeButton />}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 lg:px-8">
      <p className="text-sm uppercase tracking-wide text-muted-foreground">Order confirmed</p>
      <h1 className="mt-3 text-3xl font-medium">Thank you for your order</h1>
      <p className="mt-2 text-muted-foreground">
        Order {result.order.orderNumber} has been placed and is ready for fulfilment.
      </p>

      <section className="mt-8 border border-border p-4">
        <h2 className="text-base font-medium">Receipt</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Payment status</dt>
            <dd className="font-medium">{result.order.paymentStatus}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Fulfilment status</dt>
            <dd className="font-medium">{result.order.fulfillmentStatus}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatMoney(result.order.total, result.order.currency)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 border border-border p-4">
        <h2 className="text-base font-medium">Items</h2>
        <ul className="mt-4 space-y-3">
          {result.order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 text-sm">
              <span>
                {item.productName} <span className="text-muted-foreground">x {item.quantity}</span>
              </span>
              <span className="font-medium">{formatMoney(item.lineTotal, item.currency)}</span>
            </li>
          ))}
        </ul>
      </section>

      <Button className="mt-8" asChild>
        <Link to="/category/$slug" params={{ slug: "all" }}>
          Continue shopping
        </Link>
      </Button>
    </main>
  );
}

function HomeButton() {
  return (
    <Button asChild>
      <Link to="/category/$slug" params={{ slug: "all" }}>
        Return to store
      </Link>
    </Button>
  );
}
