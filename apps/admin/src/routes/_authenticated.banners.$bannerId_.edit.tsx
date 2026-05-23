import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { useForm } from "@tanstack/react-form";
import z from "zod";
import { useBannerQuery, useUpdateBannerMutation } from "@/hooks/use-banners";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/banners/$bannerId_/edit")({
  component: EditBannerPage,
});

const bannerSchema = z.object({
  blockKey: z.string().min(1, "Block key is required"),
  title: z.string().min(1, "Title is required"),
  message: z.string().min(1, "Message is required"),
  active: z.boolean(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

function EditBannerPage() {
  const { bannerId } = Route.useParams();
  const navigate = useNavigate();
  const { data, status } = useBannerQuery(bannerId);
  const updateBanner = useUpdateBannerMutation();

  const banner = data?.data;

  const form = useForm({
    defaultValues: {
      blockKey: banner?.blockKey ?? "",
      title: banner?.title ?? "",
      message: banner?.message ?? "",
      active: banner?.active ?? false,
      startsAt: banner?.startsAt ? new Date(banner.startsAt).toISOString().slice(0, 16) : "",
      endsAt: banner?.endsAt ? new Date(banner.endsAt).toISOString().slice(0, 16) : "",
    },
    onSubmit: async ({ value }) => {
      await updateBanner.mutateAsync(
        {
          id: bannerId,
          data: {
            blockKey: value.blockKey,
            title: value.title,
            message: value.message,
            active: value.active,
            startsAt: value.startsAt || undefined,
            endsAt: value.endsAt || undefined,
          },
        },
        {
          onSuccess: () => {
            toast.success("Banner updated");
            navigate({ to: "/banners" });
          },
          onError: () => {
            toast.error("Failed to update banner");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = bannerSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  useEffect(() => {
    if (banner) {
      form.setFieldValue("blockKey", banner.blockKey);
      form.setFieldValue("title", banner.title);
      form.setFieldValue("message", banner.message);
      form.setFieldValue("active", banner.active);
      form.setFieldValue(
        "startsAt",
        banner.startsAt ? new Date(banner.startsAt).toISOString().slice(0, 16) : ""
      );
      form.setFieldValue(
        "endsAt",
        banner.endsAt ? new Date(banner.endsAt).toISOString().slice(0, 16) : ""
      );
    }
  }, [banner, form]);

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (status === "error") {
    return <p className="text-destructive">Failed to load banner.</p>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Banner" description="Update banner details." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="max-w-lg space-y-4"
      >
        <form.Field name="blockKey">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Block Key</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-destructive text-xs">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="title">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Title</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-destructive text-xs">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="message">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Message</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-destructive text-xs">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="startsAt">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Starts At</Label>
              <Input
                id={field.name}
                name={field.name}
                type="datetime-local"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </div>
          )}
        </form.Field>

        <form.Field name="endsAt">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Ends At</Label>
              <Input
                id={field.name}
                name={field.name}
                type="datetime-local"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </div>
          )}
        </form.Field>

        <form.Field name="active">
          {(field) => (
            <div className="flex items-center gap-2">
              <Checkbox
                id={field.name}
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked === true)}
              />
              <Label htmlFor={field.name}>Active</Label>
            </div>
          )}
        </form.Field>

        <form.Subscribe
          selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting || updateBanner.isPending}>
              {updateBanner.isPending ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
