import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ContentPageForm } from "@/components/content-page-form";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type ContentPagePayload,
  useContentPageQuery,
  useUpdateContentPageMutation,
} from "@/hooks/use-content";

export const Route = createFileRoute("/_authenticated/pages/$pageId_/edit")({
  component: EditPage,
});

function EditPage() {
  const { pageId } = Route.useParams();
  const navigate = useNavigate();
  const { data, status } = useContentPageQuery(pageId);
  const updatePage = useUpdateContentPageMutation();

  async function handleSubmit(payload: ContentPagePayload) {
    await updatePage.mutateAsync({ id: pageId, data: payload });
    toast.success("Page updated");
    await navigate({ to: "/pages/$pageId", params: { pageId } });
  }

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (status === "error" || !data?.data) {
    return <p className="text-sm text-destructive">Failed to load page.</p>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Page" description={data.data.title} />
      <ContentPageForm
        defaultValue={data.data}
        submitLabel="Save Page"
        pendingLabel="Saving..."
        isPending={updatePage.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
