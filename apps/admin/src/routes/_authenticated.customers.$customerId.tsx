import { createFileRoute, Link } from "@tanstack/react-router";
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
import { useCustomerQuery } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/$customerId")({
  component: CustomerDetailPage,
});

function CustomerDetailPage() {
  const { customerId } = Route.useParams();
  const { data, isLoading } = useCustomerQuery(customerId);
  const customer = data?.data;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Customer Details"
        description="View customer information"
        action={{ label: "Edit", to: `/customers/${customerId}/edit` }}
      />

      {isLoading && <p className="text-muted-foreground">Loading...</p>}

      {customer && (
        <Card>
          <CardHeader>
            <CardTitle>{customer.name}</CardTitle>
            <CardDescription>
              <Badge variant="outline">{customer.status}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{customer.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span>{customer.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">ID</span>
              <span>{customer.id}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {!isLoading && !customer && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            Customer not found.
          </CardContent>
        </Card>
      )}

      <Button variant="outline" size="sm" asChild>
        <Link to="/customers">Back to Customers</Link>
      </Button>
    </div>
  );
}
