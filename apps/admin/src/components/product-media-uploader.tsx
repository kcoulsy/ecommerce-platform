import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { CameraIcon, ChevronDownIcon, ChevronUpIcon, ImagePlusIcon, LinkIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUploadProductMediaMutation } from "@/hooks/use-products";
import { cn } from "@/lib/utils";

export type ProductMediaFormValue = {
  url: string;
  alt: string;
  sortOrder: string;
};

type ProductMediaUploaderProps = {
  media: ProductMediaFormValue[];
  onChange: (media: ProductMediaFormValue[]) => void;
  onUploadingChange?: (isUploading: boolean) => void;
};

export function ProductMediaUploader({ media, onChange, onUploadingChange }: ProductMediaUploaderProps) {
  const upload = useUploadProductMediaMutation();
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [altDraft, setAltDraft] = useState("");
  const [activeUploads, setActiveUploads] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const isUploading = activeUploads > 0 || upload.isPending;

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) {
      toast.error("Choose an image file");
      return;
    }

    let nextMedia = [...media];

    for (const file of files) {
      setActiveUploads((count) => count + 1);
      try {
        const result = await upload.mutateAsync(file);
        nextMedia = [
          ...nextMedia,
          {
            url: result.data.url,
            alt: file.name.replace(/\.[^.]+$/, ""),
            sortOrder: String(nextMedia.length),
          },
        ];
        onChange(nextMedia);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Failed to upload ${file.name}`);
      } finally {
        setActiveUploads((count) => Math.max(0, count - 1));
      }
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files?.length) return;
    void uploadFiles(files);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      void uploadFiles(event.dataTransfer.files);
    }
  }

  function updateMedia(index: number, patch: Partial<ProductMediaFormValue>) {
    onChange(media.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  function removeMedia(index: number) {
    onChange(
      media
        .filter((_, itemIndex) => itemIndex !== index)
        .map((item, itemIndex) => ({ ...item, sortOrder: String(itemIndex) })),
    );
  }

  function moveMedia(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= media.length) return;
    const next = [...media];
    const current = next[index];
    const target = next[targetIndex];
    if (!current || !target) return;
    next[index] = target;
    next[targetIndex] = current;
    onChange(next.map((item, itemIndex) => ({ ...item, sortOrder: String(itemIndex) })));
  }

  function addUrlMedia() {
    const url = urlDraft.trim();
    if (!url) {
      toast.error("Enter an image URL");
      return;
    }

    try {
      new URL(url);
    } catch {
      toast.error("Enter a valid image URL");
      return;
    }

    onChange([
      ...media,
      {
        url,
        alt: altDraft.trim(),
        sortOrder: String(media.length),
      },
    ]);
    setUrlDraft("");
    setAltDraft("");
    setShowUrlForm(false);
  }

  const filledMedia = media.filter((item) => item.url.trim());

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-md border border-dashed p-6 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/20",
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <ImagePlusIcon className="size-8 text-muted-foreground" />
        <div className="space-y-1">
          <p className="text-sm font-medium">Drag and drop images here</p>
          <p className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10MB</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={isUploading} onClick={() => fileInputRef.current?.click()}>
            Upload images
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={isUploading} onClick={() => cameraInputRef.current?.click()}>
            <CameraIcon className="size-3.5" />
            Take photo
          </Button>
        </div>
        {isUploading ? <p className="text-xs text-muted-foreground">Uploading...</p> : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      {filledMedia.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {media.map((item, index) => {
            if (!item.url.trim()) return null;
            return (
              <div key={`${item.url}-${index}`} className="group relative overflow-hidden rounded-md border bg-card">
                <img src={item.url} alt={item.alt || "Product image"} className="aspect-square w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-background/90 p-1">
                  <div className="flex gap-0.5">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={index === 0}
                      onClick={() => moveMedia(index, -1)}
                    >
                      <ChevronUpIcon className="size-3.5" />
                      <span className="sr-only">Move up</span>
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={index === media.length - 1}
                      onClick={() => moveMedia(index, 1)}
                    >
                      <ChevronDownIcon className="size-3.5" />
                      <span className="sr-only">Move down</span>
                    </Button>
                  </div>
                  <Button type="button" size="icon-sm" variant="ghost" onClick={() => removeMedia(index)}>
                    <Trash2Icon className="size-3.5" />
                    <span className="sr-only">Remove</span>
                  </Button>
                </div>
                <div className="space-y-1 p-2">
                  <Label htmlFor={`media-alt-${index}`} className="sr-only">
                    Alt text
                  </Label>
                  <Input
                    id={`media-alt-${index}`}
                    value={item.alt}
                    placeholder="Alt text"
                    className="h-8 text-xs"
                    onChange={(event) => updateMedia(index, { alt: event.target.value })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowUrlForm((current) => !current)}>
          <LinkIcon className="size-3.5" />
          {showUrlForm ? "Hide URL form" : "Add image from URL"}
        </Button>
        {showUrlForm ? (
          <div className="mt-3 grid gap-3 rounded-md border p-3 md:grid-cols-[1fr_1fr_auto]">
            <div className="space-y-2">
              <Label htmlFor="media-url-draft">Image URL</Label>
              <Input
                id="media-url-draft"
                value={urlDraft}
                onChange={(event) => setUrlDraft(event.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="media-alt-draft">Alt text</Label>
              <Input
                id="media-alt-draft"
                value={altDraft}
                onChange={(event) => setAltDraft(event.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button type="button" variant="outline" onClick={addUrlMedia}>
                Add URL
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
