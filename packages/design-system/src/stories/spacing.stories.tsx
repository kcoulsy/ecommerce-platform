import type { Meta, StoryObj } from "@storybook/react-vite";

interface SpacingToken {
  name: string;
  value: string;
  pixels: string;
  usage: string;
}

const spacingTokens: SpacingToken[] = [
  { name: "0", value: "0px", pixels: "0px", usage: "Remove spacing entirely. Reset margins and padding." },
  { name: "0.5", value: "0.125rem", pixels: "2px", usage: "Micro gaps inside tightly packed inline elements." },
  { name: "1", value: "0.25rem", pixels: "4px", usage: "Tight internal padding for chips, badges, and compact buttons." },
  { name: "1.5", value: "0.375rem", pixels: "6px", usage: "Small gaps between form labels and their inputs." },
  { name: "2", value: "0.5rem", pixels: "8px", usage: "Default gap inside buttons and between related icon + text pairs." },
  { name: "2.5", value: "0.625rem", pixels: "10px", usage: "Slightly roomier compact spacing for toolbars and pill groups." },
  { name: "3", value: "0.75rem", pixels: "12px", usage: "Card internal padding and list item gaps." },
  { name: "3.5", value: "0.875rem", pixels: "14px", usage: "In-between spacing for medium-density grid cells." },
  { name: "4", value: "1rem", pixels: "16px", usage: "Base unit. Standard gap between form fields and default card padding." },
  { name: "5", value: "1.25rem", pixels: "20px", usage: "Section separators and looser card header padding." },
  { name: "6", value: "1.5rem", pixels: "24px", usage: "Container internal padding and dialog body spacing." },
  { name: "8", value: "2rem", pixels: "32px", usage: "Medium section padding and gaps between distinct content blocks." },
  { name: "10", value: "2.5rem", pixels: "40px", usage: "Hero section padding and spacious card layouts." },
  { name: "12", value: "3rem", pixels: "48px", usage: "Large section padding and vertical rhythm between page sections." },
  { name: "16", value: "4rem", pixels: "64px", usage: "Major layout divisions and generous page section spacing." },
  { name: "20", value: "5rem", pixels: "80px", usage: "Full-bleed section spacing for landing-page blocks." },
  { name: "24", value: "6rem", pixels: "96px", usage: "Extra-large vertical padding for hero and footer sections." },
];

function SpacingRow({ token }: { token: SpacingToken }) {
  return (
    <div className="flex items-start gap-4 py-3">
      <div className="w-16 shrink-0 pt-0.5">
        <span className="text-xs font-medium">{token.name}</span>
      </div>
      <div className="w-20 shrink-0 pt-0.5">
        <span className="text-xs text-muted-foreground">{token.value}</span>
      </div>
      <div className="w-16 shrink-0 pt-0.5">
        <span className="text-xs text-muted-foreground">{token.pixels}</span>
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <div
            className="h-4 bg-primary"
            style={{
              width:
                token.name === "0"
                  ? "1px"
                  : `${parseFloat(token.value) * 16}px`,
            }}
          />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{token.usage}</p>
      </div>
    </div>
  );
}

function SpacingPage() {
  return (
    <div className="max-w-5xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-lg font-semibold">Spacing</h1>
        <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
          Spacing is based on a 4px (0.25rem) base unit that scales up through a consistent multiplier system.
          This creates predictable vertical rhythm and predictable relationships between components.
          The visual bar next to each token shows the physical width relative to the base unit.
        </p>
      </div>

      <section className="space-y-2">
        <div className="flex items-center gap-4 border-b pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <div className="w-16 shrink-0">Token</div>
          <div className="w-20 shrink-0">Rem</div>
          <div className="w-16 shrink-0">Pixels</div>
          <div className="flex-1">Preview &amp; Usage</div>
        </div>
        <div className="divide-y">
          {spacingTokens.map((token) => (
            <SpacingRow key={token.name} token={token} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider">Practical examples</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-medium">Component internal padding</p>
            <div className="flex items-center gap-2">
              <div className="border px-2 py-1 text-xs">px-2 py-1 (8px / 4px)</div>
              <div className="border px-3 py-2 text-xs">px-3 py-2 (12px / 8px)</div>
            </div>
            <p className="text-xs text-muted-foreground">
              Buttons and badges use tight internal spacing so they feel compact and clickable.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium">Card layout spacing</p>
            <div className="border p-4 text-xs">
              <div className="mb-2 font-medium">Card title</div>
              <div className="text-muted-foreground">Content with 16px padding</div>
            </div>
            <p className="text-xs text-muted-foreground">
              Cards use the base unit (p-4) to create breathing room without feeling loose.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium">Section spacing</p>
            <div className="space-y-4">
              <div className="border-b pb-4 text-xs font-medium">Section One</div>
              <div className="text-xs text-muted-foreground">Section Two begins after a 24px gap.</div>
            </div>
            <p className="text-xs text-muted-foreground">
              Related content blocks are separated by gap-4 or gap-6 to show grouping.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium">Page-level spacing</p>
            <div className="border px-8 py-6 text-xs">
              <div className="font-medium">Page content</div>
              <div className="text-muted-foreground">Using generous padding for readability.</div>
            </div>
            <p className="text-xs text-muted-foreground">
              Page containers often use px-6 (24px) or px-8 (32px) to keep text away from viewport edges.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: "Foundations/Spacing",
  component: SpacingPage,
} satisfies Meta<typeof SpacingPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
