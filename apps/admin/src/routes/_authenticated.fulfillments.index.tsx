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

export const Route = createFileRoute("/_authenticated/fulfillments/")({
  component: FulfillmentsIndexPage,
});

function FulfillmentsIndexPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Fulfillments" description="Manage fulfillments" />

      <Card>
        <CardHeader>
          <CardTitle>Fulfillments</CardTitle>
          <CardDescription>
            Fulfillments are managed from the order detail page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button size="sm" asChild>
            <Link to="/orders">Go to Orders</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
