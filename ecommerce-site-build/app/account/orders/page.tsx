import Image from "next/image";
import Link from "next/link";
import { Package, Truck, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

// Mock orders data
const mockOrders = [
  {
    id: "ORD-2024-001",
    date: "March 15, 2024",
    status: "delivered",
    total: 1485,
    items: [
      {
        name: "Aria Lounge Chair",
        price: 1290,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=200&q=80",
      },
      {
        name: "Merino Wool Throw",
        price: 195,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=200&q=80",
      },
    ],
  },
  {
    id: "ORD-2024-002",
    date: "March 20, 2024",
    status: "shipped",
    total: 450,
    items: [
      {
        name: "Luna Pendant Light",
        price: 450,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=200&q=80",
      },
    ],
  },
  {
    id: "ORD-2024-003",
    date: "March 22, 2024",
    status: "processing",
    total: 120,
    items: [
      {
        name: "Ceramic Vase Set",
        price: 120,
        quantity: 1,
        image: "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=200&q=80",
      },
    ],
  },
];

const statusConfig = {
  processing: {
    label: "Processing",
    icon: Package,
    color: "text-amber-600 bg-amber-50",
  },
  shipped: {
    label: "Shipped",
    icon: Truck,
    color: "text-blue-600 bg-blue-50",
  },
  delivered: {
    label: "Delivered",
    icon: CheckCircle,
    color: "text-green-600 bg-green-50",
  },
};

export default function OrdersPage() {
  return (
    <div>
      <h2 className="text-2xl font-medium mb-8">Order History</h2>

      {mockOrders.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg border border-border">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">No orders yet</p>
          <Button asChild>
            <Link href="/category/all">Start Shopping</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {mockOrders.map((order) => {
            const status = statusConfig[order.status as keyof typeof statusConfig];
            const StatusIcon = status.icon;

            return (
              <div
                key={order.id}
                className="bg-card rounded-lg border border-border overflow-hidden"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-secondary/30 border-b border-border">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-sm text-muted-foreground">Order</p>
                      <p className="font-medium">{order.id}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-medium">{order.date}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="font-medium">${order.total.toLocaleString()}</p>
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${status.color}`}
                  >
                    <StatusIcon className="h-4 w-4" />
                    {status.label}
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-6">
                  <ul className="divide-y divide-border">
                    {order.items.map((item, index) => (
                      <li
                        key={index}
                        className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="h-16 w-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={64}
                            height={64}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          ${item.price.toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Order Actions */}
                <div className="flex flex-wrap gap-3 px-6 py-4 border-t border-border">
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                  {order.status === "shipped" && (
                    <Button variant="outline" size="sm">
                      Track Order
                    </Button>
                  )}
                  {order.status === "delivered" && (
                    <Button variant="outline" size="sm">
                      Buy Again
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
