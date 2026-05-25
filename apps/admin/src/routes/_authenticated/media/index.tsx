import { createFileRoute } from "@tanstack/react-router";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { MediaPreview } from "@/components/media-picker";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Badge } from "@/components/ui/badge";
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
import {
  desktopFile,
  type MediaAsset,
  useDeleteMediaAssetMutation,
  useMediaAssetsQuery,
  useUpdateMediaAssetMutation,
  useUploadMediaAssetMutation,
} from "@/hooks/use-content";

export const Route = createFileRoute("/_authenticated/media/")({
  component: MediaPage,
});

function MediaPage() {
  const { data, status } = useMediaAssetsQuery();
  const assets = data?.data ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Media" description="Upload and reuse page images and videos." />
      <UploadMediaDialog />

      {status === "pending" ? (
        <div className="grid gap-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="aspect-square" />
          ))}
        </div>
      ) : null}

      {status === "error" ? <p className="text-sm text-destructive">Failed to load media assets.</p> : null}
      {status === "success" && assets.length === 0 ? (
        <div className="border bg-card p-8 text-center text-xs text-muted-foreground ring-1 ring-foreground/10">
          No media assets found.
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
        {assets.map((asset) => (
          <MediaAssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </div>
  );
}

function UploadMediaDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [alt, setAlt] = useState("");
  const [desktop, setDesktop] = useState<File | null>(null);
  const [mobile, setMobile] = useState<File | null>(null);
  const upload = useUploadMediaAssetMutation();

  async function handleUpload() {
    if (!desktop) {
      toast.error("Desktop media is required");
      return;
    }

    const formData = new FormData();
    formData.set("title", title);
    formData.set("alt", alt);
    formData.set("desktop", desktop);
    if (mobile) formData.set("mobile", mobile);

    await upload.mutateAsync(formData);
    toast.success("Media uploaded");
    setTitle("");
    setAlt("");
    setDesktop(null);
    setMobile(null);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>Upload Media</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Media</DialogTitle>
          <DialogDescription>Upload a desktop file and optional mobile variant.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <TextField id="media-title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextField id="media-alt" label="Alt Text" value={alt} onChange={(event) => setAlt(event.target.value)} />
          <FileField id="desktop-file" label="Desktop File" onChange={setDesktop} />
          <FileField id="mobile-file" label="Mobile File" onChange={setMobile} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={upload.isPending}>
            {upload.isPending ? "Uploading..." : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MediaAssetCard({ asset }: { asset: MediaAsset }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(asset.title);
  const [alt, setAlt] = useState(asset.alt ?? "");
  const update = useUpdateMediaAssetMutation();
  const remove = useDeleteMediaAssetMutation();
  const file = desktopFile(asset);

  return (
    <div className="space-y-3 border bg-card p-3 ring-1 ring-foreground/10">
      <MediaPreview asset={asset} />
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium">{asset.title}</p>
          <Badge variant="secondary">{file?.kind ?? "media"}</Badge>
        </div>
        <p className="truncate text-xs text-muted-foreground">{file?.url ?? "No file"}</p>
      </div>
      {editing ? (
        <div className="space-y-2">
          <TextField id={`${asset.id}-title`} label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextField id={`${asset.id}-alt`} label="Alt Text" value={alt} onChange={(event) => setAlt(event.target.value)} />
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={update.isPending}
              onClick={() =>
                update.mutate(
                  { id: asset.id, data: { title, alt: alt.trim() || null } },
                  {
                    onSuccess: () => {
                      toast.success("Media updated");
                      setEditing(false);
                    },
                  },
                )
              }
            >
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(asset.id, {
                onSuccess: () => toast.success("Media deleted"),
                onError: () => toast.error("Failed to delete media"),
              })
            }
          >
            Delete
          </Button>
        </div>
      )}
    </div>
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
