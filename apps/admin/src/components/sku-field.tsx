import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSuggestSkuMutation } from "@/hooks/use-products";

type SkuFieldProps = {
  id: string;
  label?: string;
  slug: string;
  value: string;
  exceptVariantId?: string;
  onChange: (sku: string) => void;
};

export function SkuField({
  id,
  label = "SKU",
  slug,
  value,
  exceptVariantId,
  onChange,
}: SkuFieldProps) {
  const suggestSku = useSuggestSkuMutation();
  const [isGenerating, setIsGenerating] = useState(false);

  async function handleGenerate() {
    const trimmedSlug = slug.trim();
    if (!trimmedSlug) {
      toast.error("Enter a product slug first");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await suggestSku.mutateAsync({
        slug: trimmedSlug,
        exceptVariantId,
      });
      onChange(result.data.sku);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate SKU");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1"
        />
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          disabled={isGenerating || suggestSku.isPending}
          onClick={() => void handleGenerate()}
        >
          {isGenerating || suggestSku.isPending ? "Generating..." : "Generate SKU"}
        </Button>
      </div>
    </div>
  );
}
