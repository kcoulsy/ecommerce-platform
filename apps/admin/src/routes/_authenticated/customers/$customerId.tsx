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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCustomerQuery } from "@/hooks/use-customers";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/customers/$customerId")({
  component: CustomerDetailPage,
});

function CustomerDetailPage() {
  const { customerId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useCustomerQuery(customerId);
  const customer = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title="Customer Details"
          description="View customer information"
          action={{ label: "Edit", to: `/customers/${customerId}/edit` }}
        />
        <Card>
          <CardHeader>
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-24" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-28" /></CardHeader>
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
        <p className="text-xs text-destructive">Failed to load customer.</p>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!customer) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          Customer not found.
        </CardContent>
      </Card>
    );
  }

  const addresses = (customer.addresses ?? []) as any[];
  const preferences = customer.preferences as Record<string, unknown> | null;
  const user = customer.user as Record<string, string> | null;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Customer Details"
        description="View customer information"
        action={{ label: "Edit", to: `/customers/${customerId}/edit` }}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{user?.name || customer.name || "Customer"}</CardTitle>
            <CardDescription>
              <Badge variant="outline">{customer.status}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span>{user?.email || customer.email || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span>{customer.phone || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer ID</span>
              <span>{customer.id}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span>{customer.createdAt ? new Date(customer.createdAt).toLocaleString() : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Updated</span>
              <span>{customer.updatedAt ? new Date(customer.updatedAt).toLocaleString() : "—"}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {preferences ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Marketing Email</span>
                  <Badge variant={preferences.acceptsMarketingEmail ? "default" : "secondary"}>
                    {preferences.acceptsMarketingEmail ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Marketing SMS</span>
                  <Badge variant={preferences.acceptsMarketingSms ? "default" : "secondary"}>
                    {preferences.acceptsMarketingSms ? "Yes" : "No"}
                  </Badge>
                </div>
                {preferences.marketingConsentAt && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Consent At</span>
                    <span>{new Date(String(preferences.marketingConsentAt)).toLocaleString()}</span>
                  </div>
                )}
                {preferences.marketingConsentSource && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Consent Source</span>
                    <span>{String(preferences.marketingConsentSource)}</span>
                  </div>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No preferences set.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Address Book ({addresses.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {addresses.length === 0 ? (
            <p className="text-xs text-muted-foreground">No addresses on file.</p>
          ) : (
            <div className="rounded-none border ring-1 ring-foreground/10">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Postal</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Default</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {addresses.map((addr: any) => (
                    <TableRow key={addr.id}>
                      <TableCell>
                        <Badge variant="outline">{addr.type}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{addr.fullName}</TableCell>
                      <TableCell>
                        {addr.line1}
                        {addr.line2 && <>, {addr.line2}</>}
                      </TableCell>
                      <TableCell>{addr.city}</TableCell>
                      <TableCell>{addr.postalCode || "—"}</TableCell>
                      <TableCell>{addr.countryCode}</TableCell>
                      <TableCell>
                        {addr.isDefaultShipping && <Badge variant="secondary" className="mr-1">Ship</Badge>}
                        {addr.isDefaultBilling && <Badge variant="secondary">Bill</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Button variant="outline" size="sm" asChild>
        <Link to="/customers">Back to Customers</Link>
      </Button>
    </div>
  );
}
