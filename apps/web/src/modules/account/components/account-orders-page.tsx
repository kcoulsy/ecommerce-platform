import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock, Package, Truck } from "lucide-react";

import { EmptyState, ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useOrdersQuery } from "../hooks";
import type { OrderSummary } from "../types";

const statusIcons: Record<string, typeof Clock> = {
  pending: Clock,
  paid: CheckCircle2,
  processing: Package,
  fulfilled: Truck,
};

export function AccountOrdersPage() {
  const ordersQuery = useOrdersQuery();

  if (ordersQuery.isPending) {
    return <PageLoadingState />;
  }

  if (ordersQuery.isError) {
    return (
      <ErrorState
        title="Orders unavailable"
        message="We could not load your order history right now."
      />
    );
  }

  const orders = ordersQuery.data ?? [];

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        message="Your order history will appear here after checkout."
        action={
          <Button asChild>
            <Link to="/category/$slug" params={{ slug: "all" }} search={{ q: undefined }}>
              Start Shopping
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </div>
  );
}

function OrderCard({ order }: { order: OrderSummary }) {
  const StatusIcon = statusIcons[order.status] ?? Package;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order {order.orderNumber}</CardTitle>
        <CardDescription>
          Placed {formatDate(order.placedAt)} · {order.itemCount} item
          {order.itemCount === 1 ? "" : "s"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-2 text-sm">
            <div className="flex items-center gap-2">
              <StatusIcon className="h-4 w-4 text-muted-foreground" />
              <span className="capitalize">{order.status}</span>
              <span className="text-muted-foreground">·</span>
              <span className="capitalize text-muted-foreground">
                Payment {order.paymentStatus}
              </span>
            </div>
            <p className="text-lg font-medium">{formatCurrency(order.total, order.currency)}</p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/account/orders/$orderId" params={{ orderId: order.id }}>
              View Details
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value / 100);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
