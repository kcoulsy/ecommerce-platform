import type { Meta, StoryObj } from "@storybook/react-vite";

interface ColorItem {
  name: string;
  token: string;
  description: string;
}

const surfaceColors: ColorItem[] = [
  {
    name: "Background",
    token: "background",
    description: "The base canvas of the application. Use for the main page body and outermost containers.",
  },
  {
    name: "Foreground",
    token: "foreground",
    description: "Default text color. Use for headings, body text, and primary content on top of the background.",
  },
  {
    name: "Card",
    token: "card",
    description: "Background for card components and elevated surfaces. Provides subtle separation from the main background.",
  },
  {
    name: "Card Foreground",
    token: "card-foreground",
    description: "Text color intended to sit on top of card backgrounds.",
  },
  {
    name: "Popover",
    token: "popover",
    description: "Background for floating popover panels, dropdowns, and overlays.",
  },
  {
    name: "Popover Foreground",
    token: "popover-foreground",
    description: "Text color for content inside popovers and dropdown menus.",
  },
];

const interactiveColors: ColorItem[] = [
  {
    name: "Primary",
    token: "primary",
    description: "The main action color. Use for primary buttons, key links, and the most important interactive elements.",
  },
  {
    name: "Primary Foreground",
    token: "primary-foreground",
    description: "Text or icon color that appears on top of primary backgrounds.",
  },
  {
    name: "Secondary",
    token: "secondary",
    description: "A subtler action color. Use for secondary buttons, tags, and less prominent interactive surfaces.",
  },
  {
    name: "Secondary Foreground",
    token: "secondary-foreground",
    description: "Text color that appears on top of secondary backgrounds.",
  },
  {
    name: "Accent",
    token: "accent",
    description: "Use to highlight featured items, promotional badges, or special callouts that need to stand out from primary actions.",
  },
  {
    name: "Accent Foreground",
    token: "accent-foreground",
    description: "Text color for content placed on accent backgrounds.",
  },
  {
    name: "Muted",
    token: "muted",
    description: "A subdued background for inactive or secondary content areas. Use for disabled states, placeholders, and inactive tabs.",
  },
  {
    name: "Muted Foreground",
    token: "muted-foreground",
    description: "Use for helper text, captions, timestamps, and any content that should recede visually from the main content.",
  },
];

const feedbackColors: ColorItem[] = [
  {
    name: "Destructive",
    token: "destructive",
    description: "Use for errors, destructive actions (delete, remove), and critical alerts that require user attention.",
  },
  {
    name: "Destructive Foreground",
    token: "destructive-foreground",
    description: "Text color for content placed on destructive backgrounds.",
  },
];

const structuralColors: ColorItem[] = [
  {
    name: "Border",
    token: "border",
    description: "Default color for dividers, outlines, and component borders. Keeps separation subtle without drawing attention.",
  },
  {
    name: "Input",
    token: "input",
    description: "Border color for form fields and input controls in their default resting state.",
  },
  {
    name: "Ring",
    token: "ring",
    description: "Focus ring color. Use to indicate keyboard focus and active selection states.",
  },
];

const sidebarColors: ColorItem[] = [
  {
    name: "Sidebar",
    token: "sidebar",
    description: "Background for the application sidebar navigation panel.",
  },
  {
    name: "Sidebar Foreground",
    token: "sidebar-foreground",
    description: "Text and icon color inside the sidebar.",
  },
  {
    name: "Sidebar Primary",
    token: "sidebar-primary",
    description: "Active or selected navigation item background in the sidebar.",
  },
  {
    name: "Sidebar Primary Foreground",
    token: "sidebar-primary-foreground",
    description: "Text color for active sidebar items.",
  },
  {
    name: "Sidebar Accent",
    token: "sidebar-accent",
    description: "Hover and subtle highlight background within the sidebar.",
  },
  {
    name: "Sidebar Accent Foreground",
    token: "sidebar-accent-foreground",
    description: "Text color on top of sidebar accent backgrounds.",
  },
  {
    name: "Sidebar Border",
    token: "sidebar-border",
    description: "Divider color for separating sections within the sidebar.",
  },
  {
    name: "Sidebar Ring",
    token: "sidebar-ring",
    description: "Focus indicator specifically for interactive elements inside the sidebar.",
  },
];

const chartColors: ColorItem[] = [
  { name: "Chart 1", token: "chart-1", description: "First data series in charts and visualisations." },
  { name: "Chart 2", token: "chart-2", description: "Second data series in charts and visualisations." },
  { name: "Chart 3", token: "chart-3", description: "Third data series in charts and visualisations." },
  { name: "Chart 4", token: "chart-4", description: "Fourth data series in charts and visualisations." },
  { name: "Chart 5", token: "chart-5", description: "Fifth data series in charts and visualisations." },
];

function ColorSwatch({ token }: { token: string }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-12 w-12 shrink-0 border"
        style={{ backgroundColor: `var(--${token})` }}
      />
      <div className="min-w-0">
        <p className="text-xs font-medium">--{token}</p>
      </div>
    </div>
  );
}

function ColorSection({ title, colors }: { title: string; colors: ColorItem[] }) {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {colors.map((color) => (
          <div key={color.token} className="space-y-2">
            <ColorSwatch token={color.token} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {color.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ColorsPage() {
  return (
    <div className="max-w-5xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-lg font-semibold">Colours</h1>
        <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
          The colour system is built on semantic tokens that adapt automatically between light and dark modes.
          Each token has a specific responsibility — from surface backgrounds to interactive states — ensuring consistent,
          accessible contrast across the interface.
        </p>
      </div>

      <ColorSection title="Surfaces" colors={surfaceColors} />
      <ColorSection title="Interactive" colors={interactiveColors} />
      <ColorSection title="Feedback" colors={feedbackColors} />
      <ColorSection title="Structural" colors={structuralColors} />
      <ColorSection title="Sidebar" colors={sidebarColors} />

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider">Charts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {chartColors.map((color) => (
            <div key={color.token} className="space-y-2">
              <ColorSwatch token={color.token} />
              <p className="text-xs leading-relaxed text-muted-foreground">
                {color.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: "Foundations/Colours",
  component: ColorsPage,
} satisfies Meta<typeof ColorsPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
