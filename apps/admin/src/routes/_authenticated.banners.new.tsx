import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { BannerForm, type BannerFormPayload } from "@/components/banner-form";
import { AdminPageHeader } from "@/components/admin-page-header";
import { useCreateBannerMutation } from "@/hooks/use-banners";

export const Route = createFileRoute("/_authenticated/banners/new")({
  component: NewBannerPage,
});

function NewBannerPage() {
  const navigate = useNavigate();
  const createBanner = useCreateBannerMutation();

  async function handleSubmit(payload: BannerFormPayload) {
    await createBanner.mutateAsync(payload);
    toast.success("Banner created");
    navigate({ to: "/banners" });
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="New Banner" description="Create a new promotional banner." />
      <BannerForm
        submitLabel="Create Banner"
        pendingLabel="Creating..."
        isPending={createBanner.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
