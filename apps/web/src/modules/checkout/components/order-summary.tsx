import { Link } from "@tanstack/react-router";

import { formatMoney } from "./money";
import type { CheckoutSession } from "../types";

export function CheckoutOrderSummary({ checkoutSession }: { checkoutSession: CheckoutSession }) {
  return (
    <aside className="border border-border bg-muted/20 p-4 lg:sticky lg:top-28 lg:self-start">
      <h2 className="text-base font-medium">Order summary</h2>
      <ul className="mt-4 space-y-4">
        {checkoutSession.items.map((item) => (
          <li key={item.id} className="flex gap-3">
            <div className="h-16 w-16 shrink-0 overflow-hidden bg-muted">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <Link
                to="/product/$slug"
                params={{ slug: item.productSlug }}
                className="line-clamp-1 text-sm font-medium hover:underline"
              >
                {item.productName}
              </Link>
              <p className="mt-0.5 text-xs text-muted-foreground">{item.variantTitle}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Qty {item.quantity}</p>
            </div>
            <span className="text-sm font-medium">
              {formatMoney(item.lineTotal, item.currency)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatMoney(checkoutSession.subtotal, checkoutSession.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Discount</dt>
          <dd>{formatMoney(-checkoutSession.discountTotal, checkoutSession.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd>{formatMoney(checkoutSession.shippingTotal, checkoutSession.currency)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Tax</dt>
          <dd>{formatMoney(checkoutSession.taxTotal, checkoutSession.currency)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-3 text-base font-medium">
          <dt>Total</dt>
          <dd>{formatMoney(checkoutSession.total, checkoutSession.currency)}</dd>
        </div>
      </dl>
    </aside>
  );
}
