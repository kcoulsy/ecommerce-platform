import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useContentPagesQuery, useDeleteContentPageMutation } from "@/hooks/use-content";

export const Route = createFileRoute("/_authenticated/pages/")({
  component: PagesPage,
});

function PagesPage() {
  const { data, status } = useContentPagesQuery();
  const deletePage = useDeleteContentPageMutation();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pages = data?.data ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Pages"
        description="Build reusable content pages from media-led blocks."
        action={{ label: "New Page", to: "/pages/new" }}
      />

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Blocks</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {status === "pending"
              ? Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  </TableRow>
                ))
              : null}
            {status === "error" ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-destructive">
                  Failed to load pages.
                </TableCell>
              </TableRow>
            ) : null}
            {status === "success" && pages.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No pages found.
                </TableCell>
              </TableRow>
            ) : null}
            {pages.map((page) => (
              <TableRow key={page.id}>
                <TableCell className="font-medium">{page.title}</TableCell>
                <TableCell>{page.slug}</TableCell>
                <TableCell>
                  <Badge variant={page.status === "published" ? "default" : "secondary"}>{page.status}</Badge>
                </TableCell>
                <TableCell>{page.blocks.length}</TableCell>
                <TableCell>{new Date(page.updatedAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/pages/$pageId" params={{ pageId: page.id }}>
                        View
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/pages/$pageId/edit" params={{ pageId: page.id }}>
                        Edit
                      </Link>
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDeleteId(page.id)}>
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Page</DialogTitle>
            <DialogDescription>This removes the page and its blocks.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deletePage.isPending}
              onClick={() => {
                if (!deleteId) return;
                deletePage.mutate(deleteId, {
                  onSuccess: () => {
                    toast.success("Page deleted");
                    setDeleteId(null);
                  },
                  onError: () => toast.error("Failed to delete page"),
                });
              }}
            >
              {deletePage.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
