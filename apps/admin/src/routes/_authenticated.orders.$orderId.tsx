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

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { orderId } = Route.useParams();
  const { data, isLoading } = useOrderQuery(orderId);
  const order = data?.data;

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

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Order Details" description="View and manage order" />

      {isLoading && <p className="text-muted-foreground">Loading...</p>}

      {order && (
        <div className="space-y-4">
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
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Currency</span>
                <span>{order.currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Placed At</span>
                <span>
                  {order.placedAt ? new Date(order.placedAt).toLocaleString() : "-"}
                </span>
              </div>
            </CardContent>
          </Card>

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
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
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

          {order.items && order.items.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Items</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map((item: any, idx: number) => (
                      <TableRow key={idx}>
                        <TableCell>{item.name || item.productName || item.id}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>
                          {order.currency} {item.price}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {!isLoading && !order && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            Order not found.
          </CardContent>
        </Card>
      )}

      <Button variant="outline" size="sm" asChild>
        <Link to="/orders">Back to Orders</Link>
      </Button>
    </div>
  );
}
