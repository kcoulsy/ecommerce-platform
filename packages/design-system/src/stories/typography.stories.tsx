import type { Meta, StoryObj } from "@storybook/react-vite";

function TypographyPage() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap');
      `}</style>
      <div className="max-w-5xl space-y-10">
        <div className="space-y-2">
          <h1 className="text-lg font-semibold">Typography</h1>
          <p className="text-xs leading-relaxed text-muted-foreground max-w-2xl">
            The type system pairs a neutral sans-serif for UI clarity with an elegant serif for brand expression.
            Use the sans stack for all interface text — buttons, labels, tables, and forms — and reserve the serif stack
            for editorial moments such as hero headings, collection names, and marketing callouts.
          </p>
        </div>

        {/* Sans-serif — Geist */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Sans-serif — Geist</h2>
          <p className="text-xs text-muted-foreground">
            Primary interface font. Used for body text, navigation, buttons, form labels, data tables, and any element
            where readability at small sizes matters.
          </p>
          <div className="space-y-6 divide-y">
            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Display / 1.5rem (24px) — 600 weight</p>
              <p className="text-2xl font-semibold leading-tight">
                Curated home goods for modern living
              </p>
              <p className="text-xs text-muted-foreground">
                Use for page titles and hero headings in the storefront.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Heading / 1.25rem (20px) — 600 weight</p>
              <p className="text-xl font-semibold leading-snug">
                Product collection overview
              </p>
              <p className="text-xs text-muted-foreground">
                Use for section headings, card titles, and modal headers.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Subheading / 0.875rem (14px) — 500 weight</p>
              <p className="text-sm font-medium leading-snug">
                Category filters and sidebar labels
              </p>
              <p className="text-xs text-muted-foreground">
                Use for labels, group headings, and secondary titles inside dense UIs.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Body / 0.75rem (12px) — 400 weight</p>
              <p className="text-xs leading-relaxed">
                The default body size across the admin and storefront interfaces. Optimised for long-form reading in
                tables, descriptions, and form helper text. Line height is relaxed to improve readability in dense layouts.
              </p>
              <p className="text-xs text-muted-foreground">
                Use for paragraphs, table cells, descriptions, and any content-heavy block.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Caption / 0.75rem (12px) — 400 weight</p>
              <p className="text-xs text-muted-foreground">
                Supporting metadata such as timestamps, file sizes, and breadcrumb labels.
              </p>
            </div>
          </div>
        </section>

        {/* Serif — Playfair Display */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Serif — Playfair Display</h2>
          <p className="text-xs text-muted-foreground">
            Brand and editorial font. Use sparingly for high-impact moments where personality and elegance are desired.
            Avoid using at very small sizes or in dense data UIs.
          </p>
          <div className="space-y-6 divide-y">
            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Editorial Display / 2rem (32px) — 600 weight</p>
              <p
                className="text-3xl font-semibold leading-tight"
                style={{ fontFamily: '"Playfair Display", ui-serif, Georgia, serif' }}
              >
                The Art of Everyday Living
              </p>
              <p className="text-xs text-muted-foreground">
                Use for hero headlines, collection banners, and landing-page titles.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Editorial Heading / 1.5rem (24px) — 500 weight</p>
              <p
                className="text-2xl font-medium leading-snug"
                style={{ fontFamily: '"Playfair Display", ui-serif, Georgia, serif' }}
              >
                Handcrafted by artisans in Portugal
              </p>
              <p className="text-xs text-muted-foreground">
                Use for story sections, lookbook titles, and brand narrative blocks.
              </p>
            </div>

            <div className="space-y-1 pt-4">
              <p className="text-xs text-muted-foreground">Editorial Accent / 1.125rem (18px) — 400 weight</p>
              <p
                className="text-lg leading-relaxed"
                style={{ fontFamily: '"Playfair Display", ui-serif, Georgia, serif' }}
              >
                Each piece is designed to bring warmth and intention into your home.
              </p>
              <p className="text-xs text-muted-foreground">
                Use for pull quotes, introductory paragraphs, and short editorial statements.
              </p>
            </div>
          </div>
        </section>

        {/* Usage guidelines */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Guidelines</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-medium">When to use Sans-serif (Geist)</p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                <li>Navigation menus, breadcrumbs, and tabs</li>
                <li>Buttons, inputs, form labels, and toggles</li>
                <li>Data tables, product lists, and order summaries</li>
                <li>Any text smaller than 14px</li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium">When to use Serif (Playfair Display)</p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                <li>Hero headlines and collection banners</li>
                <li>Editorial content, stories, and lookbooks</li>
                <li>Brand slogans and high-impact callouts</li>
                <li>Occasional product names in featured cards</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

const meta = {
  title: "Foundations/Typography",
  component: TypographyPage,
} satisfies Meta<typeof TypographyPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
