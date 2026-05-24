import { ProductCard, type ProductCardProduct } from "./product-card";

export interface ProductGridProps {
  products: ProductCardProduct[];
  columns?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  emptyMessage?: string;
  className?: string;
}

const columnClasses: Record<string, string> = {
  "1": "grid-cols-1",
  "2": "sm:grid-cols-2",
  "3": "md:grid-cols-3",
  "4": "lg:grid-cols-4",
  "5": "xl:grid-cols-5",
};

export function ProductGrid({
  products,
  columns = { default: 1, sm: 2, lg: 3, xl: 4 },
  emptyMessage = "No products found.",
  className,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  const gridClasses = [
    "grid gap-6",
    columns.default ? columnClasses[String(columns.default)] : "grid-cols-1",
    columns.sm ? columnClasses[String(columns.sm)] : undefined,
    columns.md ? columnClasses[String(columns.md)] : undefined,
    columns.lg ? columnClasses[String(columns.lg)] : undefined,
    columns.xl ? columnClasses[String(columns.xl)] : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={gridClasses}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
