import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useCrmContactQuery } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/contact/$contactId")({
  component: CrmContactDetailPage,
});

function CrmContactDetailPage() {
  const { contactId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useCrmContactQuery(contactId);
  const contact = data?.data;
  const preferences = contact?.preferences;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="CRM Contact" description="View newsletter subscriber" />
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <p className="text-xs text-destructive">Failed to load CRM contact.</p>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!contact) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          CRM contact not found.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="CRM Contact" description="View newsletter subscriber" />

      <Card>
        <CardHeader>
          <CardTitle>{contact.name || contact.email}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span>{contact.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Linked Account</span>
            <Badge variant={contact.linkedUserId ? "default" : "secondary"}>
              {contact.linkedUserId ? "Linked" : "Not linked"}
            </Badge>
          </div>
          <Separator />
          <div className="flex justify-between">
            <span className="text-muted-foreground">Marketing Email</span>
            <Badge variant={preferences?.acceptsMarketingEmail ? "default" : "secondary"}>
              {preferences?.acceptsMarketingEmail ? "Yes" : "No"}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Marketing SMS</span>
            <Badge variant={preferences?.acceptsMarketingSms ? "default" : "secondary"}>
              {preferences?.acceptsMarketingSms ? "Yes" : "No"}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Consent Source</span>
            <span>{preferences?.marketingConsentSource || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Consent At</span>
            <span>
              {preferences?.marketingConsentAt
                ? new Date(preferences.marketingConsentAt).toLocaleString()
                : "—"}
            </span>
          </div>
          <Separator />
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created</span>
            <span>{contact.createdAt ? new Date(contact.createdAt).toLocaleString() : "—"}</span>
          </div>
        </CardContent>
      </Card>

      <Button variant="outline" size="sm" asChild>
        <Link to="/customers">Back to CRM Contacts</Link>
      </Button>
    </div>
  );
}
