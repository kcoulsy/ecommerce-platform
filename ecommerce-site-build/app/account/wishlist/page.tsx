import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { products } from "@/lib/data";

// Mock wishlist - in a real app this would come from user data
const wishlistIds = ["1", "2", "4"];

export default function WishlistPage() {
  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div>
      <h2 className="text-2xl font-medium mb-8">Wishlist</h2>

      {wishlistProducts.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg border border-border">
          <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">Your wishlist is empty</p>
          <Button asChild>
            <Link href="/category/all">Explore Products</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlistProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
