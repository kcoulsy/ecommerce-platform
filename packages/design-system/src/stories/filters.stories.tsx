import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Filters, type FiltersProps } from "../components/filters";

const filterGroups = [
  {
    id: "category",
    name: "Category",
    options: [
      { id: "furniture", label: "Furniture", count: 24 },
      { id: "lighting", label: "Lighting", count: 18 },
      { id: "textiles", label: "Textiles", count: 12 },
      { id: "decor", label: "Decor", count: 31 },
    ],
  },
  {
    id: "price",
    name: "Price",
    options: [
      { id: "under-100", label: "Under $100", count: 15 },
      { id: "100-300", label: "$100 – $300", count: 22 },
      { id: "300-600", label: "$300 – $600", count: 18 },
      { id: "over-600", label: "Over $600", count: 10 },
    ],
  },
  {
    id: "availability",
    name: "Availability",
    options: [
      { id: "in-stock", label: "In stock", count: 58 },
      { id: "new", label: "New arrivals", count: 12 },
      { id: "sale", label: "On sale", count: 8 },
    ],
  },
];

function FiltersDemo(args: Omit<FiltersProps, "onToggleFilter" | "onClearFilters" | "activeFilters">) {
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});

  const handleToggle = (groupId: string, optionId: string) => {
    setActiveFilters((prev) => {
      const current = prev[groupId] ?? [];
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const handleClear = () => setActiveFilters({});

  return (
    <Filters
      {...args}
      activeFilters={activeFilters}
      onToggleFilter={handleToggle}
      onClearFilters={handleClear}
    />
  );
}

const meta = {
  title: "Components/Filters",
  component: FiltersDemo,
} satisfies Meta<typeof FiltersDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    groups: filterGroups,
  },
};

export const WithPreselected: Story = {
  args: {
    groups: filterGroups,
  },
  render: () => {
    const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({
      category: ["furniture"],
      price: ["100-300"],
    });

    return (
      <Filters
        groups={filterGroups}
        activeFilters={activeFilters}
        onToggleFilter={(groupId, optionId) => {
          setActiveFilters((prev) => {
            const current = prev[groupId] ?? [];
            if (current.includes(optionId)) {
              return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
            }
            return { ...prev, [groupId]: [...current, optionId] };
          });
        }}
        onClearFilters={() => setActiveFilters({})}
      />
    );
  },
};
