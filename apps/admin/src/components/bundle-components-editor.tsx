import { useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { VariantPickerDialog } from "@/components/variant-picker-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BundleComponentFormValue } from "@/lib/catalog-form";

type BundleComponentsEditorProps = {
  components: BundleComponentFormValue[];
  excludeProductId?: string;
  onChange: (components: BundleComponentFormValue[]) => void;
};

export function BundleComponentsEditor({
  components,
  excludeProductId,
  onChange,
}: BundleComponentsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  function updateComponent(index: number, patch: Partial<BundleComponentFormValue>) {
    onChange(
      components.map((component, componentIndex) =>
        componentIndex === index ? { ...component, ...patch } : component,
      ),
    );
  }

  function removeComponent(index: number) {
    onChange(components.filter((_, componentIndex) => componentIndex !== index));
  }

  function moveComponent(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= components.length) return;
    const next = [...components];
    const current = next[index];
    const target = next[targetIndex];
    if (!current || !target) return;
    next[index] = target;
    next[targetIndex] = current;
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {components.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add at least one component variant.</p>
      ) : (
        <div className="space-y-2">
          {components.map((component, index) => (
            <div
              key={`${component.componentVariantId}-${index}`}
              className="flex flex-wrap items-end gap-3 rounded-md border p-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium">
                  {component.componentProductName ?? "Component"}
                </p>
                <p className="text-xs text-muted-foreground">{component.componentSku}</p>
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  className="w-24"
                  inputMode="numeric"
                  value={component.quantity}
                  onChange={(event) => updateComponent(index, { quantity: event.target.value })}
                />
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={index === 0}
                  onClick={() => moveComponent(index, -1)}
                >
                  <ChevronUpIcon className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={index === components.length - 1}
                  onClick={() => moveComponent(index, 1)}
                >
                  <ChevronDownIcon className="size-3.5" />
                </Button>
                <Button type="button" size="icon-sm" variant="ghost" onClick={() => removeComponent(index)}>
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
        <PlusIcon className="size-3.5" />
        Add component
      </Button>

      <VariantPickerDialog
        open={pickerOpen}
        excludeProductId={excludeProductId}
        onClose={() => setPickerOpen(false)}
        onSelect={(selection) => {
          if (components.some((item) => item.componentVariantId === selection.componentVariantId)) {
            return;
          }
          onChange([
            ...components,
            {
              componentVariantId: selection.componentVariantId,
              quantity: "1",
              componentSku: selection.componentSku,
              componentProductName: selection.componentProductName,
            },
          ]);
        }}
      />
    </div>
  );
}
