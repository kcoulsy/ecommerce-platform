import { createFileRoute, Link } from "@tanstack/react-router";
import type * as React from "react";
import { AdminPageHeader } from "@/components/admin-page-header";
import { MediaPreview } from "@/components/media-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useContentPageQuery } from "@/hooks/use-content";

export const Route = createFileRoute("/_authenticated/pages/$pageId")({
  component: PageDetail,
});

function PageDetail() {
  const { pageId } = Route.useParams();
  const { data, status } = useContentPageQuery(pageId);
  const page = data?.data;

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (status === "error" || !page) {
    return <p className="text-sm text-destructive">Failed to load page.</p>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title={page.title} description={page.slug} />
      <Button size="sm" variant="outline" asChild>
        <Link to="/pages/$pageId/edit" params={{ pageId }}>
          Edit Page
        </Link>
      </Button>

      <div className="grid gap-4 rounded-none border bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-4">
        <Field label="Status">
          <Badge variant={page.status === "published" ? "default" : "secondary"}>{page.status}</Badge>
        </Field>
        <Field label="SEO Title">{page.seoTitle ?? "-"}</Field>
        <Field label="SEO Description">{page.seoDescription ?? "-"}</Field>
        <Field label="Blocks">{page.blocks.length}</Field>
      </div>

      <div className="space-y-3">
        {page.blocks.map((block, index) => (
          <div key={block.id} className="space-y-3 border bg-card p-4 ring-1 ring-foreground/10">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">{block.type}</h2>
                <p className="text-xs text-muted-foreground">Block {index + 1}</p>
              </div>
              <Badge variant="secondary">{block.mediaAssets?.length ?? 0} media</Badge>
            </div>
            {block.config.title ? <p className="text-sm font-medium">{block.config.title}</p> : null}
            {block.config.body ? <p className="text-sm text-muted-foreground">{block.config.body}</p> : null}
            <div className="grid gap-3 md:grid-cols-6">
              {(block.mediaAssets ?? []).map((asset) => (
                <div key={asset.id} className="space-y-1">
                  <MediaPreview asset={asset} />
                  <p className="truncate text-xs">{asset.title}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}
