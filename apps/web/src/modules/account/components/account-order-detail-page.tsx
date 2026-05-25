import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useOrderQuery } from "../hooks";
import { formatCurrency, formatDate } from "./account-orders-page";

export function AccountOrderDetailPage({ orderId }: { orderId: string }) {
  const orderQuery = useOrderQuery(orderId);

  if (orderQuery.isPending) {
    return <PageLoadingState />;
  }

  if (orderQuery.isError) {
    return (
      <ErrorState
        title="Order unavailable"
        message="We could not load this order right now."
        action={
          <Button variant="outline" asChild>
            <Link to="/account/orders">Back to orders</Link>
          </Button>
        }
      />
    );
  }

  const order = orderQuery.data;

  return (
    <div className="grid gap-6">
      <Button variant="ghost" className="w-fit" asChild>
        <Link to="/account/orders">
          <ArrowLeft className="h-4 w-4" />
          Orders
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Order {order.orderNumber}</CardTitle>
          <CardDescription>
            Placed {formatDate(order.placedAt)} · {order.status} · {order.fulfillmentStatus}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {order.items.map((item) => (
              <div key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <div className="h-20 w-20 shrink-0 overflow-hidden bg-muted">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.productName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.variantTitle} · Qty {item.quantity}
                  </p>
                  <p className="mt-2 text-sm">{formatCurrency(item.lineTotal, item.currency)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm">
            <Row label="Subtotal" value={formatCurrency(order.subtotal, order.currency)} />
            <Row label="Discount" value={formatCurrency(order.discountTotal, order.currency)} />
            <Row label="Shipping" value={formatCurrency(order.shippingTotal, order.currency)} />
            <Row label="Tax" value={formatCurrency(order.taxTotal, order.currency)} />
            <Row label="Total" value={formatCurrency(order.total, order.currency)} strong />
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between border-t border-border pt-3 font-medium" : "flex justify-between"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
