import { ProductCard, type ProductCardProduct } from "./product-card";

export interface RecommendationsProps {
  title?: string;
  products: ProductCardProduct[];
  layout?: "grid" | "scroll";
  className?: string;
}

export function Recommendations({
  title = "You may also like",
  products,
  layout = "grid",
  className,
}: RecommendationsProps) {
  if (products.length === 0) return null;

  return (
    <section
      className={["mx-auto max-w-7xl px-4 py-12 lg:px-8", className]
        .filter(Boolean)
        .join(" ")}
    >
      <h2 className="mb-8 text-lg font-medium">{title}</h2>

      {layout === "scroll" ? (
        <div className="scrollbar-hide -mx-4 flex gap-6 overflow-x-auto px-4 pb-4">
          {products.map((product) => (
            <div key={product.id} className="w-64 flex-shrink-0">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
