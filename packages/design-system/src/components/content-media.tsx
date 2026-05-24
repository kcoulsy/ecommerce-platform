export type ContentMediaFile = {
  role: "desktop" | "mobile";
  kind: "image" | "video";
  url: string;
  mimeType?: string;
  width?: number | null;
  height?: number | null;
};

export type ContentMediaAsset = {
  id: string;
  title: string;
  alt?: string | null;
  files: ContentMediaFile[];
};

export type ContentMediaLink = {
  label?: string | null;
  href?: string | null;
};

export type ContentMediaProps = {
  asset: ContentMediaAsset;
  title?: string | null;
  body?: string | null;
  link?: ContentMediaLink;
  video?: {
    autoplay?: boolean;
    controls?: boolean;
    loop?: boolean;
    muted?: boolean;
  };
  className?: string;
};

export function ContentMedia({ asset, title, body, link, video, className }: ContentMediaProps) {
  return (
    <figure className={["relative overflow-hidden bg-muted", className].filter(Boolean).join(" ")}>
      <ResponsiveMedia asset={asset} video={video} className="aspect-[16/9] w-full object-cover" />
      {title || body || (link?.label && link.href) ? (
        <figcaption className="space-y-2 bg-background px-4 py-3">
          {title ? <h2 className="text-lg font-semibold">{title}</h2> : null}
          {body ? <p className="max-w-3xl text-sm text-muted-foreground">{body}</p> : null}
          {link?.label && link.href ? (
            <a href={link.href} className="inline-flex text-sm font-medium underline-offset-4 hover:underline">
              {link.label}
            </a>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function ResponsiveMedia({
  asset,
  video,
  className,
}: {
  asset: ContentMediaAsset;
  video?: ContentMediaProps["video"];
  className?: string;
}) {
  const desktop = asset.files.find((file) => file.role === "desktop") ?? asset.files[0];
  const mobile = asset.files.find((file) => file.role === "mobile");
  const file = desktop ?? mobile;

  if (!file) {
    return <div className={["bg-muted", className].filter(Boolean).join(" ")} />;
  }

  if (file.kind === "video") {
    return (
      <video
        className={className}
        poster={undefined}
        autoPlay={video?.autoplay}
        controls={video?.controls ?? true}
        loop={video?.loop}
        muted={video?.muted ?? video?.autoplay}
        playsInline
      >
        {mobile ? <source src={mobile.url} media="(max-width: 767px)" type={mobile.mimeType} /> : null}
        <source src={file.url} type={file.mimeType} />
      </video>
    );
  }

  return (
    <picture>
      {mobile ? <source srcSet={mobile.url} media="(max-width: 767px)" /> : null}
      <img src={file.url} alt={asset.alt ?? asset.title} className={className} loading="lazy" />
    </picture>
  );
}
