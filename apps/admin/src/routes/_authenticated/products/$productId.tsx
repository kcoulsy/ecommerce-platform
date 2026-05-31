import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import {
  useCreateVariantMutation,
  useDeactivateVariantMutation,
  useProductQuery,
  useUpdateVariantMutation,
} from "@/hooks/use-products";
import { useAttributeOptionsQuery, useAttributesQuery } from "@/hooks/use-catalog";
import { useUpdateInventoryMutation } from "@/hooks/use-inventory";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SanitizedHtml } from "@/components/sanitized-html";
import { BundleComponentsEditor } from "@/components/bundle-components-editor";
import { SkuField } from "@/components/sku-field";
import { VariantPriceRulesEditor } from "@/components/variant-price-rules-editor";
import {
  amountToCents,
  centsToAmount,
  priceRuleFromApi,
  priceRuleToPayload,
  toOptionalInteger,
  type BundleComponentFormValue,
  type VariantPriceRuleFormValue,
} from "@/lib/catalog-form";
import { Edit2Icon, PlusIcon, Trash2Icon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/products/$productId")({
  component: ProductDetailPage,
});

type InventoryPolicy = "deny_when_out_of_stock" | "allow_backorder";

type VariantFormValues = {
  sku: string;
  price: string;
  compareAtPrice: string;
  currency: string;
  inventoryPolicy: InventoryPolicy;
  weightGrams: string;
  mediaUrl: string;
  active: boolean;
  quantityOnHand: string;
  quantityReserved: string;
  lowStockThreshold: string;
  selectedOptions: Record<string, string>;
  attributeOverrides: VariantAttributeOverrideValue[];
  bundleComponents: BundleComponentFormValue[];
  priceRules: VariantPriceRuleFormValue[];
};

type VariantAttributeOverrideValue = {
  attributeId: string;
  textValue: string;
  numberValue: string;
  booleanValue: boolean;
  optionId: string;
};

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const productQuery = useProductQuery(productId);
  const attributesQuery = useAttributesQuery();
  const product = productQuery.data?.data;
  const [variantDialog, setVariantDialog] = useState<{ mode: "create" | "edit"; variant?: any } | null>(null);
  const deactivateVariant = useDeactivateVariantMutation(productId);

  if (productQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-9 w-16" />
        </div>
        <Tabs defaultValue="details">
          <TabsList variant="line">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="variants">Variants</TabsTrigger>
            <TabsTrigger value="media">Media</TabsTrigger>
            <TabsTrigger value="categories">Categories & Collections</TabsTrigger>
            <TabsTrigger value="attributes">Attributes</TabsTrigger>
          </TabsList>
          <TabsContent value="details">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <Skeleton className="h-5 w-20" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <Skeleton className="h-5 w-12" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  if (productQuery.isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <p className="text-xs text-destructive">Failed to load product.</p>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => productQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!product) {
    return <div className="text-xs">Product not found</div>;
  }

  const variants = (product.variants ?? []) as any[];
  const media = (product.media ?? []) as any[];
  const categories = (product.categories ?? []) as any[];
  const collections = (product.collections ?? []) as any[];
  const attributes = (product.attributes ?? []) as any[];
  const dynamicAttributes = (attributesQuery.data?.data ?? []) as any[];
  const attributeValues = (product.attributeValues ?? []) as any[];
  const attributeRows = buildAttributeRows(attributes, attributeValues);
  const variantOptionAttributes = attributes.filter((attribute) => attribute.valueType === "option");

  async function handleDeactivate(variant: any) {
    if (!window.confirm(`Deactivate variant ${variant.sku}?`)) return;

    try {
      await deactivateVariant.mutateAsync(variant.id);
      toast.success("Variant deactivated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to deactivate variant");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">{product.name}</h1>
          <p className="text-xs text-muted-foreground">{product.slug}</p>
        </div>
        <Button size="sm" asChild>
          <Link to="/products/$productId/edit" params={{ productId }}>
            Edit Product
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="details">
        <TabsList variant="line">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="variants">Variants</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="categories">Categories & Collections</TabsTrigger>
          <TabsTrigger value="attributes">Attributes</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge status={product.status} />
                </div>
                <DetailRow label="Name" value={product.name} />
                <DetailRow label="Slug" value={product.slug} />
                <DetailRow label="Kind" value={product.kind} />
                <DetailRow
                  label="Requires shipping"
                  value={product.requiresShipping ? "Yes" : "No"}
                />
                <DetailRow
                  label="Track inventory"
                  value={product.trackInventory ? "Yes" : "No"}
                />
                {(product.digitalAssets ?? []).length > 0 ? (
                  <DetailRow
                    label="Digital assets"
                    value={String(product.digitalAssets.length)}
                  />
                ) : null}
                {product.description && (
                  <div>
                    <span className="text-muted-foreground">Description</span>
                    <SanitizedHtml
                      html={product.description}
                      className="prose prose-sm mt-1 max-w-none text-muted-foreground dark:prose-invert"
                    />
                  </div>
                )}
                <Separator />
                <DetailRow label="Created" value={formatDate(product.createdAt)} />
                <DetailRow label="Updated" value={formatDate(product.updatedAt)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div>
                  <span className="text-muted-foreground">SEO Title</span>
                  <p className="mt-1">{product.seoTitle || "-"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">SEO Description</span>
                  <p className="mt-1">{product.seoDescription || "-"}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="variants">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {attributes.length === 0
                ? "Assign product attributes before creating variants."
                : `${variants.length} variants`}
            </p>
            <Button
              size="sm"
              disabled={variantOptionAttributes.length === 0}
              onClick={() => setVariantDialog({ mode: "create" })}
            >
              <PlusIcon />
              New Variant
            </Button>
          </div>
          <div className="rounded-none border ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Options</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Compare At</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Policy</TableHead>
                  <TableHead>Extras</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[120px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {variants.map((variant) => (
                  <TableRow key={variant.id}>
                    <TableCell className="font-medium">{variant.sku}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(variant.attributes ?? []).map((value: any) => (
                          <Badge key={value.attribute.id} variant="outline">
                            {value.attribute.name}: {value.option.name}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>{formatMoney(variant.price, variant.currency)}</TableCell>
                    <TableCell>
                      {variant.compareAtPrice ? formatMoney(variant.compareAtPrice, variant.currency) : "-"}
                    </TableCell>
                    <TableCell>{variant.inventory ? variant.inventory.quantityOnHand : "-"}</TableCell>
                    <TableCell>{variant.inventory ? variant.inventory.available : "-"}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{policyLabel(variant.inventoryPolicy)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(variant.bundleComponents ?? []).length > 0 ? (
                          <Badge variant="outline">
                            {(variant.bundleComponents ?? []).length} components
                          </Badge>
                        ) : null}
                        {(variant.prices ?? []).length > 0 ? (
                          <Badge variant="outline">
                            {(variant.prices ?? []).length} price rules
                          </Badge>
                        ) : null}
                        {(variant.bundleComponents ?? []).length === 0 &&
                        (variant.prices ?? []).length === 0
                          ? "-"
                          : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={variant.active ? "default" : "secondary"}>
                        {variant.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setVariantDialog({ mode: "edit", variant })}
                        >
                          <Edit2Icon />
                          <span className="sr-only">Edit variant</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={!variant.active || deactivateVariant.isPending}
                          onClick={() => handleDeactivate(variant)}
                        >
                          <Trash2Icon />
                          <span className="sr-only">Deactivate variant</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {variants.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-muted-foreground">
                      No variants found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="media">
          <div className="mb-3 flex justify-end">
            <Button variant="outline" size="sm" asChild>
              <Link to="/products/$productId/edit" params={{ productId }}>
                Edit Media
              </Link>
            </Button>
          </div>
          {media.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center text-xs text-muted-foreground">
                No media items for this product.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {media.map((item: any) => (
                <Card key={item.id}>
                  <CardContent className="p-2">
                    <div className="aspect-square overflow-hidden bg-muted">
                      <img src={item.url} alt={item.alt || ""} className="h-full w-full object-cover" />
                    </div>
                    <p className="mt-2 truncate text-xs text-muted-foreground">
                      {item.alt || "No alt text"}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories">
          <div className="mb-3 flex justify-end">
            <Button variant="outline" size="sm" asChild>
              <Link to="/products/$productId/edit" params={{ productId }}>
                Edit Assignments
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Categories</CardTitle>
              </CardHeader>
              <CardContent>
                {categories.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No categories assigned.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat: any) => (
                      <Badge key={cat.id} variant="outline">
                        {cat.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Collections</CardTitle>
              </CardHeader>
              <CardContent>
                {collections.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No collections assigned.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {collections.map((col: any) => (
                      <Badge key={col.id} variant="outline">
                        {col.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attributes">
          <div className="mb-3 flex justify-end">
            <Button variant="outline" size="sm" asChild>
              <Link to="/products/$productId/edit" params={{ productId }}>
                Edit Attributes
              </Link>
            </Button>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Dynamic Product Attributes</CardTitle>
            </CardHeader>
            <CardContent>
              {attributeRows.length === 0 ? (
                <p className="text-xs text-muted-foreground">No attributes assigned.</p>
              ) : (
                <div className="rounded-none border ring-1 ring-foreground/10">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attributeRows.map((attr: any) => (
                        <TableRow key={attr.attribute.id}>
                          <TableCell className="font-medium">{attr.attribute.name}</TableCell>
                          <TableCell>{formatAttributeValue(attr)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <VariantDialog
        productId={productId}
        productSlug={product.slug}
        productKind={product.kind}
        attributes={variantOptionAttributes}
        productAttributes={dynamicAttributes}
        mode={variantDialog?.mode ?? "create"}
        variant={variantDialog?.variant}
        open={!!variantDialog}
        onClose={() => setVariantDialog(null)}
      />
    </div>
  );
}

function VariantDialog({
  productId,
  productSlug,
  productKind,
  attributes,
  productAttributes,
  mode,
  variant,
  open,
  onClose,
}: {
  productId: string;
  productSlug: string;
  productKind: string;
  attributes: any[];
  productAttributes: any[];
  mode: "create" | "edit";
  variant?: any;
  open: boolean;
  onClose: () => void;
}) {
  const createVariant = useCreateVariantMutation(productId);
  const updateVariant = useUpdateVariantMutation(productId);
  const updateInventory = useUpdateInventoryMutation(productId);
  const [values, setValues] = useState<VariantFormValues>(() => initialVariantValues(variant));
  const [errors, setErrors] = useState<string[]>([]);
  const isSubmitting = createVariant.isPending || updateVariant.isPending || updateInventory.isPending;

  useEffect(() => {
    if (open) {
      setValues(initialVariantValues(variant));
      setErrors([]);
    }
  }, [open, variant]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateVariant(values, attributes, productAttributes, productKind);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    const variantPayload = toVariantPayload(values, attributes, productAttributes, productKind);
    const inventoryPayload = toInventoryPayload(values);

    try {
      if (mode === "create") {
        await createVariant.mutateAsync({
          ...variantPayload,
          inventory: inventoryPayload,
        });
        toast.success("Variant created");
      } else if (variant) {
        await updateVariant.mutateAsync({ id: variant.id, data: variantPayload });
        await updateInventory.mutateAsync({ variantId: variant.id, data: inventoryPayload });
        toast.success("Variant updated");
      }
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save variant");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New Variant" : "Edit Variant"}</DialogTitle>
          <DialogDescription>
            Manage pricing, options, media, dimensions, and inventory for this product variant.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div className="space-y-1 border border-destructive/30 bg-destructive/5 p-3 text-destructive">
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <SkuField
                id="variant-sku"
                slug={productSlug}
                value={values.sku}
                exceptVariantId={variant?.id}
                onChange={(sku) => setValues((current) => ({ ...current, sku }))}
              />
            </div>
            <Field label="Currency" htmlFor="variant-currency">
              <Input
                id="variant-currency"
                maxLength={3}
                value={values.currency}
                onChange={(event) =>
                  setValues((current) => ({ ...current, currency: event.target.value.toUpperCase() }))
                }
              />
            </Field>
            <Field label="Price" htmlFor="variant-price">
              <Input
                id="variant-price"
                inputMode="decimal"
                value={values.price}
                onChange={(event) => setValues((current) => ({ ...current, price: event.target.value }))}
              />
            </Field>
            <Field label="Compare At Price" htmlFor="variant-compare-at">
              <Input
                id="variant-compare-at"
                inputMode="decimal"
                value={values.compareAtPrice}
                onChange={(event) =>
                  setValues((current) => ({ ...current, compareAtPrice: event.target.value }))
                }
              />
            </Field>
            <Field label="Inventory Policy" htmlFor="variant-inventory-policy">
              <Select
                value={values.inventoryPolicy}
                onValueChange={(inventoryPolicy) =>
                  setValues((current) => ({
                    ...current,
                    inventoryPolicy: inventoryPolicy as InventoryPolicy,
                  }))
                }
              >
                <SelectTrigger id="variant-inventory-policy" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deny_when_out_of_stock">Deny When Out Of Stock</SelectItem>
                  <SelectItem value="allow_backorder">Allow Backorder</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Media URL" htmlFor="variant-media-url">
              <Input
                id="variant-media-url"
                value={values.mediaUrl}
                onChange={(event) => setValues((current) => ({ ...current, mediaUrl: event.target.value }))}
              />
            </Field>
          </div>

          {productKind === "bundle" ? (
            <div className="space-y-2">
              <Label>Bundle components</Label>
              <BundleComponentsEditor
                components={values.bundleComponents}
                excludeProductId={productId}
                onChange={(bundleComponents) =>
                  setValues((current) => ({ ...current, bundleComponents }))
                }
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <Label>Price rules</Label>
            <VariantPriceRulesEditor
              rules={values.priceRules}
              defaultCurrency={values.currency}
              onChange={(priceRules) => setValues((current) => ({ ...current, priceRules }))}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {productKind !== "bundle" ? (
              <Field label="Weight Grams" htmlFor="variant-weight">
                <Input
                  id="variant-weight"
                  type="number"
                  min={0}
                  value={values.weightGrams}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, weightGrams: event.target.value }))
                  }
                />
              </Field>
            ) : null}
            <Field label="Quantity On Hand" htmlFor="variant-quantity-on-hand">
              <Input
                id="variant-quantity-on-hand"
                type="number"
                min={0}
                value={values.quantityOnHand}
                onChange={(event) =>
                  setValues((current) => ({ ...current, quantityOnHand: event.target.value }))
                }
              />
            </Field>
            <Field label="Quantity Reserved" htmlFor="variant-quantity-reserved">
              <Input
                id="variant-quantity-reserved"
                type="number"
                min={0}
                value={values.quantityReserved}
                onChange={(event) =>
                  setValues((current) => ({ ...current, quantityReserved: event.target.value }))
                }
              />
            </Field>
            <Field label="Low Stock Threshold" htmlFor="variant-low-stock-threshold">
              <Input
                id="variant-low-stock-threshold"
                type="number"
                min={0}
                value={values.lowStockThreshold}
                onChange={(event) =>
                  setValues((current) => ({ ...current, lowStockThreshold: event.target.value }))
                }
              />
            </Field>
          </div>

          <div className="space-y-3">
            <Label>Attribute Options</Label>
            {attributes.map((attribute) => (
              <AttributeOptionSelect
                key={attribute.id}
                attribute={attribute}
                value={values.selectedOptions[attribute.id] ?? ""}
                onChange={(optionId) =>
                  setValues((current) => ({
                    ...current,
                    selectedOptions: {
                      ...current.selectedOptions,
                      [attribute.id]: optionId ?? "",
                    },
                  }))
                }
              />
            ))}
          </div>

          <div className="space-y-3">
            <Label>Dynamic Attribute Overrides</Label>
            {productAttributes.length === 0 ? (
              <p className="text-xs text-muted-foreground">No dynamic attributes have been created.</p>
            ) : (
              productAttributes.map((attribute) => (
                <VariantAttributeOverrideInput
                  key={attribute.id}
                  attribute={attribute}
                  value={
                    values.attributeOverrides.find((override) => override.attributeId === attribute.id) ??
                    emptyOverrideValue(attribute.id)
                  }
                  selected={values.attributeOverrides.some((override) => override.attributeId === attribute.id)}
                  onToggle={(checked) =>
                    setValues((current) => ({
                      ...current,
                      attributeOverrides: checked
                        ? current.attributeOverrides.some((override) => override.attributeId === attribute.id)
                          ? current.attributeOverrides
                          : [...current.attributeOverrides, emptyOverrideValue(attribute.id)]
                        : current.attributeOverrides.filter((override) => override.attributeId !== attribute.id),
                    }))
                  }
                  onChange={(nextValue) =>
                    setValues((current) => ({
                      ...current,
                      attributeOverrides: current.attributeOverrides.map((override) =>
                        override.attributeId === attribute.id ? nextValue : override,
                      ),
                    }))
                  }
                />
              ))
            )}
          </div>

          <label className="flex items-center gap-2">
            <Checkbox
              checked={values.active}
              onCheckedChange={(checked) =>
                setValues((current) => ({ ...current, active: checked === true }))
              }
            />
            <span>Active</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : mode === "create" ? "Create Variant" : "Save Variant"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AttributeOptionSelect({
  attribute,
  value,
  onChange,
}: {
  attribute: any;
  value: string;
  onChange: (optionId: string | null) => void;
}) {
  const optionsQuery = useAttributeOptionsQuery(attribute.id);
  const options = (optionsQuery.data?.data ?? []) as any[];

  return (
    <div className="grid gap-2 md:grid-cols-[160px_1fr] md:items-center">
      <span className="text-xs text-muted-foreground">{attribute.name}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={optionsQuery.isLoading ? "Loading..." : "Select option"} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function VariantAttributeOverrideInput({
  attribute,
  value,
  selected,
  onToggle,
  onChange,
}: {
  attribute: any;
  value: VariantAttributeOverrideValue;
  selected: boolean;
  onToggle: (checked: boolean) => void;
  onChange: (value: VariantAttributeOverrideValue) => void;
}) {
  return (
    <div className="space-y-2 border p-3">
      <label className="flex items-center gap-2">
        <Checkbox checked={selected} onCheckedChange={(checked) => onToggle(checked === true)} />
        <span>{attribute.name}</span>
        {attribute.unit && <span className="text-xs text-muted-foreground">({attribute.unit})</span>}
      </label>
      {selected && (
        <VariantAttributeOverrideValueControl
          attribute={attribute}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

function VariantAttributeOverrideValueControl({
  attribute,
  value,
  onChange,
}: {
  attribute: any;
  value: VariantAttributeOverrideValue;
  onChange: (value: VariantAttributeOverrideValue) => void;
}) {
  if (attribute.valueType === "number") {
    return (
      <div className="flex items-center gap-2">
        <Input
          inputMode="decimal"
          value={value.numberValue}
          onChange={(event) => onChange({ ...value, numberValue: event.target.value })}
        />
        {attribute.unit && <span className="text-xs text-muted-foreground">{attribute.unit}</span>}
      </div>
    );
  }

  if (attribute.valueType === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={value.booleanValue}
          onCheckedChange={(checked) => onChange({ ...value, booleanValue: checked === true })}
        />
        <span>Enabled</span>
      </label>
    );
  }

  if (attribute.valueType === "option") {
    return (
      <AttributeOptionSelect
        attribute={attribute}
        value={value.optionId}
        onChange={(optionId) => onChange({ ...value, optionId: optionId ?? "" })}
      />
    );
  }

  return (
    <Input
      value={value.textValue}
      onChange={(event) => onChange({ ...value, textValue: event.target.value })}
    />
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function initialVariantValues(variant?: any): VariantFormValues {
  const selectedOptions: Record<string, string> = {};

  for (const value of variant?.attributes ?? []) {
    selectedOptions[value.attribute.id] = value.option.id;
  }

  return {
    sku: variant?.sku ?? "",
    price: variant?.price == null ? "" : centsToAmount(variant.price),
    compareAtPrice: variant?.compareAtPrice == null ? "" : centsToAmount(variant.compareAtPrice),
    currency: variant?.currency ?? "USD",
    inventoryPolicy: variant?.inventoryPolicy ?? "deny_when_out_of_stock",
    weightGrams: variant?.weightGrams == null ? "" : String(variant.weightGrams),
    mediaUrl: variant?.mediaUrl ?? "",
    active: variant?.active ?? true,
    quantityOnHand: variant?.inventory?.quantityOnHand == null ? "0" : String(variant.inventory.quantityOnHand),
    quantityReserved:
      variant?.inventory?.quantityReserved == null ? "0" : String(variant.inventory.quantityReserved),
    lowStockThreshold:
      variant?.inventory?.lowStockThreshold == null ? "0" : String(variant.inventory.lowStockThreshold),
    selectedOptions,
    attributeOverrides:
      variant?.attributeOverrides?.map((override: any) => ({
        attributeId: override.attribute.id,
        textValue: override.value.textValue ?? "",
        numberValue: override.value.numberValue == null ? "" : String(override.value.numberValue),
        booleanValue: override.value.booleanValue ?? false,
        optionId: override.value.option?.id ?? "",
      })) ?? [],
    bundleComponents:
      variant?.bundleComponents?.map((component: any) => ({
        componentVariantId: component.componentVariantId,
        quantity: String(component.quantity ?? 1),
        componentSku: component.componentSku ?? null,
        componentProductName: component.componentProductName ?? null,
      })) ?? [],
    priceRules: variant?.prices?.map(priceRuleFromApi) ?? [],
  };
}

function emptyOverrideValue(attributeId: string): VariantAttributeOverrideValue {
  return {
    attributeId,
    textValue: "",
    numberValue: "",
    booleanValue: false,
    optionId: "",
  };
}

function validateVariant(
  values: VariantFormValues,
  attributes: any[],
  productAttributes: any[],
  productKind: string,
) {
  const errors: string[] = [];

  if (!values.sku.trim()) errors.push("SKU is required.");
  if (!/^[A-Z]{3}$/.test(values.currency.trim().toUpperCase())) {
    errors.push("Currency must be a 3-letter code.");
  }
  if (amountToCents(values.price) == null) errors.push("Price must be a valid amount.");
  if (values.compareAtPrice.trim() && amountToCents(values.compareAtPrice) == null) {
    errors.push("Compare-at price must be a valid amount.");
  }
  if (attributes.length === 0) errors.push("Assign at least one product attribute before creating variants.");
  for (const attribute of attributes) {
    if (!values.selectedOptions[attribute.id]) {
      errors.push(`Select an option for ${attribute.name}.`);
    }
  }
  for (const [label, value] of [
    ["quantity on hand", values.quantityOnHand],
    ["quantity reserved", values.quantityReserved],
    ["low stock threshold", values.lowStockThreshold],
  ]) {
    if (toOptionalInteger(value, 0) == null) errors.push(`Inventory ${label} must be 0 or greater.`);
  }
  for (const override of values.attributeOverrides) {
    if (toOptionalAttributeOverrideValue(override, productAttributes) === null) {
      errors.push("Attribute overrides must match their attribute type.");
    }
  }

  if (productKind === "bundle" && values.bundleComponents.length === 0) {
    errors.push("Bundle variants must include at least one component.");
  }

  for (const [index, rule] of values.priceRules.entries()) {
    if (amountToCents(rule.price) == null) {
      errors.push(`Price rule ${index + 1} must have a valid price.`);
    }
  }

  return errors;
}

function toVariantPayload(
  values: VariantFormValues,
  attributes: any[],
  productAttributes: any[],
  productKind: string,
) {
  const priceRules = values.priceRules
    .map(priceRuleToPayload)
    .filter((rule): rule is NonNullable<typeof rule> => rule != null);

  return {
    sku: values.sku.trim(),
    price: amountToCents(values.price)!,
    compareAtPrice: values.compareAtPrice.trim() ? amountToCents(values.compareAtPrice)! : undefined,
    currency: values.currency.trim().toUpperCase(),
    inventoryPolicy: values.inventoryPolicy,
    weightGrams: toOptionalInteger(values.weightGrams),
    mediaUrl: cleanOptional(values.mediaUrl),
    active: values.active,
    attributeOverrides: values.attributeOverrides
      .map((override) => toOptionalAttributeOverrideValue(override, productAttributes))
      .filter((override) => override != null),
    attributes: attributes.map((attribute) => ({
      attributeId: attribute.id,
      optionId: values.selectedOptions[attribute.id],
    })),
    bundleComponents:
      productKind === "bundle"
        ? values.bundleComponents.map((component, index) => ({
            componentVariantId: component.componentVariantId,
            quantity: toOptionalInteger(component.quantity, 1) ?? 1,
            sortOrder: index,
          }))
        : undefined,
    prices: priceRules,
  };
}

function toOptionalAttributeOverrideValue(value: VariantAttributeOverrideValue, attributes: any[]) {
  const attribute = attributes.find((item) => item.id === value.attributeId);

  if (attribute?.valueType === "number") {
    const numberValue = toOptionalNumber(value.numberValue);
    if (numberValue === undefined) return { attributeId: value.attributeId };
    return numberValue == null ? null : { attributeId: value.attributeId, numberValue };
  }

  if (attribute?.valueType === "boolean") {
    return { attributeId: value.attributeId, booleanValue: value.booleanValue };
  }

  if (attribute?.valueType === "option") {
    return { attributeId: value.attributeId, optionId: cleanOptional(value.optionId) };
  }

  return { attributeId: value.attributeId, textValue: cleanOptional(value.textValue) };
}

function toInventoryPayload(values: VariantFormValues) {
  return {
    quantityOnHand: toOptionalInteger(values.quantityOnHand, 0),
    quantityReserved: toOptionalInteger(values.quantityReserved, 0),
    lowStockThreshold: toOptionalInteger(values.lowStockThreshold, 0),
    inventoryPolicy: values.inventoryPolicy,
  };
}

function toOptionalNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const number = Number(trimmed);
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

function cleanOptional(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function formatMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(value / 100);
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString() : "-";
}

function buildAttributeRows(attributes: any[], attributeValues: any[]) {
  const valuesByAttributeId = new Map(
    attributeValues.map((value) => [String(value.attribute.id), value]),
  );

  return attributes.map((attribute) => {
    const existingValue = valuesByAttributeId.get(String(attribute.id));

    return (
      existingValue ?? {
        attribute,
        value: {
          textValue: null,
          numberValue: null,
          booleanValue: null,
          option: null,
        },
      }
    );
  });
}

function formatAttributeValue(value: any) {
  if (value.value.option) return value.value.option.name;
  if (value.value.textValue) return value.value.textValue;
  if (value.value.numberValue != null) {
    return value.attribute.unit
      ? `${value.value.numberValue} ${value.attribute.unit}`
      : String(value.value.numberValue);
  }
  if (value.value.booleanValue != null) return value.value.booleanValue ? "Yes" : "No";
  return "-";
}

function policyLabel(policy: string) {
  return policy === "allow_backorder" ? "Allow backorder" : "Deny when out of stock";
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={status === "active" ? "default" : status === "archived" ? "destructive" : "secondary"}
    >
      {status}
    </Badge>
  );
}
