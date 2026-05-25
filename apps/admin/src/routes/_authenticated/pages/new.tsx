import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ContentPageForm } from "@/components/content-page-form";
import { AdminPageHeader } from "@/components/admin-page-header";
import { type ContentPagePayload, useCreateContentPageMutation } from "@/hooks/use-content";

export const Route = createFileRoute("/_authenticated/pages/new")({
  component: NewPage,
});

function NewPage() {
  const navigate = useNavigate();
  const createPage = useCreateContentPageMutation();

  async function handleSubmit(payload: ContentPagePayload) {
    await createPage.mutateAsync(payload);
    toast.success("Page created");
    await navigate({ to: "/pages" });
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="New Page" description="Create a generic content page." />
      <ContentPageForm
        submitLabel="Create Page"
        pendingLabel="Creating..."
        isPending={createPage.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
