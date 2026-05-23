import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { PaginationControls } from "@/components/pagination-controls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useOrdersQuery } from "@/hooks/use-orders";

export const Route = createFileRoute("/_authenticated/orders/")({
  component: OrdersIndexPage,
});

function OrdersIndexPage() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    fetchPreviousPage,
    hasPreviousPage,
  } = useOrdersQuery();

  const orders = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Orders" description="Manage your orders" />

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order Number</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment Status</TableHead>
              <TableHead>Placed At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Link
                    to="/orders/$orderId"
                    params={{ orderId: order.id }}
                    className="font-medium hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{order.status}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{order.paymentStatus}</Badge>
                </TableCell>
                <TableCell>
                  {order.placedAt
                    ? new Date(order.placedAt).toLocaleString()
                    : "-"}
                </TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationControls
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        onNext={() => fetchNextPage()}
        onPrevious={() => fetchPreviousPage()}
        isLoading={isFetchingNextPage}
      />
    </div>
  );
}
