import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import type * as React from "react";
import { Controller, type SubmitHandler, useForm } from "react-hook-form";
import z from "zod";
import { ApiRequestError, type BannerConflictDetails } from "@/hooks/use-banners";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const bannerSchema = z
  .object({
    blockKey: z.enum(["top_site"], "Banner placement is required"),
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(160, "Title must be 160 characters or less"),
    message: z
      .string()
      .trim()
      .min(1, "Message is required")
      .max(500, "Message must be 500 characters or less"),
    ctaLabel: z.string().trim().max(80, "CTA label must be 80 characters or less"),
    ctaHref: z.string().trim().refine((value) => value === "" || value.startsWith("/") || isAbsoluteUrl(value), {
      message: "CTA href must be a full URL or start with /",
    }),
    active: z.boolean(),
    startsAt: z.string().refine(isBlankOrValidDate, "Start date is invalid"),
    endsAt: z.string().refine(isBlankOrValidDate, "End date is invalid"),
  })
  .refine(
    (value) => {
      if (!value.startsAt || !value.endsAt) return true;
      return new Date(value.endsAt).getTime() > new Date(value.startsAt).getTime();
    },
    { message: "End date must be after start date", path: ["endsAt"] },
  );

export type BannerFormValues = z.infer<typeof bannerSchema>;

export type BannerFormPayload = {
  blockKey: "top_site";
  title: string;
  message: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

type BannerFormProps = {
  defaultValues?: Partial<BannerFormValues>;
  isPending?: boolean;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (payload: BannerFormPayload) => Promise<void>;
};

const baseDefaultValues: BannerFormValues = {
  blockKey: "top_site",
  title: "",
  message: "",
  ctaLabel: "",
  ctaHref: "",
  active: true,
  startsAt: "",
  endsAt: "",
};

export function BannerForm({
  defaultValues,
  isPending = false,
  submitLabel,
  pendingLabel,
  onSubmit,
}: BannerFormProps) {
  const form = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema),
    defaultValues: { ...baseDefaultValues, ...defaultValues },
  });
  const conflict = conflictFromError(form.formState.errors.root?.server?.message);

  const handleSubmit: SubmitHandler<BannerFormValues> = async (values) => {
    form.clearErrors("root.server");

    try {
      await onSubmit(toBannerPayload(values));
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "BANNER_SCHEDULE_CONFLICT") {
        form.setError("endsAt", { message: error.message });
        form.setError("root.server", {
          message: JSON.stringify({
            message: error.message,
            details: error.details,
          }),
        });
        return;
      }

      throw error;
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="blockKey">Placement</Label>
        <Controller
          control={form.control}
          name="blockKey"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="blockKey" onBlur={field.onBlur} className="w-full">
                <SelectValue placeholder="Select placement" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="top_site">Top Site</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
        <FieldError message={form.formState.errors.blockKey?.message} />
      </div>

      <TextField
        id="title"
        label="Title"
        error={form.formState.errors.title?.message}
        {...form.register("title")}
      />
      <TextField
        id="message"
        label="Message"
        error={form.formState.errors.message?.message}
        {...form.register("message")}
      />
      <TextField
        id="ctaLabel"
        label="CTA Label"
        error={form.formState.errors.ctaLabel?.message}
        {...form.register("ctaLabel")}
      />
      <TextField
        id="ctaHref"
        label="CTA Href"
        error={form.formState.errors.ctaHref?.message}
        {...form.register("ctaHref")}
      />

      <TextField
        id="startsAt"
        label="Starts At"
        type="datetime-local"
        error={form.formState.errors.startsAt?.message}
        {...form.register("startsAt")}
      />
      <TextField
        id="endsAt"
        label="Ends At"
        type="datetime-local"
        error={form.formState.errors.endsAt?.message}
        {...form.register("endsAt")}
      />

      {conflict ? <BannerConflictNotice conflict={conflict} /> : null}

      <Controller
        control={form.control}
        name="active"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox
              id="active"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <Label htmlFor="active">Active</Label>
          </div>
        )}
      />

      <Button type="submit" disabled={isPending || form.formState.isSubmitting}>
        {isPending || form.formState.isSubmitting ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}

function TextField({
  id,
  label,
  error,
  type = "text",
  ...inputProps
}: React.ComponentProps<typeof Input> & { id: string; label: string; error?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} aria-invalid={!!error} {...inputProps} />
      <FieldError message={error} />
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-destructive text-xs">{message}</p>;
}

function BannerConflictNotice({ conflict }: { conflict: ParsedConflict }) {
  return (
    <div className="space-y-2 border border-destructive/30 bg-destructive/5 p-3 text-xs">
      <p className="font-medium text-destructive">{conflict.message}</p>
      {conflict.banner ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground">
            Conflicts with {conflict.banner.title}
            {formatWindow(conflict.banner) ? ` (${formatWindow(conflict.banner)})` : ""}.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/banners/$bannerId/edit" params={{ bannerId: conflict.banner.id }}>
              Edit conflicting banner
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

type ParsedConflict = {
  message: string;
  banner?: NonNullable<BannerConflictDetails["conflictingBanner"]>;
};

function conflictFromError(value?: string): ParsedConflict | null {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as { message?: string; details?: unknown };
    const details = parsed.details as BannerConflictDetails | undefined;
    return {
      message: parsed.message ?? "Banner schedule overlaps an active banner",
      banner: details?.conflictingBanner,
    };
  } catch {
    return null;
  }
}

function toBannerPayload(value: BannerFormValues): BannerFormPayload {
  return {
    blockKey: value.blockKey,
    title: value.title.trim(),
    message: value.message.trim(),
    ctaLabel: nullableText(value.ctaLabel),
    ctaHref: nullableText(value.ctaHref),
    active: value.active,
    startsAt: toBannerDate(value.startsAt),
    endsAt: toBannerDate(value.endsAt),
  };
}

export function bannerDefaultsFromApi(banner: {
  blockKey?: string;
  title?: string;
  message?: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  active?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}): BannerFormValues {
  return {
    blockKey: "top_site",
    title: banner.title ?? "",
    message: banner.message ?? "",
    ctaLabel: banner.ctaLabel ?? "",
    ctaHref: banner.ctaHref ?? "",
    active: banner.active ?? true,
    startsAt: banner.startsAt ? new Date(banner.startsAt).toISOString().slice(0, 16) : "",
    endsAt: banner.endsAt ? new Date(banner.endsAt).toISOString().slice(0, 16) : "",
  };
}

function nullableText(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function toBannerDate(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function isAbsoluteUrl(value: string) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function isBlankOrValidDate(value: string) {
  return value === "" || !Number.isNaN(new Date(value).getTime());
}

function formatWindow(banner: NonNullable<BannerConflictDetails["conflictingBanner"]>) {
  const start = banner.startsAt ? formatDateTime(banner.startsAt) : "always";
  const end = banner.endsAt ? formatDateTime(banner.endsAt) : "no end";
  return `${start} to ${end}`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
