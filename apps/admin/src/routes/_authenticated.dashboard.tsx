import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Overview of your store.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <div className="text-muted-foreground text-xs font-medium">Products</div>
          <div className="mt-1 text-2xl font-bold">-</div>
        </div>
        <div className="rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <div className="text-muted-foreground text-xs font-medium">Orders</div>
          <div className="mt-1 text-2xl font-bold">-</div>
        </div>
        <div className="rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <div className="text-muted-foreground text-xs font-medium">Customers</div>
          <div className="mt-1 text-2xl font-bold">-</div>
        </div>
        <div className="rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <div className="text-muted-foreground text-xs font-medium">Revenue</div>
          <div className="mt-1 text-2xl font-bold">-</div>
        </div>
      </div>
    </div>
  );
}
