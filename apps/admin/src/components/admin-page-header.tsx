import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  action?: {
    label: string;
    to: string;
  };
}

export function AdminPageHeader({ title, description, action }: AdminPageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-lg font-semibold">{title}</h1>
        {description && <p className="text-muted-foreground text-xs">{description}</p>}
      </div>
      {action && (
        <Button size="sm" render={<Link to={action.to} />}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
