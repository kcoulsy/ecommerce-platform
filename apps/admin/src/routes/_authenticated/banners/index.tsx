import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useBannersQuery, useDeleteBannerMutation } from "@/hooks/use-banners";
import { AdminPageHeader } from "@/components/admin-page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/banners/")({
  component: BannersPage,
});

function BannersPage() {
  const { data, status } = useBannersQuery();
  const deleteBanner = useDeleteBannerMutation();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const banners = (data?.data ?? []) as any[];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Banners"
        description="Manage promotional banners."
        action={{ label: "New Banner", to: "/banners/new" }}
      />

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Block Key</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Starts At</TableHead>
              <TableHead>Ends At</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {status === "pending" && (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                </TableRow>
              ))
            )}
            {status === "error" && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-destructive">
                  Failed to load banners.
                </TableCell>
              </TableRow>
            )}
            {banners.length === 0 && status === "success" && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  No banners found.
                </TableCell>
              </TableRow>
            )}
            {banners.map((banner) => (
              <TableRow key={banner.id}>
                <TableCell className="font-medium">{banner.blockKey}</TableCell>
                <TableCell>{banner.title}</TableCell>
                <TableCell className="max-w-xs truncate">{banner.message}</TableCell>
                <TableCell>
                  <Badge variant={banner.active ? "default" : "secondary"}>
                    {banner.active ? "Yes" : "No"}
                  </Badge>
                </TableCell>
                <TableCell>{banner.startsAt ? new Date(banner.startsAt).toLocaleDateString() : "—"}</TableCell>
                <TableCell>{banner.endsAt ? new Date(banner.endsAt).toLocaleDateString() : "—"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/banners/$bannerId" params={{ bannerId: String(banner.id) }}>
                        View
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/banners/$bannerId/edit" params={{ bannerId: String(banner.id) }}>
                        Edit
                      </Link>
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setDeleteId(String(banner.id))}>
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Banner</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this banner? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteBanner.isPending}
              onClick={() => {
                if (!deleteId) return;
                deleteBanner.mutate(deleteId, {
                  onSuccess: () => {
                    toast.success("Banner deleted");
                    setDeleteId(null);
                  },
                  onError: () => {
                    toast.error("Failed to delete banner");
                  },
                });
              }}
            >
              {deleteBanner.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
