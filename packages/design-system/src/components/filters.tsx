import { SlidersHorizontal, X } from "lucide-react";

import { Badge } from "../primitives/badge";
import { Button } from "../primitives/button";
import { Checkbox } from "../primitives/checkbox";

export interface FilterOption {
  id: string;
  label: string;
  count?: number;
}

export interface FilterGroup {
  id: string;
  name: string;
  options: FilterOption[];
}

export interface FiltersProps {
  groups: FilterGroup[];
  activeFilters: Record<string, string[]>;
  onToggleFilter: (groupId: string, optionId: string) => void;
  onClearFilters: () => void;
  className?: string;
}

export function Filters({
  groups,
  activeFilters,
  onToggleFilter,
  onClearFilters,
  className,
}: FiltersProps) {
  const activeCount = Object.values(activeFilters).reduce(
    (sum, ids) => sum + ids.length,
    0
  );

  return (
    <div className={["space-y-6", className].filter(Boolean).join(" ")}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          <h3 className="text-sm font-semibold uppercase tracking-wider">
            Filters
          </h3>
        </div>
        {activeCount > 0 ? (
          <Button variant="ghost" size="xs" onClick={onClearFilters}>
            <X className="h-3 w-3" />
            Clear
          </Button>
        ) : null}
      </div>

      {activeCount > 0 ? (
        <div className="flex flex-wrap gap-2">
          {groups.map((group) =>
            activeFilters[group.id]?.map((optionId) => {
              const option = group.options.find((o) => o.id === optionId);
              if (!option) return null;
              return (
                <Badge
                  key={`${group.id}-${optionId}`}
                  variant="secondary"
                  className="cursor-pointer gap-1"
                  onClick={() => onToggleFilter(group.id, optionId)}
                >
                  {option.label}
                  <X className="h-3 w-3" />
                </Badge>
              );
            })
          )}
        </div>
      ) : null}

      <div className="space-y-8">
        {groups.map((group) => {
          const groupActiveIds = activeFilters[group.id] ?? [];
          return (
            <div key={group.id}>
              <h4 className="mb-3 text-sm font-medium">{group.name}</h4>
              <div className="space-y-2">
                {group.options.map((option) => {
                  const isChecked = groupActiveIds.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() =>
                          onToggleFilter(group.id, option.id)
                        }
                      />
                      <span className="flex-1">{option.label}</span>
                      {option.count !== undefined ? (
                        <span className="text-xs text-muted-foreground">
                          {option.count}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
