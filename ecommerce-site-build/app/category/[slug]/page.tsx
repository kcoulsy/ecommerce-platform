"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { SlidersHorizontal, Grid3X3, LayoutGrid, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { products, categories } from "@/lib/data";

const sortOptions = [
  { label: "Newest", value: "newest" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Name", value: "name" },
];

const priceRanges = [
  { label: "Under $200", min: 0, max: 200 },
  { label: "$200 - $500", min: 200, max: 500 },
  { label: "$500 - $1000", min: 500, max: 1000 },
  { label: "Over $1000", min: 1000, max: Infinity },
];

export default function CategoryPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [sortBy, setSortBy] = useState("newest");
  const [selectedPriceRange, setSelectedPriceRange] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [gridCols, setGridCols] = useState<3 | 4>(4);

  const category = categories.find((c) => c.slug === slug);
  const isAll = slug === "all";

  let filteredProducts = isAll
    ? products
    : products.filter((p) => p.categorySlug === slug);

  // Apply price filter
  if (selectedPriceRange !== null) {
    const range = priceRanges[selectedPriceRange];
    filteredProducts = filteredProducts.filter(
      (p) => p.price >= range.min && p.price < range.max
    );
  }

  // Apply sorting
  filteredProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      case "name":
        return a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });

  const pageTitle = isAll ? "All Products" : category?.name || "Products";
  const pageDescription = isAll
    ? "Browse our complete collection of thoughtfully designed products."
    : category?.description || "";

  return (
    <div className="py-12 px-4 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-12">
          <h1 className="font-serif text-4xl md:text-5xl">{pageTitle}</h1>
          {pageDescription && (
            <p className="mt-4 text-muted-foreground max-w-2xl">
              {pageDescription}
            </p>
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-border">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <span className="text-sm text-muted-foreground">
              {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm bg-transparent border border-border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* Grid toggle - desktop only */}
            <div className="hidden lg:flex items-center gap-1">
              <Button
                variant={gridCols === 3 ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setGridCols(3)}
                aria-label="3 column grid"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={gridCols === 4 ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => setGridCols(4)}
                aria-label="4 column grid"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sidebar Filters - Desktop */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <FilterSidebar
              selectedPriceRange={selectedPriceRange}
              setSelectedPriceRange={setSelectedPriceRange}
            />
          </aside>

          {/* Mobile Filters */}
          {showFilters && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div
                className="fixed inset-0 bg-foreground/20 backdrop-blur-sm"
                onClick={() => setShowFilters(false)}
              />
              <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-background px-6 py-6 shadow-xl overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-medium">Filters</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <FilterSidebar
                  selectedPriceRange={selectedPriceRange}
                  setSelectedPriceRange={setSelectedPriceRange}
                />
              </div>
            </div>
          )}

          {/* Product Grid */}
          <div className="flex-1">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground">
                  No products found. Try adjusting your filters.
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setSelectedPriceRange(null)}
                >
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div
                className={`grid gap-8 ${
                  gridCols === 3
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                }`}
              >
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterSidebar({
  selectedPriceRange,
  setSelectedPriceRange,
}: {
  selectedPriceRange: number | null;
  setSelectedPriceRange: (value: number | null) => void;
}) {
  return (
    <div className="space-y-8">
      {/* Categories */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider mb-4">
          Categories
        </h3>
        <ul className="space-y-2">
          <li>
            <a
              href="/category/all"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              All Products
            </a>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <a
                href={`/category/${cat.slug}`}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {cat.name}
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider mb-4">
          Price Range
        </h3>
        <ul className="space-y-2">
          {priceRanges.map((range, index) => (
            <li key={range.label}>
              <button
                onClick={() =>
                  setSelectedPriceRange(
                    selectedPriceRange === index ? null : index
                  )
                }
                className={`text-left transition-colors ${
                  selectedPriceRange === index
                    ? "text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {range.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Clear Filters */}
      {selectedPriceRange !== null && (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setSelectedPriceRange(null)}
        >
          Clear Filters
        </Button>
      )}
    </div>
  );
}
