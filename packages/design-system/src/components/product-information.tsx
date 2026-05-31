import { useState } from "react";
import { Minus, Plus, ShoppingBag, Truck } from "lucide-react";

import { Button } from "../primitives/button";
import { Badge } from "../primitives/badge";
import { Separator } from "../primitives/separator";
import {
  AccordionRoot,
  AccordionItem,
  AccordionTrigger,
  AccordionPanel,
} from "../primitives/accordion";
import { sanitizeProductDescription } from "../lib/sanitize-html";
import { ProductGallery } from "./product-gallery";
import type { ProductCardProduct } from "./product-card";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductInformationProps {
  product: ProductCardProduct & {
    description: string;
    specs?: ProductSpec[];
    colors?: string[];
    sizes?: string[];
    stock?: number;
    shipping?: string;
  };
  onAddToCart?: (product: ProductCardProduct, quantity: number, color?: string, size?: string) => void;
  addToCartDisabled?: boolean;
  isAddToCartDisabled?: (color?: string, size?: string) => boolean;
  addToCartLabel?: string;
  addToCartUnavailableLabel?: string;
  className?: string;
}

export function ProductInformation({
  product,
  onAddToCart,
  addToCartDisabled,
  isAddToCartDisabled,
  addToCartLabel = "Add to cart",
  addToCartUnavailableLabel = "Unavailable",
  className,
}: ProductInformationProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(
    product.colors?.[0]
  );
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product.sizes?.[0]
  );

  const handleAddToCart = () => {
    onAddToCart?.(product, quantity, selectedColor, selectedSize);
  };
  const isSelectionDisabled = isAddToCartDisabled?.(selectedColor, selectedSize) || false;
  const isCurrentSelectionDisabled = addToCartDisabled || isSelectionDisabled;

  return (
    <div
      className={[
        "mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-2 lg:gap-12",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <ProductGallery
        images={product.images}
        name={product.name}
        isNew={product.new}
        isOnSale={!!product.originalPrice}
      />

      <div className="flex flex-col">
        <div className="mb-2 flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{product.category}</p>
          {product.stock !== undefined && product.stock <= 5 ? (
            <Badge variant="destructive">Low stock</Badge>
          ) : null}
        </div>

        <h1 className="text-2xl font-medium lg:text-3xl">{product.name}</h1>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-xl font-medium">
            ${product.price.toLocaleString()}
          </span>
          {product.originalPrice ? (
            <span className="text-lg text-muted-foreground line-through">
              ${product.originalPrice.toLocaleString()}
            </span>
          ) : null}
          {product.originalPrice ? (
            <Badge variant="secondary">
              {Math.round(
                ((product.originalPrice - product.price) /
                  product.originalPrice) *
                  100
              )}
              % off
            </Badge>
          ) : null}
        </div>

        {product.colors ? (
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">
              Color
              {selectedColor ? (
                <span className="ml-1 font-normal text-muted-foreground">
                  — {selectedColor}
                </span>
              ) : null}
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={[
                    "rounded-full border px-3 py-1 text-sm transition-colors",
                    selectedColor === color
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground",
                  ].join(" ")}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {product.sizes ? (
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">
              Size
              {selectedSize ? (
                <span className="ml-1 font-normal text-muted-foreground">
                  — {selectedSize}
                </span>
              ) : null}
            </p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={[
                    "rounded-none border px-3 py-1 text-sm transition-colors",
                    selectedSize === size
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground",
                  ].join(" ")}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <Separator className="my-8" />

        <div className="flex items-center gap-4">
          <div className="flex items-center border border-border">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-none"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-10 text-center text-sm">{quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-none"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <Button
            className="flex-1 gap-2"
            size="lg"
            onClick={handleAddToCart}
            disabled={isCurrentSelectionDisabled}
          >
            <ShoppingBag className="h-4 w-4" />
            {isSelectionDisabled ? addToCartUnavailableLabel : addToCartLabel}
          </Button>
        </div>

        <AccordionRoot defaultValue={["description"]} className="mt-8">
          <AccordionItem value="description">
            <AccordionTrigger>Description</AccordionTrigger>
            <AccordionPanel>
              <div
                className="prose prose-sm max-w-none leading-relaxed text-muted-foreground dark:prose-invert"
                dangerouslySetInnerHTML={{
                  __html: sanitizeProductDescription(product.description),
                }}
              />
            </AccordionPanel>
          </AccordionItem>

          {product.shipping ? (
            <AccordionItem value="shipping">
              <AccordionTrigger>Delivery & Returns</AccordionTrigger>
              <AccordionPanel>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Truck className="h-4 w-4" />
                  {product.shipping}
                </div>
              </AccordionPanel>
            </AccordionItem>
          ) : null}

          {product.specs ? (
            <AccordionItem value="specs">
              <AccordionTrigger>Specifications</AccordionTrigger>
              <AccordionPanel>
                <dl className="space-y-2">
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex justify-between border-b border-border py-2 text-sm"
                    >
                      <dt className="text-muted-foreground">{spec.label}</dt>
                      <dd className="font-medium">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionPanel>
            </AccordionItem>
          ) : null}
        </AccordionRoot>

      </div>
    </div>
  );
}
