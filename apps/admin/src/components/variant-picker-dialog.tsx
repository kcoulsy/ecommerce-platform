import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProductQuery, useProductsQuery } from "@/hooks/use-products";
import { centsToAmount } from "@/lib/catalog-form";

type VariantPickerDialogProps = {
  open: boolean;
  excludeProductId?: string;
  onClose: () => void;
  onSelect: (selection: {
    componentVariantId: string;
    componentSku: string;
    componentProductName: string;
  }) => void;
};

export function VariantPickerDialog({
  open,
  excludeProductId,
  onClose,
  onSelect,
}: VariantPickerDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);

  const productsQuery = useProductsQuery({
    q: search.trim() || undefined,
    status: "active",
  });
  const productDetailQuery = useProductQuery(selectedProductId ?? "");

  const products = useMemo(() => {
    const rows = productsQuery.data?.pages.flatMap((page) => page.data) ?? [];
    return rows.filter((product) => product.id !== excludeProductId);
  }, [productsQuery.data, excludeProductId]);

  const variants = (productDetailQuery.data?.data?.variants ?? []) as Array<{
    id: string;
    sku: string;
    price: number;
    currency: string;
    active: boolean;
  }>;

  function handleClose() {
    setSearch("");
    setSelectedProductId(null);
    setSelectedVariantId(null);
    onClose();
  }

  function handleConfirm() {
    const product = productDetailQuery.data?.data;
    const variant = variants.find((item) => item.id === selectedVariantId);
    if (!variant || !product) return;

    onSelect({
      componentVariantId: variant.id,
      componentSku: variant.sku,
      componentProductName: product.name,
    });
    handleClose();
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && handleClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add bundle component</DialogTitle>
          <DialogDescription>Search for a product, then choose a variant to include.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bundle-product-search">Search products</Label>
            <Input
              id="bundle-product-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Product name or slug"
            />
          </div>

          <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
            {products.length === 0 ? (
              <p className="text-sm text-muted-foreground">No products found.</p>
            ) : (
              products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-muted ${
                    selectedProductId === product.id ? "bg-muted font-medium" : ""
                  }`}
                  onClick={() => {
                    setSelectedProductId(product.id);
                    setSelectedVariantId(null);
                  }}
                >
                  <span>{product.name}</span>
                  <span className="text-muted-foreground">{product.slug}</span>
                </button>
              ))
            )}
          </div>

          {selectedProductId ? (
            <div className="space-y-2">
              <Label>Variants</Label>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
                {variants.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No variants for this product.</p>
                ) : (
                  variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-muted ${
                        selectedVariantId === variant.id ? "bg-muted font-medium" : ""
                      }`}
                      onClick={() => setSelectedVariantId(variant.id)}
                    >
                      <span>{variant.sku}</span>
                      <span className="text-muted-foreground">
                        {centsToAmount(variant.price)} {variant.currency}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!selectedVariantId} onClick={handleConfirm}>
            Add component
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
