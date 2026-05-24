import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  BannerForm,
  bannerDefaultsFromApi,
  type BannerFormPayload,
} from "@/components/banner-form";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useBannerQuery, useUpdateBannerMutation } from "@/hooks/use-banners";

export const Route = createFileRoute("/_authenticated/banners/$bannerId_/edit")({
  component: EditBannerPage,
});

function EditBannerPage() {
  const { bannerId } = Route.useParams();
  const navigate = useNavigate();
  const { data, status } = useBannerQuery(bannerId);
  const updateBanner = useUpdateBannerMutation();

  const banner = data?.data;

  async function handleSubmit(payload: BannerFormPayload) {
    await updateBanner.mutateAsync({ id: bannerId, data: payload });
    toast.success("Banner updated");
    navigate({ to: "/banners" });
  }

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (status === "error" || !banner) {
    return <p className="text-destructive">Failed to load banner.</p>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Banner" description="Update banner details." />
      <BannerForm
        key={banner.id}
        defaultValues={bannerDefaultsFromApi(banner)}
        submitLabel="Save Changes"
        pendingLabel="Saving..."
        isPending={updateBanner.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
