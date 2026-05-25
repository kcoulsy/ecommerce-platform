import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Skeleton } from "@ecommerce-platform/design-system/primitives/skeleton";

type AsyncStateProps = {
  title: string;
  message?: string;
  action?: ReactNode;
};

export function PageLoadingState() {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 lg:px-8">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="aspect-square rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, message, action }: AsyncStateProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
      <h1 className="text-2xl font-medium">{title}</h1>
      {message ? <p className="mt-3 text-muted-foreground">{message}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, message, action }: AsyncStateProps) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
      <AlertCircle className="mb-4 h-8 w-8 text-destructive" />
      <h1 className="text-2xl font-medium">{title}</h1>
      {message ? <p className="mt-3 text-muted-foreground">{message}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function HomeLinkButton() {
  return (
    <Button asChild>
      <a href="/">Return home</a>
    </Button>
  );
}
