import * as React from "react";
import { X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { useCountdown } from "../hooks/use-countdown";

const bannerVariants = cva(
  "relative flex items-center justify-between gap-4 px-4 py-2.5 text-sm",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        muted: "bg-muted text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  }
);

export interface BannerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bannerVariants> {
  title?: string;
  message: string;
  ctaLabel?: string;
  ctaHref?: string;
  endsAt?: string | Date | null;
  onDismiss?: () => void;
}

export function Banner({
  className,
  variant = "primary",
  title,
  message,
  ctaLabel,
  ctaHref,
  endsAt,
  onDismiss,
  ...props
}: BannerProps) {
  const { timeLeft } = useCountdown(endsAt);

  const renderedMessage = React.useMemo(() => {
    if (!message.includes("{{countdown}}")) return message;
    return message.replace("{{countdown}}", timeLeft ?? "").trim();
  }, [message, timeLeft]);

  return (
    <div className={cn(bannerVariants({ variant }), className)} {...props}>
      <div className="flex flex-1 items-center justify-center gap-2 text-center">
        {title ? <span className="font-semibold">{title}</span> : null}
        <span>{renderedMessage}</span>
        {ctaLabel && ctaHref ? (
          <a
            href={ctaHref}
            className="font-medium underline underline-offset-2 transition-opacity hover:opacity-80"
          >
            {ctaLabel}
          </a>
        ) : null}
      </div>
      {onDismiss ? (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onDismiss}
          aria-label="Dismiss banner"
          className={cn(
            "shrink-0 rounded-none",
            variant === "primary" && "text-primary-foreground hover:bg-primary/80 hover:text-primary-foreground",
            variant === "secondary" && "text-secondary-foreground hover:bg-secondary/80 hover:text-secondary-foreground",
            variant === "muted" && "text-muted-foreground hover:bg-muted/80 hover:text-muted-foreground"
          )}
        >
          <X className="size-3" />
        </Button>
      ) : null}
    </div>
  );
}
