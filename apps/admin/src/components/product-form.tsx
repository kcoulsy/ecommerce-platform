import { useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import { useAttributesQuery, useCategoriesQuery, useCollectionsQuery } from "@/hooks/use-catalog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Trash2Icon } from "lucide-react";

type ProductStatus = "draft" | "active" | "archived";

export type ProductFormPayload = {
  name: string;
  slug: string;
  description?: string;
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
  attributeIds: string[];
};

type ProductFormValues = {
  name: string;
  slug: string;
  description: string;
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
  attributeIds: string[];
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
  status: z.enum(["draft", "active", "archived"]),
  seoTitle: z.string().max(180, "SEO title must be 180 characters or less").optional(),
  seoDescription: z
    .string()
    .max(320, "SEO description must be 320 characters or less")
    .optional(),
  media: z.array(mediaSchema),
  categoryIds: z.array(z.string()),
  collectionIds: z.array(z.string()),
  attributeIds: z.array(z.string()),
});

function cleanOptional(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toInitialValues(product?: any): ProductFormValues {
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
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
    attributeIds: product?.attributes?.map((item: any) => String(item.id)) ?? [],
  };
}

function toPayload(values: ProductFormValues): ProductFormPayload {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    description: values.description.trim(),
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
    attributeIds: values.attributeIds,
  };
}

function toggleId(ids: string[], id: string, checked: boolean) {
  if (checked) {
    return ids.includes(id) ? ids : [...ids, id];
  }

  return ids.filter((value) => value !== id);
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

  const categories = (categoriesQuery.data?.data ?? []) as any[];
  const collections = (collectionsQuery.data?.data ?? []) as any[];
  const attributes = (attributesQuery.data?.data ?? []) as any[];

  const assignedCounts = useMemo(
    () => ({
      categories: values.categoryIds.length,
      collections: values.collectionIds.length,
      attributes: values.attributeIds.length,
      media: values.media.filter((item) => item.url.trim()).length,
    }),
    [values],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = toPayload(values);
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
                    onChange={(event) => setValues((current) => ({ ...current, slug: event.target.value }))}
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
          <AssignmentCard
            title={`Attributes (${assignedCounts.attributes})`}
            emptyLabel="No attributes found."
            items={attributes}
            selectedIds={values.attributeIds}
            onToggle={(id, checked) =>
              setValues((current) => ({
                ...current,
                attributeIds: toggleId(current.attributeIds, id, checked),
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
