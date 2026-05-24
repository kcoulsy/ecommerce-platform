import { ContentMedia, type ContentMediaAsset, type ContentMediaLink } from "./content-media";

export type ContentMediaGridProps = {
  assets: ContentMediaAsset[];
  title?: string | null;
  body?: string | null;
  link?: ContentMediaLink;
  className?: string;
};

export function ContentMediaGrid({ assets, title, body, link, className }: ContentMediaGridProps) {
  if (assets.length === 0) return null;

  return (
    <section className={["space-y-4", className].filter(Boolean).join(" ")}>
      {title || body || (link?.label && link.href) ? (
        <header className="space-y-2">
          {title ? <h2 className="text-2xl font-semibold">{title}</h2> : null}
          {body ? <p className="max-w-3xl text-sm text-muted-foreground">{body}</p> : null}
          {link?.label && link.href ? (
            <a href={link.href} className="inline-flex text-sm font-medium underline-offset-4 hover:underline">
              {link.label}
            </a>
          ) : null}
        </header>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((asset) => (
          <ContentMedia key={asset.id} asset={asset} className="h-full" />
        ))}
      </div>
    </section>
  );
}
