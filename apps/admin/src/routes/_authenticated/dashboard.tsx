import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { env } from "@ecommerce-platform/env/web";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PackageIcon, ShoppingCartIcon, UsersIcon, WarehouseIcon } from "lucide-react";

const baseURL = env.VITE_SERVER_URL;

function useStatsQuery() {
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/stats`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load stats");
      return res.json() as Promise<{ data: { products: number; orders: number; customers: number; lowStock: number } }>;
    },
  });
}

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  const { data, isLoading } = useStatsQuery();
  const stats = data?.data;

  const statCards = [
    { title: "Products", value: stats?.products ?? 0, icon: PackageIcon },
    { title: "Orders", value: stats?.orders ?? 0, icon: ShoppingCartIcon },
    { title: "Customers", value: stats?.customers ?? 0, icon: UsersIcon },
    { title: "Low Stock", value: stats?.lowStock ?? 0, icon: WarehouseIcon },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Overview of your store.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium">{card.title}</CardTitle>
              <card.icon className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{card.value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
