import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import {
  useMoveWishlistItemToCartMutation,
  useRemoveWishlistItemMutation,
  useWishlistQuery,
  useWishlistsQuery,
} from "../hooks";
import type { WishlistItem } from "../types";
import { formatCurrency } from "./account-orders-page";

export function AccountWishlistPage() {
  const wishlistsQuery = useWishlistsQuery();
  const wishlistId = wishlistsQuery.data?.[0]?.id ?? null;
  const wishlistQuery = useWishlistQuery(wishlistId);
  const removeItem = useRemoveWishlistItemMutation(wishlistId);
  const moveToCart = useMoveWishlistItemToCartMutation(wishlistId);

  if (wishlistsQuery.isPending || (wishlistId && wishlistQuery.isPending)) {
    return <PageLoadingState />;
  }

  if (wishlistsQuery.isError || wishlistQuery.isError) {
    return (
      <ErrorState
        title="Wishlist unavailable"
        message="We could not load your wishlist right now."
      />
    );
  }

  const wishlist = wishlistQuery.data;
  const items = wishlist?.items ?? [];

  if (!wishlist || items.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        message="Save products you love and come back to them any time."
        action={
          <Button asChild>
            <Link to="/category/$slug" params={{ slug: "all" }} search={{ q: undefined }}>
              Explore Products
            </Link>
          </Button>
        }
      />
    );
  }

  async function handleRemove(itemId: string) {
    try {
      await removeItem.mutateAsync(itemId);
      toast.success("Removed from wishlist");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update wishlist");
    }
  }

  async function handleMoveToCart(itemId: string) {
    try {
      await moveToCart.mutateAsync({ itemId, quantity: 1, removeFromWishlist: true });
      toast.success("Moved to cart");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to move item to cart");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{wishlist.name}</CardTitle>
        <CardDescription>
          {items.length} saved item{items.length === 1 ? "" : "s"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {items.map((item) => (
            <WishlistRow
              key={item.id}
              item={item}
              isMutating={removeItem.isPending || moveToCart.isPending}
              onRemove={() => void handleRemove(item.id)}
              onMoveToCart={() => void handleMoveToCart(item.id)}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function WishlistRow({
  item,
  isMutating,
  onRemove,
  onMoveToCart,
}: {
  item: WishlistItem;
  isMutating: boolean;
  onRemove: () => void;
  onMoveToCart: () => void;
}) {
  const image = item.media?.url ?? item.variant?.mediaUrl;

  return (
    <article className="flex flex-col gap-4 border border-border p-4 sm:flex-row">
      <a
        href={`/product/${item.product.slug}`}
        className="relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden bg-muted sm:w-28"
      >
        {image ? (
          <img
            src={image}
            alt={item.media?.alt ?? item.product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <Heart className="h-6 w-6 text-muted-foreground" />
        )}
      </a>
      <div className="min-w-0 flex-1">
        <a href={`/product/${item.product.slug}`} className="font-medium hover:underline">
          {item.product.name}
        </a>
        {item.variant ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {item.variant.sku} · {formatCurrency(item.variant.price, item.variant.currency)}
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No selected variant</p>
        )}
        {item.note ? <p className="mt-2 text-sm text-muted-foreground">{item.note}</p> : null}
      </div>
      <div className="flex gap-2 sm:flex-col sm:items-end">
        <Button
          variant="outline"
          disabled={isMutating || !item.variantId}
          onClick={onMoveToCart}
        >
          <ShoppingBag className="h-4 w-4" />
          Move to Cart
        </Button>
        <Button variant="ghost" disabled={isMutating} onClick={onRemove}>
          <Trash2 className="h-4 w-4" />
          Remove
        </Button>
      </div>
    </article>
  );
}
