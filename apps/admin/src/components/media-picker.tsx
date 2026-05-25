import type * as React from "react";
import { useState } from "react";
import { ImageIcon, SearchIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  desktopFile,
  type MediaAsset,
  useMediaAssetsQuery,
  useUploadMediaAssetMutation,
} from "@/hooks/use-content";

type MediaPickerProps = {
  label?: string;
  selectedId?: string | null;
  onSelect: (asset: MediaAsset) => void;
};

export function MediaPicker({ label = "Select media", selectedId, onSelect }: MediaPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data, status } = useMediaAssetsQuery(query);
  const assets = data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" size="sm" variant="outline" />}>{label}</DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Media Library</DialogTitle>
          <DialogDescription>Select a reusable image or video.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="library">
          <TabsList>
            <TabsTrigger value="library">Library</TabsTrigger>
            <TabsTrigger value="upload">
              <UploadIcon className="size-3.5" />
              Upload
            </TabsTrigger>
          </TabsList>
          <TabsContent value="library" className="space-y-3">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-2 top-2 size-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search media"
                className="pl-8"
              />
            </div>
            <div className="grid max-h-[440px] grid-cols-2 gap-3 overflow-y-auto md:grid-cols-4">
              {status === "pending"
                ? Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="aspect-square" />)
                : null}
              {status === "success" && assets.length === 0 ? (
                <p className="col-span-full py-8 text-center text-xs text-muted-foreground">No media assets found.</p>
              ) : null}
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    setOpen(false);
                  }}
                  className={[
                    "border bg-card p-2 text-left ring-1 ring-foreground/10 transition-colors hover:bg-accent",
                    selectedId === asset.id ? "border-primary" : "border-border",
                  ].join(" ")}
                >
                  <MediaPreview asset={asset} />
                  <span className="mt-2 block truncate text-xs font-medium">{asset.title}</span>
                </button>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="upload">
            <UploadMediaForm
              onCancel={() => setOpen(false)}
              onUploaded={(asset) => {
                onSelect(asset);
                setOpen(false);
              }}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export function UploadMediaForm({
  onCancel,
  onUploaded,
}: {
  onCancel?: () => void;
  onUploaded?: (asset: MediaAsset) => void;
}) {
  const [title, setTitle] = useState("");
  const [alt, setAlt] = useState("");
  const [desktop, setDesktop] = useState<File | null>(null);
  const [mobile, setMobile] = useState<File | null>(null);
  const [formKey, setFormKey] = useState(0);
  const upload = useUploadMediaAssetMutation();

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!desktop) {
      toast.error("Desktop media is required");
      return;
    }

    const formData = new FormData();
    formData.set("title", title);
    formData.set("alt", alt);
    formData.set("desktop", desktop);
    if (mobile) formData.set("mobile", mobile);

    try {
      const result = await upload.mutateAsync(formData);
      toast.success("Media uploaded");
      setTitle("");
      setAlt("");
      setDesktop(null);
      setMobile(null);
      setFormKey((current) => current + 1);
      onUploaded?.(result.data);
    } catch {
      toast.error("Failed to upload media");
    }
  }

  return (
    <form onSubmit={handleUpload} className="grid gap-4">
      <MediaTextField
        id="media-title"
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <MediaTextField id="media-alt" label="Alt Text" value={alt} onChange={(event) => setAlt(event.target.value)} />
      <FileField key={`desktop-${formKey}`} id="desktop-file" label="Desktop File" onChange={setDesktop} />
      <FileField key={`mobile-${formKey}`} id="mobile-file" label="Mobile File" onChange={setMobile} />
      <DialogFooter>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={upload.isPending}>
          {upload.isPending ? "Uploading..." : "Upload"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MediaPreview({ asset }: { asset: MediaAsset }) {
  const file = desktopFile(asset);

  if (!file) {
    return (
      <div className="flex aspect-square items-center justify-center bg-muted">
        <ImageIcon className="size-5 text-muted-foreground" />
      </div>
    );
  }

  if (file.kind === "video") {
    return (
      <video
        src={file.url}
        className="aspect-square w-full object-cover"
        muted
        playsInline
        preload="metadata"
      />
    );
  }

  return <img src={file.url} alt={asset.alt ?? asset.title} className="aspect-square w-full object-cover" />;
}

function MediaTextField(props: React.ComponentProps<typeof Input> & { id: string; label: string }) {
  const { id, label, ...inputProps } = props;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...inputProps} />
    </div>
  );
}

function FileField({ id, label, onChange }: { id: string; label: string; onChange: (file: File | null) => void }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="file"
        accept="image/*,video/*"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
    </div>
  );
}
