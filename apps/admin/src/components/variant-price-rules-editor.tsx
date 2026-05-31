import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  emptyPriceRule,
  type VariantPriceRuleFormValue,
} from "@/lib/catalog-form";

type VariantPriceRulesEditorProps = {
  rules: VariantPriceRuleFormValue[];
  defaultCurrency?: string;
  onChange: (rules: VariantPriceRuleFormValue[]) => void;
};

export function VariantPriceRulesEditor({
  rules,
  defaultCurrency = "USD",
  onChange,
}: VariantPriceRulesEditorProps) {
  function updateRule(index: number, patch: Partial<VariantPriceRuleFormValue>) {
    onChange(rules.map((rule, ruleIndex) => (ruleIndex === index ? { ...rule, ...patch } : rule)));
  }

  function removeRule(index: number) {
    onChange(rules.filter((_, ruleIndex) => ruleIndex !== index));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Base variant price is used when no rule matches. Rules apply by currency, optional country,
        minimum quantity, schedule, and priority.
      </p>

      {rules.length === 0 ? (
        <p className="text-sm text-muted-foreground">No price rules configured.</p>
      ) : (
        <div className="space-y-3">
          {rules.map((rule, index) => (
            <div key={index} className="space-y-3 rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">Rule {index + 1}</p>
                <Button type="button" size="icon-sm" variant="ghost" onClick={() => removeRule(index)}>
                  <Trash2Icon className="size-3.5" />
                  <span className="sr-only">Remove rule</span>
                </Button>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Price</Label>
                  <Input
                    inputMode="decimal"
                    value={rule.price}
                    onChange={(event) => updateRule(index, { price: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Compare at</Label>
                  <Input
                    inputMode="decimal"
                    value={rule.compareAtPrice}
                    onChange={(event) => updateRule(index, { compareAtPrice: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Input
                    maxLength={3}
                    value={rule.currency}
                    onChange={(event) =>
                      updateRule(index, { currency: event.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Country (ISO-2)</Label>
                  <Input
                    maxLength={2}
                    value={rule.countryCode}
                    placeholder="Optional"
                    onChange={(event) =>
                      updateRule(index, { countryCode: event.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Min quantity</Label>
                  <Input
                    inputMode="numeric"
                    value={rule.minQuantity}
                    onChange={(event) => updateRule(index, { minQuantity: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Input
                    inputMode="numeric"
                    value={rule.priority}
                    onChange={(event) => updateRule(index, { priority: event.target.value })}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Starts at</Label>
                  <Input
                    type="datetime-local"
                    value={rule.startsAt}
                    onChange={(event) => updateRule(index, { startsAt: event.target.value })}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Ends at</Label>
                  <Input
                    type="datetime-local"
                    value={rule.endsAt}
                    onChange={(event) => updateRule(index, { endsAt: event.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...rules, emptyPriceRule(defaultCurrency)])}
      >
        <PlusIcon className="size-3.5" />
        Add price rule
      </Button>
    </div>
  );
}
