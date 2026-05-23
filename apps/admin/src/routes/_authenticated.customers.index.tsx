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
import { useCustomersQuery } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/")({
  component: CustomersIndexPage,
});

function CustomersIndexPage() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    fetchPreviousPage,
    hasPreviousPage,
  } = useCustomersQuery();

  const customers = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Customers"
        description="Manage your customers"
        action={{ label: "New Customer", to: "/customers/new" }}
      />

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <Link
                    to="/customers/$customerId"
                    params={{ customerId: customer.id }}
                    className="font-medium hover:underline"
                  >
                    {customer.name}
                  </Link>
                </TableCell>
                <TableCell>{customer.email}</TableCell>
                <TableCell>{customer.phone}</TableCell>
                <TableCell>
                  <Badge variant="outline">{customer.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
            {customers.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No customers found.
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
