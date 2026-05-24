import { useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  useAttributeOptionsQuery,
  useAttributesQuery,
  useCategoriesQuery,
  useCollectionsQuery,
  useProductTypesQuery,
} from "@/hooks/use-catalog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Trash2Icon } from "lucide-react";

type ProductStatus = "draft" | "active" | "archived";
type ProductKind = "physical" | "digital" | "service";

export type ProductFormPayload = {
  name: string;
  slug: string;
  description?: string;
  productTypeId?: string | null;
  kind: ProductKind;
  requiresShipping: boolean;
  trackInventory: boolean;
  status: ProductStatus;
  seoTitle?: string;
  seoDescription?: string;
  media: Array<{
    url: string;
    alt?: string;
    sortOrder: number;
  }>;
  categoryIds: string[];
  collectionIds: string[];
  attributes: ProductAttributePayload[];
  variants: ProductVariantPayload[];
};

type ProductAttributePayload = {
  attributeId: string;
  textValue?: string;
  numberValue?: number;
  booleanValue?: boolean;
  optionId?: string;
};

type ProductFormValues = {
  name: string;
  slug: string;
  description: string;
  productTypeId: string;
  kind: ProductKind;
  requiresShipping: boolean;
  trackInventory: boolean;
  status: ProductStatus;
  seoTitle: string;
  seoDescription: string;
  media: Array<{
    url: string;
    alt: string;
    sortOrder: string;
  }>;
  categoryIds: string[];
  collectionIds: string[];
  attributes: ProductAttributeFormValue[];
  defaultVariant: ProductVariantFormValue;
};

type ProductAttributeFormValue = {
  attributeId: string;
  textValue: string;
  numberValue: string;
  booleanValue: boolean;
  optionId: string;
};

type ProductVariantPayload = {
  id?: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  inventoryPolicy: "deny_when_out_of_stock" | "allow_backorder";
  weightGrams?: number;
  mediaUrl?: string;
  active: boolean;
  isDefault: boolean;
  attributes: Array<{ attributeId: string; optionId: string }>;
  attributeOverrides: ProductAttributePayload[];
  inventory: {
    quantityOnHand: number;
    quantityReserved: number;
    inventoryPolicy: "deny_when_out_of_stock" | "allow_backorder";
    lowStockThreshold: number;
  };
};

type ProductVariantFormValue = {
  id?: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  currency: string;
  inventoryPolicy: "deny_when_out_of_stock" | "allow_backorder";
  weightGrams: string;
  mediaUrl: string;
  active: boolean;
  quantityOnHand: string;
  quantityReserved: string;
  lowStockThreshold: string;
};

type ProductFormProps = {
  initialProduct?: any;
  isSubmitting?: boolean;
  submitLabel: string;
  submittingLabel: string;
  onCancel: () => void;
  onSubmit: (payload: ProductFormPayload) => Promise<void>;
};

const mediaSchema = z.object({
  url: z.string().url("Media URL must be a valid URL"),
  alt: z.string().max(240, "Alt text must be 240 characters or less").optional(),
  sortOrder: z.number().int().min(0, "Sort order must be 0 or greater"),
});

const productSchema = z.object({
  name: z.string().min(1, "Name is required").max(160, "Name must be 160 characters or less"),
  slug: z.string().min(1, "Slug is required").max(180, "Slug must be 180 characters or less"),
  description: z.string().max(10000, "Description must be 10,000 characters or less").optional(),
  productTypeId: z.string().nullable().optional(),
  kind: z.enum(["physical", "digital", "service"]),
  requiresShipping: z.boolean(),
  trackInventory: z.boolean(),
  status: z.enum(["draft", "active", "archived"]),
  seoTitle: z.string().max(180, "SEO title must be 180 characters or less").optional(),
  seoDescription: z
    .string()
    .max(320, "SEO description must be 320 characters or less")
    .optional(),
  media: z.array(mediaSchema),
  categoryIds: z.array(z.string()),
  collectionIds: z.array(z.string()),
  attributes: z.array(
    z.object({
      attributeId: z.string(),
      textValue: z.string().optional(),
      numberValue: z.number().nonnegative().optional(),
      booleanValue: z.boolean().optional(),
      optionId: z.string().optional(),
    }),
  ),
  variants: z.array(
    z.object({
      id: z.string().optional(),
      sku: z.string().min(1, "SKU is required").max(120, "SKU must be 120 characters or less"),
      price: z.number().int().min(0, "Price must be 0 or greater"),
      compareAtPrice: z.number().int().min(0).optional(),
      currency: z.string().length(3, "Currency must be a 3-letter code"),
      inventoryPolicy: z.enum(["deny_when_out_of_stock", "allow_backorder"]),
      weightGrams: z.number().int().min(0).optional(),
      mediaUrl: z.string().url().optional(),
      active: z.boolean(),
      isDefault: z.boolean(),
      attributes: z.array(z.object({ attributeId: z.string(), optionId: z.string() })),
      attributeOverrides: z.array(z.object({ attributeId: z.string() })),
      inventory: z.object({
        quantityOnHand: z.number().int().min(0),
        quantityReserved: z.number().int().min(0),
        inventoryPolicy: z.enum(["deny_when_out_of_stock", "allow_backorder"]),
        lowStockThreshold: z.number().int().min(0),
      }),
    }),
  ),
});

function cleanOptional(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toInitialValues(product?: any): ProductFormValues {
  const attributeValues = new Map<string, ProductAttributeFormValue>();

  for (const value of product?.attributeValues ?? []) {
    attributeValues.set(String(value.attribute.id), {
      attributeId: String(value.attribute.id),
      textValue: value.value.textValue ?? "",
      numberValue: value.value.numberValue == null ? "" : String(value.value.numberValue),
      booleanValue: value.value.booleanValue ?? false,
      optionId: value.value.option?.id ?? "",
    });
  }

  for (const attribute of product?.attributes ?? []) {
    const attributeId = String(attribute.id);
    if (!attributeValues.has(attributeId)) {
      attributeValues.set(attributeId, emptyAttributeValue(attributeId));
    }
  }

  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    productTypeId: product?.productType?.id ?? "",
    kind: product?.kind ?? "physical",
    requiresShipping: product?.requiresShipping ?? true,
    trackInventory: product?.trackInventory ?? true,
    status: product?.status ?? "draft",
    seoTitle: product?.seoTitle ?? "",
    seoDescription: product?.seoDescription ?? "",
    media:
      product?.media?.map((item: any, index: number) => ({
        url: item.url ?? "",
        alt: item.alt ?? "",
        sortOrder: String(item.sortOrder ?? index),
      })) ?? [],
    categoryIds: product?.categories?.map((item: any) => String(item.id)) ?? [],
    collectionIds: product?.collections?.map((item: any) => String(item.id)) ?? [],
    attributes: Array.from(attributeValues.values()),
    defaultVariant: toInitialDefaultVariant(product),
  };
}

function toPayload(values: ProductFormValues, attributeDefinitions: any[]): ProductFormPayload {
  const definitionsById = new Map(attributeDefinitions.map((attribute) => [String(attribute.id), attribute]));

  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    description: values.description.trim(),
    productTypeId: values.productTypeId || null,
    kind: values.kind,
    requiresShipping: values.requiresShipping,
    trackInventory: values.trackInventory,
    status: values.status,
    seoTitle: values.seoTitle.trim(),
    seoDescription: values.seoDescription.trim(),
    media: values.media
      .filter((item) => item.url.trim().length > 0)
      .map((item, index) => ({
        url: item.url.trim(),
        alt: cleanOptional(item.alt),
        sortOrder: item.sortOrder === "" ? index : Number(item.sortOrder),
      })),
    categoryIds: values.categoryIds,
    collectionIds: values.collectionIds,
    attributes: values.attributes.map((attribute) =>
      toAttributePayload(attribute, definitionsById.get(attribute.attributeId)),
    ),
    variants: [toDefaultVariantPayload(values.defaultVariant)],
  };
}

function toInitialDefaultVariant(product?: any): ProductVariantFormValue {
  const variant =
    product?.variants?.find((item: any) => item.isDefault) ??
    product?.variants?.find((item: any) => (item.attributes ?? []).length === 0) ??
    product?.variants?.[0];

  return {
    id: variant?.id,
    sku: variant?.sku ?? defaultSku(product?.slug ?? ""),
    price: variant?.price == null ? "0.00" : centsToAmount(variant.price),
    compareAtPrice: variant?.compareAtPrice == null ? "" : centsToAmount(variant.compareAtPrice),
    currency: variant?.currency ?? "USD",
    inventoryPolicy: variant?.inventoryPolicy ?? "deny_when_out_of_stock",
    weightGrams: variant?.weightGrams == null ? "" : String(variant.weightGrams),
    mediaUrl: variant?.mediaUrl ?? "",
    active: variant?.active ?? true,
    quantityOnHand:
      variant?.inventory?.quantityOnHand == null ? "0" : String(variant.inventory.quantityOnHand),
    quantityReserved:
      variant?.inventory?.quantityReserved == null ? "0" : String(variant.inventory.quantityReserved),
    lowStockThreshold:
      variant?.inventory?.lowStockThreshold == null ? "0" : String(variant.inventory.lowStockThreshold),
  };
}

function toDefaultVariantPayload(value: ProductVariantFormValue): ProductVariantPayload {
  return {
    id: value.id,
    sku: value.sku.trim(),
    price: amountToCents(value.price) ?? 0,
    compareAtPrice: value.compareAtPrice.trim() ? amountToCents(value.compareAtPrice) ?? undefined : undefined,
    currency: value.currency.trim().toUpperCase(),
    inventoryPolicy: value.inventoryPolicy,
    weightGrams: toOptionalInteger(value.weightGrams) ?? undefined,
    mediaUrl: cleanOptional(value.mediaUrl),
    active: value.active,
    isDefault: true,
    attributes: [],
    attributeOverrides: [],
    inventory: {
      quantityOnHand: toOptionalInteger(value.quantityOnHand, 0) ?? 0,
      quantityReserved: toOptionalInteger(value.quantityReserved, 0) ?? 0,
      inventoryPolicy: value.inventoryPolicy,
      lowStockThreshold: toOptionalInteger(value.lowStockThreshold, 0) ?? 0,
    },
  };
}

function toAttributePayload(attribute: ProductAttributeFormValue, definition: any): ProductAttributePayload {
  if (definition?.valueType === "number") {
    return {
      attributeId: attribute.attributeId,
      numberValue: attribute.numberValue.trim() ? Number(attribute.numberValue) : undefined,
    };
  }

  if (definition?.valueType === "boolean") {
    return { attributeId: attribute.attributeId, booleanValue: attribute.booleanValue };
  }

  if (definition?.valueType === "option") {
    return { attributeId: attribute.attributeId, optionId: cleanOptional(attribute.optionId) };
  }

  return { attributeId: attribute.attributeId, textValue: cleanOptional(attribute.textValue) };
}

function emptyAttributeValue(attributeId: string): ProductAttributeFormValue {
  return {
    attributeId,
    textValue: "",
    numberValue: "",
    booleanValue: false,
    optionId: "",
  };
}

function toggleId(ids: string[], id: string, checked: boolean) {
  if (checked) {
    return ids.includes(id) ? ids : [...ids, id];
  }

  return ids.filter((value) => value !== id);
}

function amountToCents(value: string) {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

function centsToAmount(value: number) {
  return (value / 100).toFixed(2);
}

function toOptionalInteger(value: string, fallback?: number) {
  const trimmed = value.trim();
  if (!trimmed && fallback !== undefined) return fallback;
  if (!trimmed) return undefined;
  const number = Number(trimmed);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

function defaultSku(slug: string) {
  return slug
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

function validateDefaultVariant(value: ProductVariantFormValue) {
  const errors: string[] = [];
  if (!value.sku.trim()) errors.push("Default SKU is required.");
  if (amountToCents(value.price) == null) errors.push("Price must be a valid amount.");
  if (value.compareAtPrice.trim() && amountToCents(value.compareAtPrice) == null) {
    errors.push("Compare-at price must be a valid amount.");
  }
  if (!/^[A-Z]{3}$/.test(value.currency.trim().toUpperCase())) {
    errors.push("Currency must be a 3-letter code.");
  }
  for (const [label, currentValue] of [
    ["weight", value.weightGrams],
    ["quantity on hand", value.quantityOnHand],
    ["quantity reserved", value.quantityReserved],
    ["low stock threshold", value.lowStockThreshold],
  ]) {
    if (toOptionalInteger(currentValue, label === "weight" ? undefined : 0) == null) {
      errors.push(`${label} must be 0 or greater.`);
    }
  }
  return errors;
}

export function ProductForm({
  initialProduct,
  isSubmitting = false,
  submitLabel,
  submittingLabel,
  onCancel,
  onSubmit,
}: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(() => toInitialValues(initialProduct));
  const [errors, setErrors] = useState<string[]>([]);
  const categoriesQuery = useCategoriesQuery();
  const collectionsQuery = useCollectionsQuery();
  const attributesQuery = useAttributesQuery();
  const productTypesQuery = useProductTypesQuery();

  const categories = (categoriesQuery.data?.data ?? []) as any[];
  const collections = (collectionsQuery.data?.data ?? []) as any[];
  const attributes = (attributesQuery.data?.data ?? []) as any[];
  const productTypes = (productTypesQuery.data?.data ?? []) as any[];
  const selectedProductType = productTypes.find((type) => String(type.id) === values.productTypeId);
  const productTypeAttributes =
    selectedProductType?.attributes?.map((assignment: any) => ({
      ...assignment.attribute,
      required: assignment.required || assignment.attribute.required,
      sortOrder: assignment.sortOrder,
    })) ?? attributes;

  const assignedCounts = useMemo(
    () => ({
      categories: values.categoryIds.length,
      collections: values.collectionIds.length,
      attributes: values.attributes.length,
      media: values.media.filter((item) => item.url.trim()).length,
    }),
    [values],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountErrors = validateDefaultVariant(values.defaultVariant);
    if (amountErrors.length > 0) {
      setErrors(amountErrors);
      return;
    }

    const payload = toPayload(values, attributes);
    const result = productSchema.safeParse(payload);

    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message));
      return;
    }

    setErrors([]);
    await onSubmit(result.data);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.length > 0 && (
        <Card size="sm" className="border border-destructive/30 bg-destructive/5">
          <CardContent className="space-y-1 text-destructive">
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Product Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={values.name}
                    onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    value={values.slug}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        slug: event.target.value,
                        defaultVariant: {
                          ...current.defaultVariant,
                          sku: current.defaultVariant.sku ? current.defaultVariant.sku : defaultSku(event.target.value),
                        },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={values.description}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, description: event.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="productType">Product Type</Label>
                  <Select
                    value={values.productTypeId || "__none"}
                    onValueChange={(nextProductTypeId) => {
                      const productTypeId = nextProductTypeId ?? "__none";
                      const selected =
                        productTypeId === "__none"
                          ? undefined
                          : productTypes.find((type) => String(type.id) === productTypeId);
                      setValues((current) => ({
                        ...current,
                        productTypeId: productTypeId === "__none" ? "" : productTypeId,
                        kind: selected?.kind ?? current.kind,
                        attributes:
                          selected?.attributes?.map((assignment: any) =>
                            current.attributes.find(
                              (value) => value.attributeId === String(assignment.attribute.id),
                            ) ?? emptyAttributeValue(String(assignment.attribute.id)),
                          ) ?? current.attributes,
                      }));
                    }}
                  >
                    <SelectTrigger id="productType" className="w-full">
                      <SelectValue placeholder="Select product type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">No product type</SelectItem>
                      {productTypes.map((productType) => (
                        <SelectItem key={productType.id} value={String(productType.id)}>
                          {productType.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kind">Kind</Label>
                  <Select
                    value={values.kind}
                    onValueChange={(kind) =>
                      setValues((current) => ({
                        ...current,
                        kind: kind as ProductKind,
                        requiresShipping: kind === "physical" ? current.requiresShipping : false,
                        trackInventory: kind === "service" ? false : current.trackInventory,
                      }))
                    }
                  >
                    <SelectTrigger id="kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="physical">Physical</SelectItem>
                      <SelectItem value="digital">Digital</SelectItem>
                      <SelectItem value="service">Service</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={values.requiresShipping}
                    onCheckedChange={(checked) =>
                      setValues((current) => ({ ...current, requiresShipping: checked === true }))
                    }
                  />
                  <span>Requires shipping</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={values.trackInventory}
                    onCheckedChange={(checked) =>
                      setValues((current) => ({ ...current, trackInventory: checked === true }))
                    }
                  />
                  <span>Track inventory</span>
                </label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={values.status}
                  onValueChange={(status) =>
                    setValues((current) => ({ ...current, status: status as ProductStatus }))
                  }
                >
                  <SelectTrigger id="status" className="w-full md:w-48">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <DefaultVariantCard
            value={values.defaultVariant}
            trackInventory={values.trackInventory}
            onChange={(defaultVariant) =>
              setValues((current) => ({ ...current, defaultVariant }))
            }
          />

          <Card>
            <CardHeader>
              <CardTitle>SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="seoTitle">SEO Title</Label>
                <Input
                  id="seoTitle"
                  value={values.seoTitle}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, seoTitle: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seoDescription">SEO Description</Label>
                <Textarea
                  id="seoDescription"
                  className="min-h-20"
                  value={values.seoDescription}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, seoDescription: event.target.value }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Media ({assignedCounts.media})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {values.media.map((item, index) => (
                <div key={index} className="grid gap-2 border p-3 md:grid-cols-[1fr_1fr_90px_auto]">
                  <div className="space-y-2">
                    <Label htmlFor={`media-url-${index}`}>URL</Label>
                    <Input
                      id={`media-url-${index}`}
                      value={item.url}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          media: current.media.map((media, mediaIndex) =>
                            mediaIndex === index ? { ...media, url: event.target.value } : media,
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`media-alt-${index}`}>Alt Text</Label>
                    <Input
                      id={`media-alt-${index}`}
                      value={item.alt}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          media: current.media.map((media, mediaIndex) =>
                            mediaIndex === index ? { ...media, alt: event.target.value } : media,
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`media-sort-${index}`}>Sort</Label>
                    <Input
                      id={`media-sort-${index}`}
                      type="number"
                      min={0}
                      value={item.sortOrder}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          media: current.media.map((media, mediaIndex) =>
                            mediaIndex === index
                              ? { ...media, sortOrder: event.target.value }
                              : media,
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setValues((current) => ({
                          ...current,
                          media: current.media.filter((_, mediaIndex) => mediaIndex !== index),
                        }))
                      }
                    >
                      <Trash2Icon />
                      <span className="sr-only">Remove media</span>
                    </Button>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setValues((current) => ({
                    ...current,
                    media: [...current.media, { url: "", alt: "", sortOrder: String(current.media.length) }],
                  }))
                }
              >
                Add Media
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <AssignmentCard
            title={`Categories (${assignedCounts.categories})`}
            emptyLabel="No categories found."
            items={categories}
            selectedIds={values.categoryIds}
            onToggle={(id, checked) =>
              setValues((current) => ({
                ...current,
                categoryIds: toggleId(current.categoryIds, id, checked),
              }))
            }
          />
          <AssignmentCard
            title={`Collections (${assignedCounts.collections})`}
            emptyLabel="No collections found."
            items={collections}
            selectedIds={values.collectionIds}
            onToggle={(id, checked) =>
              setValues((current) => ({
                ...current,
                collectionIds: toggleId(current.collectionIds, id, checked),
              }))
            }
          />
          <AttributeValuesCard
            title={`Dynamic Attributes (${assignedCounts.attributes})`}
            attributes={productTypeAttributes}
            values={values.attributes}
            onToggle={(attributeId, checked) =>
              setValues((current) => ({
                ...current,
                attributes: checked
                  ? current.attributes.some((value) => value.attributeId === attributeId)
                    ? current.attributes
                    : [...current.attributes, emptyAttributeValue(attributeId)]
                  : current.attributes.filter((value) => value.attributeId !== attributeId),
              }))
            }
            onChange={(attributeId, nextValue) =>
              setValues((current) => ({
                ...current,
                attributes: current.attributes.map((value) =>
                  value.attributeId === attributeId ? nextValue : value,
                ),
              }))
            }
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function AssignmentCard({
  title,
  emptyLabel,
  items,
  selectedIds,
  onToggle,
}: {
  title: string;
  emptyLabel: string;
  items: any[];
  selectedIds: string[];
  onToggle: (id: string, checked: boolean) => void;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <p className="text-muted-foreground">{emptyLabel}</p>
        ) : (
          items.map((item) => (
            <label key={item.id} className="flex items-center gap-2">
              <Checkbox
                checked={selectedIds.includes(String(item.id))}
                onCheckedChange={(checked) => onToggle(String(item.id), checked === true)}
              />
              <span className="min-w-0 truncate">{item.name}</span>
            </label>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function DefaultVariantCard({
  value,
  trackInventory,
  onChange,
}: {
  value: ProductVariantFormValue;
  trackInventory: boolean;
  onChange: (value: ProductVariantFormValue) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sellable</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="default-sku">Default SKU</Label>
            <Input
              id="default-sku"
              value={value.sku}
              onChange={(event) => onChange({ ...value, sku: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-price">Price</Label>
            <Input
              id="default-price"
              inputMode="decimal"
              value={value.price}
              onChange={(event) => onChange({ ...value, price: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-currency">Currency</Label>
            <Input
              id="default-currency"
              maxLength={3}
              value={value.currency}
              onChange={(event) => onChange({ ...value, currency: event.target.value.toUpperCase() })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-compare">Compare At</Label>
            <Input
              id="default-compare"
              inputMode="decimal"
              value={value.compareAtPrice}
              onChange={(event) => onChange({ ...value, compareAtPrice: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-weight">Weight Grams</Label>
            <Input
              id="default-weight"
              type="number"
              min={0}
              value={value.weightGrams}
              onChange={(event) => onChange({ ...value, weightGrams: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-policy">Inventory Policy</Label>
            <Select
              value={value.inventoryPolicy}
              onValueChange={(inventoryPolicy) =>
                onChange({
                  ...value,
                  inventoryPolicy: inventoryPolicy as ProductVariantFormValue["inventoryPolicy"],
                })
              }
            >
              <SelectTrigger id="default-policy" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="deny_when_out_of_stock">Deny when out of stock</SelectItem>
                <SelectItem value="allow_backorder">Allow backorder</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {trackInventory && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="default-on-hand">Quantity On Hand</Label>
              <Input
                id="default-on-hand"
                type="number"
                min={0}
                value={value.quantityOnHand}
                onChange={(event) => onChange({ ...value, quantityOnHand: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="default-reserved">Quantity Reserved</Label>
              <Input
                id="default-reserved"
                type="number"
                min={0}
                value={value.quantityReserved}
                onChange={(event) => onChange({ ...value, quantityReserved: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="default-low-stock">Low Stock Threshold</Label>
              <Input
                id="default-low-stock"
                type="number"
                min={0}
                value={value.lowStockThreshold}
                onChange={(event) => onChange({ ...value, lowStockThreshold: event.target.value })}
              />
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={value.active}
            onCheckedChange={(checked) => onChange({ ...value, active: checked === true })}
          />
          <span>Sellable variant active</span>
        </label>
      </CardContent>
    </Card>
  );
}

function AttributeValuesCard({
  title,
  attributes,
  values,
  onToggle,
  onChange,
}: {
  title: string;
  attributes: any[];
  values: ProductAttributeFormValue[];
  onToggle: (attributeId: string, checked: boolean) => void;
  onChange: (attributeId: string, value: ProductAttributeFormValue) => void;
}) {
  const valuesByAttributeId = new Map(values.map((value) => [value.attributeId, value]));

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {attributes.length === 0 ? (
          <p className="text-muted-foreground">Create attributes first to add product-specific values.</p>
        ) : (
          attributes.map((attribute) => {
            const attributeId = String(attribute.id);
            const value = valuesByAttributeId.get(attributeId) ?? emptyAttributeValue(attributeId);
            const selected = valuesByAttributeId.has(attributeId);

            return (
              <div key={attribute.id} className="space-y-2 border p-3">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={selected}
                    onCheckedChange={(checked) => onToggle(attributeId, checked === true)}
                  />
                  <span className="min-w-0 truncate">{attribute.name}</span>
                  {attribute.unit && (
                    <span className="text-xs text-muted-foreground">({attribute.unit})</span>
                  )}
                </label>
                {selected && (
                  <AttributeValueInput
                    attribute={attribute}
                    value={value}
                    onChange={(nextValue) => onChange(attributeId, nextValue)}
                  />
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function AttributeValueInput({
  attribute,
  value,
  onChange,
}: {
  attribute: any;
  value: ProductAttributeFormValue;
  onChange: (value: ProductAttributeFormValue) => void;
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
      <AttributeOptionValueSelect
        attributeId={String(attribute.id)}
        value={value.optionId}
        onChange={(optionId) => onChange({ ...value, optionId })}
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

function AttributeOptionValueSelect({
  attributeId,
  value,
  onChange,
}: {
  attributeId: string;
  value: string;
  onChange: (optionId: string) => void;
}) {
  const optionsQuery = useAttributeOptionsQuery(attributeId);
  const options = (optionsQuery.data?.data ?? []) as any[];

  return (
    <Select
      value={value || "__none"}
      onValueChange={(optionId) => onChange(optionId === "__none" || optionId == null ? "" : optionId)}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={optionsQuery.isLoading ? "Loading..." : "Select option"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__none">No value</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={String(option.id)}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
