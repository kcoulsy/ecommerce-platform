import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useSearchJobsQuery, useFullReindexMutation } from "@/hooks/use-search-jobs";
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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/search-index-jobs/")({
  component: SearchJobsPage,
});

function SearchJobsPage() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } = useSearchJobsQuery();
  const fullReindex = useFullReindexMutation();

  const jobs = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Search Index Jobs"
        description="Monitor and manage search indexing jobs."
      />

      <div className="flex items-center justify-end">
        <Button
          onClick={() =>
            fullReindex.mutate(undefined, {
              onSuccess: () => toast.success("Full reindex started"),
              onError: () => toast.error("Failed to start full reindex"),
            })
          }
          disabled={fullReindex.isPending}
        >
          {fullReindex.isPending ? "Starting..." : "Full Reindex"}
        </Button>
      </div>

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Completed At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {status === "pending" && (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                </TableRow>
              ))
            )}
            {status === "error" && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-destructive">
                  Failed to load search jobs.
                </TableCell>
              </TableRow>
            )}
            {jobs.length === 0 && status === "success" && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No search jobs found.
                </TableCell>
              </TableRow>
            )}
            {jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="font-medium">{job.id}</TableCell>
                <TableCell>{job.type}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      job.status === "completed"
                        ? "default"
                        : job.status === "failed"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {job.status}
                  </Badge>
                </TableCell>
                <TableCell>{job.createdAt ? new Date(job.createdAt).toLocaleString() : "—"}</TableCell>
                <TableCell>{job.completedAt ? new Date(job.completedAt).toLocaleString() : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {hasNextPage && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationNext
                onClick={() => fetchNextPage()}
                className={isFetchingNextPage ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
