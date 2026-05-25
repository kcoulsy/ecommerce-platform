import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOrderQuery, useUpdateOrderStatusMutation } from "@/hooks/use-orders";
import { useFulfillmentsQuery } from "@/hooks/use-fulfillments";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { orderId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useOrderQuery(orderId);
  const order = data?.data;
  const { data: fulfillmentsData } = useFulfillmentsQuery(orderId);
  const fulfillments = (fulfillmentsData?.data ?? []) as any[];

  const [selectedStatus, setSelectedStatus] = useState(order?.status ?? "");
  const updateStatusMutation = useUpdateOrderStatusMutation();

  const handleUpdateStatus = async () => {
    if (!selectedStatus) return;
    await updateStatusMutation.mutateAsync(
      { id: orderId, status: selectedStatus },
      {
        onSuccess: () => {
          toast.success("Order status updated");
        },
        onError: (error) => {
          toast.error(error.message || "Failed to update status");
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Order Details" description="View and manage order" />
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><Skeleton className="h-5 w-28" /></CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><Skeleton className="h-5 w-28" /></CardHeader>
          <CardContent className="flex items-center gap-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-9 w-24" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-16" /></CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-20" /></CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <p className="text-xs text-destructive">Failed to load order.</p>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          Order not found.
        </CardContent>
      </Card>
    );
  }

  const items = (order.items ?? []) as any[];
  const events = (order.events ?? []) as any[];
  const shippingAddress = order.shippingAddress as Record<string, string> | null;
  const billingAddress = order.billingAddress as Record<string, string> | null;

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Order Details" description="View and manage order" />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Order {order.orderNumber}</CardTitle>
                <CardDescription>
                  <Badge variant="outline">{order.status}</Badge>{" "}
                  <Badge variant="secondary">{order.paymentStatus}</Badge>{" "}
                  <Badge variant="ghost">{order.fulfillmentStatus}</Badge>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Currency</span>
              <span>{order.currency}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Placed At</span>
              <span>{order.placedAt ? new Date(order.placedAt).toLocaleString() : "—"}</span>
            </div>
            {order.couponCode && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Coupon</span>
                <span>{order.couponCode}</span>
              </div>
            )}
            {order.paymentProvider && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment Provider</span>
                <span>{order.paymentProvider}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{order.currency} {order.subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>{order.currency} {order.discountTotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{order.currency} {order.shippingTotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>{order.currency} {order.taxTotal}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{order.currency} {order.total}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shipping Address</CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            {shippingAddress ? (
              <div className="space-y-1">
                <p className="font-medium">{shippingAddress.fullName}</p>
                {shippingAddress.company && <p>{shippingAddress.company}</p>}
                <p>{shippingAddress.line1}</p>
                {shippingAddress.line2 && <p>{shippingAddress.line2}</p>}
                <p>
                  {shippingAddress.city}
                  {shippingAddress.region && `, ${shippingAddress.region}`}
                  {shippingAddress.postalCode && ` ${shippingAddress.postalCode}`}
                </p>
                <p>{shippingAddress.countryCode}</p>
                {shippingAddress.phone && <p className="text-muted-foreground">{shippingAddress.phone}</p>}
              </div>
            ) : (
              <p className="text-muted-foreground">No shipping address.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Billing Address</CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            {billingAddress ? (
              <div className="space-y-1">
                <p className="font-medium">{billingAddress.fullName}</p>
                {billingAddress.company && <p>{billingAddress.company}</p>}
                <p>{billingAddress.line1}</p>
                {billingAddress.line2 && <p>{billingAddress.line2}</p>}
                <p>
                  {billingAddress.city}
                  {billingAddress.region && `, ${billingAddress.region}`}
                  {billingAddress.postalCode && ` ${billingAddress.postalCode}`}
                </p>
                <p>{billingAddress.countryCode}</p>
                {billingAddress.phone && <p className="text-muted-foreground">{billingAddress.phone}</p>}
              </div>
            ) : (
              <p className="text-muted-foreground">No billing address.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Update Status</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-2">
          <Select
            value={selectedStatus || order.status}
            onValueChange={(value) => setSelectedStatus(value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="fulfilled">Fulfilled</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size="sm"
            onClick={handleUpdateStatus}
            disabled={updateStatusMutation.isPending}
          >
            {updateStatusMutation.isPending ? "Updating..." : "Update Status"}
          </Button>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Items ({items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-none border ring-1 ring-foreground/10">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Variant</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Line Total</TableHead>
                    <TableHead>Fulfilled</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.productName || item.name || "—"}
                      </TableCell>
                      <TableCell>{item.variantSku || item.variantTitle || "—"}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>
                        {order.currency} {item.unitPrice}
                      </TableCell>
                      <TableCell>
                        {order.currency} {item.lineTotal}
                      </TableCell>
                      <TableCell>
                        {item.quantityFulfilled}/{item.quantity}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {events.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Order Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-none border ring-1 ring-foreground/10">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Metadata</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event: any) => (
                    <TableRow key={event.id}>
                      <TableCell>
                        <Badge variant="outline">{event.type}</Badge>
                      </TableCell>
                      <TableCell>{event.actorId || "System"}</TableCell>
                      <TableCell className="max-w-xs truncate text-xs">
                        {event.metadata ? JSON.stringify(event.metadata) : "—"}
                      </TableCell>
                      <TableCell>
                        {event.createdAt ? new Date(event.createdAt).toLocaleString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <Button variant="outline" size="sm" asChild>
        <Link to="/orders">Back to Orders</Link>
      </Button>
    </div>
  );
}
