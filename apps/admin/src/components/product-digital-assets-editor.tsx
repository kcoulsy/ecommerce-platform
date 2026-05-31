import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ChevronDownIcon, ChevronUpIcon, FileUpIcon, LinkIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUploadDigitalAssetMutation } from "@/hooks/use-products";
import type { DigitalAssetFormValue } from "@/lib/catalog-form";

type ProductDigitalAssetsEditorProps = {
  assets: DigitalAssetFormValue[];
  onChange: (assets: DigitalAssetFormValue[]) => void;
  onUploadingChange?: (isUploading: boolean) => void;
};

export function ProductDigitalAssetsEditor({
  assets,
  onChange,
  onUploadingChange,
}: ProductDigitalAssetsEditorProps) {
  const upload = useUploadDigitalAssetMutation();
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [activeUploads, setActiveUploads] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = activeUploads > 0 || upload.isPending;

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  function updateAsset(index: number, patch: Partial<DigitalAssetFormValue>) {
    onChange(assets.map((asset, assetIndex) => (assetIndex === index ? { ...asset, ...patch } : asset)));
  }

  function removeAsset(index: number) {
    onChange(assets.filter((_, assetIndex) => assetIndex !== index));
  }

  function moveAsset(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= assets.length) return;
    const next = [...assets];
    const current = next[index];
    const target = next[targetIndex];
    if (!current || !target) return;
    next[index] = target;
    next[targetIndex] = current;
    onChange(next);
  }

  async function uploadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setActiveUploads((count) => count + 1);
    try {
      const result = await upload.mutateAsync(file);
      onChange([
        ...assets,
        {
          name: result.data.fileName.replace(/\.[^.]+$/, "") || file.name,
          url: result.data.url,
          deliveryType: "download",
          maxDownloads: "",
        },
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload file");
    } finally {
      setActiveUploads((count) => Math.max(0, count - 1));
      event.target.value = "";
    }
  }

  function addUrlAsset() {
    const url = urlDraft.trim();
    const name = nameDraft.trim();
    if (!name) {
      toast.error("Enter an asset name");
      return;
    }
    if (!url) {
      toast.error("Enter a file URL");
      return;
    }
    try {
      new URL(url);
    } catch {
      toast.error("Enter a valid URL");
      return;
    }

    onChange([
      ...assets,
      {
        name,
        url,
        deliveryType: "download",
        maxDownloads: "",
      },
    ]);
    setUrlDraft("");
    setNameDraft("");
    setShowUrlForm(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <FileUpIcon className="size-3.5" />
          Upload file
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowUrlForm((current) => !current)}>
          <LinkIcon className="size-3.5" />
          {showUrlForm ? "Hide URL form" : "Add from URL"}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.zip,.epub,.mp3,.wav,.mp4,.txt,application/pdf,application/zip"
        className="hidden"
        onChange={uploadFile}
      />

      {isUploading ? <p className="text-xs text-muted-foreground">Uploading...</p> : null}

      {showUrlForm ? (
        <div className="grid gap-3 rounded-md border p-3 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="digital-name-draft">Name</Label>
            <Input id="digital-name-draft" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="digital-url-draft">File URL</Label>
            <Input id="digital-url-draft" value={urlDraft} onChange={(event) => setUrlDraft(event.target.value)} />
          </div>
          <div className="md:col-span-2">
            <Button type="button" variant="outline" onClick={addUrlAsset}>
              Add asset
            </Button>
          </div>
        </div>
      ) : null}

      {assets.length === 0 ? (
        <p className="text-sm text-muted-foreground">No digital assets yet.</p>
      ) : (
        <div className="space-y-3">
          {assets.map((asset, index) => (
            <div key={`${asset.url}-${index}`} className="space-y-3 rounded-md border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{asset.name || `Asset ${index + 1}`}</p>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={index === 0}
                    onClick={() => moveAsset(index, -1)}
                  >
                    <ChevronUpIcon className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={index === assets.length - 1}
                    onClick={() => moveAsset(index, 1)}
                  >
                    <ChevronDownIcon className="size-3.5" />
                  </Button>
                  <Button type="button" size="icon-sm" variant="ghost" onClick={() => removeAsset(index)}>
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={asset.name} onChange={(event) => updateAsset(index, { name: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Delivery type</Label>
                  <Select
                    value={asset.deliveryType}
                    onValueChange={(deliveryType) =>
                      updateAsset(index, {
                        deliveryType: deliveryType as DigitalAssetFormValue["deliveryType"],
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="download">Download</SelectItem>
                      <SelectItem value="url">URL</SelectItem>
                      <SelectItem value="license">License</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>File URL</Label>
                  <Input value={asset.url} onChange={(event) => updateAsset(index, { url: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Max downloads</Label>
                  <Input
                    inputMode="numeric"
                    value={asset.maxDownloads}
                    placeholder="Unlimited"
                    onChange={(event) => updateAsset(index, { maxDownloads: event.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
