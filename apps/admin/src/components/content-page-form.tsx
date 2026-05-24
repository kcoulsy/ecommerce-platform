import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import type * as React from "react";
import { useMemo, useState } from "react";
import { MediaPicker } from "@/components/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ContentBlockInput, ContentBlockType, ContentPage, ContentPagePayload } from "@/hooks/use-content";

type DraftBlock = ContentBlockInput & { localId: string };

type ContentPageFormProps = {
  defaultValue?: ContentPage;
  isPending?: boolean;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (payload: ContentPagePayload) => Promise<void>;
};

const blockLabels: Record<ContentBlockType, string> = {
  media: "Media",
  media_grid: "Media Grid",
  carousel: "Carousel",
};

export function ContentPageForm({
  defaultValue,
  isPending = false,
  submitLabel,
  pendingLabel,
  onSubmit,
}: ContentPageFormProps) {
  const [title, setTitle] = useState(defaultValue?.title ?? "");
  const [slug, setSlug] = useState(defaultValue?.slug ?? "");
  const [status, setStatus] = useState<ContentPage["status"]>(defaultValue?.status ?? "draft");
  const [seoTitle, setSeoTitle] = useState(defaultValue?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(defaultValue?.seoDescription ?? "");
  const [blocks, setBlocks] = useState<DraftBlock[]>(
    () =>
      defaultValue?.blocks.map((block) => ({
        localId: block.id,
        type: block.type,
        sortOrder: block.sortOrder,
        config: block.config,
      })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);

  const canSubmit = title.trim() && slug.trim();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const validationError = validateBlocks(blocks);
    if (validationError) {
      setError(validationError);
      return;
    }

    await onSubmit({
      title: title.trim(),
      slug: slug.trim(),
      status,
      seoTitle: nullableText(seoTitle),
      seoDescription: nullableText(seoDescription),
      blocks: blocks.map((block, index) => ({
        type: block.type,
        sortOrder: index,
        config: cleanConfig(block.config),
      })),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <div className="grid gap-4 rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <TextField
            id="title"
            label="Title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (!slug || slug === slugify(title)) setSlug(slugify(event.target.value));
            }}
          />
          <TextField id="slug" label="Slug" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} />
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as ContentPage["status"])}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Blocks</h2>
            <div className="flex flex-wrap gap-2">
              <AddBlockButton type="media" onAdd={addBlock} />
              <AddBlockButton type="media_grid" onAdd={addBlock} />
              <AddBlockButton type="carousel" onAdd={addBlock} />
            </div>
          </div>

          {blocks.length === 0 ? (
            <div className="border bg-card p-8 text-center text-xs text-muted-foreground ring-1 ring-foreground/10">
              Add a block to start building this page.
            </div>
          ) : null}

          {blocks.map((block, index) => (
            <BlockEditor
              key={block.localId}
              block={block}
              index={index}
              total={blocks.length}
              onChange={(next) => updateBlock(block.localId, next)}
              onMove={(direction) => moveBlock(index, direction)}
              onRemove={() => setBlocks((current) => current.filter((item) => item.localId !== block.localId))}
            />
          ))}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="grid gap-4 rounded-none border bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-sm font-semibold">SEO</h2>
          <TextField id="seoTitle" label="SEO Title" value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} />
          <div className="space-y-2">
            <Label htmlFor="seoDescription">SEO Description</Label>
            <Textarea
              id="seoDescription"
              value={seoDescription}
              onChange={(event) => setSeoDescription(event.target.value)}
              rows={4}
            />
          </div>
        </div>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        <Button type="submit" disabled={!canSubmit || isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </aside>
    </form>
  );

  function addBlock(type: ContentBlockType) {
    setBlocks((current) => [
      ...current,
      {
        localId: crypto.randomUUID(),
        type,
        sortOrder: current.length,
        config:
          type === "media"
            ? { mediaAssetId: null }
            : type === "media_grid"
              ? { mediaAssetIds: [] }
              : { slides: [] },
      },
    ]);
  }

  function updateBlock(localId: string, next: DraftBlock) {
    setBlocks((current) => current.map((block) => (block.localId === localId ? next : block)));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      const [block] = next.splice(index, 1);
      next.splice(nextIndex, 0, block);
      return next;
    });
  }
}

function BlockEditor({
  block,
  index,
  total,
  onChange,
  onMove,
  onRemove,
}: {
  block: DraftBlock;
  index: number;
  total: number;
  onChange: (block: DraftBlock) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const title = useMemo(() => block.config.title ?? "", [block.config.title]);

  return (
    <div className="space-y-4 border bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{blockLabels[block.type]}</h3>
          <p className="text-xs text-muted-foreground">Block {index + 1}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" size="icon" variant="outline" disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUpIcon className="size-4" />
            <span className="sr-only">Move up</span>
          </Button>
          <Button type="button" size="icon" variant="outline" disabled={index === total - 1} onClick={() => onMove(1)}>
            <ArrowDownIcon className="size-4" />
            <span className="sr-only">Move down</span>
          </Button>
          <Button type="button" size="icon" variant="destructive" onClick={onRemove}>
            <Trash2Icon className="size-4" />
            <span className="sr-only">Remove</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          id={`${block.localId}-title`}
          label="Title"
          value={title}
          onChange={(event) => onChange(setConfig(block, { title: event.target.value }))}
        />
        <TextField
          id={`${block.localId}-link-label`}
          label="Link Label"
          value={block.config.linkLabel ?? ""}
          onChange={(event) => onChange(setConfig(block, { linkLabel: event.target.value }))}
        />
        <TextField
          id={`${block.localId}-link-href`}
          label="Link Href"
          value={block.config.linkHref ?? ""}
          onChange={(event) => onChange(setConfig(block, { linkHref: event.target.value }))}
        />
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor={`${block.localId}-body`}>Body</Label>
          <Textarea
            id={`${block.localId}-body`}
            value={block.config.body ?? ""}
            onChange={(event) => onChange(setConfig(block, { body: event.target.value }))}
            rows={3}
          />
        </div>
      </div>

      {block.type === "media" ? <MediaBlockFields block={block} onChange={onChange} /> : null}
      {block.type === "media_grid" ? <MediaGridFields block={block} onChange={onChange} /> : null}
      {block.type === "carousel" ? <CarouselFields block={block} onChange={onChange} /> : null}
    </div>
  );
}

function MediaBlockFields({ block, onChange }: { block: DraftBlock; onChange: (block: DraftBlock) => void }) {
  return (
    <div className="flex items-center justify-between border-t pt-4">
      <p className="truncate text-xs text-muted-foreground">Selected: {block.config.mediaAssetId ?? "None"}</p>
      <MediaPicker
        selectedId={block.config.mediaAssetId}
        onSelect={(asset) => onChange(setConfig(block, { mediaAssetId: asset.id }))}
      />
    </div>
  );
}

function MediaGridFields({ block, onChange }: { block: DraftBlock; onChange: (block: DraftBlock) => void }) {
  const ids = block.config.mediaAssetIds ?? [];
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{ids.length} selected</p>
        <MediaPicker
          label="Add media"
          onSelect={(asset) => onChange(setConfig(block, { mediaAssetIds: [...ids, asset.id] }))}
        />
      </div>
      <SelectedIdList
        ids={ids}
        onRemove={(id) => onChange(setConfig(block, { mediaAssetIds: ids.filter((item) => item !== id) }))}
      />
    </div>
  );
}

function CarouselFields({ block, onChange }: { block: DraftBlock; onChange: (block: DraftBlock) => void }) {
  const slides = block.config.slides ?? [];
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{slides.length} slides</p>
        <MediaPicker
          label="Add slide"
          onSelect={(asset) =>
            onChange(setConfig(block, { slides: [...slides, { mediaAssetId: asset.id }] }))
          }
        />
      </div>
      <div className="space-y-3">
        {slides.map((slide, index) => (
          <div key={`${slide.mediaAssetId}-${index}`} className="grid gap-2 border p-3 md:grid-cols-2">
            <p className="truncate text-xs text-muted-foreground md:col-span-2">{slide.mediaAssetId}</p>
            <Input
              value={slide.title ?? ""}
              placeholder="Slide title"
              onChange={(event) => updateSlide(index, { title: event.target.value })}
            />
            <Input
              value={slide.linkHref ?? ""}
              placeholder="Slide link href"
              onChange={(event) => updateSlide(index, { linkHref: event.target.value })}
            />
            <Textarea
              value={slide.body ?? ""}
              placeholder="Slide body"
              rows={2}
              className="md:col-span-2"
              onChange={(event) => updateSlide(index, { body: event.target.value })}
            />
            <Button type="button" size="sm" variant="outline" onClick={() => removeSlide(index)}>
              Remove slide
            </Button>
          </div>
        ))}
      </div>
    </div>
  );

  function updateSlide(index: number, patch: Partial<NonNullable<ContentBlockInput["config"]["slides"]>[number]>) {
    onChange(
      setConfig(block, {
        slides: slides.map((slide, slideIndex) => (slideIndex === index ? { ...slide, ...patch } : slide)),
      }),
    );
  }

  function removeSlide(index: number) {
    onChange(setConfig(block, { slides: slides.filter((_, slideIndex) => slideIndex !== index) }));
  }
}

function SelectedIdList({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  if (ids.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {ids.map((id) => (
        <span key={id} className="inline-flex items-center gap-2 border px-2 py-1 text-xs">
          {id}
          <button type="button" onClick={() => onRemove(id)} className="text-muted-foreground hover:text-destructive">
            <Trash2Icon className="size-3" />
            <span className="sr-only">Remove media</span>
          </button>
        </span>
      ))}
    </div>
  );
}

function AddBlockButton({ type, onAdd }: { type: ContentBlockType; onAdd: (type: ContentBlockType) => void }) {
  return (
    <Button type="button" size="sm" variant="outline" onClick={() => onAdd(type)}>
      <PlusIcon className="size-4" />
      {blockLabels[type]}
    </Button>
  );
}

function TextField(props: React.ComponentProps<typeof Input> & { id: string; label: string }) {
  const { id, label, ...inputProps } = props;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...inputProps} />
    </div>
  );
}

function setConfig(block: DraftBlock, patch: Partial<ContentBlockInput["config"]>): DraftBlock {
  return { ...block, config: { ...block.config, ...patch } };
}

function validateBlocks(blocks: DraftBlock[]) {
  for (const block of blocks) {
    if (block.type === "media" && !block.config.mediaAssetId) return "Media blocks require a selected media asset.";
    if (block.type === "media_grid" && (block.config.mediaAssetIds?.length ?? 0) === 0) {
      return "Media grid blocks require at least one selected media asset.";
    }
    if (block.type === "carousel" && (block.config.slides?.length ?? 0) === 0) {
      return "Carousel blocks require at least one slide.";
    }
  }

  return null;
}

function cleanConfig(config: ContentBlockInput["config"]) {
  return {
    ...config,
    title: nullableText(config.title ?? ""),
    body: nullableText(config.body ?? ""),
    linkLabel: nullableText(config.linkLabel ?? ""),
    linkHref: nullableText(config.linkHref ?? ""),
    slides: config.slides?.map((slide) => ({
      ...slide,
      title: nullableText(slide.title ?? ""),
      body: nullableText(slide.body ?? ""),
      linkLabel: nullableText(slide.linkLabel ?? ""),
      linkHref: nullableText(slide.linkHref ?? ""),
    })),
  };
}

function nullableText(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
