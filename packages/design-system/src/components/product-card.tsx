import type * as React from "react";

export interface ProductCardProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  images: string[];
  new?: boolean;
}

export interface ProductCardProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  product: ProductCardProduct;
  href?: string;
}

export function ProductCard({
  product,
  href = `/product/${product.id}`,
  className,
  ...props
}: ProductCardProps) {
  const image = product.images[0];
  const hoverImage = product.images[1];

  return (
    <a href={href} className={["group block", className].filter(Boolean).join(" ")} {...props}>
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        {image ? (
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : null}
        {hoverImage ? (
          <img
            src={hoverImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        ) : null}
        {product.new ? (
          <span className="absolute top-3 left-3 rounded bg-foreground px-2 py-1 text-xs font-medium text-background">
            New
          </span>
        ) : null}
        {product.originalPrice ? (
          <span className="absolute top-3 right-3 rounded bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
            Sale
          </span>
        ) : null}
      </div>
      <div className="mt-4">
        <h3 className="text-sm font-medium group-hover:underline">{product.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{product.category}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="font-medium">${product.price.toLocaleString()}</span>
          {product.originalPrice ? (
            <span className="text-sm text-muted-foreground line-through">
              ${product.originalPrice.toLocaleString()}
            </span>
          ) : null}
        </div>
      </div>
    </a>
  );
}
